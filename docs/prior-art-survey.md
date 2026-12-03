# Prior art: Yarn Spinner, Ink, Twine

> Written 2026-12-03 for the milestone *Decide what a dialogue document is*. It records what each
> tool chose and **why writers like it**, because a format that is technically better and unpleasant
> to write does not get adopted. Each founding ADR cites the rows it relies on.

## At a glance

| | Yarn Spinner | Ink | Twine (Harlowe / SugarCube) |
|---|---|---|---|
| Authoring surface | Screenplay-like text (`.yarn`), nodes with `title:` headers | Prose-first text (`.ink`), knots and stitches | Visual graph of passages in a browser editor |
| Unit of structure | **Node** (named), lines inside, `<<jump>>` between | **Knot / stitch** (named), weave of choices inside | **Passage** (named), links between |
| Speaker | Convention `Name: text` at the start of a line; no cast list | None built in; tags or `Name:` by convention | None |
| Choices | `-> Option` lines, nested shortcut options, optional `<<if>>` guard | `*` once-only / `+` sticky choices, gather points `-` | Links (`[[text->Passage]]`), macros |
| Conditions | Expression language (`<<if $gold > 5>>`), typed variables, functions registered by the game | Full expression language, variables, functions, `{ }` inline logic | Story-format macro languages (JavaScript in SugarCube) |
| Effects | `<<set $x to 1>>`, custom **commands** `<<give_item sword>>` dispatched to game handlers | Variable assignment, **external functions** bound by the game, tags | Macros, arbitrary JavaScript |
| Randomness | `dice()`, `random()` functions; line groups `=>` pick a matching line | Shuffle sequences `{~a|b|c}` | `either()`, JavaScript |
| Localization | Every line gets a stable `#line:abc123` tag (added by tooling); strings extracted to CSV tables per locale | Not built in; studios extract strings by their own tooling (inkle use their own pipeline) | Not built in |
| Presentation | Hashtags on lines (`#angry`), metadata; the engine decides | Tags (`# portrait: angry`) | CSS / HTML in the passage |
| Compiled form | Protobuf program + string table | JSON (`.ink.json`) — a bytecode-like container format, not meant to be hand-edited | HTML file containing the story |
| Runtime | Virtual machine in the engine (Unity, Godot, Unreal) | Runtime library (C#, JS, C++ ports) | The browser |

## Yarn Spinner

**What it chose.** Text files in a screenplay voice: `Brooke: Good morning!` reads like a script, so
writers who have never programmed write it on the first day. Nodes are the only structural unit; a
node is a named run of lines with options and jumps. Logic is an expression language
(`<<if $quest_done>>`), but the *effects that touch the game* are **commands** — a name and
arguments the engine dispatches to a handler the game registers. Every line is given a stable
`#line:` id by tooling, and localization is a string table per locale keyed by those ids. Line
groups (`=> line <<if …>>`) pick one of several eligible lines — barks and greetings without
branching.

**Why writers like it.** It looks like a script. Commands let a writer ask for game behaviour by
name without knowing how it is implemented, and the programmer decides what each command does.
Line ids are invisible until localization starts, then they are the reason localization works.

**What it costs.** The expression language is a real language: a parser, operator precedence,
typed variables, a VM. Every port reimplements it. A validator cannot know whether `$gold` exists
without the running game. Speakers are a string prefix, so a typo in a name is a new character.

## Ink

**What it chose.** Prose first. A story is written as flowing text where choices are bullets and
the structure ("weave") folds back together at gather points without the writer naming every
branch. Once-only versus sticky choices, shuffles, and inline conditional text are one or two
characters each. External functions bind game behaviour. The compiled `.ink.json` is a runtime
container, not an interchange format anyone edits.

**Why writers like it.** It is the least ceremonial: a narrative writer writes paragraphs and
bullets, and the weave removes the bookkeeping of naming every node. Inline variation
(`{~Hello|Hi|Hey}`) makes repeated dialogue feel alive at no cost.

**What it costs.** Ink is a programming language with a narrative syntax. Its state (visit counts,
variables, call stack) lives in the runtime and is saved as a blob; the game's own state and Ink's
drift apart unless mirrored by hand. The compiled JSON is tied to the runtime version.

## Twine

**What it chose.** A visual graph editor in the browser. Passages are boxes, links are arrows. The
logic language belongs to the "story format" chosen per story (Harlowe, SugarCube, …), so two Twine
stories may not share a single rule.

**Why writers like it.** It is visual and immediate: the shape of a branching conversation is on
screen, and a story can be played in the browser with nothing installed. Many writers' first
interactive work is a Twine.

**What it costs.** It is a publishing tool for web stories, not a game data format. The logic
language differs per story format and is often JavaScript. Nothing about it is designed to be
consumed by an engine.

## What OpenDialogSpec takes, and what it does not

| Lesson | Taken | How (ADR) |
|---|---|---|
| Named nodes are the unit of structure; ids, not positions | **Yes** | Nodes keyed by id inside a dialog, as every tool here does (ADR-0006) |
| Effects that touch the game are named requests the game handles | **Yes** | A small closed set of effect verbs plus `signal` — Yarn's commands without a language around them (ADR-0003) |
| Writers should not need a programming language to gate a line | **Yes, by going further** | Conditions are a declarative vocabulary (`hour`, `flag`, `state`, `has`, `all`/`any`/`not`), not expressions (ADR-0003) |
| One eligible line picked from several (greetings, barks) | **Yes** | `branch` with `select: random` and per-case conditions; the host supplies the random number (ADR-0006) |
| Stable line ids are the foundation of localization | **Yes** | Every line and choice has a stable key, explicit or derived (ADR-0005) |
| Presentation as tags the engine interprets | **Partly** | Emotion is a core field (every game with portraits needs it); everything else is `x-` (ADR-0004) |
| A cast list rather than a name prefix | **Yes — none of the three has one** | Speakers are entities with ids, which other specifications can reference (ADR-0006) |
| Runtime state saved as an opaque blob | **No** | The generated runner holds no saved state; the game owns flags and quest state (ADR-0007) |
| Screenplay text as the authoring surface | **Not in 0.1** | The normative form is JSON (ADR-0001). A text front-end that compiles to it — or an importer from Yarn — is a toolchain idea, not a format decision (`idea-backlog.md`) |
| Weave / gather points | **No** | Convenient to write, hard to represent as data without re-creating Ink's compiler. Explicit `next` instead |

The honest summary: **JSON is not what writers like.** Every tool writers love has a text or
visual surface. OpenDialogSpec's normative form is JSON because it has to be validated, diffed and
generated from in any language; adoption by writers depends on a front-end (a Yarn-like text
syntax, an importer, or an editor) that this survey recommends as the first tooling milestone after
the generator.
