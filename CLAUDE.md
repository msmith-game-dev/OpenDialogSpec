# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
pnpm install
pnpm run check         # everything CI runs: schema meta, corpus (Ajv), purity, legal, types, tests
pnpm test              # builds, then vitest — unit, conformance, goldens, CLI
OPENDIALOG_UPDATE_GOLDEN=1 pnpm test                 # after a deliberate template change; review the diff
OPENDIALOG_DOTNET=<path to dotnet> pnpm test         # also compile emitted C# (C# 9) and run the harness
```

Node 22+ required (local development has run on 20.12, which warns). Unity editors ship a usable SDK:
`D:/Unity/Editor/7000.0.0a10/Editor/Data/DotNetSdk/dotnet.exe`.

## What this repository is

**OpenDialogSpec** — a format for game dialogue, and the toolchain that validates and generates code
from it. Built exactly like `../OpenQuestSpec` (ADR-0001): read its `CLAUDE.md` for the reasoning
behind the shared rules. Architecture: `ARCHITECTURE.md`. Decisions: `docs/adr/`. Why the format looks
the way it does relative to Yarn Spinner, Ink and Twine: `docs/prior-art-survey.md`.

## Rules worth knowing before changing anything

1. **The schema is normative; the prose describes it.** Change `SPECIFICATION.md` in the same commit.
2. **The execution model in `SPECIFICATION.md` is normative too.** The Unity runner
   (`templates/unity/DialogRunner.cs.hbs`) implements it; the dotnet harness checks it. Change all
   three together.
3. **`core` is pure and stack-safe.** No fs/process/console; explicit stacks, never recursion over
   document structure.
4. **The corpus is published.** Adding a case is an announced change. It records `expect`, `layer`,
   `rule` — never diagnostic codes.
5. **Diagnostic codes are permanent** (`core/src/diagnostic.ts`).
6. **Templates render, they do not decide.** Conditions/effects become C# expressions in
   `view-model.ts`.
7. **References follow OpenGameSpec ADR-0004** (ADR-0002). Own kinds: `speaker`, `dialog`,
   `dialog-node`. Foreign kinds are unchecked unless `--closed`.

## Family obligations

A version change here is not finished until `../OpenGameSpec/docs/specs.json` (status, version,
kinds) and `docs/opendialog/README.md` are updated in one commit there. Commit with DCO sign-off
(`git commit -s`). Arcanus Legends consumes this via a pinned CLI (its milestone *NPCs & Dialog from
the Specs*); keep spec changes driven by real Arcanus needs and say so in commits.

## Traps

- Test files are not type-checked (excluded from `tsc`).
- A response file or template without a trailing newline concatenates with what follows.
- Golden files prove output did not change, not that it works — run the dotnet harness after touching
  a Unity template.
