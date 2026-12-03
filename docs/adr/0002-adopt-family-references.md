# ADR-0002: Cross-specification references — defer to OpenGameSpec ADR-0004

- **Status:** Accepted
- **Decided:** 2026-12-03
- **Date:** 2026-12-03
- **Deciders:** Project owner (@msmith-game-dev)

## Context

This repository's first milestone required an accepted record on cross-specification references, or
"a recorded decision to defer to the family-level record when one exists". OpenGameSpec ADR-0004
(Accepted 2026-12-03) is that record: kinds allocated family-wide, bare ids in typed slots and
qualified `kind:id-path` strings in open slots, identity per kind across a catalogue, an exports
declaration per specification, three validation layers where a missing document is *unchecked*
rather than an error, and generators emitting foreign references as kind + id strings. It names
this specification explicitly: "its effects and conditions are open slots (qualified references)".

Arcanus's dialogue needs those references now: talking completes `quest-objective:tutorial-1/…`,
Hesk's dialogue starts `quest:wellspring`, a line is gated on `item:sluice-key`, a dialogue opens
an NPC service no specification owns yet.

## Decision

OpenDialogSpec **defers to OpenGameSpec ADR-0004** and writes no reference scheme of its own.

- **Kinds it defines:** `speaker`, `dialog`, `dialog-node` (id-path `dialog-id/node-id`). Allocated in
  OpenGameSpec's `docs/specs.json` when 0.1-draft is registered.
- **Typed slots hold bare ids**: a dialog's or line's `speaker`, a node's `next`, a choice's `next`, a
  branch case's `next`, a dialog's `start`. Typed slots are local — `next` names a node of the same
  dialog, so it is a plain id, not an id-path. A redundant matching qualifier on `speaker`
  (`speaker:brooke`) is accepted, as the family record recommends.
- **Open slots hold family references**: every `ref` in a condition or effect (`state`, `has`,
  `start`, `complete`, `open`, `give`, `take`) and a speaker's `character`. In an open slot:
  unqualified = opaque host data; `x-<vendor>-<kind>:` = never resolved; a qualified kind this
  specification defines = resolved in the catalogue; any other family kind (`quest`, `item`, …) =
  **unchecked**, an error only in a closed run.
- **Catalogue:** `core` validates a *set* of dialog documents together; ids are unique per kind
  across the set. `generate` takes one document in 0.1-draft.
- **Exports declaration:** `packages/schema/opendialog-0.1-draft.exports.json`, read by `core` itself.
- **Generated code** emits typed constants for its own ids and every foreign reference as
  `EntityRef(kind, id)` data.

Speakers are this specification's own kind because no NPC specification exists. A speaker may point
at the character it voices through `character` (today `x-arcanus-npc:zone1brooke`, later the NPC
specification's kind) — the family record's "vendor kind now, family kind later" migration path.

## Alternatives considered

- **Our own reference ADR.** Rejected: the family record exists and this specification is named in
  it; a second scheme is exactly the divergence it prevents.
- **No speaker kind; speakers are a reference to a future NPC kind.** Rejected for 0.1: there is no
  such kind, and a dialogue whose speakers are all unchecked vendor strings cannot validate a typo in
  a speaker. A speaker is also not an NPC — narrators, the player, a sign, a crowd speak too.

## Consequences

- Positive: every reference Arcanus's dialogue needs has a form today; the cross-reference
  milestone criterion is met by deferral rather than a duplicate record.
- Negative: quest and item references are **unchecked** by this toolchain until it reads other
  specifications' exports — only `--closed` stops a missing document passing silently; `speaker` and
  a future NPC kind overlap, and moving `character` from `x-arcanus-npc:` to a family kind is a
  content migration Arcanus pays once.

## Review notes

Accepted 2026-12-03 without a line-by-line review. The seven founding records were posted to the
project owner together (Guild Hall question `dcd5f8f3`) with acceptance as the stated fallback, on the
owner's standing instruction for this milestone: approve founding decisions, ask for changes after. A
requested change is a superseding record, not an edit here.
