# Research agents

This file governs future work in `research/`. Read it before INGEST, QUERY, LINT, or autoresearch. Read `wiki/index.md` first on every INGEST, QUERY, and LINT.

## Ownership

- `raw/` is human-owned, read-only, and immutable. Agents do not add, edit, or delete sources there. If a source is missing, say so and cite a clearly labeled remote primary link. Do not treat a remote link as a local raw file.
- `wiki/` is agent read-write. Synthesize in place. Keep the catalog and the chronological log current.
- `program.md` is human-owned and read-only. Leave it DRAFT/BLOCKED until a person approves the objective, metric, dataset, harness, time budget, and memory budget.
- `lab/prepare.py` is the human-owned, read-only, immutable evaluation harness.
- `lab/train.py` is the only mutable experiment script.
- `lab/results.tsv` is append-only and untracked. Five columns, in order: `commit`, `metric`, `memory_gb`, `status`, `description`.
- `research-brief.md`, `findings.tsv`, and `findings-log.md` are legacy provenance. Do not edit them.

## Evidence gate

Use `[[page-slug]]` links. Empirical claims need the exact primary section, page, or line locator.

Trace a citation to the original artifact. A number known only from a later citation is not kept.

- KEEP only claims backed directly by Tier-1 evidence: the author's text, an official survey table or methods note, or the results section of the paper that computed the estimate.
- CONTESTED records both primary positions and the methodological or temporal split. Do not collapse them into one side.
- DROP excludes unsupported summaries, marketing, and broken citation chains from synthesis.
- SUPERSEDED preserves the old claim and links the replacement.
- Legacy rows migrated from `findings.tsv` stay LEGACY-UNVERIFIED until the original raw file or primary URL is independently reopened. Do not promote them to KEEP just because the old ledger said kept.

## INGEST

1. Read `wiki/index.md`.
2. Map what the wiki already covers.
3. Read the full text, starting from primary sources and moving outward. Abstracts and search snippets do not count.
4. Draft atomic claims and apply the gate.
5. Run one adversarial check on the strongest KEEP.
6. Write or update the source page with citation metadata, the core thesis, and these headings in order: Verified Facts & Numbers, Contested Claims, Disproven Ideas / Dead Ends, Next Open Hypothesis.
7. Update concepts, entities, and syntheses.
8. Update `wiki/index.md`. Sections are Sources, Concepts, Entities, Syntheses. Within each section, entries are alphabetical: `- [[page-slug]] — scope`.
9. Append one line to `wiki/log.md`.

## QUERY

Read the index, then the pages and raw files you need. Answer with wikilinks and exact locators. Save a nontrivial synthesis, register it in the index, and append a log line.

## LINT

Repair unindexed files, broken `[[links]]`, orphans, unresolved contradictions, and stale superseded claims. A fresh independent audit selects five KEEP claims at random across sources and syntheses, checks each against the original raw file or primary URL verbatim and in context, and names any missing major authority. The first line of that audit is `No blocking findings` only if all five pass. Downgrade real failures. If the original cannot be opened, mark the claim UNVERIFIED. Do not call it false. A migration session must not claim to be an independent fresh audit of itself. Append a log line.

## Autoresearch

Read `program.md`, `lab/prepare.py`, `lab/train.py`, the tail of `lab/results.tsv`, and the wiki. Test one hypothesis. Edit only `lab/train.py`. Commit only `lab/train.py` before the run. Do not use `git commit -am`; that scoops wiki edits. Measure the real harness metric, memory, and status. Append every execution, whether kept, discarded, or crashed. Keep an improved metric. An equal metric with less code may be kept. On failure, restore only the experiment target on an isolated branch or worktree. Do not use a destructive reset or rewrite shared history unless a person has approved that exact step. Feed a notable result into a synthesis page and an INGEST log line.

If `program.md` is DRAFT or BLOCKED, or if `prepare.py` or `train.py` is UNCONFIGURED, do not run an experiment and do not invent a benchmark.

## Log line

`YYYY-MM-DD HH:MM | [INGEST|QUERY|LINT] | target-or-slug | summary (Central)`

The clock is US Central. One line per event.
