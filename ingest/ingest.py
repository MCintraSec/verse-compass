"""Download three public-domain Bibles and load them into data/bible.db.

Usage: python ingest/ingest.py [--force]
"""

import argparse
import hashlib
import io
import os
import re
import sqlite3
import sys
import unicodedata
import urllib.error
import urllib.request
import zipfile
from concurrent.futures import ThreadPoolExecutor
from contextlib import closing
from datetime import datetime, timezone
from pathlib import Path
from typing import NamedTuple

from books import BOOKS

ROOT = Path(__file__).resolve().parent.parent
RAW_DIR = ROOT / "data" / "raw"
DB_PATH = ROOT / "data" / "bible.db"

DOWNLOAD_TIMEOUT_SECONDS = 60
MAX_DOWNLOAD_BYTES = 50_000_000
# 31,103 references, minus 5 that every translation leaves blank (manuscript variants).
EXPECTED_VERSES = 31_098
# Increase when parsing, book names or the schema change, so existing databases get rebuilt.
FORMAT_VERSION = 2

LINE = re.compile(r"^(?P<book>\w{3}) (?P<chapter>\d+):(?P<verse>\d+)(?: (?P<text>.*))?$")
# A trailing run of capitalized words after the sentence ends, e.g. "... forsake me. BETH".
TRAILING_HEADING = re.compile(r"(?<=[.!?”’])(?: [^\W\d_a-z]+)+$")
USFM_CODE = {book.source_code: book.code for book in BOOKS}

SCHEMA = """
CREATE TABLE books (
  code     TEXT PRIMARY KEY,
  position INTEGER NOT NULL UNIQUE,
  name_en  TEXT NOT NULL,
  name_pt  TEXT NOT NULL,
  name_es  TEXT NOT NULL
);
CREATE TABLE translations (
  code          TEXT PRIMARY KEY,
  language      TEXT NOT NULL UNIQUE,
  name          TEXT NOT NULL,
  license       TEXT NOT NULL,
  source_url    TEXT NOT NULL,
  source_sha256 TEXT NOT NULL,
  ingested_at   TEXT NOT NULL
);
-- `id` (e.g. JHN.3.16) names the same verse in every translation.
CREATE TABLE verses (
  row_id      INTEGER PRIMARY KEY,
  id          TEXT NOT NULL,
  translation TEXT NOT NULL REFERENCES translations(code),
  book        TEXT NOT NULL REFERENCES books(code),
  chapter     INTEGER NOT NULL,
  verse       INTEGER NOT NULL,
  text        TEXT NOT NULL CHECK (length(text) > 0),
  UNIQUE (id, translation)
);
"""


class IngestError(Exception):
    """The source data is missing or not what we expect."""


class Source(NamedTuple):
    code: str
    language: str
    name: str
    ebible_id: str
    license: str

    @property
    def url(self) -> str:
        return f"https://ebible.org/Scriptures/{self.ebible_id}_vpl.zip"


class Verse(NamedTuple):
    id: str
    book: str
    chapter: int
    verse: int
    text: str


SOURCES = (
    Source("web", "en", "World English Bible", "engwebp", "Public Domain"),
    Source("pbm", "pt", "Bíblia Portuguesa Mundial", "porbrbsl", "Public Domain"),
    Source("sbl", "es", "Santa Biblia libre para el mundo", "spablm", "Public Domain"),
)


def download(source: Source, force: bool) -> bytes:
    cached = RAW_DIR / f"{source.ebible_id}_vpl.zip"
    if cached.exists() and not force:
        return cached.read_bytes()

    request = urllib.request.Request(source.url, headers={"User-Agent": "bible-ingest/1.0"})
    try:
        with urllib.request.urlopen(request, timeout=DOWNLOAD_TIMEOUT_SECONDS) as response:
            data = response.read(MAX_DOWNLOAD_BYTES + 1)
    except (urllib.error.URLError, TimeoutError) as error:
        raise IngestError(f"could not download {source.url}: {error}") from error
    if len(data) > MAX_DOWNLOAD_BYTES:
        raise IngestError(f"{source.url} is larger than expected")

    # Check it opens before caching, so a bad download is not reused next time.
    read_vpl_from_zip(data, source.ebible_id)
    RAW_DIR.mkdir(parents=True, exist_ok=True)
    partial = cached.with_suffix(".part")
    partial.write_bytes(data)
    os.replace(partial, cached)
    return data


def read_vpl_from_zip(data: bytes, ebible_id: str) -> str:
    member = f"{ebible_id}_vpl.txt"
    try:
        with zipfile.ZipFile(io.BytesIO(data)) as archive:
            return archive.read(member).decode("utf-8-sig")
    except (zipfile.BadZipFile, KeyError, UnicodeDecodeError) as error:
        raise IngestError(f"{ebible_id}: archive has no readable {member}") from error


def normalize(text: str) -> str:
    """Unify Unicode form and whitespace only; the translators' words stay as published."""
    return " ".join(unicodedata.normalize("NFC", text).split())


