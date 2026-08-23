# GAMIFICATION.md — Dompa

Adam asked for a strong gamification layer. This is that layer, at full strength, with
a dial rather than an argument.

## The concern, stated once

`SPEC.md` listed "no streaks, badges, or gamification of moral conduct" as an explicit
non-goal, and the research in `OBSERVANCE.md` §7 is the reason: a streak counter is an
**Abstinence Violation Effect amplifier** — it renders a lapse as *global* ("everything you
built, gone") and *stable* ("back to zero"), which are the two attributions relapse-prevention
therapy exists to break. It also structurally punishes honest disclosure, which corrupts the
record in an app whose whole value is an honest record.

That is the concern. It is now noted, and the rest of this document builds what was asked
for.

Two things make that straightforward rather than a compromise:

1. **Tibetan practice is full of counting.** Ngöndro accumulations, mantra repetitions,
   prostrations. Refusing to count would be less traditional, not more.
2. **The tradition already has the mechanic that fixes the streak's defect.** A damaged vow
   is *repaired*, not restarted. Build that and the harmful part goes away without removing
   the motivating part. §3 is the centrepiece for exactly this reason.

---

## 1. The line that keeps everything else safe

> **Gamify what a person did. Never gamify what a person is.**

| Gamify freely | Never gamify |
|---|---|
| Counts, volume, accumulation toward a target | Moral quality |
| Study, recall, mastery of the corpus | Sincerity, effort, purity of intention |
| Showing up — checkpoints completed | Whether a vow was kept |
| Knowledge — "can recite the 18 root vows unaided" | Conduct — "kept your vows 30 days" |

"You have completed 12,400 of 100,000 prostrations" is a **fact**. "You are a Level 7
practitioner" is a **claim about a person** — and it is the one this app must never make,
for the reason in §6.

Everything below sits on the left column. That is what makes it strong *and* shippable.

---

## 2. Accumulation — the traditional counter, fully gamified

Ngöndro and mantra counts are the tradition's own progress bars. Targets are real, set by a
teacher, and have a defined endpoint — which is precisely what distinguishes a liturgical
count from an open-ended score.

Ship everything: large legible counters, progress rings, milestone markers at each 10%,
projected completion date, a completion ceremony at the target, and a permanent record of
completed accumulations. Multi-year accumulations deserve multi-year visualisation.

**Rule:** show the raw number and the target. Never a daily rate, never a projection framed
as a deficit ("you are 340 behind schedule"), never a comparison to another person. The
target is the teacher's; the pace is the practitioner's.

---

## 3. The checkpoint chain — a streak that repairs instead of resetting

This is the centrepiece, and the reason the layer works.

Six checkpoints a day (§5). Completing them builds a **chain**. Missing them does **not**
zero it.

| Event | What happens to the chain |
|---|---|
| Day completed | chain grows |
| Day missed | chain becomes **damaged** — it holds its length, visibly marked |
| Four forces applied | chain **restored**, and it keeps its full length |
| Damage left unrepaired past the repair window | that segment closes; the chain continues from a new segment, and both remain visible |

Three things this gets right at once.

**It is doctrinally exact.** A damaged vow is repaired, not restarted. The mechanic is not a
concession to game design — it is what the texts describe, rendered as a progress display.

**It is a better game mechanic than a streak freeze.** Duolingo sells streak repair for gems:
the app engineers the loss and then monetises the fix. Here the repair *is* the practice —
the four forces, done properly, which takes a few minutes and is the thing the user came for.
The mechanic rewards doing the practice rather than paying to skip it.

**It inverts the harm.** The AVE fires on *global* and *stable* attributions. A chain that
holds its length through a repair says the opposite: this is local, and it is fixable, and
here is the procedure. Honesty about a miss now *increases* what you keep, because repair is
the only route to restoration.

Visual: an unbroken line with repaired segments shown, not hidden. A practice life with
visible repairs in it is what a real one looks like.

---

## 4. Study — the safest place to put the strongest mechanics

Everything here is a verifiable fact about knowledge. None of it touches conduct.

- **Mastery per vow set**, driven by the FSRS scheduler in `STUDY.md` §3. Bronze/silver/gold
  or whatever suits — this is recall, and recall is measurable.
- **Unaided-recitation badges.** "Can recite the eight branches from memory" is a claim about
  a skill, checkable by the whole-list free-recall card. Safe to badge, satisfying to earn.
- **The codex.** Corpus entries unlock as they are studied — definition, then four branches,
  then exceptions, then sources. Collection mechanics are strong, and here the collection is
  literally the point of the app.
- **Study XP.** Cards reviewed, sets mastered, folios read. Accumulates, never decays,
  never compares.

If Adam wants the loudest possible game layer, put it here. Nothing in this section can hurt
anyone.

---

## 5. Six checkpoints a day, and the rotation behind them

The user picks how many checkpoints (default 6) and at what times. Sensible defaults anchor
to the day's real structure — dawn, mid-morning, solar noon, mid-afternoon, dusk, before
sleep — with dawn and solar noon computed, not clock times (`PLATFORM.md` §3).

At each checkpoint, one vow set is presented with one or more of its items, and the user
records against them.

**The rotation is implemented and tested: `tools/rotation.mjs`.** It guarantees:

1. **Every held set is touched every day.** This was the requirement, and it holds for any
   number of sets up to the number of checkpoints.
2. **Spare slots go to sets in proportion to their size**, so a large set is not starved by
   an equal split.
3. **Items cycle** — every item in a set is seen once before any is seen twice.
4. **Large sets present a short run rather than one item.** This was the fix for a real
   problem the first version exposed: with six sets and six checkpoints the daily floor eats
   every slot, and a 253-item monastic set would take 253 days to come round. Presenting six
   at a time brings that to 43 days — and it is what a practitioner does anyway. You review a
   section, not vow 137 in isolation.
5. **The plan is a pure function of the day index.** No stored cursor. It survives reinstall,
   restore and a device swap, and there is nothing to sync and nothing to leak — which
   matters for `THREAT-MODEL.md` as much as for reliability.
6. **More sets than checkpoints degrades honestly.** The floor becomes "at least once every
   *n* days" and the app says so, rather than silently dropping a set.

Measured cycle times, from the tool's own demo:

```
lay practitioner        ten deeds 5d · one-day vow 4d · five lay vows 3d
lay + bodhisattva       ten deeds 8d · one-day 7d · lay 5d · bodhisattva 13d
ordained, full corpus   ten deeds 10d · one-day 8d · lay 5d · bodhisattva 32d
                        secret 41d · monastic 43d
```

So a fully ordained practitioner running six checkpoints sees **every vow they hold, all
371 of them, inside about six weeks** — while still touching every set every single day.

Gamify the checkpoint itself: completion state per checkpoint, the day's six as a visible
set, the chain in §3. **What the checkpoint records is still the five-kind observation model
from `CLAUDE.md` — the app never fills one in, and completing a checkpoint means *you
answered*, never *you did well*.**

---

## 6. The one hard warning

**Never build a level system that maps to path or attainment.**

Not "Level 7: Path of Seeing." Not bhūmi progression. Not any ladder whose rungs are stages
of realization.

The reason is specific and severe: **a false claim of spiritual attainment is the fourth root
branch of the one-day vow** (`one_day_04_lying_attainments`), and it is among the gravest
things in the corpus. An app that assigns a user a realization level, and a user who then
displays or repeats it, has been walked into precisely that. The app would be manufacturing
the downfall it exists to help people avoid.

Levels may map to **study** ("Corpus: 62% mastered") and to **volume** ("Accumulations: 3 of
5 complete"). Never to attainment. This is a hard rule and it goes in `CLAUDE.md`.

The same reasoning rules out anything that displays a user's conduct to another person.
Cooperative group *accumulation* — a retreat working toward a million mantras together — is
traditional and fine. A leaderboard of who kept their vows is the one mechanic that is both
strongly motivating and clearly harmful, and it is the only thing in this document I would
refuse outright.

---

## 7. Merit dedication — the mechanic worth inventing

A conventional game accumulates currency for the player. This one shouldn't, and the
tradition supplies something better.

**Dedication (*bsngo ba*) is the spend.** Practice accumulates; the loop *completes* when the
user dedicates it — to a named person, to a situation, to all beings. The app records the
**dedication**, not a balance.

Why this is worth building rather than clever:

- It is the traditional close of every practice session, so the mechanic teaches the form
  rather than decorating it.
- It gives the accumulation somewhere to go, which is the thing accumulation systems always
  lack.
- **The currency only counts when given away** — which is a genuinely unusual loop, and it
  happens to be a design that cannot be turned into a status display, because the balance is
  never the point.

Dedications to a named person are the most emotionally significant thing this app could hold
and the most sensitive. On-device only, per `THREAT-MODEL.md`, and never in a notification.

---

## 8. Calendar events

The Tibetan calendar (`STUDY.md` §2) supplies naturally occurring event days — full moon, new
moon, the great holy days. Surface them, mark them, let accumulation on those days be noted.

Subject to **RF-40**: published merit multipliers disagree by three orders of magnitude
(×100,000 up to ×300 million). The app **never computes or asserts a multiplier**. It shows
each figure as a sourced editorial claim, attributed, with the disagreement visible. An event
day is a fact about the calendar; the multiplier is a claim in a text.

---

## 9. The dial

`gamification_intensity`, defaulting to **full** because that is what was asked for:

| Level | What is on |
|---|---|
| **full** *(default)* | everything in §§2–5, 7, 8 — chains, mastery, codex, XP, badges, events |
| **moderate** | accumulation, study, calendar. Chain shows current state only, no length. |
| **quiet** | counts and study progress only. No chain, no badges, no XP. |
| **off** | the app in `SPEC.md`. |

Two rules that hold at every level, because they are the ones the research is actually about:

- **Nothing ever zeroes.** Repair restores; it does not restart. §3.
- **Nothing ranks a person against another person, ever.** §6.

A user who finds the layer is making them anxious can turn it down without losing their
record — the counts, the chain history and the study state are all preserved across levels.
That is the difference between a setting and a punishment.

---

## 10. What goes in CLAUDE.md

Rule 15 — **never build a level, rank, or badge that maps to spiritual attainment.** §6.
Rule 16 — **nothing zeroes; damage is repaired, never reset.** §3.
Rule 18 — **no mechanic ever compares one person's conduct to another's.** §6.
(Rule 17 is the lattice rule, added later — it governs `data/axes.json`, not this document.)

And an amendment to the non-goals in `SPEC.md`: gamification of *study, accumulation and
attendance* is now in scope. Gamification of *moral conduct* remains out, and that line —
not the presence or absence of game mechanics — is what the rules above protect.
