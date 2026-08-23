# OBSERVANCE.md — Dompa

How other traditions' apps solved the two problems this one has: **presenting a contested
boundary without adjudicating it**, and **designing a record of moral conduct that does not
harm the person keeping it**.

Sourced survey, August 2026. **UNVERIFIED** marks a claim from a source that could not be
fetched at the primary.

---

## 1. Name every boundary after the opinion that produced it

This is the strongest engineering idea in the project so far, and it is thirty years old.

The KosherJava zmanim library has **no unqualified getter for any contested time**. There is
no `getSofZmanShma()`. There is:

```
getSofZmanShmaGRA()                          getSofZmanShmaMGA72Minutes()
getSofZmanShmaMGA16Point1Degrees()           getSofZmanShmaBaalHatanya()
getSofZmanShmaAlos16Point1ToSunset()
getSofZmanShmaAlos16Point1DegreesToTzaisGeonim7Point083Degrees()
getChatzos()                                 getChatzosHayomAsHalfDay()
```

Note the last pair. Even **noon**, which sounds unambiguous, has competing definitions —
true solar transit versus the midpoint of the halachic day. Dompa's solar-noon boundary has
exactly this problem and I had not seen it.

Note also `…Alos16Point1ToSunset` versus `…Alos16Point1DegreesToTzaisGeonim7Point083Degrees`:
even the *composition* of two contested endpoints is named, because the proportional hour
depends on which day-span you measure.

**The API makes it impossible to compute a contested time without naming whose reading you
used.** That is rule 3 of `CLAUDE.md` enforced by the type system rather than by discipline.

### What this means for Dompa

**A boundary is a record, not a number:**

```
{ instant, opinionId, parameters, derivation: Primary | Fallback | UserOverride, citation }
```

**and the render layer must refuse to display a bare instant.** This is the same move as
`check_tibetan.py` — convert a rule people are supposed to remember into one the build
enforces.

**A boundary rule is a tagged union, not a float.** The Islamic corpus proves conventions
differ *in kind*, not only in value: the AlAdhan API ships 23 named conventions where some
are depression angles (18°), some are fixed intervals (Umm al-Qura: Isha = 90 minutes after
Maghrib, 120 in Ramadan), and one is a fitted empirical function with no angle at all. So:

```
Angle(degrees) | FixedInterval(minutes) | ProportionOfNight(fraction)
              | EmpiricalFn(id) | UserOverride(minutes) | Observation(test)
```

That last variant is Dompa's own: RF-06 raises the possibility that dawn is not an angle at
all but a test the holder performs — the light by which the lines on the palm become
visible. The union has to be able to express "go and look."

**And one convention can redefine the day.** AlAdhan's Tehran and Jafari methods carry
`Midnight: "JAFARI"` — choosing a convention changes the *day division itself*, not just one
time. Dompa's dawn-to-dawn day is exactly that kind of object.

---

## 2. Regime changes must ramp, not jump

The Muslim World League Fiqh Council spent 2008–2009 — meetings in Riyadh, a conference in
Brussels with scholars and astronomers, ratification in Mecca — on the high-latitude
problem, where the phenomenon a rule refers to simply does not occur. Two details from what
they adopted are worth more than the algorithm:

> "If the above mentioned procedure is used directly in the first day the Isha/Fajr
> disappears, then there will be a big difference in time … Instead, at the beginning of the
> disappearance period, the alternative Isha time is found by subtracting 5 minutes from the
> previous day … until there is no gap."

> "The alternative prayer times will be **marked by a special symbol** beside the prayer time
> to distinguish the actual times from the alternative times."

**Ramp, don't jump.** A discontinuity in a religious boundary is itself a harm — a person's
practice changes overnight for reasons that are an artefact of our model, not of anything
real. Applies directly to **RF-05**, and it is a better answer than the one I guessed at
(the app declines to compute). Declining is honest; ramping *and* marking is honest and
usable.

**Mark derived values.** A boundary produced by fallback must look different in the UI from
one produced by the primary rule.

Moonsighting Committee Worldwide adds a third move worth stealing: below 55° they compute
*both* a fitted function and the 18° depression, then take **"for Fajr, the later of the two
and for Isha the earlier of the two"** — the more cautious of two competing readings. That
is a rule for resolving contest *without adjudicating it*, which is precisely what Dompa
needs where two readings of a vow's boundary both stand.

---

## 3. Directional rounding

MyZmanim rounds asymmetrically by what the boundary *is for*:

> Sunrise, Earliest Talis, Earliest Mincha and Nightfall are **rounded later**, so "6:12"
> means "before 6:12." All other zmanim are **rounded earlier**, so "5:36" means "after 5:36."

Window-**openings** round late; window-**deadlines** round early. Both directions cost the
user a little time and protect the observance.

