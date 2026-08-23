# FEATURES.md — Dompa, design exploration

Companion to `SPEC.md`, which says what to build. This says *why these and not the
obvious ones*, and proposes the features that follow from taking the app's own thesis
seriously rather than from taking mobile-app convention seriously.

Read `CLAUDE.md` first. Nothing here overrides a hard rule; several things here exist
because of one.

---

## Part I — The inversion

Every design decision below falls out of one observation.

The app's thesis is that a vow is a **continuum**: it generates while you sleep, through
every hour nobody was watching. If that is true, then the app's job is to make visible
something whose defining property is that it happens without attention.

Almost every idiom of mobile app design does the opposite. Streaks, notifications,
progress rings, and engagement metrics all convert a continuous state into a series of
discrete performances that require your attention to exist. They would make Dompa argue
against its own thesis on every screen.

So the operating principle is:

> **Dompa should compete to be opened less.** A user who opens it twice a day, for ninety
> seconds each, and otherwise forgets it exists, is using it correctly. A user who checks
> it compulsively is being harmed by it.

This is not asceticism about features. It is a claim about which features are *load
bearing*. The three moments that matter are: the boundary (dawn, dusk), the three-second
lookup, and the occasional hour of study. Everything below is organised around those.

### I.1 The number that is not a streak

There is exactly one honourable counter in this app, and getting the distinction right is
worth the paragraph.

A **streak** counts consecutive successes and resets to zero on a failure. It creates loss
aversion, and its structural effect is to **punish honest disclosure** — the user who
admits a fault loses something, so the user learns not to admit faults. In an app about
moral self-examination that is not a minor UX flaw; it is a mechanism that corrupts the
practice the app exists to support.

**Continuum age** is a different quantity: the vow was taken on a date, and it has been
held since. It is a fact about the vow, not a score about the person. And critically —
under the texts, a damaged vow is *repaired*, not restarted. The continuum survives.

Which means the counter goes **up** through a repair. Honesty about a fault leads to
repair leads to the continuum continuing. The incentive points the right way, and it
points the right way because the doctrine does, not because we tuned it.

Rules that follow:

- Show continuum age for `until_death` and `until_buddhahood` vows only.
- **Never** show it for the one-day vow. Each day is its own continuum; a cross-day count
  is a streak wearing a robe, and it is doctrinally wrong as well as harmful.
- Never colour it, rank it, or compare it. It is a date, rendered as a duration.

---

## Part II — The restraint lattice

**Built.** `data/axes.json` and `tools/lattice.mjs`, gated by `--selftest` and by the edge
checks in `validate.mjs`. Eleven axes, 39 memberships across the 147, 14 strictness edges —
**and 8 of those 14 came back `undetermined`.** That ratio is the honest finding: the
sources mostly do not order these restraints, and a lattice that had ordered them anyway
would have looked far more useful and been quietly wrong.

What it produces, on real data. For a bodhisattva-vow holder the binding restraint on
truthful speech is master 136 — *never intentionally speaking a lie, even if only in jest,
to any single living being there is* — which subsumes both the freedom vow against lying
and the lay vow about spiritual realizations. That is not a fact anyone would compute by
hand across 147 entries, and it is stricter than what most holders think they are keeping.

The rest of this section is the original reasoning, kept because the design rationale still
governs.

This is the engineering core, and I do not think it would be specced from the outside.

A person holding several vows does not hold several independent lists. On any given axis —
killing, sexual conduct, speech, intoxicants — the vows they hold impose restraints of
**different strictness, with different durations, and different repairs**, and only one of
them is doing the work at any moment.

Worked case. A user holds the five lay vows for life, took the one-day vow this morning,
and holds the bodhisattva vows.

| Axis | Lay lifetime | One-day (expires at dawn) | Binding today | Binding tomorrow |
|---|---|---|---|---|
| Sexual conduct | no misconduct | **complete celibacy** | the one-day vow | the lay vow |
| Intoxicants | abstain | abstain | either | the lay vow |
| Coveting | *not covered* | *not covered* | the bodhisattva vows | the bodhisattva vows |

