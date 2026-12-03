# OpenDialogSpec — 0.1-draft

> ## ⚠ This is a draft. Nothing here is stable.
>
> **No compatibility is promised between draft versions.** Fields may be renamed, removed, or change
> meaning without a migration path. Semantic versioning begins at 1.0 (ADR-0001).

---

## What this is

OpenDialogSpec describes **game dialogue as data**: who speaks (speakers), what they say (lines),
what the player can answer (choices), which lines and dialogs apply when (conditions), and what
saying them asks the game to do (effects). It is declarative: there is no expression language and no
variables (ADR-0003). It defines how a document **runs** — the execution model below is normative —
so two implementations play the same document the same way (ADR-0006).

A dialogue document is **JSON**. YAML is not supported. Why it is JSON rather than a text format
writers prefer is recorded in `docs/prior-art-survey.md`.

## Normative artifacts

```
opendialog-0.1-draft.schema.json     validity        (JSON Schema 2020-12)
opendialog-0.1-draft.exports.json    where each kind lives, for cross-document references
$id: https://raw.githubusercontent.com/msmith-game-dev/OpenDialogSpec/main/packages/schema/opendialog-0.1-draft.schema.json
```

Any conforming JSON Schema 2020-12 validator, in any language, can check a dialogue document without
this project's tooling. Where this prose and the schema disagree about structural validity, **the
schema wins** and this document is wrong.

## Document structure

