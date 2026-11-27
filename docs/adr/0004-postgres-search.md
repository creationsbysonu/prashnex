# ADR 0004 — PostgreSQL full-text search first, pluggable search later

- Status: Accepted
- Date: 2026-11-13

## Context

Learners need to search exam names, topics, questions and help content. The initial corpus is small
(tens of thousands of questions) and the budget does not justify a dedicated search cluster. Search
quality in Nepali and English matters, including partial matching for spelling variants.

## Decision

Use PostgreSQL:

- `tsvector` generated columns with GIN indexes for English stems/explanations.
- `pg_trgm` similarity for fuzzy matching, duplicate hints and admin search.
- A `SearchPort` interface in the API so a Meilisearch/OpenSearch adapter can replace the
  implementation without changing controllers or clients.

Questions are indexed by language; Nepali content uses the `simple` configuration until a Nepali
stemmer is evaluated. Search results never expose answers for in-progress attempts.

## Consequences

- No extra service, cost or operational surface in v1.
- Relevance tuning is limited compared with dedicated engines; acceptable at this scale.
- Adding a search service later requires a backfill/indexing job and a feature-flagged cutover.
- Search indexes must be excluded from public caches where they could reveal unpublished content.
