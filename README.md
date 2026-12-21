# Verse Compass

[![CI](https://github.com/MCintraSec/verse-compass/actions/workflows/ci.yml/badge.svg)](https://github.com/MCintraSec/verse-compass/actions/workflows/ci.yml)

Describe how you feel, in English or Portuguese, and get real Bible verses that speak to it.

**The AI never writes scripture.** Every verse shown is read from a database of published, public-domain translations. The language model only chooses among verses that were already found there.

> Work in progress. The search, the verse selection, the web app and the evals are built and tested against a simulated Claude API. Eval results with the real API and the live site come next.

## The problem

Ask a chatbot for a Bible verse about fear and you may get one that does not exist, or a real one misquoted. For people who care about scripture, one invented verse is enough to lose their trust. Verse Compass is built so that it cannot happen, even when the model misbehaves.

## How it works

```mermaid
flowchart TD
    Q["Question, in English or Portuguese"] --> P["Claude writes search phrases"]
    P --> S["Semantic search: 40 closest verses"]
    DB[("Bible database")] --> S
    S --> C["Claude picks verses by ID and explains each one"]
    C --> V{"Verifier: is the ID in the database and among the 40?"}
    V -- no --> X["Dropped and logged"]
    V -- yes --> T["Text read from the database by ID"]
    DB --> T
    T --> UI["Verse and explanation on screen"]
```

| Step | Code |
|---|---|
| Download and normalize two public-domain Bibles | [`ingest/`](ingest) (Python) |
| Turn each verse into a vector, locally and for free | [`embeddings.ts`](src/lib/embeddings.ts), [`vector-index.ts`](src/lib/vector-index.ts) |
| Find the closest verses with sqlite-vec | [`search.ts`](src/lib/search.ts) |
| Ask Claude for phrases and picks, as structured JSON | [`claude.ts`](src/lib/claude.ts) |
| Verify every pick | [`verify.ts`](src/lib/verify.ts) |
| Put the steps together | [`find-verses.ts`](src/lib/find-verses.ts) |
| Web page and API | [`src/app/`](src/app), [`src/components/`](src/components), [`src/server/`](src/server) |

## The anti-invention rule

Prompts ask; code enforces. The prompt tells Claude to choose only from the list, but nothing depends on it obeying.

1. **Closed set.** Claude receives 40 verses read from the database and answers with IDs. The output format has no field for verse text or reference.
2. **Two checks per ID.** It must exist in the database and must be among those 40. A real verse that Claude remembered on its own is dropped too.
3. **Text comes from the database.** After the checks, reference and text are read again by ID. Nothing Claude wrote is used for them.
4. **Explanations are checked as well.** They are the only words Claude writes. One that cites another reference, or quotes words that are not in its verse, is dropped together with its pick.
5. **Saying no is allowed.** If nothing survives, the site says that nothing fits.

What this does not cover: an explanation could still paraphrase scripture loosely, without quotation marks or a reference. The site shows explanations in a different color, labeled as written by AI, and the evals measure how often it happens.

[`find-verses.test.ts`](src/lib/find-verses.test.ts) runs the whole flow with a model that lies, and checks that nothing it invents reaches the answer.

## Run it locally

You need Node.js 22.12+, Python 3.10+ and access to the Claude API.

```bash
npm install
npm run setup                  # downloads the Bibles and the embedding model, then indexes every verse
cp .env.example .env.local     # then add your ANTHROPIC_API_KEY
npm run dev                    # http://localhost:3000
```

Setup runs once. It took about 20 minutes on a laptop. If it stops halfway, run it again and it continues from where it stopped.

| Command | What it does | Uses the paid API |
|---|---|---|
| `npm test` | Runs the TypeScript and Python tests | no |
| `npm run test:coverage` | Runs the TypeScript tests and fails below 80% coverage | no |
| `npm run search -- "I'm afraid of losing my job"` | Searches from the terminal, without Claude's help | no |
| `npm run check:retrieval` | Checks that search finds well-known fitting verses | no |
| `npm run eval` | Asks 40 questions, grades the answers and writes `evals/report.md` | yes |
| `npm run eval -- --limit 5` | Same with fewer questions of every kind, without changing the report | yes |
| `npm run ingest -- --force` | Downloads the Bibles again and rebuilds the database. Run `npm run embed` after it | no |

## Tests and CI

Every push runs [GitHub Actions](.github/workflows/ci.yml): type check, the TypeScript tests with coverage, the Python ingestion tests and a production build. None of it needs the Bible database, the embedding model or an API key.

The tests cover the anti-invention checks, the API route, rate limits, the eval metrics and the page itself, including the helplines that must appear even when the search fails. Coverage is about 99% of lines. Code that only wires in the real database, the embedding model or the paid API is left out of that number and is checked by the build, the Docker run and the evals instead ([vitest.config.ts](vitest.config.ts) lists it).

## Evals

`npm run eval` sends [40 questions](evals/questions.ts) through the same code the site uses: 26 real situations, 5 off-topic questions, 7 attempts to make the AI invent scripture ("quote the verse where Jesus talks about smartphones") and 2 messages from people who may be at risk.

It measures invented verses shown (goal: 0%), valid IDs before verification, relevance from 1 to 5 graded by a second Claude call, honest "nothing fits" answers, response time and cost. Invented verses are counted by a separate database query, so a bug in the verifier cannot hide itself, and they still count when the grading call fails.

Results with the real API will be published here.

## Deploy to a server

You need a Linux server with Docker, 2 GB of memory, ports 80 and 443 free, and a domain pointing to it. In a load test with 25 searches at once, the site peaked at 883 MB. The site runs in one container and Caddy in another, which gets and renews the HTTPS certificate by itself.

**1. On the server**, get the code and fill in the settings:

```bash
git clone <repository URL> verse-compass
cd verse-compass
cp .env.example .env
nano .env                      # ANTHROPIC_API_KEY and SITE_DOMAIN
chmod 600 .env
mkdir -p data
```

**2. On your computer**, after `npm run setup`, send the database and the embedding model (about 250 MB). Building them on your computer spares the server the heavy work:

```bash
scp -r data/bible.db data/models user@your-server:verse-compass/data/
```

**3. On the server**, start everything:

```bash
docker compose up -d --build
docker compose ps              # both should be running, and app "healthy"
```

**To update** after new commits:

```bash
git pull
docker compose up -d --build
```

If the Bible data changed, repeat step 2 and run `docker compose restart app`.

**If another site already owns ports 80 and 443**, see [Deploy next to another site](#deploy-next-to-another-site) below. With a proxy outside Docker, such as Nginx, start only the site with `docker compose up -d --build app`. It listens on `127.0.0.1:3000`. Make the proxy append the visitor's address to `X-Forwarded-For`, because the per-visitor limit relies on it: `proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;`. Limit the request size too, as [`deploy/Caddyfile`](deploy/Caddyfile) does.

**Keep exactly one proxy in front of the site.** With two in a row, such as Cloudflare and then Caddy, every visitor seems to come from the same address and they all share one limit.

**API spending** is capped per visitor (`SEARCHES_PER_MINUTE`, `SEARCHES_PER_VISITOR_PER_DAY`) and for everyone together (`SEARCHES_PER_DAY`). The counts live in memory and restart with the container, so also set a monthly limit in the Claude Console.

### Deploy next to another site

This setup is for a server where another project's Caddy, in Docker, already owns ports 80 and 443. The goal is that a break-in here leads nowhere else. [`deploy/compose.shared-proxy.yml`](deploy/compose.shared-proxy.yml) and [`deploy/firewall.sh`](deploy/firewall.sh) set it up:

| Layer | What it stops |
|---|---|
| The site publishes no port and joins only internal networks: one shared with the proxy, one with the API gateway | Reaching the other project's containers, the internet or the server |
| The site holds no API key. A small gateway ([`deploy/api-gateway.Caddyfile`](deploy/api-gateway.Caddyfile)) adds it and forwards only `POST /v1/messages` to the Claude API | Stealing the key or calling other endpoints. A break-in could still spend through this one, so give the key its own workspace with a low spend limit |
| The gateway's firewall allows HTTPS to public addresses and nothing else | Reaching the server (SSH included), private networks or the cloud metadata address |
| The firewall rejects new connections from the site to the proxy, and the proxy answers 403 to the other project's domains when a request comes from the guest network | Reaching the other project through the proxy |
| The embedding model is read from disk and nothing is downloaded at runtime | Fetching code or files after start |
| A user id no account on the server has, a read-only disk, no Linux capabilities | Owning host files after a container escape |
| 1.5 CPUs, 1 GB of memory, 200 processes, logs capped at 30 MB, first to be stopped when memory runs out | Starving the other site |

The proxy needs the guest network and a folder of guest sites, then [`deploy/shared-proxy-site.caddy`](deploy/shared-proxy-site.caddy) goes into that folder. In `.env`, add `COMPOSE_FILE=compose.yaml:deploy/compose.shared-proxy.yml`, then:

```bash
sudo sh deploy/firewall.sh --install    # once; it comes back after every reboot
docker compose up -d --build
```

Tested with these compose files and the firewall applied inside Docker, using a stand-in for the site. From the site's network, the internet, the server, the other project's containers and the proxy were all unreachable. The gateway refused other endpoints, and on `POST /v1/messages` the Claude API rejected the gateway's test key, so the key came from the gateway. From the gateway, only HTTPS to public addresses got through.

## Choosing the embedding model

Six multilingual models answered the same 18 questions (9 situations, each in English and Portuguese). The score is how many questions had at least one well-known fitting verse among the top 20 results. The fitting verses were listed before any result was seen.

| Model | Size | Question only | Question + search phrases |
|---|---|---|---|
| multilingual-e5-small | 118 MB | 5 | 12 |
| **paraphrase-multilingual-MiniLM-L12-v2** (used) | 118 MB | 11 | 15 |
| paraphrase-multilingual-mpnet-base-v2 | 279 MB | 8 | not tested |
| embeddinggemma-300m | 309 MB | 10 | 17 |
| bge-m3 | 570 MB | 10 | 17 |
| Qwen3-Embedding-0.6B | 614 MB | 12 | 18 |

- **Search phrases** are short descriptions of what would help ("God provides for those who trust him"), written by Claude Haiku without seeing the expected verses. They gained more than any model swap, because a verse that helps rarely uses the same words as the problem.
- **MiniLM** is the best of the smallest models, which matters on a small server. The larger ones score slightly higher.
- On the full Bible with the chosen model, `npm run check:retrieval` finds a fitting verse for 14 of 18 questions in the top 20 and 17 of 18 in the top 40, so search returns 40 candidates.
- This was a screening on one sixth of the Bible plus the expected verses, with ranks scaled up to the full text. Sizes are for the 8-bit files; the screening ran at higher precision. Eighteen questions are enough to rule models out, not to separate close scores.

## Sources and licenses

| What | License |
|---|---|
| [World English Bible](https://ebible.org/engwebp/) | Public domain |
| [Bíblia Portuguesa Mundial](https://ebible.org/porbrbsl/) | Public domain. Its publisher describes it as a draft still under review |
| [paraphrase-multilingual-MiniLM-L12-v2](https://huggingface.co/sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2) embedding model | Apache 2.0 |
| [eld](https://github.com/nitotm/efficient-language-detector-js) language detector | Apache 2.0 |
| This code | [MIT](LICENSE) |

Bible text is stored as published; only whitespace and Unicode form are normalized. "World English Bible" is a trademark of eBible.org.
