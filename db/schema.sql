create extension if not exists vector;

create table if not exists source_registry (
  id text primary key,
  family text not null,
  domain text not null,
  topic text not null,
  trust_rank integer not null,
  allowed_answer_uses jsonb not null,
  volatility text not null,
  parser_type text not null,
  crawl_cadence_hours integer not null,
  homepage_url text not null
);

create table if not exists source_pages (
  id text primary key,
  source_id text not null references source_registry(id),
  title text not null,
  canonical_url text not null,
  topic text not null,
  volatility text not null,
  parser_type text not null,
  freshness_sla_hours integer not null,
  last_verified_at timestamptz not null,
  status text not null,
  summary text not null,
  keywords jsonb not null
);

create table if not exists page_snapshots (
  id text primary key,
  page_id text not null references source_pages(id),
  fetched_at timestamptz not null,
  extraction_status text not null,
  normalized_hash text not null,
  html text not null,
  body_text text not null
);

create table if not exists verified_facts (
  id text primary key,
  page_id text not null references source_pages(id),
  snapshot_id text not null references page_snapshots(id),
  topic text not null,
  fact_type text not null,
  label text not null,
  value text not null,
  claim_text text not null,
  keywords jsonb not null,
  parser_confidence numeric(4, 3) not null,
  invalidated boolean not null default false
);

create table if not exists chunks (
  id text primary key,
  page_id text not null references source_pages(id),
  snapshot_id text not null references page_snapshots(id),
  topic text not null,
  content text not null,
  claim_text text not null,
  keywords jsonb not null,
  embedding vector(1536)
);

create table if not exists student_profiles (
  id uuid primary key,
  session_id uuid,
  graduation_year integer not null,
  state text not null,
  testing_status text not null,
  application_round_targets jsonb not null,
  intended_colleges jsonb not null,
  budget_sensitivity text,
  first_generation boolean,
  created_at timestamptz not null,
  updated_at timestamptz not null
);

create table if not exists checklists (
  id uuid primary key,
  profile_id uuid not null references student_profiles(id),
  created_at timestamptz not null,
  payload jsonb not null
);
