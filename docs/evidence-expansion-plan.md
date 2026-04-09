# Evidence Expansion Plan

This project now includes a broader seeded evidence base for the core U.S. first-year college process, but it still does **not** contain every official rule, every state deadline, or every college-specific requirement. This document is the next-step plan for making the evidence layer truly production-ready.

## Current seeded coverage

- Common App
  - getting started
  - first-year guide
  - recommender workflow
- Federal Student Aid
  - FAFSA completion flow
  - submission summary and SAI
  - Pell Grants
  - Federal Work-Study
  - subsidized vs. unsubsidized loans
- CSS Profile
  - institutional-aid basics
  - getting started
  - fee waivers
  - parent and noncustodial workflow
- SAT Suite
  - dates and deadlines
  - fees
  - fee waivers
  - score sending
- ACT
  - dates and deadlines
  - fee waiver program
  - score release
  - score sending

## Next ingestion phases

### Phase 1: close the first-year core gaps

- Add official Common App resources for:
  - fee waivers
  - FERPA and recommendation rights
  - testing section behavior
  - activities section guidance
- Add Federal Student Aid coverage for:
  - unusual circumstances
  - homelessness determinations
  - parent selection rules
  - state of residence help
  - verification and corrections
- Add CSS Profile coverage for:
  - participating institutions
  - divorced or separated parent edge cases
  - cost FAQ

### Phase 2: high-volatility structured extractors

- Build page-specific extractors for:
  - SAT dates and fees
  - ACT dates and release dates
  - CSS fee-waiver criteria
  - FAFSA yearly workflow pages
- Store normalized facts with:
  - `factType`
  - effective date
  - award year
  - parsed numeric fields
  - page freshness SLA

### Phase 3: true live evidence store

- Replace the in-memory seed with:
  - Postgres source tables
  - snapshot storage
  - fact and chunk indexes
  - `pgvector` embeddings
- Add crawl jobs that:
  - fetch only whitelisted official URLs
  - detect changed pages by normalized hash
  - invalidate superseded facts
  - rerun targeted parser tests on changed pages

### Phase 4: higher-coverage retrieval and evaluation

- Add topic-specific retrieval filters so:
  - FAFSA questions prioritize `studentaid.gov`
  - CSS questions prioritize `cssprofile.collegeboard.org`
  - testing questions prioritize SAT/ACT official pages
- Add golden eval suites for:
  - deadlines
  - fee waivers
  - recommenders and transcripts
  - aid-offer interpretation
  - refusal behavior

### Phase 5: future expansion after v1

- State-aid programs by state
- School-specific adapters for selected colleges
- Accessibility and accommodations workflows
- Transfer and international applicant support

## Guardrails that should not change

- No non-official sources in the answer path.
- No answer without evidence IDs and citations.
- No stale volatile facts without re-verification.
- No school-specific claims until school-specific source adapters exist.
- No probabilistic admissions-chance answers.
