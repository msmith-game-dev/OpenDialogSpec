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

## The 0.1-draft schema and toolchain

> A normative schema, prose, corpus, pure core and CLI — enough that Arcanus Legends' dialogue is
> expressible and validated. Driven by its assets (`ScriptableObjects/NPC/Dialogs/`).

### Acceptance Criteria

- [ ] `opendialog-0.1-draft.schema.json` + exports declaration + `SPECIFICATION.md` (boundary section)
- [ ] Conformance corpus: valid, schema-invalid and semantic-invalid cases, each rule covered
- [ ] `@opendialog/core`: parse with positions, schema, semantic rules, catalogue, normalize; pure
- [ ] `@opendialog/cli`: `validate` (text/json, `--closed`), exit codes as OpenQuestSpec
- [ ] `examples/arcanus-legends.json`: every current Arcanus dialog expressible

### Tasks

- [ ] Schema, exports, prose, corpus
- [ ] Core
- [ ] CLI
- [ ] Arcanus example

---

## Unity generator

> `opendialog generate unity` — self-contained C#: a `DialogCatalog`, typed ids, and a `DialogRunner`
> over `IDialogWorld` / `IDialogEffects` the game implements (ADR-0007).

### Acceptance Criteria

- [ ] Generated C# compiles at C# 9 with warnings as errors (opt-in dotnet harness) and behaves
      (harness runs the execution model)
- [ ] Golden files for the example and every valid corpus case; determinism tests
- [ ] Compiled with Unity's own compiler invocation for `Arcanus.Gameplay`, recorded here
- [ ] Version `0.1.0-draft.0`; OpenGameSpec registry `opendialog` → `draft`, kinds allocated

### Tasks

- [ ] Generators package, templates, view model
- [ ] `generate` command
- [ ] Goldens, determinism, dotnet harness
- [ ] Unity compile record
- [ ] Registry + overview in OpenGameSpec