So the model is a **time-indexed partial order over restraints, grouped by axis**, and the
app computes:

1. **What binds me right now** — per axis, the strictest active restraint, and which vow
   it comes from.
2. **When that changes** — the next boundary at which the binding restraint shifts.
3. **Which repair applies** — departing from celibacy under the one-day vow is not the
   same event, with the same repair and window, as departing from it as a lay person. The
   lattice selects the correct repair procedure, which is otherwise a thing users get
   wrong constantly.
4. **Category errors** — a user applying a one-day rule after the one-day vow expired.
   The validator already refuses this class of error in the corpus; the runtime should
   refuse it in the user's reasoning, gently and as information.

Everything in Part III marked *(lattice)* is nearly free once this exists. Build it first.

**Risk.** Subsumption between restraints is a doctrinal claim, not a data-modelling
convenience. "Celibacy is stricter than no-misconduct" is safe. Others will not be. Every
edge in the order needs a source or a review flag, and where strictness is not determinate
the app shows both restraints rather than picking. Do not let a lattice's tidiness
manufacture a ruling.

---

## Part III — Features

Each: what it is, why it is not obvious, and what could go wrong.

### 1. Vow diff — "what changes if I take this" *(lattice)*

Before taking a new vow, show a diff against what is already held: which deeds newly come
under vow, which restraints tighten and to what, what the duration is (**and that freedom
vows end at death while bodhisattva and secret vows do not**), and what the repair
procedure becomes.

*Non-obvious because* every other app in this space treats taking a vow as an onboarding
step. It is the single most consequential action a user will ever take in the app, and
they currently take it with the least information. A diff makes an opaque commitment
legible without arguing for or against it.

*Risk:* must not read as a warning or a sales page. Neutral presentation, both columns.

### 2. The three-second lookup

The most frequent real interaction is not study. It is a person in a restaurant at 2pm
wanting to know whether tea counts, one-handed, offline, in fifteen seconds.

Design for that as the primary path: search across English, Tibetan, ACIP, Sanskrit, and
pronunciation, returning an answer card with the definition, the exceptions, and — where
the answer is contested — the contest, visibly.

*Non-obvious because* the natural instinct is to build the study app and let lookup fall
out of it. It does not; the ranking, the card layout, and the offline index are different
problems. And an app that is slow here will simply not be consulted, which means the user
guesses, which is the failure the app exists to prevent.

*Risk:* a fast answer card is exactly where rule 5 erodes. The card must never resolve a
flagged question, and it must never say "yes, that's fine."

### 3. The boundary as the app

Dawn and dusk are when this app matters, and they are ninety seconds each. Ship that as a
**widget and lock-screen presence first**, with the full app behind it.

*Non-obvious because* it inverts the usual build order — most teams ship the app and add
widgets in v2. Here the widget is the product and the app is the reference manual.

*Risk:* platform widget capability differs sharply between iOS and Android and constrains
the stack choice. See Part V.

### 4. Reverse debate — the Analyzer that cannot deliver a verdict

The Analyzer already walks the four branches. Extend it into the Rigs Lam form: **the app
takes a position and the user must refute it.** "This was a complete downfall, because all
four branches were present." The user answers *accepted* / *the reason is not established*
/ *it does not follow*.

*Non-obvious because* it makes rule 5 structural instead of a policy someone might later
optimise away. The app cannot deliver a verdict when the user always holds one side of the
debate. And it teaches the reasoning rather than the answer, which is the actual goal.

*Risk:* debate form is unfamiliar and can read as adversarial or as the app accusing you.
The framing copy has to carry a lot of weight.

### 5. The uncertainty ledger

`unclear` is a first-class answer everywhere in this app. Those answers should accumulate
locally into **a list of questions to bring to a teacher** — the app converting uncertainty
into an agenda rather than resolving it.

