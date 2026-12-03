# OpenDialogSpec

A specification for describing game dialogue — speakers, lines, branches, and the conditions that
gate them — and a code generator that turns a dialogue document into engine-specific source.

Part of [OpenGameSpec](https://opengamespec.com). The model is OpenAPI: a versioned format with a
**normative JSON Schema**, so anyone can validate a dialogue document in any language without
installing this project's tooling.

> ## ⚠ `0.1-draft` — no compatibility between drafts
>
> Fields may be renamed, removed, or change meaning without a migration path. Semantic versioning
> begins at 1.0. Build on it now only if you are willing to fix documents later.

## What it looks like

```json
{
  "opendialog": "0.1-draft",
  "info": { "title": "Riverwood Dialogue" },
  "speakers": { "hesk": { "name": "Hesk", "title": "Well Keeper" } },
  "dialogs": {
    "hesk-everyday": {
      "speaker": "hesk", "everyday": true, "start": "greet",
      "nodes": {
        "greet": {
          "lines": [ { "text": "The water's low again.", "emotion": "sad" } ],
          "choices": [
            { "text": "I found the Sluice Key.", "when": { "has": { "ref": "item:sluice-key" } },
              "effects": [ { "complete": "quest-objective:wellspring/return-key" } ], "next": "thanks" },
            { "text": "Goodbye." }
          ]
        },
        "thanks": { "lines": [ { "text": "Then the well lives!", "emotion": "happy" } ] }
      }
    }
  }
}
```

Speakers, dialogs as graphs of nodes, lines with a speaker and an emotion, choices, branches (first
or random), **declarative** conditions (`hour`, `flag`, `state`, `has`, `all`/`any`/`not`) and
effects (`start`, `complete`, `open`, `setFlag`, `give`, `take`, `signal`), references to quests and
items in the [OpenGameSpec family form](https://github.com/msmith-game-dev/OpenGameSpec/blob/main/docs/adr/0004-cross-specification-references.md),
and a **normative execution model**, so two engines play a document the same way.

## What exists

```
packages/schema/      opendialog-0.1-draft.schema.json (normative), the exports declaration,
                      SPECIFICATION.md, a 42-case conformance corpus
packages/core/        @opendialog/core — parse, validate a catalogue, normalize. Pure
packages/cli/         @opendialog/cli — opendialog validate | generate
packages/generators/  @opendialog/generators — Unity: DialogCatalog + DialogRunner, self-contained C#
examples/             arcanus-legends.json — every dialog in Arcanus Legends, and its generated C#
docs/adr/             seven accepted founding records
docs/prior-art-survey.md   Yarn Spinner, Ink, Twine — what each chose and why writers like it
```

```bash
pnpm install && pnpm run check
node packages/cli/dist/bin.js validate examples/arcanus-legends.json
node packages/cli/dist/bin.js generate unity examples/arcanus-legends.json --out Generated --namespace MyGame.Dialog
```

## Family conventions

Conventions observed by [OpenQuestSpec](https://github.com/msmith-game-dev/OpenQuestSpec). This
repository adopts every one, each recorded in [ADR-0001](docs/adr/0001-adopt-openquestspec-conventions.md).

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

The most useful contribution right now is a real game's dialogue that this draft cannot express,
written up as an issue or an ADR.

## Licence

[Apache License 2.0](LICENSE).

The short version: you may implement this specification, build tooling for it, and ship products
using it, without asking. Apache 2.0 was chosen over MIT for its **express patent grant**, which is
the question a studio's legal review asks before committing a content pipeline to someone else's
format.

Copyright 2026 Arctic Flame Games Ltd — see [NOTICE](NOTICE).
