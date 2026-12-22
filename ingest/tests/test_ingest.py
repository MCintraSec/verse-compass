import io
import sqlite3
import tempfile
import unittest
import zipfile
from pathlib import Path

from books import BOOKS
from ingest import (
    IngestError,
    Source,
    build_database,
    check_alignment,
    is_current,
    parse_vpl,
    read_vpl_from_zip,
)

EN = Source("web", "en", "World English Bible", "engwebp", "Public Domain")
PT = Source("pbm", "pt", "Bíblia Portuguesa Mundial", "porbrbsl", "Public Domain")


class ParseVpl(unittest.TestCase):
    def test_splits_reference_and_text_and_uses_usfm_codes(self):
        [verse] = parse_vpl("JOH 11:35 Jesus wept.\n")
        self.assertEqual(verse.id, "JHN.11.35")
        self.assertEqual((verse.book, verse.chapter, verse.verse), ("JHN", 11, 35))
        self.assertEqual(verse.text, "Jesus wept.")

    def test_normalizes_whitespace_without_touching_words(self):
        [verse] = parse_vpl("\ufeffGEN 1:3 God\u00a0said,  “Let there be light” \n")
        self.assertEqual(verse.text, "God said, “Let there be light”")

    def test_skips_books_outside_the_66(self):
        self.assertEqual(parse_vpl("TOB 1:1 Livro das palavras.\n"), [])

    def test_skips_verses_the_translation_leaves_blank(self):
        self.assertEqual(parse_vpl("ACT 8:37 \nACT 8:37\n"), [])

    def test_removes_the_hebrew_letter_headings_of_psalm_119(self):
        verses = parse_vpl(
            "PSA 119:1 ALEPH Blessed are those.\n"
            "PSA 119:8 Don’t utterly forsake me. BETH\n"
            "PSA 119:75 LORD, I know that your judgments are righteous.\n"
            "PSA 119:120 Tenho temor dos teus juízos. AIM\n"
            "PSA 119:160 Your ordinances endure forever. SIN AND SHIN\n"
        )
        self.assertEqual(
            [verse.text for verse in verses],
            [
                "Blessed are those.",
                "Don’t utterly forsake me.",
                "LORD, I know that your judgments are righteous.",
                "Tenho temor dos teus juízos.",
                "Your ordinances endure forever.",
            ],
        )

    def test_keeps_capitals_everywhere_else(self):
        [verse] = parse_vpl("EXO 28:36 engrave on it, ‘HOLY TO THE LORD.’ AMEN\n")
        self.assertTrue(verse.text.endswith("AMEN"))

    def test_rejects_malformed_lines(self):
        with self.assertRaisesRegex(IngestError, "line 2"):
            parse_vpl("GEN 1:1 ok\nthis is not a verse\n")

    def test_rejects_duplicate_references(self):
        with self.assertRaisesRegex(IngestError, "GEN.1.1"):
            parse_vpl("GEN 1:1 a\nGEN 1:1 b\n")


class ReadZip(unittest.TestCase):
    def test_reads_only_the_expected_member(self):
        buffer = io.BytesIO()
        with zipfile.ZipFile(buffer, "w") as archive:
            archive.writestr("engwebp_vpl.txt", "GEN 1:1 a\n")
            archive.writestr("../evil.txt", "x")
        self.assertEqual(read_vpl_from_zip(buffer.getvalue(), "engwebp"), "GEN 1:1 a\n")

    def test_reports_a_missing_member(self):
        buffer = io.BytesIO()
        with zipfile.ZipFile(buffer, "w") as archive:
            archive.writestr("other.txt", "x")
        with self.assertRaises(IngestError):
            read_vpl_from_zip(buffer.getvalue(), "engwebp")

    def test_reports_a_download_that_is_not_a_zip(self):
        with self.assertRaises(IngestError):
            read_vpl_from_zip(b"<html>502</html>", "engwebp")


class Alignment(unittest.TestCase):
    def test_accepts_identical_references(self):
        check_alignment({"web": parse_vpl("GEN 1:1 a\n"), "pbm": parse_vpl("GEN 1:1 b\n")})

    def test_rejects_different_references(self):
        with self.assertRaisesRegex(IngestError, "GEN.1.2"):
            check_alignment(
                {"web": parse_vpl("GEN 1:1 a\nGEN 1:2 b\n"), "pbm": parse_vpl("GEN 1:1 c\n")}
            )


class BuildDatabase(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.path = Path(folder.name) / "bible.db"

    def query(self, sql):
        connection = sqlite3.connect(self.path)
        try:
            return connection.execute(sql).fetchall()
        finally:
            connection.close()

    def test_stores_text_and_provenance(self):
        build_database(
            self.path,
            [
                (EN, "hash-en", parse_vpl("JOH 11:35 Jesus wept.\n")),
                (PT, "hash-pt", parse_vpl("JOH 11:35 Jesus chorou.\n")),
            ],
        )
        self.assertEqual(
            self.query("SELECT id, translation, text FROM verses ORDER BY translation"),
            [("JHN.11.35", "pbm", "Jesus chorou."), ("JHN.11.35", "web", "Jesus wept.")],
        )
        self.assertEqual(
            self.query("SELECT license, source_sha256 FROM translations WHERE code = 'pbm'"),
            [("Public Domain", "hash-pt")],
        )
        self.assertEqual(self.query("SELECT COUNT(*) FROM books"), [(66,)])

    def test_a_failed_build_keeps_the_previous_database(self):
        good = parse_vpl("GEN 1:1 a\n")
        build_database(self.path, [(EN, "h", good)])
        with self.assertRaises(sqlite3.IntegrityError):
            build_database(self.path, [(EN, "h", good + good)])
        self.assertEqual(self.query("SELECT COUNT(*) FROM verses"), [(1,)])


    def test_knows_when_the_stored_text_is_already_current(self):
        self.assertFalse(is_current(self.path, {"web": "h"}))
        build_database(self.path, [(EN, "h", parse_vpl("GEN 1:1 a\n"))])
        self.assertTrue(is_current(self.path, {"web": "h"}))
        self.assertFalse(is_current(self.path, {"web": "new"}))

    def test_rebuilds_text_stored_by_an_older_version_of_this_script(self):
        build_database(self.path, [(EN, "h", parse_vpl("GEN 1:1 a\n"))])
        connection = sqlite3.connect(self.path)
        connection.execute("PRAGMA user_version = 0")
        connection.close()
        self.assertFalse(is_current(self.path, {"web": "h"}))


class Books(unittest.TestCase):
    def test_has_66_unique_books(self):
        for field in ("source_code", "code", "name_en", "name_pt", "name_es"):
            self.assertEqual(len({getattr(book, field) for book in BOOKS}), 66, field)

    def test_maps_the_source_codes_that_differ_from_usfm(self):
        differing = {b.source_code: (b.code, b.name_en) for b in BOOKS if b.source_code != b.code}
        self.assertEqual(
            differing,
            {
                "SOL": ("SNG", "Song of Solomon"),
                "EZE": ("EZK", "Ezekiel"),
                "JOE": ("JOL", "Joel"),
                "NAH": ("NAM", "Nahum"),
                "MAR": ("MRK", "Mark"),
                "JOH": ("JHN", "John"),
                "PHI": ("PHP", "Philippians"),
                "JAM": ("JAS", "James"),
                "1JO": ("1JN", "1 John"),
                "2JO": ("2JN", "2 John"),
                "3JO": ("3JN", "3 John"),
            },
        )


if __name__ == "__main__":
    unittest.main()
