# SPEC.md — Dompa, Phase 1

Read `CLAUDE.md` first. This file says what to build. That file says what you
may not do while building it, and it wins.

Phase 1 ships eight screens over one corpus (`data/one_day_vows.json`), for one
vow (the one-day vow), for one practitioner (local, single-user, no account).

---

## The engine: the one-day loop

Everything else in this app is a view onto one state machine. Build this first;
the screens are cheap once it is right.

```
        dawn(D)                    solar noon(D)                 dawn(D+1)
   ────────┬──────────────────────────────┬──────────────────────────┬────────
           │                              │                          │
      NOT_TAKEN ──take──> HELD ──────────────────────────────────> EXPIRED
           │                │                                        │
           │                ├─ nyams (damaged) ──repair──> HELD      │
           │                └─ btang (lost) ────────────> RELINQUISHED
           │                                                         │
           └<────────────────────── new day ────────────────────────┘
```

States: `NOT_TAKEN`, `HELD`, `RELINQUISHED`, `EXPIRED`.
`EXPIRED` is not a failure state. A vow that runs to dawn intact expires exactly
the same way as one that was lost at noon — the *day* ends either way. The UI
must not style them differently. This is the loop's whole point: nothing
accumulates, and tomorrow is not built on today.

Boundaries:

- **Dawn** — start and end. Defined as civil twilight begin at the
  practitioner's coordinates. (Traditional test: light enough to see the lines
  of one's palm. Civil twilight is the closest astronomical definition; it is an
  approximation and the Settings screen says so.)
- **Solar noon** — the boundary for branch 7 only. True solar noon at the
  practitioner's coordinates. **Not clock noon.** See D3 in `CLAUDE.md`; if D3
  resolves against solar noon, this is one function, `dayBoundaries()`, and
  nothing else changes.

Both boundaries are computed locally from coordinates and date. No network call.
A practitioner without location set gets a screen that says the day cannot be
computed, not a screen with a wrong time on it.

---

## Screen 1 — Today

**Tier:** T0 shows the shape; T1 shows the branches and the actions.

The home screen and the only one with a live clock. Shows: current state, the
two boundaries with time remaining to each, and the eight branches as a standing
list — present all day, not a checklist to be ticked off.

There are no checkboxes. A branch is not a task and the day is not completed by
doing eight things. Each branch row is a link into Screen 3 and, at T2, into
Screen 4.

At `NOT_TAKEN` the primary action is *Take the vow* (Screen 2). At `HELD` there
is no primary action; the screen is a reference, and the absence of anything to
press is the correct design.

Non-goals: progress bars, percentages, anything that visually fills.

## Screen 2 — Taking the vow

**Tier:** T1.

The ceremony flow: motivation, the field of merit, the recitation, the
determination of the period. Renders the text at the tier the viewer holds and
says which tier holds the rest.

**Blocked on D4.** The *pratimokṣa* and Mahayana forms differ here more than
anywhere else in the app — who may confer the vow, whether an image may stand in
for a preceptor, and what the motivation is. Build the flow with the variant as
a parameter; do not hard-code either form.

The screen does not verify anything. It does not ask whether a preceptor was
present. It records that the practitioner took the vow because they said so.

## Screen 3 — Branch detail

**Tier:** T0 name; T1 restraint text; T2 four factors and exceptions; T3 sources
and the four-school panel.

One branch, in full, tier by tier:

- restraint text (what is given up, stated positively)
- the four factors, unflattened — `intention` shows its three parts
- exceptions, each with its `status` (`standard` / `requires_commentary_check`)
- variant notes (pratimokṣa vs. Mahayana; lifetime lay vow where it contrasts)
- sources panel: HGM reference, folio, Tibetan excerpt — **and its `alignment`**.
  A record at `unverified` says so on this screen, in plain words. It does not
  look identical to a verified one.
- four-school panel where the point is differentiated (`CLAUDE.md` §1.4)

Where a `review_flag` sits on a field, the field renders with the flag's
question attached. A flagged value is shown *with its uncertainty*, never
silently.

## Screen 4 — Downfall Analyzer

**Tier:** T2.

The screen that turns a corpus into a life, and the one that `CLAUDE.md` §1.5
governs absolutely.

The practitioner brings something that happened. The Analyzer walks the four
factors as a debate (§3 of `CLAUDE.md` — this is the Rigs Lam FSM):

1. **Basis** — was the object one this branch concerns?
2. **Intention** — recognition, motivation, affliction, each asked separately.
3. **Action** — did the act occur, by any of the ways this branch counts?
4. **Completion** — did the culmination this branch specifies occur?

At each step: *accepted* / *the factor is not established* / *it does not follow*.
Any step may be answered **unclear**, and unclear is a first-class answer that
propagates — it does not default to either side.

Output is a card: factors present, factors absent, factors unclear, and the
distinction between *nyams pa* and *btang ba* as it applies to this branch. Then
it stops. There is no verdict line, no summary sentence that resolves it, no
colour that means bad. `whatThisSettles` is a field the practitioner may write in
and the app never populates.

If all four come back present, the card says all four came back present. It does
not say what that means. The practitioner knows what it means, or has a teacher.

Nothing on this screen leaves the device.

## Screen 5 — Day record

**Tier:** T1.

The current day's log: when it was taken, boundary times, anything the
practitioner wrote, Analyzer cards they chose to keep. Editable until dawn.

At dawn the day closes. It is not deleted and not scored.

## Screen 6 — Continuum

**Tier:** T1.

Days as a sequence. Not a streak — a sequence. Each day shows its state at
expiry and nothing more; there is no aggregate, no longest run, no percentage,
no calendar heat map. The word "streak" does not appear in this codebase.

What the screen is actually drawing is the question in `CLAUDE.md` §1.4 — what
persists from dawn to dawn, and whether that is one thing or a series. Do not
let the visual design answer it. A row of discrete days is the honest rendering
and it is also the one that presupposes least.

## Screen 7 — Sources

**Tier:** T3 for content; T0 for the register itself.

Every HGM reference the corpus cites, every folio, every Tibetan excerpt — and
the **deviation register**: every record whose `alignment` is `deviation`, with
its justification and authority, listed openly.

The register also lists everything still `unverified`. That list is currently
all eight branches. It should shrink. Anyone can see whether it is shrinking,
which is the point of putting it on a screen instead of in a comment.

Write access is T4 only.

## Screen 8 — Settings and entitlement

**Tier:** T0.

Coordinates (for both boundaries — required, and the app says why), tier and how
it was established, variant preference once D4 lands, and the corpus version
with its validation status.

Shows the ladder in full, including tiers the viewer does not hold: what they
contain by category, never a sample of what they say (`CLAUDE.md` §1.1). The
gate is explained as sequence, never as purchase.

---

## Build order

1. `dayBoundaries()` + the state machine, with tests at latitude extremes and
   across a DST transition. Everything depends on this and it is the only part
   with a right answer that can be checked.
2. Corpus loader + `tools/validate.mjs` in CI. Wylie → Unicode at build time.
3. Entitlement guard (or the Rigs Lam import, per D2).
4. Screens 1, 3, 8 — the readable app.
5. Screen 2 — after D4.
6. Screen 4 — after the guard, and after someone has read §1.5 out loud.
7. Screens 5, 6, 7.

## Out of scope for Phase 1

Sync. Accounts. Notifications. Audio. Other vow classes. Any server that receives
practitioner data. Translation of the corpus into languages other than those
already in the records.
