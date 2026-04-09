# Verified College Process Copilot

An accuracy-first Next.js demo for a college-process chatbot that only answers from approved official sources and refuses unsupported questions instead of improvising.

## What this implementation includes

- A `Next.js 16` App Router frontend with:
  - guided student profile setup
  - citation-first chat
  - verified checklist generation
  - internal admin dashboard
- Public API routes for:
  - `POST /api/chat`
  - `POST /api/profile`
  - `GET /api/profile/:id`
  - `POST /api/checklist/generate`
  - `GET /api/checklist/:id`
- An accuracy-first core that:
  - classifies scope before answering
  - retrieves only seeded official-source evidence
  - builds an `EvidencePack`
  - generates claim-linked answers
  - verifies every claim before returning it
  - refuses unsupported or weak-evidence prompts
- Worker-style modules for:
  - crawling source families
  - extracting volatile fact tables
  - verifying volatile pages
  - running a golden evaluation set
- A Postgres + `pgvector` schema draft in [db/schema.sql](/Users/dylanryan/Desktop/Portfolio Projects/codex1/db/schema.sql)

## Verified v1 scope

- U.S. first-year domestic applicants only
- Official-source families only:
  - Common App
  - Federal Student Aid
  - CSS Profile
  - SAT Suite
  - ACT
- Supported topics:
  - application basics
  - FAFSA / CSS Profile
  - SAT / ACT
  - source-backed checklist generation

The demo intentionally refuses:

- admissions odds and chancing
- school-specific requirements
- international / visa guidance
- legal or tax advice
- essay scoring or “best essay topic” prompts

## Project structure

- [src/components/home-shell.tsx](/Users/dylanryan/Desktop/Portfolio Projects/codex1/src/components/home-shell.tsx): main product UI
- [src/lib/chat-engine.ts](/Users/dylanryan/Desktop/Portfolio Projects/codex1/src/lib/chat-engine.ts): answer generation, refusal handling, claim verification
- [src/lib/retrieval.ts](/Users/dylanryan/Desktop/Portfolio Projects/codex1/src/lib/retrieval.ts): evidence-pack assembly and freshness logic
- [src/lib/data/seed.ts](/Users/dylanryan/Desktop/Portfolio Projects/codex1/src/lib/data/seed.ts): seeded official-source registry, pages, facts, chunks, citations, golden cases
- [src/lib/worker/index.ts](/Users/dylanryan/Desktop/Portfolio Projects/codex1/src/lib/worker/index.ts): worker interfaces and golden eval
- [tests/core.test.ts](/Users/dylanryan/Desktop/Portfolio Projects/codex1/tests/core.test.ts): parser, retrieval, refusal, and checklist coverage

## Getting started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Useful commands

```bash
npm run lint
npm run typecheck
npm test
npm run build
npm run eval:golden
```

## Notes on the current implementation

- The app is fully functional as a deterministic, seeded demo.
- The architecture is ready for a real database and live source ingestion, but this version intentionally uses a local in-memory store plus seeded official-source evidence so the verification behavior is inspectable and testable.
- The production implementation path is already mapped by the schema, worker interfaces, and source registry model.