def drop_psalm_119_heading(verse_id: str, text: str) -> str:
    """Psalm 119 has a Hebrew letter above every 8 verses. The export glues each one to the
    verse before it (the first one, to verse 1), but they are headings, not scripture."""
    if verse_id == "PSA.119.1":
        first, _, rest = text.partition(" ")
        return rest if first.isupper() else text
    if verse_id.startswith("PSA.119.") and int(verse_id.rsplit(".", 1)[1]) % 8 == 0:
        match = TRAILING_HEADING.search(text)
        if match and match[0].isupper():
            return text[: match.start()]
    return text


def parse_vpl(content: str) -> list[Verse]:
    """Parse eBible's "verse per line" format: `JOH 3:16 For God so loved...`."""
    verses: dict[str, Verse] = {}
    for number, raw in enumerate(content.removeprefix("\ufeff").split("\n"), start=1):
        line = raw.strip()
        if not line:
            continue
        match = LINE.match(line)
        if match is None:
            raise IngestError(f"line {number} is not a verse: {line[:60]!r}")

        book = USFM_CODE.get(match["book"])
        text = normalize(match["text"] or "")
        if book is None or not text:
            continue  # deuterocanonical book, or a verse this translation omits

        chapter, verse = int(match["chapter"]), int(match["verse"])
        verse_id = f"{book}.{chapter}.{verse}"
        if verse_id in verses:
            raise IngestError(f"{verse_id} appears twice")
        verses[verse_id] = Verse(
            verse_id, book, chapter, verse, drop_psalm_119_heading(verse_id, text)
        )
    return list(verses.values())


def check_alignment(by_translation: dict[str, list[Verse]]) -> None:
    """One ID must mean the same verse in every language, so the reference sets must match."""
    ids = {code: {verse.id for verse in verses} for code, verses in by_translation.items()}
    mismatched = set.union(*ids.values()) - set.intersection(*ids.values())
    if mismatched:
        raise IngestError(f"translations disagree on references: {sorted(mismatched)[:5]}")


def is_current(path: Path, hashes: dict[str, str]) -> bool:
    """Whether the database already holds these source files, parsed by this version."""
    if not path.exists():
        return False
    with closing(sqlite3.connect(path)) as connection:
        try:
            [version] = connection.execute("PRAGMA user_version").fetchone()
            stored = connection.execute("SELECT code, source_sha256 FROM translations").fetchall()
        except sqlite3.DatabaseError:
            return False
    return version == FORMAT_VERSION and dict(stored) == hashes


def build_database(path: Path, loaded: list[tuple[Source, str, list[Verse]]]) -> None:
    """Build in a temporary file and swap it in, so a failure never leaves half a database."""
    path.parent.mkdir(parents=True, exist_ok=True)
    temporary = path.with_suffix(".tmp")
    temporary.unlink(missing_ok=True)
    now = datetime.now(timezone.utc).isoformat(timespec="seconds")

    try:
        with closing(sqlite3.connect(temporary)) as connection, connection:
            connection.executescript(SCHEMA)
            connection.execute(f"PRAGMA user_version = {FORMAT_VERSION}")
            connection.executemany(
                "INSERT INTO books VALUES (?, ?, ?, ?, ?)",
                [(b.code, i, b.name_en, b.name_pt, b.name_es) for i, b in enumerate(BOOKS, start=1)],
            )
            for source, sha256, verses in loaded:
                connection.execute(
                    "INSERT INTO translations VALUES (?, ?, ?, ?, ?, ?, ?)",
                    (source.code, source.language, source.name, source.license, source.url, sha256, now),
                )
                connection.executemany(
                    "INSERT INTO verses (id, translation, book, chapter, verse, text)"
                    " VALUES (?, ?, ?, ?, ?, ?)",
                    [(v.id, source.code, v.book, v.chapter, v.verse, v.text) for v in verses],
                )
        os.replace(temporary, path)
    finally:
        temporary.unlink(missing_ok=True)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--force", action="store_true", help="download again and rebuild")
    force = parser.parse_args().force

    try:
        with ThreadPoolExecutor() as pool:
            archives = list(pool.map(lambda source: download(source, force), SOURCES))
        hashes = {s.code: hashlib.sha256(data).hexdigest() for s, data in zip(SOURCES, archives)}
        # Rebuilding drops the embeddings stored in the same file, so only do it when needed.
        if not force and is_current(DB_PATH, hashes):
            print("Bible text is already up to date.")
            return 0

        loaded = [
            (source, hashes[source.code], parse_vpl(read_vpl_from_zip(data, source.ebible_id)))
            for source, data in zip(SOURCES, archives)
        ]
        check_alignment({source.code: verses for source, _, verses in loaded})
        for source, _, verses in loaded:
            if len(verses) != EXPECTED_VERSES:
                raise IngestError(f"{source.name}: {len(verses)} verses, expected {EXPECTED_VERSES}")
        build_database(DB_PATH, loaded)
    except (IngestError, OSError, sqlite3.Error) as error:
        print(f"Ingestion failed: {error}", file=sys.stderr)
        print("To discard cached files and start over: npm run ingest -- --force", file=sys.stderr)
        return 1

    for source, _, verses in loaded:
        print(f"{source.name} ({source.language}): {len(verses)} verses")
    print(f"Saved to {DB_PATH.relative_to(ROOT)}. Next: npm run embed")
    return 0


if __name__ == "__main__":
    sys.exit(main())
