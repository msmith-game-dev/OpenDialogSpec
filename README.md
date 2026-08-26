# OpenDialogSpec

A specification for describing game dialogue — speakers, lines, branches, and the conditions that
gate them — and, in time, a code generator that turns a dialogue document into engine-specific
source.

Part of [OpenGameSpec](https://opengamespec.com). The model is OpenAPI: a versioned format with a
**normative JSON Schema**, so anyone can validate a dialogue document in any language without
installing this project's tooling.

> ## ⚠ Nothing here yet
>
> **There is no schema, no prose, and no version.** This repository is scaffolding: licence,
> contribution rules, and the shape the work will take. It exists so the work has somewhere to
> start, not because it has started.
>
> Do not build against this. There is nothing to build against.

## What exists today

```
packages/schema/     where the normative schema and SPECIFICATION.md will live
  corpus/            where the conformance corpus will live — empty
docs/adr/            why the architecture is the way it is — empty
MILESTONES.md        the first milestone: decide what a dialogue document is
idea-backlog.md      open questions, one line each
```

Everything above is a directory with a name and no contents. That is deliberate — see below.

## Why this is empty

Dialogue is, after quests, the most-rebuilt content format in games, and it has the most prior art
worth learning from. [Yarn Spinner](https://www.yarnspinner.dev/),
[Ink](https://www.inklestudios.com/ink/), and [Twine](https://twinery.org/) all solved this and made
different, defensible choices. Any proposal that has not accounted for why writers *like* those tools
is starting behind, not ahead — a format that is technically superior and unpleasant to write does
not get adopted.

There is also a sequencing problem the family has already recorded. Dialogue that cannot start a
quest, check an item, or set a flag is dialogue nobody ships, so this format needs an answer to **how
one specification references another's entities** before its own structure is settled. That decision
belongs to the family, not to this repository, and it is tracked as an initiative in
[OpenGameSpec](https://github.com/msmith-game-dev/OpenGameSpec/blob/main/docs/initiative-backlog.md).

Writing a schema before those two questions have answers would mean guessing, then living with the
guess.

## What has to be decided first

- **How a line references something outside the dialogue** — a quest, an item, a world flag.
- **Whether conditions and effects are expressions or declarations.** An expression language is more
  capable and drags in parsing, evaluation-order semantics, and a security surface. A declarative
  vocabulary is duller and portable. The prior art splits on exactly this line.
- **Whether presentation belongs in the format at all** — portraits, camera, voice-over ids, timing.
  Including it makes the format engine-flavoured; excluding it means every studio bolts on `x-`
  fields for the same handful of things.
- **How localization works**, given a dialogue document is mostly translatable strings. This is the
  one place where getting the format wrong is unrecoverable in production.

## Family conventions

Conventions observed by [OpenQuestSpec](https://github.com/msmith-game-dev/OpenQuestSpec), the one
specification in the family that exists. They are **not yet binding** — no record ratifies them
family-wide — and this repository is expected to either adopt them or say in an ADR why it does not.

| Convention | Rule |
|---|---|
| Serialization | JSON, with a normative JSON Schema. The schema is the authority; prose describes it. |
| Versioning | `N.M-draft` until 1.0, no compatibility promised between drafts. |
| Conformance | A corpus in this repository, self-certified — no registry, no approval. |
| Extensions | `x-` prefixed fields, carried through as opaque data, never interpreted. |
| Licence | Apache 2.0, for the express patent grant. |
| Provenance | DCO sign-off on every commit. |

## Contributing

Contributions require a [DCO](https://developercertificate.org/) sign-off — commit with `git commit -s`.
See [CONTRIBUTING.md](CONTRIBUTING.md).

The most useful contribution right now is not code. It is an argument about one of the four open
questions above, written as an ADR.

## Licence

[Apache License 2.0](LICENSE).

The short version: you may implement this specification, build tooling for it, and ship products
using it, without asking. Apache 2.0 was chosen over MIT for its **express patent grant**, which is
the question a studio's legal review asks before committing a content pipeline to someone else's
format.

Copyright 2026 Arctic Flame Games Ltd — see [NOTICE](NOTICE).