For Dompa: dawn is a *deadline* for the one-day vow's fasting branch and an *opening* for
the next day's vow. So **rounding direction is a property of the vow's relationship to the
boundary, not of the boundary itself.**

---

## 4. Certainty is not removed by doubt

Islamic law has a formal doctrine for Dompa's exact failure mode:
**al-yaqīn lā yazūlu bi-shakk** — certainty is not removed by doubt. Agreed across all four
Sunni schools. Applied: if you are unsure whether you broke your ablution, you did not;
repetitive doubt about whether you washed a limb is explicitly *not* grounds to repeat.

Independently, the Catholic pastoral literature on scrupulosity reaches the same rule.

**So: ambiguity resolves to the prior state, and the app never prompts a re-check.** That is
a design rule with religious warrant in two traditions, not merely a UX preference — and it
is the correct semantics for `unclear` in the observation model.

---

## 5. The scrupulosity literature — the highest-value section here

Scrupulous Anonymous is a Redemptorist ministry publishing on religious scrupulosity since
1964. Fr. Thomas Santa's *Ten Commandments for the Scrupulous* (2013) was rewritten from the
1968 original because scrupulosity is now understood as a form of OCD with a religious
manifestation. Verbatim:

> "Without exception, you shall not confess sins you have already confessed."
> "You shall confess only sins that are clear and certain."
> "You shall not repeat your penance or any of the words of your penance after confession —
> **for any reason.**"
> "If you doubt the earnestness of your sorrow in Confession, **consider the sorrow as
> having been adequate.**"
> "Examine your conscience for no longer than **three minutes each day**, and no longer than
> about ten minutes before you go to Confession."

Scrupulosity is present in roughly 5–33% of OCD patients and predicts poorer treatment
outcomes. The International OCD Foundation names religious reassurance-seeking explicitly,
including asking an AI "whether an intrusive thought makes you a bad Christian, Muslim, or
Jew," and notes that "reassurance is fleeting and is quickly followed by a resurgence of
perceived threat."

### Translated into requirements

| Pastoral rule | Product requirement |
|---|---|
| Only what is clear and certain | The record accepts only affirmative user assertions. **No "did you maybe…?" prompts, ever.** |
| Never re-confess what is closed | **Past days close.** Editing remains possible but is deliberately unrewarding: no re-review flow, no "your week in review", no notification that reopens a settled record. |
| Do not repeat penance, for any reason | No mechanic to redo or improve an already-recorded day. |
| Consider the sorrow adequate | **Never ask the user to rate sincerity, effort, or quality of intention.** |
| Three minutes daily | **Time-box the entry.** Under a minute, and do not offer a longer path. |
| Same confessor | Continuity over novelty. Argues against rotating content, fresh challenges, varied prompts. |

**And: no reassurance surface anywhere.** No "was that okay?", no adjudication, no re-check
loop, no per-day detail view that rewards revisiting. This is the clinical rationale behind
`CLAUDE.md` rule 10 — an AI that will answer "did I break it?" is a compulsion vector, not
a feature.

---

## 6. The record model — what to change

### Exemption is a first-class third state

Not kept, not missed — **a state in which the obligation does not apply.** Pillars ships a
menstruation pause; watchOS 11 added Pause Rings (up to 90 days, streaks preserved) for
rest, injury, illness and travel; Gentler Streak has rest, illness and vacation days.

Dompa has real cases: illness, the exceptions already in the corpus, a vow that has expired,
a restraint superseded by a stricter one from another vow (the lattice in `FEATURES.md`
Part II computes exactly this).

### Shortfalls become a dischargeable ledger, with a reason

Pillars: *"log your missed fasts **with the reason** and then tick them off when you make
them up."* A missed obligation becomes an open, dischargeable item with an attached cause —
never a permanent negative mark.

This maps directly onto the four forces and the repair procedures already in the corpus, and
it is simultaneously the countermeasure to the mechanism in §7. **I think this is the single
most important structural borrow in this document.**

### Proposed synthesis, replacing the one in FEATURES.md Part VI

| kind | meaning |
|---|---|
| `kept` | in play and held |
| `exempt` | the obligation did not apply — expired, superseded, an exception in the corpus |
| `unclear` | the user does not know. **Resolves to the prior state (§4). The app never re-asks.** |
| `raised` | the user has something to bring to a teacher. Optional sealed text. Not an admission. |
| `discharging` | a repair is open, with a reason attached and the applicable procedure. Closes when the user closes it. |

`discharging` is what makes this better than my earlier proposal: it gives the user a place
to put the thing that happened, *and* a way out of it, without the schema ever holding a
confession. The reason field forces situational attribution, which is the point of §7.

---

## 7. Why streaks specifically, with the real citations

