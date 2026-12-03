# ADR-0003: Conditions and effects are a declarative vocabulary, not an expression language

- **Status:** Accepted
- **Decided:** 2026-12-03
- **Date:** 2026-12-03
- **Deciders:** Project owner (@msmith-game-dev)
- **Driven by:** Arcanus Legends' dialogue: time-of-day greetings (`DialogHours`), quest-step lines in
  challenge dialogs, service buttons, and the village design's "has the Sluice Key" / "Wellspring
  done" / "complete the talk objective" (`living_village.md` §7.4)

## Context

Yarn Spinner and Ink gate lines with an expression language; Twine delegates to JavaScript
(`docs/prior-art-survey.md`). An expression language is more capable and brings a parser, operator
precedence and evaluation-order semantics every implementation must match, a type system for
variables, and a security surface (a document that computes). It also makes validation weak: a
validator cannot know whether `$gold` exists. The README calls this "the decision with an
architectural blast radius".

What Arcanus actually needs, enumerated from its assets and design:

| Need | Today in Arcanus |
|---|---|
| Hour-of-day window | `NPCGenericDialogEntry.minHour/maxHour/anytime`, `DialogHours.IsInWindow` (wraps past midnight) |
| World or player flag | none yet (village design: "Hesk rescued") |
| Quest / objective state | challenge dialogs keyed by objective (`QuillReachedGlasses`) |
| Has item | design: "has the Sluice Key" |
| Pick one eligible greeting at random | `NPCGenericDialogSequence` random among in-window entries |
| Complete an objective, start a quest | `QuestSystem.CompleteObjective` called beside the dialog |
| Open a service | `NPCUtility` flags → option buttons |
| Set a flag, give or take an item | design |

## Decision

**Conditions** are JSON objects with exactly one key from a closed vocabulary:

| Condition | Holds when |
|---|---|
| `{ "hour": { "from": h1, "to": h2 } }` | the host's hour of day `h` (0 ≤ h < 24) is in `[from, to)`; wraps past midnight when `from > to`; `from = to` is invalid (an empty window) |
| `{ "flag": { "id": …, "scope": "world" \| "player" } }` | the host reports the flag set (`scope` defaults to `world`) |
| `{ "state": { "ref": …, "is": … } }` | the host reports the referenced entity in that state (`is`: open kebab-case vocabulary; recommended values for family kinds in the prose) |
| `{ "has": { "ref": …, "count": n } }` | the host reports at least `n` (default 1) of the referenced entity |
| `{ "all": [ … ] }`, `{ "any": [ … ] }`, `{ "not": { … } }` | logical composition |

**Effects** are JSON objects with exactly one key, applied **in array order**:

| Effect | Asks the host to |
|---|---|
| `{ "start": ref }`, `{ "complete": ref }` | start / complete a quest or objective (any referenced entity) |
| `{ "open": ref }` | open a service or screen (an NPC service has no family kind yet: `x-arcanus-service:merchant`) |
| `{ "setFlag": { "id", "scope", "value" } }` | set or clear a flag (`value` defaults to `true`) |
| `{ "give": { "ref", "count" } }`, `{ "take": { "ref", "count" } }` | add / remove entities (items, currencies) |
| `{ "signal": { "type": kebab, "params": { … } } }` | anything else — Yarn's commands without a language around them; `params` unconstrained |

Effects **request**; the host decides. Generated code never mutates game state itself — it calls an
interface the game implements (ADR-0007). Evaluation is total and side-effect free: a condition never
calls an effect, and the order of condition evaluation is unobservable.

Randomness is not a condition: `branch` with `"select": "random"` picks among eligible cases using a
number the host supplies (ADR-0006).

## Alternatives considered

- **An expression language** (`"when": "$hour >= 4 && has('sluice-key')"`). Rejected: a parser and an
  evaluator every port must match, and nothing a validator can check. Every Arcanus need above is a
  single vocabulary entry. Revisit when a real need cannot be written as a composition.
- **Fully open condition types** (`{ "type": "…", "params": {} }`, OQS-style). Rejected for
  conditions: a generator could then only pass them to the host, so every game reimplements `hour` and
  `has`. Kept for effects as `signal`, because effects are where games differ most.
- **Effects that mutate document variables** (Yarn `<<set>>`, Ink `~ x = 1`). Rejected: the dialogue
  then owns state the game must mirror and save (ADR-0007).

## Consequences

- Positive: every condition is checkable statically (shape, hour range, own-kind references) and
  evaluated identically by every implementation; generators emit a small fixed evaluator; no
  document can compute.
- Negative: anything outside the vocabulary needs a new draft or a vendor-kind `state` reference
  (`x-arcanus-rune:forge` `is: owned`) answered by the host; arithmetic ("gold ≥ price × 2") is not
  expressible; `signal` is an escape hatch whose `params` no tool can check.

## Review notes

Accepted 2026-12-03 without a line-by-line review. The seven founding records were posted to the
project owner together (Guild Hall question `dcd5f8f3`) with acceptance as the stated fallback, on the
owner's standing instruction for this milestone: approve founding decisions, ask for changes after. A
requested change is a superseding record, not an edit here.
