# ADR-0004: Presentation — emotion is core; portraits, camera, timing and voice are extensions

- **Status:** Accepted
- **Decided:** 2026-12-03
- **Date:** 2026-12-03
- **Deciders:** Project owner (@msmith-game-dev)

## Context

Including presentation makes the format engine-flavoured; excluding it means every studio bolts on
`x-` fields for the same handful of things (README). Arcanus today: each line has a speaker and an
`Emotion` (`Happy`, `Sad`, `Mad`, `Neutral`, `Surprised`) that picks a portrait sprite
(`NPCDatabaseEntry.Portrait`). It has no voice-over, no per-line camera, no typing speed.

## Decision

- **`emotion`** on a line is a core, optional field: an **open kebab-case vocabulary** with a
  recommended set (`neutral`, `happy`, `sad`, `angry`, `surprised`, `afraid`, `thinking`). Absent
  means neutral. An open string, following OpenQuestSpec's objective-type precedent: a game with a
  `smug` portrait should not need a new draft.
- **Not in core:** portraits/sprites, camera, timing, animation, voice-over asset ids, text styling.
  They go in `x-` fields on the line, node, dialog or speaker. Voice-over needs no field at all: a
  line's stable key (ADR-0005) is the natural voice-over id.
- **Text is plain text.** No markup is defined; a host may interpret its own markup inside `text`.
  No variable interpolation in 0.1-draft.

## Alternatives considered

- **No presentation at all**, emotion as `x-arcanus-emotion`. Rejected: every dialogue system with
  portraits has this field, Yarn and Ink writers tag it on most lines, and making every studio invent
  its own name for it is the outcome the README warns about.
- **A closed emotion enum.** Rejected: the recommended set never fits the next game.
- **Portraits and voice ids in core.** Rejected: asset ids are engine data, and voice ids duplicate
  the line key.

## Consequences

- Positive: Arcanus's portraits map 1:1 (`mad` → `angry` once, at migration); the format stays engine-neutral.
- Negative: two games' emotion names will not agree; an `emotion` typo is not caught (open vocabulary).

## Review notes

Accepted 2026-12-03 without a line-by-line review. The seven founding records were posted to the
project owner together (Guild Hall question `dcd5f8f3`) with acceptance as the stated fallback, on the
owner's standing instruction for this milestone: approve founding decisions, ask for changes after. A
requested change is a superseding record, not an edit here.