*Non-obvious because* every other design instinct treats "I don't know" as a dead end to be
minimised. Here it is the most valuable thing the user produces, and the correct
destination for it is a human being.

*Risk:* none, provided the list never leaves the device except by the user's deliberate
export. See 6.

### 6. Teacher support without surveillance

The tradition is teacher-centred. The obvious feature is a teacher dashboard. **Do not
build it, ever.**

Build instead: the user assembles a document — questions, observations they choose,
Analyzer cards they kept — and exports it as a file, by a deliberate act, once. No feed, no
account linkage, no revocable access, no "your teacher can see." The teacher receives a
document, as they would a letter.

*Non-obvious because* the refusal is the feature. A dashboard would be trivially
monetisable and institutionally popular, and it would convert a relationship of trust into
one of monitoring, which is a spiritual harm with a technical cause.

*Risk:* somebody will ask for the dashboard. The answer is in `CLAUDE.md`.

### 7. No-location mode

Solar noon shifts about four minutes per degree of longitude, so **city-level coordinates
are ample** — a tenth of a degree is twenty-four seconds of error. The app should therefore
(a) store only coarse, rounded coordinates, never a track, and (b) offer a path with **no
location permission at all**, where the user enters times or uses a locally published table.

*Non-obvious because* the natural design asks for precise location and never gives it back.
For a user in a country where religious affiliation is dangerous, a location permission on
a Buddhist app is itself a disclosure. And the astronomy simply does not need it.

*Risk:* none. This is strictly better than the obvious design.

### 8. Show me the doubt

A mode that surfaces every open review flag in the corpus, with its question and candidate
readings, and marks every record still `unverified` against HGM.

*Non-obvious because* it turns the project's internal honesty into a user-facing feature.
A user of any religious content app currently has no way to distinguish carefully sourced
material from confident invention. Dompa can simply show them. It also recruits the
audience most likely to close a flag — a user who knows the folio can tell us.

*Risk:* could read as the app being unfinished. Framing: this is what it looks like when
someone is not making things up.

### 9. Memorisation of enumerated lists

The corpus is enumerations: eight branches, ten deeds, four binding factors, eighteen
bodhisattva roots, fourteen tantric roots, 253 monastic vows. These are traditionally
memorised, and the tradition's own pedagogy is recall, not browsing.

*Non-obvious because* it looks like a flashcard bolt-on and is actually the thing that
turns a reference app into a study tool. It is also the one place where a scheduling
algorithm is appropriate — spacing repetitions is not gamification, provided it never
scores the person. (Research on the algorithm choice is out with a team; see Part V.)

*Risk:* must not acquire streaks by the back door. A review scheduler has a due date; it
does not have a record.

### 10. Low-light, one-handed, half-asleep

The dawn ceremony happens at 5am in the dark, one-handed, by someone not fully awake. The
dusk review happens tired. Neither is a daylight desk interaction.

**Corrected by research — see Part VI.** My first instinct was true dark plus a red-shifted
night mode. That is wrong for this audience. Dark mode is not straightforwardly better for
low vision: light-on-dark causes halation for the 30–60% of people with astigmatism, and
positive polarity measurably outperforms for reading. Our audience skews toward astigmatism
*and* toward photophobia, which pull opposite ways.

