# ADR-0005: Localization — inline source text, a declared language, and stable keys on every string

- **Status:** Accepted
- **Decided:** 2026-12-03
- **Date:** 2026-12-03
- **Deciders:** Project owner (@msmith-game-dev)

## Context

A dialogue document is mostly translatable strings, and the README calls localization "the one
decision that is unrecoverable in production": once translators work from keys, changing what a key
means silently detaches every translation. Yarn Spinner's answer is a stable `#line:` id per line and
string tables per locale; Ink has none. Arcanus is English-only, with text inline in assets.

## Decision

1. **Text is inline, in one source language** declared at `info.language` (BCP 47, default `en`).
   Writers read and diff the real words, not keys.
2. **Every translatable string has a stable key**: lines and choices may carry an explicit `id`
   (kebab-case, unique within the dialog). When absent, the key is derived as
   `<dialog-id>/<node-id>/<index>` (`/c<index>` for choices). Derived keys change when lines move;
   **explicit ids are required before translation starts** — a rule for authors, stated in the prose,
   not enforced by the schema.
3. **Translations live outside the document** — a string table per locale keyed by these keys, in
   whatever format the studio uses. 0.1-draft defines no table format.
4. Generated code exposes each line's and choice's key so the host looks up a translation and falls
   back to the inline text.

## Alternatives considered

- **Keys only, text in tables** (`"text": "brooke.morning.1"`). Rejected: writers then author in a
  spreadsheet, and a dialogue file becomes unreadable — Ink's and Yarn's popularity is inline text.
- **Inline translations** (`"text": { "en": …, "fr": … }`). Rejected: every locale in one file breaks
  translation workflows and bloats diffs.
- **Mandatory ids on every line.** Rejected for 0.1: ceremony for a game that is English-only today;
  the derived key covers it until localization starts. Revisit when a second locale ships.

## Consequences

- Positive: documents stay readable; translation needs no format change.
- Negative: derived keys are positional, so a team that starts translating without adding ids loses
  translations on the next insert; no plural or gender handling in 0.1-draft.

## Review notes

Accepted 2026-12-03 without a line-by-line review. The seven founding records were posted to the
project owner together (Guild Hall question `dcd5f8f3`) with acceptance as the stated fallback, on the
owner's standing instruction for this milestone: approve founding decisions, ask for changes after. A
requested change is a superseding record, not an edit here.
