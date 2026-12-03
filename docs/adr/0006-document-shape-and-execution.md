# ADR-0006: A document is a cast and a set of dialogs; a dialog is a graph of nodes with a defined execution model

- **Status:** Accepted
- **Decided:** 2026-12-03
- **Date:** 2026-12-03
- **Deciders:** Project owner (@msmith-game-dev)
- **Driven by:** Arcanus Legends' dialogue assets (`ScriptableObjects/NPC/Dialogs/`): per-NPC everyday
  dialogs with time-of-day greetings, scripted challenge dialogs addressed by entry id
  (`PaigeChallengeDialog` `Start`, `QuillChallengeDialog` `QuillReachedGlasses`), option dialogs with
  service buttons, cinematic dialogs started from Timeline markers

## Context

The idea backlog left open: whether a document is one conversation or a whole cast's dialogue;
speakers as entities or strings; re-entrant nodes; choices that are gated off; the fallback when
every choice is gated. A format that leaves *how a document runs* to each engine is not portable —
two engines would play the same file differently.

## Decision

**Shape.**

- A document holds **`speakers`** (keyed by id: `name`, optional `title`, optional `character`
  reference) and **`dialogs`** (keyed by id). Many dialogs per document — Arcanus has one document for
  the whole game, like its quest document.
- A dialog has a `start` node, `nodes` keyed by id, an optional default `speaker`, and two fields
  for selection: **`everyday`** (true: said when the player talks to its speaker) with
  **`priority`** and a dialog-level **`when`**. A dialog that is not everyday is **scripted**: the game
  starts it by id, optionally at a named node (a quest step, a cutscene marker).
- A node has `lines` (each: `text`, optional `speaker`, `emotion`, `when`, `id`), node `effects`, and
  at most one exit: `next` (a node), `choices` (each: `text`, `when`, `effects`, `next`, `id`), or
  `branch` (`select: first | random`, `cases` of `{ when, next }`, `otherwise`). `choices` may also
  carry a `next` as the fallback when every choice is gated off.

**Execution model (normative, in `SPECIFICATION.md`).**

1. Entering a node applies its `effects` in order, then shows its lines in order, skipping a line whose
   `when` does not hold. Each shown line waits for the player.
2. After the last line: `choices` → show the choices whose `when` holds; picking one applies its
   `effects`, then goes to its `next` or ends. If none holds: the node's `next`, else end.
   `branch` → collect cases whose `when` holds; `first` takes the first in array order, `random` asks
   the host for a number in `[0, n)`; none → `otherwise`, else end. `next` → enter it. No exit → end.
3. Picking the everyday dialog for a speaker: among dialogs with `everyday: true` and that `speaker`
   whose `when` holds, the highest `priority` wins; ties go to the lowest id (codepoint order).
4. Conditions read the host at the moment they are evaluated; nothing is cached.

Arcanus's random time-of-day greeting is a `branch` with `select: random` over cases gated by `hour`,
and `otherwise` pointing at a second `random` branch with no conditions — its "say any of them rather
than nothing" rule, written as data.

## Alternatives considered

- **One conversation per document** (Twine). Rejected: Arcanus would need forty files and a manifest,
  and cross-dialog ids would need a catalogue for every run.
- **Lines as nodes** (one line per node, Yarn's line groups as a special case). Rejected: most nodes
  are runs of lines, and a node per line triples the ids an author invents.
- **Choices remembered as once-only** (Ink `*`). Rejected: requires saved visit state (ADR-0007); a
  game wanting it gates a choice on a flag it sets in the choice's effects.
- **Leave execution to each engine.** Rejected: the format would not mean the same thing twice.

## Consequences

- Positive: every Arcanus dialog shape maps to data (everyday, scripted by entry id, option dialogs as
  choices whose effects `open` a service, cinematics as scripted dialogs); two implementations agree
  on what a document does.
- Negative: no weave/gather convenience; a long branching scene needs many named nodes; the
  everyday-selection rule (priority, then id) is a rule some games will want different.

## Review notes

Accepted 2026-12-03 without a line-by-line review. The seven founding records were posted to the
project owner together (Guild Hall question `dcd5f8f3`) with acceptance as the stated fallback, on the
owner's standing instruction for this milestone: approve founding decisions, ask for changes after. A
requested change is a superseding record, not an edit here.