```json
{
  "opendialog": "0.1-draft",
  "info": { "title": "Riverwood Dialogue", "language": "en" },
  "speakers": {
    "hesk": { "name": "Hesk", "title": "Well Keeper", "character": "x-arcanus-npc:zone2hesk" }
  },
  "dialogs": {
    "hesk-everyday": {
      "speaker": "hesk",
      "everyday": true,
      "start": "greet",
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

### `opendialog` — required

The specification version. A validator that does not implement it **must reject the document**.

### `info` — required

`title` required; `version` (of this content), `description`, and `language` optional. `language` is
the BCP 47 tag of every `text` in the document (default `en`, ADR-0005). `info` accepts no extensions.

### `speakers` — the cast

An object keyed by **speaker id** (kind `speaker`). A speaker has a player-facing `name`, an optional
`title`, an optional `description`, and an optional `character`: an open-slot reference to the
character it voices — a vendor kind today (`x-arcanus-npc:zone1brooke`), an NPC specification's kind
when one exists (ADR-0002). A speaker is not necessarily a character: narrators, the player and signs
speak too.

### `dialogs` — required

An object keyed by **dialog id** (kind `dialog`), at least one.

| Field | |
|---|---|
| `start` — required | The node a dialog starts at when no other node is asked for |
| `nodes` — required | Nodes keyed by **node id** (kind `dialog-node`, id-path `dialog-id/node-id`) |
| `speaker` | Default speaker of lines without one. Required when `everyday` (SEM-3) |
| `everyday` | `true`: said when the player talks to its speaker. Default `false`: **scripted** — the game starts it by id, at `start` or at any named node |
| `priority` | Integer, default 0. See *Picking the everyday dialog* |
| `when` | A condition the dialog needs to be picked as the everyday dialog. Ignored when a scripted dialog is started by id |
| `description` | Authored intent |

### Nodes

A node has, all optional:

- `effects` — applied in order **when the node is entered**;
- `lines` — said in order. Each line: `text` (required), `speaker`, `emotion`, `when`, `id`;
- **at most one exit**: `next` (a node), `choices`, or `branch`. A node with `choices` may also have
  a `next`: the fallback when no choice is available. A node with `branch` may not have `choices` or
  `next` — `branch` has its own fallback, `otherwise`. **No exit ends the dialog.**

A **choice** has `text` (required), `when`, `effects`, `next` (none: picking it ends the dialog) and
`id`. A **branch** has `select` (`first` or `random`), `cases` (each `{ "when"?, "next" }`) and
`otherwise`.

Node references (`start`, `next`, a choice's `next`, a case's `next`, `otherwise`) are **bare ids of
nodes in the same dialog**.

### Ids

Speaker, dialog, node, line and choice ids are kebab-case and **must not begin with `x-`**:

```
^[a-z0-9]+(-[a-z0-9]+)*$    and not    ^x-
```

Ids are permanent once shipped: games store them, other documents reference them, and translation
tables key on them (OpenGameSpec ADR-0004 §7).

## Conditions

A condition is an object with **exactly one** key (ADR-0003):

| Condition | Holds when |
|---|---|
| `{ "hour": { "from": f, "to": t } }` | the host's hour of day `h` (`0 ≤ h < 24`, fractions allowed) satisfies `f ≤ h < t` when `f < t`, or `h ≥ f` or `h < t` when `f > t` (wraps past midnight). `0`–`24` is the whole day. `f = t` is invalid (SEM-4) |
| `{ "flag": { "id": "…", "scope": "world" \| "player" } }` | the host reports the flag set. `scope` defaults to `world`. Flag ids are host data |
| `{ "state": { "ref": "…", "is": "…" } }` | the host reports the referenced entity in state `is` |
| `{ "has": { "ref": "…", "count": n } }` | the host reports at least `n` (default 1) of the referenced entity |
| `{ "all": [ … ] }` / `{ "any": [ … ] }` / `{ "not": { … } }` | every / at least one / not |

`is` is an open kebab-case vocabulary. Recommended values: for `quest` — `not-started`, `active`,
`completed`; for `quest-objective` — `locked`, `available`, `completed`; for `dialog` and
`dialog-node` — `seen` (a host that tracks what was said). Evaluating a condition has no side effects
and reads the host at that moment; nothing is cached.

## Effects

An effect is an object with **exactly one** key; a list of effects is applied **in array order**.
Effects **request** — the host decides what happens (ADR-0007).

| Effect | Asks the host to |
|---|---|
| `{ "start": ref }` | start the referenced entity (a quest) |
| `{ "complete": ref }` | complete it (a quest objective) |
| `{ "open": ref }` | open it (a service, a shop, a screen) |
| `{ "setFlag": { "id", "scope", "value" } }` | set (`value` default `true`) or clear a flag |
| `{ "give": { "ref", "count" } }` / `{ "take": … }` | add / remove `count` (default 1) of the referenced entity |
| `{ "signal": { "type", "params" } }` | anything else; `type` kebab-case, `params` unconstrained |

## References

Every `ref` in a condition or effect, every effect value of `start` / `complete` / `open`, and a
speaker's `character` is an **open slot** under OpenGameSpec
[ADR-0004](https://github.com/msmith-game-dev/OpenGameSpec/blob/main/docs/adr/0004-cross-specification-references.md)
(ADR-0002 here):

| Value | Meaning |
|---|---|
| `quest:wellspring`, `quest-objective:tutorial-1/open-chest`, `item:sluice-key` | a family kind; the id-path is kebab-case ids joined by `/` |
| `dialog:…`, `dialog-node:dialog/node`, `speaker:…` | a kind **this** specification defines — must resolve (SEM-7) |
| `x-arcanus-service:merchant` | a vendor kind; the id is opaque; never resolved by family tools |
| `Library.Key_02` (no colon) | unqualified: opaque host data |

A dialog's or line's `speaker` is a **typed slot**: a bare speaker id, or the same id with a redundant
`speaker:` qualifier.

## Presentation

`emotion` on a line is an open kebab-case vocabulary (ADR-0004). Recommended: `neutral` (the meaning
of an absent emotion), `happy`, `sad`, `angry`, `surprised`, `afraid`, `thinking`. Portraits, camera,
timing, animation and voice-over ids are not part of the format: use `x-` fields. A line's
localization key (below) is the natural voice-over id. `text` is plain text; no markup or
interpolation is defined.

## Localization

Every `text` is written in `info.language` (ADR-0005). Every line and choice has a **stable key**:

- its `id` when given — `<dialog-id>/<id>`;
- otherwise derived from its position — `<dialog-id>/<node-id>/<index>` for a line,
  `<dialog-id>/<node-id>/c<index>` for a choice (0-based).

Derived keys change when lines move. **Give every line and choice an explicit `id` before
translation starts.** Translations live outside the document, keyed by these keys; 0.1-draft defines
no table format. A host shows the translation for the player's locale and falls back to `text`.

## Execution model (normative)

**Starting.** A dialog is started at its `start` node or at a node the host names.

**Entering a node.** Apply its `effects` in order. Then say its lines in order, **skipping a line
whose `when` does not hold** at that moment. Each said line waits for the player to continue.

**Leaving a node** (after its last said line, or at once if none was said):

1. `choices`: offer the choices whose `when` holds, in array order. Picking one applies its
   `effects` in order, then enters its `next`, or ends the dialog when it has none. **When no choice
   holds**, enter the node's `next`, or end.
2. `branch`: collect the cases whose `when` holds (a case without `when` always holds), in array
   order. `first` takes the first; `random` takes the case at index `r` of those collected, where `r`
   is a number in `[0, n)` the host supplies. None: enter `otherwise`, or end.
3. `next`: enter it.
4. No exit: the dialog ends.

**Picking the everyday dialog** for a speaker: among dialogs with `everyday: true` whose `speaker` is
that speaker and whose `when` holds (or that have none), the highest `priority` wins; a tie goes to
the dialog id first in codepoint order. None: the speaker has nothing to say.

**Termination.** SEM-6 rules out cycles through nodes that never wait for the player. A cycle whose
nodes have lines that are all skipped at run time can still loop; an implementation must stop such a
dialog rather than hang, and should stop it after more automatic transitions than the dialog has
nodes.

## Extensions

`x-` prefixed fields are permitted on the **document root, a speaker, a dialog, a node, a line and a
choice**, and nowhere else. Their values may be any JSON. The toolchain carries them through and
**never interprets them**. Conditions and effects take no extensions: they are closed vocabularies,
and an `x-` key there is an unknown condition or effect. Any other unrecognised field is **rejected**.

## The boundary: schema validity vs semantic validity

The schema defines structural validity. Seven rules cannot be expressed in JSON Schema; documents
breaking them **pass** schema validation and are still invalid. A specification-conformant
implementation enforces them.

A **catalogue** is the set of documents validated together (OpenGameSpec ADR-0004 §3). Every corpus
case is a catalogue of one.

### SEM-1 — node references resolve within their dialog

`start`, every `next`, every case `next` and every `otherwise` names a node of the same dialog.

### SEM-2 — speaker references resolve in the catalogue

Every dialog and line `speaker` names a speaker defined in the catalogue.

### SEM-3 — every line has a speaker, and every everyday dialog names one

A line without `speaker` takes its dialog's; a line with neither is invalid. An `everyday` dialog
must have a `speaker`, because it is picked by speaker.

### SEM-4 — an hour window is not empty

`from` and `to` of an `hour` condition differ. (`0` to `24` is the whole day.)

### SEM-5 — line and choice ids are unique within a dialog

They share one key space, because they become one set of localization keys.

### SEM-6 — no cycle of automatic transitions

A node with no lines and no choices moves on without the player. A cycle made only of such nodes —
through `next`, branch cases or `otherwise`, including a node leading to itself — would never wait
for the player and is invalid.

### SEM-7 — references to this specification's kinds resolve

A qualified open-slot reference whose kind is `speaker`, `dialog` or `dialog-node` names an entity in
the catalogue. References to other family kinds are **unchecked** unless the run is closed (below).

### SEM-8 — ids are unique per kind across a catalogue

Two documents in one catalogue may not define the same speaker or dialog id. Not covered by the
corpus, whose cases are single documents.

### Open and closed runs

A reference to a family kind no document in the catalogue defines (`quest:…`, `item:…` in a
dialogue-only run) is **unchecked**: reported as a count, not an error. A **closed** run — the
toolchain's `--closed` flag — makes every unchecked reference an error (OpenGameSpec ADR-0004 §5).

### What is *not* a semantic rule

- Unreachable nodes are valid: a scripted dialog's nodes are entry points the game starts directly.
- A dialog whose every line is gated off at run time is valid; it says nothing.
- `emotion`, `is`, `signal` types and flag ids are open vocabularies and are not checked.

## Conformance

`corpus/index.json` lists every case with its expected outcome, its `layer`, and for semantic cases
its `rule`:

- `expect: "valid"` — must pass;
- `expect: "invalid"`, `layer: "schema"` — must fail schema validation;
- `expect: "invalid"`, `layer: "semantic"` — **must pass schema validation**, and is still invalid.

An implementation validating only against the schema is **schema-conformant**; one that also rejects
every semantic case is **specification-conformant**. Conformance is **self-certified** (ADR-0001,
after OpenQuestSpec ADR-0013): run the corpus and report which level you claim. Adding a case can
invalidate a claim, so corpus additions are announced.

## Deliberately absent from 0.1-draft

- Once-only choices and visit counts — use a flag set by the choice's effects (ADR-0006)
- Variables, arithmetic, interpolation in text (ADR-0003, ADR-0004)
- Plural and gender forms; a translation table format (ADR-0005)
- Barks and interruptions as a separate document type
- Multi-file documents and `$ref`
