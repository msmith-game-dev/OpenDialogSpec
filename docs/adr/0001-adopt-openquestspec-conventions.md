# ADR-0001: Adopt OpenQuestSpec's format and toolchain conventions, recorded one by one

- **Status:** Accepted
- **Decided:** 2026-12-03
- **Date:** 2026-12-03
- **Deciders:** Project owner (@msmith-game-dev)
- **Driven by:** Arcanus Legends, which generates its quest code from OpenQuestSpec and wants its NPC
  dialogue authored and generated the same way (`docs/game_design/living_village.md` §7)

## Context

OpenGameSpec lists six conventions the family observes — JSON with a normative schema, `N.M-draft`
versioning, a self-certified corpus, `x-` extensions, Apache 2.0, DCO sign-off — and says they are
**observed, not binding**. This repository's README asks it to adopt each one or say why not.
OpenQuestSpec also made toolchain decisions the umbrella does not list (TypeScript on Node, a pure
`core`, one `generators` package, logic-less Handlebars, self-contained Unity output, id-keyed maps,
flat diagnostic codes). OpenItemSpec adopted the same set on the same day (its ADR-0001).

## Decision

OpenDialogSpec adopts each of the following **as its own decision**, citing the OpenQuestSpec record
whose argument it accepts. A future divergence is a superseding record here.

| Convention | Adopted as | OQS record |
|---|---|---|
| Toolchain in TypeScript on Node, npm, ESM only | as is | 0001 |
| JSON only, **normative JSON Schema 2020-12**; where prose and schema disagree the prose is the bug | as is | 0002 |
| Logic-less Handlebars templates (`strict`, `noEscape`); every decision in a typed view model | as is | 0003 |
| Workspace `schema` → `core` → `generators` → `cli`; all engines in one `generators` package | as is | 0005 |
| `N.M-draft` versions, no compatibility between drafts; **unknown fields rejected** | as is | 0006 |
| `core` is pure: no fs, process, console, network; invalid input yields diagnostics | as is | 0007 |
| Unity output is fully self-contained: the runner is generated beside the data | as is | 0008 |
| Apache 2.0 | as is | 0009 |
| `x-` vendor extension fields, carried and never interpreted by the toolchain | as is, at the locations the schema lists | 0010 |
| Referenceable entities are **maps keyed by id** | as is; also required by OpenGameSpec ADR-0004 | 0011 |
| Conformance self-certified against a published corpus recording `expect`, `layer`, `rule` | as is | 0013 |
| DCO sign-off on every commit | as is | 0014 |
| Flat, permanent diagnostic codes, class in a `layer` field | as is, prefix **`ODS`** | 0015 |

**Not adopted:** OpenQuestSpec ADR-0012's unconstrained `params` object as the general shape. Dialogue
has a known structure; open parts (emotions, flag names, `signal` types and their `params`) are open
*values* inside a closed *structure* (ADR-0003, ADR-0004 here).

## Alternatives considered

- **Adopt only the six family conventions and design the toolchain fresh.** Rejected: the one
  consumer already wires OpenQuestSpec's CLI, pin and stamp pattern (`tools/quests/generate.sh`); a
  second shape doubles that for no named gain.
- **A shared toolchain package across the family.** Rejected for now, as OpenItemSpec did: three
  specifications sharing code is the moment to extract it, and the extraction is a follow-up rather
  than a precondition.

## Consequences

- Positive: the family conventions gain a third adopter; Arcanus consumes dialogue exactly as it
  consumes quests; settled arguments are reused rather than re-had.
- Negative: OpenQuestSpec's mistakes are inherited (strict rejection makes forward compatibility
  impossible); parsing, schema mapping and the CLI shell are copied and will drift until a shared
  package exists; the `ODS` code space is permanent from the first release.

## Review notes

Accepted 2026-12-03 without a line-by-line review. The seven founding records were posted to the
project owner together (Guild Hall question `dcd5f8f3`) with acceptance as the stated fallback, on the
owner's standing instruction for this milestone: approve founding decisions, ask for changes after. A
requested change is a superseding record, not an edit here.
