# Architecture

> Last updated: 2026-12-03

OpenDialogSpec is two products in one repository, following
[OpenQuestSpec](https://github.com/msmith-game-dev/OpenQuestSpec)'s architecture rule for rule (ADR-0001):

1. **The specification** — a versioned, language-agnostic format for game dialogue. Its normative
   artifacts are a JSON Schema and an exports declaration anyone can use without running our code.
2. **The toolchain** — a pure validator, a CLI and a template-based code generator (Unity first).

The specification must be able to outlive any implementation of the toolchain.

## Build status

| Package | Status | What is there |
|---|---|---|
| `packages/schema` | **Shipped** 2026-12-03 | `opendialog-0.1-draft.schema.json`, `opendialog-0.1-draft.exports.json`, `SPECIFICATION.md`, 42-case corpus |
| `packages/core` | **Shipped** 2026-12-03 | Parse, validate a catalogue (SEM-1 to SEM-8, open/closed runs), normalize. Pure |
| `packages/generators` | **Shipped** 2026-12-03 | Unity target: `DialogCatalog`, typed ids, `DialogRunner` over `IDialogWorld` / `IDialogEffects`. Goldens, opt-in dotnet harness |
| `packages/cli` | **Shipped** 2026-12-03 | `opendialog validate` (text/json, `--closed`), `opendialog generate unity` |

## Place in the OpenGameSpec family

This repository is authoritative for every rule about dialogue documents. The umbrella
(`../OpenGameSpec`) describes it in `docs/opendialog/README.md` and lists it in `docs/specs.json`
— **a release here is not finished until both are updated in one commit there**, kinds included.

References to other specifications' entities follow OpenGameSpec
[ADR-0004](https://github.com/msmith-game-dev/OpenGameSpec/blob/main/docs/adr/0004-cross-specification-references.md),
adopted by deferral (ADR-0002). This specification defines the kinds `speaker`, `dialog` and
`dialog-node`; the exports declaration says where they live.

## Folder structure

```
packages/
  schema/       Normative schema + exports declaration + SPECIFICATION.md + corpus/.
                ZERO dependencies, no TypeScript.
  core/         Parse -> schema -> semantic (catalogue) -> normalize. PURE.
  generators/   DialogDocument -> engine code. templates/unity/*.hbs + src/unity/ (view model,
                naming, literals). golden/ holds committed output; test/dotnet/ the C# harness.
  cli/          argv, files, terminal output, exit codes. The only package touching fs/process.
scripts/        Corpus under Ajv, schema meta-check, core purity, legal files. No validation logic.
examples/       arcanus-legends.json (every Arcanus Legends dialog) + generated/unity/ goldens.
docs/adr/       Seven accepted records. docs/prior-art-survey.md: Yarn Spinner, Ink, Twine.
```

Dependency direction: `cli → generators → core → schema`. No package imports to its left.

## Layer rules

Identical to OpenQuestSpec's (ADR-0001), restated briefly:

- **schema**: JSON and Markdown only; usable alone. A rule JSON Schema cannot express is a semantic
  rule in `core`, documented in `SPECIFICATION.md`'s boundary section.
- **core**: no `fs`, `process`, `console`, network; invalid input yields diagnostics, never
  exceptions (`pnpm run purity` enforces imports). **Every traversal uses an explicit stack** —
  conditions nest and nodes chain; Ajv's own recursion is caught and reported as `ODS0007`.
- **generators**: return files, write none; never branch on `x-` content. **Templates render, they do
  not decide**: conditions and effects reach templates as finished C# expressions built in
  `view-model.ts`.
- **cli**: a shell over `core` and `generators`; nothing worth testing without a process lives here.

## Validation

Three layers (OpenGameSpec ADR-0004 §5): **schema** (Ajv against the published schema), **semantic**
(SEM-1 to SEM-8, in `core/src/semantic.ts`), and **cross-document** — validation is over a
**catalogue**, the files given together. Ids are unique per kind across it; references to this
specification's kinds resolve across it; references to other specifications' kinds are counted as
**unchecked** and become errors only in a closed run (`--closed`).

Diagnostic codes `ODS0001`–`ODS0016` are permanent, catalogued in `core/src/diagnostic.ts`, class in
`layer`. Exit codes: 0 valid, 1 invalid document, 2 usage, 70 internal.

## Determinism

Identical input gives byte-identical output: no timestamps, no paths; keyed maps sorted by id
(codepoint order) in `core`; arrays whose order means something (lines, choices, cases, effects) keep
it; `x-` and `signal.params` emitted as canonical JSON; `\n` line endings; files sorted by path.
Tested in `golden.test.ts` (two runs, a fresh process, every key reversed).

## Emitted code (Unity)

Self-contained (ADR-0007): only the C# base library, C# 9, no `UnityEngine`. The runner implements the
normative execution model in `SPECIFICATION.md`, reads the game through `IDialogWorld`, changes it
through `IDialogEffects`, holds no saved state, never reads a clock, takes randomness from the host,
and allocates nothing per step. A loop guard ends a dialog that moves more times than it has nodes
without waiting. Conventions: `packages/generators/README.md`.

## Testing

| What | Where |
|---|---|
| Corpus under a third-party validator | `pnpm run corpus` (Ajv), CI also `check-jsonschema` |
| Corpus through core, right rule per case | `core/src/conformance.test.ts` |
| Core's own guarantees on hostile input | `core/src/contract.test.ts` |
| Catalogues, closed runs, rule details | `core/src/semantic.test.ts` |
| Goldens, determinism, emitted-file rules | `generators/src/unity/golden.test.ts` — `OPENDIALOG_UPDATE_GOLDEN=1` rewrites |
| Emitted C# compiles and behaves | `OPENDIALOG_DOTNET=<dotnet> pnpm test` — C# 9, warnings as errors, runs `test/dotnet/Harness.cs` |
| CLI contract | `cli/src/*.test.ts` |

`pnpm run check` runs everything CI runs. The dotnet harness is opt-in and not in CI; compiling inside
Arcanus Legends' own Unity compilation is recorded per milestone in `MILESTONES.md`.

## Decision records

| ADR | Status | Decision |
|---|---|---|
| [0001](docs/adr/0001-adopt-openquestspec-conventions.md) | Accepted | Adopt OpenQuestSpec's conventions one by one; prefix `ODS`; no `params` bag |
| [0002](docs/adr/0002-adopt-family-references.md) | Accepted | Cross-spec references: defer to OpenGameSpec ADR-0004; kinds `speaker`, `dialog`, `dialog-node` |
| [0003](docs/adr/0003-declarative-conditions-and-effects.md) | Accepted | Declarative conditions and effects, no expression language |
| [0004](docs/adr/0004-presentation-emotion-only.md) | Accepted | Emotion is core; portraits, camera, timing, voice are `x-` |
| [0005](docs/adr/0005-localization-inline-text-stable-keys.md) | Accepted | Inline source text, `info.language`, stable keys |
| [0006](docs/adr/0006-document-shape-and-execution.md) | Accepted | Speakers + dialogs as node graphs; normative execution model |
| [0007](docs/adr/0007-generated-runner-holds-no-saved-state.md) | Accepted | Runner over two interfaces, no saved state |

A changed decision is a new record that supersedes the old one, then an update here.
