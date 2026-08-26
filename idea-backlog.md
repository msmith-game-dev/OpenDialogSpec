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

- Graph viewer for a dialogue tree — the Swagger UI analogue
- Dead-branch detection: nodes unreachable under any condition
- Importer from Yarn Spinner and from Ink
- Browser playground for editing and validating with nothing installed

## Promoted

<!-- Move here when an idea becomes a milestone. Record the date. -->

_None yet._

## Dropped

<!-- Move here rather than deleting. Record the date and the reason. -->

_None yet._