So: ship both polarities, never dark-only, never dark forced as "night mode", remember the
choice, and make switching a one-tap affordance on the reading screen itself. Where a warm
low-light mode is offered, give it a lightness floor well above true black rather than
red-on-black, keep glyphs at 7:1 against that ground, and name it by purpose ("preserve
night vision when leaving the room") rather than by colour.

Plus: large scalable type, controls in thumb reach, no bright confirmation flashes, and the
boundary interaction operable **without looking** — bottom-anchored, long-press rather than
tap, haptic confirmation.

*Non-obvious because* accessibility work is usually scoped as compliance. Here it is the
primary usage condition, and Tibetan's deep vertical stacks make type scaling a harder
problem than usual — Tibetan needs its own scale offset, not one global slider.

*Risk:* Tibetan rendering at large sizes and low contrast is genuinely difficult. This
constrains font choice, which constrains the platform. See Part V and Part VI.

### 11. Portable, owned, exportable records

The entire local store exports as a readable file the user owns. If the app is abandoned,
delisted, or the user leaves, the record survives.

*Non-obvious because* data portability is usually a compliance checkbox. For a record of a
lifetime commitment, it is closer to a moral obligation, and an app that can hold this data
hostage should not be trusted with it in the first place.

*Risk:* an exported plaintext file is exactly the artefact the threat model in Part IV
worries about. Export must be explicit, warned, and ideally encrypted at rest.

### 12. Co-observance without comparison

Taking the one-day vow together is common practice — households, retreats, groups. The
obvious build is a social feature. The correct build is: a **shared schedule of dates**, and
nothing else. No visibility into anyone's observations, no roster, no presence, no
comparison, no identity.

*Non-obvious because* the social layer is where every app in this category goes, and where
this one must not. What people actually need is to know the group is doing it on Tuesday.

*Risk:* pressure to add "just a little" visibility. There is no little.

---

## Part IV — Edge cases with doctrinal answers

Two boundary questions are now open flags in the corpus. Both are computational-looking and
neither is a computational question, which is why they are easy to miss and dangerous to
resolve in code.

**RF-04 — crossing longitudes mid-vow.** A one-day vow taken at dawn in Colorado, and the
holder flies to London. Which dawn ends it? Flying east, the vow can end after fourteen
hours; flying west, past thirty. There is a right answer and it is not ours to pick.

**RF-05 — high latitudes.** Where civil twilight does not end in summer, dawn is undefined
and solar noon is degenerate. Islamic prayer-time systems faced this first and at scale and
developed explicit conventions. **Borrowing their computation is not borrowing their
ruling**, and the app must not present a convention as though it were a finding. The likely
correct default is that the app declines to compute and says so.

Both are flagged `blocks_render: true`. An app that silently picks either has made a
doctrinal ruling inside a calculation, which is the most insidious version of breaking
rule 3.

---

## Part V — Platform

**This is now a live architectural decision, not an assumption.** `CLAUDE.md` specifies
SwiftUI + SwiftData, iOS 17+. Android changes that materially, and the decision turns on
two things that are unusual for this app:

1. **Tibetan script rendering.** Deep consonant stacks with subjoined letters, historically
   poorly supported on Android. This is the single highest-risk technical constraint in the
   project and it should drive the stack choice rather than be discovered after it.
2. **What actually shares.** The hard parts here are *logic* — the restraint lattice, the
   boundary calculations, corpus validation, the review scheduler — and logic shares well.
   The risky parts are *text rendering* and *platform integration* (widgets, notifications,
   watch), and those share badly in every cross-platform framework.

That shape argues for a shared core with native presentation rather than a single
cross-platform UI, but the recommendation is not final until the research lands. Four
research teams are out on: cross-platform stacks and Tibetan rendering; observance-app
design patterns and gamification harm; Tibetan calendar computation, spaced repetition, and
offline multi-script search; and privacy threat modelling, accessibility, and further
lateral features. Their findings go into Part VI.

---

## Part VI — Findings from research

Four teams. The first has reported; the others are still out and their sections will be
added as they land.

### VI.1 — Privacy, accessibility, and further lateral ideas

Security findings moved to their own document: **`THREAT-MODEL.md`**. It is not optional
reading — two apps in exactly this category have already caused real harm (Muslim Pro sold
location data that reached US Special Operations Command; The Pillar bought commercial app
data to out a Catholic priest, and a Catholic group later confirmed a program of buying app
data to trace clergy). Citizen Lab has documented a decade of targeted mobile attacks
against Tibetan organisations specifically. This is not a hypothetical threat model.

#### The finding that conflicts with your brief

Research recommends going further than the `Observation` model in `SPEC.md`: build a schema
with **no field capable of expressing "I broke X."** The only recordable object would be a
*question the user wants to raise*, with optional sealed text.

Why it is strong: it moves rule 5 from a UI policy that someone could later optimise away
to a **structural impossibility**. And it means that even a fully decrypted, fully compelled
database contains **no admission** — only the fact that someone had a question. Legally and
pastorally, a question and a confession are different objects.

Why it conflicts: you explicitly asked for the app to record where vows are broken as well
as kept.

**Proposed synthesis, for your decision:**

| kind | keeps your brief | keeps the finding |
|---|---|---|
| `kept` | ✅ recorded | carries no admission |
| `strained` | ✅ recorded | carries no admission |
| `unclear` | ✅ recorded | carries no admission |
| ~~`departed`~~ → **`raised`** | records that something happened, on this deed, on this day | it is a *question raised*, not a *fault admitted* |

You still get a record at the moment and place you asked for. What you do not get is a
database field whose contents are a confession. The user who wants to write the narrative
still can, into sealed text — but the app never *prompts* for one, and the structured field
never holds one.

**This is your call.** It is a real narrowing of what you asked for, in exchange for a real
property. Flagged rather than decided.

#### Design changes adopted

- **Idea 10 corrected.** Dark mode is not better for low vision — halation from astigmatism
  affects 30–60% of people, and positive polarity measurably outperforms for reading. Ship
  both polarities; never dark-only; never force dark as "night mode". Red-on-black almost
  certainly hurts reading and the rod/rhodopsin benefit is a *navigation* benefit, not a
  legibility one. **UNVERIFIED** — no evidence found either way for low-vision reading
  specifically; treat as reasoned inference.
- **Tibetan needs its own type scale.** Latin line-height defaults clip Tibetan stacks:
  normal Tibetan wants ≥1.8, mantra and dharani with complex stacks 2.2–2.4, against a
  Latin 1.5. Font `OS/2` metrics must accommodate the tallest valid stack or the OS clips
  at accessibility sizes. **Bundle a vetted Tibetan font; do not rely on the system one
  being present and correct.** Line breaking is at tsheg-bar boundaries, not characters.
  This lands squarely on the platform decision in Part V.
- **Screen readers need three channels, not one.** Wylie is an *orthographic* transliteration
  — it was never a pronunciation system — so a screen reader that speaks it as a word
  produces gibberish either way. Correct treatment: Tibetan tagged `lang=bo` with a real
  Tibetan voice; **Wylie spelled out verbatim** ("Wylie spelling: b, s, g, r, u, b, s"),
  because spelling a spelling is semantically right; phonetics read as speech in the user's
  own language. Ship a per-user default and a rotor action for the others — a blind
  Tibetan-literate monastic, a blind Western student, and a sighted low-vision user want
  three different behaviours. No published guidance on this exists; this is a genuine gap
  and arguably worth publishing about. Recorded in the `tibetan-terminology` skill.
- **One-handed, eyes-free boundary interaction.** ~49% of phone use is one-handed and 75%
  of interactions are thumb-driven. Primary action bottom-third and horizontally centred,
  bottom sheets over top bars, long-press rather than tap for accidental-activation
  resistance, haptic confirmation. The 5am interaction should not require looking.

#### New features worth adding

- **Self-imposed shield via Apple's Screen Time API.** `FamilyActivityPicker` returns
  **opaque tokens only Apple's frameworks can resolve** — we can apply a restriction the
  user chose while being *structurally incapable of learning what their temptation is*.
  That is exactly the property this app wants, and almost nobody uses the API this way.
  Caveats: needs the Family Controls entitlement (manual approval, reviewers associate it
  with parental control), the API is known-buggy, and **Android has no equivalent** —
  `UsageStatsManager` gives you actual app names, the opposite privacy property. Do not
  build the Android side symmetrically. Omit it, or offer self-imposed DND only.
- **The hand-back.** First-class, judgement-free support for formally *returning* a vow —
  which the pratimoksha system provides for, and which silent lapse is worse than. Every
  habit and commitment app assumes monotonic accumulation; supporting graceful exit is
  nearly unheard of and is pastorally important. **Do not ship this without lineage-holder
  review.** It is the one feature where getting the procedure wrong causes real harm.
- **Never name the practice.** The user assigns a private label to any tantric practice at
  setup. A decrypted database yields "the morning one" rather than a yidam's name. This
  serves samaya directly — an app displaying a deity's name on a lock screen is arguably a
  samaya problem in itself. Nudge at setup; do not enforce.
- **Scrupulosity guard.** If the reflection surface is opened repeatedly in a short window,
  the app reduces its own availability. An app that becomes *less* available the more it is
  used — precisely inverted engagement optimisation, addressing a documented failure mode
  of religious self-examination. Make it friction, not a lock; keep the counter a decaying
  in-memory value, never persisted.
- **Your own voice, from a good day, on a hardware button.** A line the user recorded
  themselves, bound to the iOS Action Button / Back Tap or an Android Quick Settings tile,
  firing without opening a visibly religious app. Grounded in implementation-intention
  research (pooled d ≈ 0.65 across 94 studies). The intervention content is the user's own
  past self, which sidesteps the app moralising at anyone. Risk: an audio recording of
  someone discussing their vows is the most sensitive object the app will ever hold, and
  playback in public is itself a disclosure — ship a haptic-and-text-only variant as the
  default.
- **Counting only where the tradition counts.** This dissolves the apparent tension between
  "no gamification" and the fact that Tibetan practice is full of counting. A liturgical
  count — ngondro accumulations, mantra repetitions — is a **target set by a teacher with a
  defined endpoint**, not an open-ended score. So: show the raw accumulated number and the
  target. Never a daily rate, a projection, a days-remaining, or a comparison.

#### The design precedent to study

**Sabbath mode.** The Zomet Institute has spent 45+ years engineering appliances and lifts
to be halachically usable — by *removing* capability rather than adding it. That is a far
better model for this project than any wellness app, and it is the closest existing
tradition of designing technology to obey a religious constraint.

**And a process recommendation:** *Confession: A Roman Catholic App* obtained an imprimatur
before launch, and framed itself explicitly as an aid to, never a replacement for, an
encounter with a person. Do the equivalent — lineage-holder review before shipping, not
after.

#### The critique to read before writing any marketing copy

Ronald Purser's *McMindfulness* argues that mindfulness was commodified by severing it from
its ethical and communal context. Purser is himself an ordained Zen teacher, which makes
the critique hard to dismiss. **A vow app is precisely the artefact that could re-sever
sila from sangha.** The teacher-relationship design — a document handed over once, never a
dashboard — is the answer to Purser, and it should be stated as such rather than left
implicit.

---

## Part VII — Build order implied by the above

1. **The restraint lattice**, with sources or flags on every strictness edge. Everything
   marked *(lattice)* depends on it, and it is the piece most likely to be got wrong late.
2. **`dayBoundaries()`** — dawn and true solar noon, offline, coarse coordinates, with the
   no-location path and an explicit refusal at high latitudes pending RF-05.
3. **The three-second lookup**, including the offline multi-script index.
4. **The boundary widget**, both platforms.
5. Ten-deeds ground floor and the one-day loop.
6. Vow diff, uncertainty ledger, show-me-the-doubt.
7. Analyzer, in reverse-debate form.
8. Memorisation.
9. Export, co-observance schedule.

## Part VIII — A strategic note, outside the app

The corpus itself — provenance-tracked, flag-carrying, machine-validated, with its Tibetan
generated rather than typed — may be more valuable than the application. Nothing like it
appears to exist publicly; the research on installable tooling turned up zero results for
this entire domain.

Publishing it under its own licence, separately from the app, would let others build on it
and would recruit exactly the readers most likely to close the open flags. The gated tiers
would stay out of any public release; the ten deeds, the one-day vow, and the karma engine
are already open by design.

Worth a decision. It is not a technical question.