The mechanism is the **Abstinence Violation Effect** (Marlatt & Gordon). After a single
lapse, when the person attributes it to **internal, stable and global** causes — lack of
willpower, "I'm just this kind of person" — guilt and loss of self-efficacy convert a
*lapse* into a *relapse*. Relapse Prevention's therapeutic move is to redirect attribution
toward controllable situational factors.

**A streak counter is an AVE amplifier.** It renders the lapse as global ("everything you
built, gone") and stable ("back to zero") — the two attributions the clinical literature
exists to break.

Corroborating, from CHI:

- **Renfree et al., CHI '16** (n=16, qualitative): streaks introduce *dependency* and
  therefore fragility; extrinsic reward "negate[s] the development of automaticity by keeping
  a behavior as goal focused." The quote that matters most here — P14: *"I wasn't doing them
  and I don't want to face up to the fact I'm failing … but then I can get in a mode where I
  **stop doing any of them**."* That is the avoidance cascade, observed.
- **Stawarz et al., CHI '15** (4-week experiment + 115-app review): reminders supported
  repetition but **hindered** habit development; event-based cues increased automaticity;
  **positive reinforcement was ineffective.** → anchor to events (dawn, solar noon, the act)
  rather than clock-time nags, and do not expect a reward layer to help.
- **Lally et al., 2010** (n=96, 12 weeks): *"Missing one opportunity to perform the behaviour
  did not materially affect the habit formation process."* This is the empirical refutation
  of the streak's premise — the counter asserts a single miss resets progress; the evidence
  says it does not.

**Two honesty requirements if we ever publish this argument.**

First: **streaks demonstrably do work on religious practice.** Renfree's P10 was at a
340-day prayer streak and said the streak was what sustained it. So the argument against
them must be a *values* argument — they corrupt the motive, corrupt the data, and amplify
the cascade — not an efficacy argument, which would lose.

Second: Instagram hid like counts on wellbeing grounds and its own head conceded there was
"no rigorous research that suggests Likes are bad for people's well-being"; the controlled
study found limited effects. **Do not over-claim that removing metrics improves outcomes.**

Third, and this one is about our own integrity: several widely-repeated statistics in this
area — "streak anxiety was the leading reason users abandoned habit-tracking apps",
"63% more likely to abandon after missing a day" — **appear to be fabricated**, with no
traceable source. They look like garbled restatements of Renfree 2016. **Do not cite them.**

---

## 8. Precedents

**Apple, watchOS 11 Pause Rings (2024).** Nine years after shipping Activity Rings, Apple
conceded the streak's failure mode outweighed its motivational value and added pausing for up
to 90 days with awards preserved. The strongest big-company reversal available.

**Gentler Streak** (Apple Design Award), from their own published design notes:
> "Statistics are just numbers. Without knowing how to interpret them, they are meaningless.
> We wanted to change that and focus on the humanity."
> "It guided but it didn't push."
> "We want it to feel like **a compass**."

**Plum Village** — the closest Buddhist precedent. Non-profit, donation-funded, no paywalls,
no ads, and independently confirmed to have **no meditation counters, no streaks, no
milestones, and no comparison to others.** Framed in-tradition as *dāna*: the teaching is
given, not sold.

**A developer post-mortem**, mental-health domain, two arguments that transfer verbatim:
> "People start logging to maintain their streak rather than because they have something
> meaningful to record." → **the streak corrupts the data.**
> "The person who stops logging for a week isn't 'failing at self-care.' They might be in an
> episode." → **absence of a record is not evidence of failure.**

**The Lombardi precedent.** *Confession: A Roman Catholic App* received an imprimatur — the
content was ecclesiastically approved — and then the Vatican spokesman drew the line
publicly: the sacrament "requires the personal dialogue between the penitent and the
confessor" and "cannot in any way be replaced by a technology application."

**Steal the two-part structure:** get the corpus reviewed and attributed to named teachers,
and state prominently, in the app's own voice, what the app is **not** — not a preceptor,
not a ruling, not the sangha, not a substitute for confession to a person. Authority attaches
to the content, never to the software.

**And the gap worth filling.** No religious observance app appears to have published design
thinking about avoiding punitive self-examination, and one gamification practitioner put the
general problem well: *"that reverse move is invisible in the case-study canon because no one
writes up the day they removed the leaderboard."* Dompa publishing a rigorous account of why
it has no streaks would be a genuine contribution.

---

## 9. Library note

**Adhan** (Batoul Apps, **MIT**) is the reference implementation for solar religious
boundaries, with first-party Swift, Java/Kotlin and JS ports and — the part worth copying —
a **shared cross-language test-data repository**. If Dompa's boundary engine is contested,
the fixtures are the contract, and they should be a separate versioned artefact that any
reimplementation must pass.

**KosherJava is LGPL-2.1**, confirmed from the source header. Dynamic-linking-friendly; a
real question for a statically linked mobile binary. Not researched further — **get it
reviewed before vendoring.**
