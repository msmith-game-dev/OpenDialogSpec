# Milestones

## Decide what a dialogue document is — COMPLETED 2026-12-03

> Before a schema can be written, four questions need answers with reasons attached. This milestone
> produces those answers as accepted ADRs — not a schema.

### Acceptance Criteria

- [x] An accepted ADR on **cross-specification references**, or a recorded decision to defer to the
      family-level record — ADR-0002 defers to OpenGameSpec
      [ADR-0004](https://github.com/msmith-game-dev/OpenGameSpec/blob/main/docs/adr/0004-cross-specification-references.md)
      (Accepted 2026-12-03); kinds `speaker`, `dialog`, `dialog-node`
- [x] An accepted ADR on **conditions and effects** — ADR-0003, a declarative vocabulary
- [x] An accepted ADR on **presentation data** — ADR-0004, emotion core, the rest `x-`
- [x] An accepted ADR on **localization** — ADR-0005, inline text, stable keys
- [x] A written survey of Yarn Spinner, Ink, and Twine — `docs/prior-art-survey.md`
- [x] Each ADR states whether it adopts or diverges from the family conventions — ADR-0001 records
      each one; ADR-0006 (shape and execution) and ADR-0007 (runner state) added for the generator

### Tasks

- [x] Survey the prior art and write it up
- [x] Draft the ADRs as `Proposed`
- [x] Review them, and record what changed — accepted unchanged (Guild Hall question `dcd5f8f3`,
      acceptance as the fallback on the owner's standing instruction); review notes in each record
- [x] Open a milestone for the `0.1-draft` schema

---

## The 0.1-draft schema and toolchain — COMPLETED 2026-12-03

> A normative schema, prose, corpus, pure core and CLI — enough that Arcanus Legends' dialogue is
> expressible and validated. Driven by its assets (`ScriptableObjects/NPC/Dialogs/`).

### Acceptance Criteria

- [x] `opendialog-0.1-draft.schema.json` + exports declaration + `SPECIFICATION.md` (boundary section)
- [x] Conformance corpus: valid, schema-invalid and semantic-invalid cases, each rule covered — 42 cases (10 / 21 / 11); SEM-8 needs two documents and is unit-tested
- [x] `@opendialog/core`: parse with positions, schema, semantic rules, catalogue, normalize; pure
- [x] `@opendialog/cli`: `validate` (text/json, `--closed`), exit codes as OpenQuestSpec
- [x] `examples/arcanus-legends.json`: every current Arcanus dialog expressible

### Tasks

- [x] Schema, exports, prose, corpus
- [x] Core
- [x] CLI
- [x] Arcanus example

---

## Unity generator — COMPLETED 2026-12-03

> `opendialog generate unity` — self-contained C#: a `DialogCatalog`, typed ids, and a `DialogRunner`
> over `IDialogWorld` / `IDialogEffects` the game implements (ADR-0007).

### Acceptance Criteria

- [x] Generated C# compiles at C# 9 with warnings as errors (opt-in dotnet harness) and behaves
      (harness runs the execution model)
- [x] Golden files for the example and every valid corpus case; determinism tests
- [x] Compiled with Unity's own compiler invocation for `Arcanus.Gameplay`, recorded here
- [x] Version `0.1.0-draft.0`; OpenGameSpec registry `opendialog` → `draft`, kinds allocated

### Tasks

- [x] Generators package, templates, view model
- [x] `generate` command
- [x] Goldens, determinism, dotnet harness
- [x] Unity compile record
- [x] Registry + overview in OpenGameSpec

### Notes

- **Commits:** schema `1fe9869`, core `71ebf12`, generators `bedf9c4`, CLI `362f06d`; versions
  `0.1.0-draft.0` for all four packages, spec `0.1-draft`.
- **Tests:** `pnpm run check` — schema meta, corpus under Ajv (42 cases + the example), purity, legal,
  types, 385 tests. `OPENDIALOG_DOTNET` adds 2: the harness document compiles at C# 9 with warnings as
  errors and `Harness.cs` passes (catalogue, everyday pick and priority ties, every condition and
  effect, choices and fallback, both branch selections, loop guard, Stop, re-entrant `Changed`, zero
  bytes allocated over 100 conversations); every valid corpus case and the Arcanus example compile
  side by side. Five deliberate runner mutations (priority tie, `not`, choice fallback, wrapping
  window, choice effects) each fail the harness.
- **Found while building:** Ajv validates recursively, so a condition nested ~2,000 deep overflowed
  the stack and `validateValue` threw; now reported as `ODS0007` (contract test). Integers (priority,
  counts) are bounded to 32 bits in the schema so every engine can hold them.

#### Unity compile record

**2026-12-03 — Unity 7000.0.0a10, Windows 11, Arcanus Legends `master`.** The output of
`opendialog generate unity examples/arcanus-legends.json --namespace Arcanus.Dialog.Generated` (16
files), plus a probe adapter implementing `IDialogWorld` / `IDialogEffects` over Arcanus's
`TimeOfDayManager` and `QuestSystem` and turning a runner line into Arcanus's
`BasicNextPageDialogContent`, was added to the `Arcanus.Gameplay` compilation and compiled with the
editor's own compiler invocation — the Bee response file Unity generated for that assembly
(`Library/Bee/artifacts/1900b0aEDbg.dag/Arcanus.Gameplay.rsp`): same `csc.dll` (DotNetSdk 10.0.303
Roslyn), same 356 references, analyzers and source generators, `-langversion:9.0`, output redirected
to a scratch folder. **Result: exit 0, no errors, no warnings from generated or probe code** (the 144
warnings are Arcanus's own). Done outside the editor process — the editor was not driven and no play
mode ran — so this proves compilation, not runtime behaviour in Unity; the dotnet harness covers
behaviour.
