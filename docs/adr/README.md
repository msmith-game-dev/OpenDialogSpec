# Architecture Decision Records

Why the architecture is the way it is. Each record is immutable once accepted — a changed
decision means a new ADR that supersedes the old one, never an edit to the original.

Status: **Proposed** (awaiting `/adr-review`) · **Accepted** · **Rejected** · **Superseded** · **Deprecated**

| # | Title | Status | Date |
|---|---|---|---|
| [0001](0001-adopt-openquestspec-conventions.md) | Adopt OpenQuestSpec's format and toolchain conventions, one by one | Accepted | 2026-12-03 |
| [0002](0002-adopt-family-references.md) | Cross-specification references — defer to OpenGameSpec ADR-0004 | Accepted | 2026-12-03 |
| [0003](0003-declarative-conditions-and-effects.md) | Conditions and effects are a declarative vocabulary | Accepted | 2026-12-03 |
| [0004](0004-presentation-emotion-only.md) | Presentation — emotion is core; the rest are extensions | Accepted | 2026-12-03 |
| [0005](0005-localization-inline-text-stable-keys.md) | Localization — inline source text, stable keys | Accepted | 2026-12-03 |
| [0006](0006-document-shape-and-execution.md) | A cast and a set of dialogs; node graphs with a defined execution model | Accepted | 2026-12-03 |
| [0007](0007-generated-runner-holds-no-saved-state.md) | The generated runner uses two interfaces and holds no saved state | Accepted | 2026-12-03 |

The prior-art survey these records cite is [`docs/prior-art-survey.md`](../prior-art-survey.md).

## What belongs here

Decisions binding **this** specification. Decisions binding the whole family belong in
[OpenGameSpec](https://github.com/msmith-game-dev/OpenGameSpec/tree/main/docs/adr).

## Where things live

| File | Question it answers |
|---|---|
| `docs/adr/` | **Why** the architecture is the way it is, and what was rejected |
| `ARCHITECTURE.md` | **What** the resulting rules are, stated prescriptively |
| `MILESTONES.md` | What is being built next, and how it will be known to be done |
