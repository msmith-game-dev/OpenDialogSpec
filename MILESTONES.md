# Milestones

## Decide what a dialogue document is

> Before a schema can be written, four questions need answers with reasons attached. This milestone
> produces those answers as accepted ADRs — not a schema.

Promoted from the OpenGameSpec initiative backlog. This repository exists because the family needs a
second specification; it is empty because the family has not yet decided the things a second
specification depends on.

**The temptation this milestone exists to resist** is writing a plausible schema first and
rationalising it after. Dialogue looks easy — speakers, lines, choices — and the shape that falls out
of an afternoon's work will encode answers to all four questions below without anyone noticing it
did. Those answers then become expensive to change, because a format's mistakes are inherited by
every document written against it.

### Acceptance Criteria

- [ ] An accepted ADR on **cross-specification references**, or a recorded decision to defer to the
      family-level record when one exists. Dialogue that cannot start a quest is dialogue nobody
      ships, so this cannot be left implicit.
      *2026-12-03:* the family-level record now exists as a proposal — OpenGameSpec
      [ADR-0004](https://github.com/msmith-game-dev/OpenGameSpec/blob/main/docs/adr/0004-cross-specification-references.md),
      **Proposed**. If it is accepted, this criterion is met by recording a deferral to it rather
      than by a separate ADR. Under it, effects and conditions are open slots holding qualified
      references (`quest:wellspring`, `quest-objective:wellspring/talk-to-hesk`, `item:sluice-key`
      — Arcanus's dialogue needs), and speakers become a kind this specification would define.
- [ ] An accepted ADR on **conditions and effects**: expression language or declarative vocabulary,
      with the security and portability trade-off stated rather than assumed
- [ ] An accepted ADR on **presentation data** — whether portraits, camera, timing, and voice-over
      ids are in scope, or pushed to `x-` extensions
- [ ] An accepted ADR on **localization**, covering how a document separates translatable strings
      from structure. The one decision here that is unrecoverable in production
- [ ] A written survey of Yarn Spinner, Ink, and Twine recording what each chose and **why writers
      like it** — adoption is a usability problem before it is a technical one
- [ ] Each ADR states whether it adopts or diverges from the family conventions in `README.md`

### Tasks

- [ ] Survey the prior art and write it up
- [ ] Draft the four ADRs as `Proposed`
- [ ] Review them, and record what changed
- [ ] Only then: open a milestone for the `0.1-draft` schema

---

## The 0.1-draft schema

> Not started, and deliberately not specified. Its shape depends on every decision above.

Blocked on the milestone above.

---
