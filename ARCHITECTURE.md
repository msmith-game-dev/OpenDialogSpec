# Architecture

> Last updated: 2026-08-25
>
> **Not designed yet.** This records the shape the repository takes and the constraints already
> accepted. It does not describe code, because there is none. Re-run `/architecture` once the schema
> milestone produces decisions to reconcile against.

OpenDialogSpec is intended to be two products in one repository, following the pattern
[OpenQuestSpec](https://github.com/msmith-game-dev/OpenQuestSpec) established:

1. **The specification** — a versioned, language-agnostic format for describing game dialogue. Its
   normative artifact is a JSON Schema anyone can validate against without running our code.
2. **The toolchain** — a parser, validator, and template-based code generator. Neither exists.

The specification must be able to outlive any particular implementation of the toolchain. That is
the difference between publishing a format and publishing a tool, and it is the constraint most of
the rules below follow from.

---

## Folder structure

```
packages/
  schema/       The normative JSON Schema and specification prose.
                ZERO runtime dependencies, so third parties can validate documents in
                any language without our toolchain.
                Contains no TypeScript logic — only .json schemas, .md prose, and the
                conformance corpus.
                Currently: SPECIFICATION.md as a placeholder, and an empty corpus.

  <future>/     A pure core, then generators. Neither has a milestone yet, because
                both depend on a schema that does not exist.

docs/adr/       Why this specification is the way it is. Empty.
examples/       Complete, valid documents. Empty.
```

`tsconfig.base.json` is present and the pnpm workspace is wired, so the first package to arrive needs
no build archaeology. There is deliberately **no root `tsconfig.json` and no `typecheck` script**: a
solution file with no references is not a valid TypeScript project, and a typecheck that inspects
nothing would report green while proving nothing. Both return with the first package.

---

## Constraints already accepted

Not open questions. These come from the family or from the licence, and changing one is an ADR.

| Constraint | Consequence |
|---|---|
| Apache 2.0 | Third parties may implement this without asking. The express patent grant is the point. |
| DCO sign-off | Enforced in CI. Retrofitting provenance onto existing contributors is the expensive path. |
| The schema is normative | Prose describes the schema. Where they disagree, the prose is the bug. |
| The corpus is part of the specification | Adding a case can invalidate someone's conformance claim, so corpus changes get announced rather than slipped in. |

The remaining family conventions — JSON serialization, `N.M-draft` versioning, `x-` extensions — are
**observed, not binding**. They were decided in OpenQuestSpec's records, which bind OpenQuestSpec
alone. Adopting one here is a decision worth recording; so is diverging.

---

## Open questions

These decide the architecture, and none has an answer. Stated here so the gap is a recorded fact
rather than something rediscovered mid-implementation. `README.md` explains why each matters.

- How a line references an entity another specification owns
- Conditions and effects: expression language, or declarative vocabulary
- Whether presentation data is in scope at all
- How localization separates translatable strings from structure

The second is the one with an architectural blast radius. An expression language means a parser, an
evaluation-order specification, and a security surface, and it would make the "pure core" pattern
substantially harder than it is for quests.

---

## Testing strategy

**Nothing to test yet.** Written now so it is not decided under deadline later.

- **The corpus is the primary test artifact**, and it is a published one. Every rule the
  specification states gets at least one case, and every case records its expected outcome and its
  layer.
- **The schema/semantic boundary is tested explicitly.** Cases that pass schema validation while
  being invalid are the ones that catch an implementation claiming more conformance than it has.
- **Unit tests** for any implementation package, colocated as `packages/*/src/**/*.test.ts`.
- **No snapshot tests of generated output** without a golden file someone has actually read.

---

## Not applicable

Recorded so their absence is a decision rather than an oversight.

- **Database, HTTP server, authentication** — this is a format and a toolchain. None applies.
- **Runtime error handling** — the toolchain returns diagnostics rather than throwing, following
  OpenQuestSpec's pure-core pattern. Applicable once code exists.
