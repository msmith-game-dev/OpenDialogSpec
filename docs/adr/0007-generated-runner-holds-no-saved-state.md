# ADR-0007: The generated runner talks to the game through two interfaces and holds no saved state

- **Status:** Accepted
- **Decided:** 2026-12-03
- **Date:** 2026-12-03
- **Deciders:** Project owner (@msmith-game-dev)

## Context

OpenQuestSpec's Unity output is self-contained and owns quest state with a versioned save format
(its ADR-0008). Dialogue is different: everything a condition reads — the hour, flags, quest state,
inventory — already belongs to the game, and Ink's experience is that a dialogue runtime with its own
variables drifts from the game's state and becomes a second save file. Arcanus's `DialogSystem` keeps
nothing between conversations today.

## Decision

- Generated code reads the world only through **`IDialogWorld`** (hour of day, flags, `state` of a
  referenced entity, count of a referenced entity, a random number in `[0, n)`) and changes it only
  through **`IDialogEffects`** (start, complete, open, set flag, give, take, signal). The game
  implements both; generated code holds references to neither game type nor engine API.
- The **`DialogRunner`** holds only the conversation in progress (dialog, node, line, available
  choices). It has **no save format**: a conversation is not saved, and loading a game mid-dialog
  starts no dialog. Anything a dialog must remember ("already introduced") is a flag it sets
  through effects and the game saves.
- References reach the game as **`EntityRef(kind, id)`** values (OpenGameSpec ADR-0004 §6).
- Runtime rules follow OpenQuestSpec's: no `Update`, no clock, no `UnityEngine`; state advances only
  when the host calls in; per-step calls allocate nothing; a guard stops a conversation that makes
  more automatic transitions than the dialog has nodes, rather than hanging the game.

## Alternatives considered

- **Runner-owned variables and visit counts with a save snapshot** (Ink). Rejected: a second source of
  truth beside the game's own save, for features (once-only choices) a flag already gives.
- **Emit calls into the game's own systems** (`QuestSystem.Instance.CompleteObjective`). Rejected:
  ties generated code to one game and breaks ADR-0008's self-contained rule.

## Consequences

- Positive: no save migration ever for dialogue; the generated runner is testable outside Unity with
  fake interfaces; Arcanus adapts its existing systems in two small classes.
- Negative: the game must implement every condition and effect verb (seven calls), even ones it does
  not use yet; mid-conversation saves are not possible.

## Review notes

Accepted 2026-12-03 without a line-by-line review. The seven founding records were posted to the
project owner together (Guild Hall question `dcd5f8f3`) with acceptance as the stated fallback, on the
owner's standing instruction for this milestone: approve founding decisions, ask for changes after. A
requested change is a superseding record, not an edit here.
