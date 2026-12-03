# Idea Backlog

> Raw ideas for OpenDialogSpec, one line each. Not prioritised, not committed to.
> Ideas that span the family belong in
> [OpenGameSpec](https://github.com/msmith-game-dev/OpenGameSpec/blob/main/docs/idea-backlog.md).
> Nothing is deleted — dropped ideas keep their line and gain a reason.

## Open

### Structure

- Nodes keyed by id, following OpenQuestSpec's choice over arrays
- Speakers as first-class entities rather than a string on each line
- Choices with conditions gating whether they appear at all versus appearing disabled
- Re-entrant nodes: dialogue you can return to, and what state that implies
- Fallback lines when every choice is gated off — the dead-end nobody tests
- Interrupts and barks as a separate document type, or the same one
- Whether a document is one conversation or a whole character's dialogue

### Conditions and effects

- Declarative condition vocabulary versus an expression language
- Whether effects can mutate anything, or only signal to the host game
- Deterministic evaluation order, so two engines agree on the same document
- What a validator can check about conditions without a running game

### Localization

- Externalize strings by key, or carry translations inline
- Stable line ids that survive rewrites, so translations do not silently detach
- Voice-over asset ids alongside translated text
- Plural and gender handling, or an explicit statement that it is out of scope

### Presentation

- Portraits, camera, and timing as `x-` extensions versus first-class fields
- Speaker emotion or pose as an open string, following the objective-type precedent

### Tooling

- A screenplay-style text front-end (Yarn-like) that compiles to JSON — the survey's main finding: writers do not like JSON

- Graph viewer for a dialogue tree — the Swagger UI analogue
- Dead-branch detection: nodes unreachable under any condition
- Importer from Yarn Spinner and from Ink
- Browser playground for editing and validating with nothing installed

## Promoted

<!-- Move here when an idea becomes a milestone. Record the date. -->

2026-12-03, into the founding ADRs and 0.1-draft:

- Nodes keyed by id — ADR-0006
- Speakers as first-class entities — ADR-0006 (`speakers`, kind `speaker`)
- Choices gated by conditions; fallback when every choice is gated off — ADR-0006 (choices + `next`)
- Whether a document is one conversation or a whole cast's dialogue — ADR-0006 (a whole cast)
- Declarative condition vocabulary versus an expression language — ADR-0003 (declarative)
- Whether effects can mutate anything, or only signal to the host game — ADR-0003/0007 (they request)
- Deterministic evaluation order — SPECIFICATION.md execution model
- What a validator can check about conditions without a running game — SEM-4, SEM-7
- Externalize strings by key, or carry translations inline — ADR-0005 (inline source, stable keys)
- Stable line ids that survive rewrites — ADR-0005 (explicit `id`)
- Voice-over asset ids alongside translated text — ADR-0004 (the line key is the VO id)
- Plural and gender handling — ADR-0005 (out of scope for 0.1-draft)
- Portraits, camera, and timing as `x-` extensions — ADR-0004
- Speaker emotion as an open string — ADR-0004

## Dropped

<!-- Move here rather than deleting. Record the date and the reason. -->

_None yet._
