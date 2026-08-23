# Dompa — Functional Specification v0.2

## 0. Thesis

Morality is primary. The vow is supreme among virtues not by devotional emphasis but by
a technical claim about karmic mechanics: the vow is a *continuum*, not an event. It
generates while you sleep. The app exists to make that continuum visible, legible, and
livable.

Two consequences run through every screen below.

**The record is of keeping, not of breaking.** If the continuum is the claim, then the
overwhelming majority of what there is to record is that it held. An app that logs only
failures is arguing the opposite of its own thesis. See `CLAUDE.md` rule 6.

**The ground floor is complete.** Someone who holds no vows, watching the ten deeds, is
using the finished product, not a trial of it. See `CLAUDE.md` rule 7.

---

## 1. Screens

### 1.1 Onboarding — "What do you hold?"

A ladder walk, bottom to top. For each tier the user declares: *hold it / don't / want to
learn about it*. Output is a `HeldVowProfile` that gates the entire content tree.

**The first rung is "nothing yet, and that is a complete place to stand."** Choosing it
opens the Ten Deeds Observatory as a finished app. No upsell, no locked previews, no
progress indicator implying they are 10% of the way somewhere.

Attestation screens for `novice` and above, and for `secret`. Plain language:
> These vows are traditionally explained only to those who have received them. This is not
> a paywall — it reflects how the tradition transmits them. You'll still find an overview
> and links to formal courses.

The `secret` attestation is affirmative and specific: the user states the lineage of
empowerment received, and the date if known. On device only, never synced, withdrawable.
See `CLAUDE.md` §The empowerment attestation for the full requirements, including the
test that must fail if a debug bypass is compiled into release.

Re-runnable at any time. Taking a new vow is a first-class event, not a settings change.

### 1.2 Ten Deeds Observatory — the ground floor

Source: `data/ten_deeds.json`. Ungated, complete, and the entry point for most users.

- **The ten, in three groups** — three of body, four of speech, three of mind. Each deed
  shown from both standpoints at once: the non-virtue to abandon and the virtue to
  cultivate, side by side. Neither is the primary framing; the pairing *is* the teaching.
- **Deed detail** — definition, illustration, the four branches unflattened, the four
  results (ripened, experience congruent, action congruent, environmental), and the
  positive counterpart with its own practice note.
- **Observation.** Tap any deed to record the five-kind observation — `kept` / `exempt` /
  `unclear` / `raised` / `discharging`. See `CLAUDE.md` rule 6.
  The deeds of mind especially — nothing outward happens with coveting or ill will, which
  is exactly why a person cannot see them in their own day without deliberately looking.
- **The bridge.** Each deed carries an `under_vow` note saying what changes when the same
  abstention is held under vow. Rendered as a quiet aside, never a prompt.

Non-goals here: any indication that this tier is preliminary.

### 1.3 Checkpoints — the day's rhythm

The user chooses how many times a day to check in (**default six**) and at what times.
Defaults anchor to the day's real structure — dawn, mid-morning, solar noon, mid-afternoon,
dusk, before sleep — with dawn and solar noon computed rather than clock times.

At each checkpoint one vow set is presented, with one or more of its items, and the user
records the five-kind observation against them. **The app never fills one in, and completing
a checkpoint means *you answered*, never *you did well*.**

The rotation is implemented and tested in `tools/rotation.mjs`. It guarantees every held set
is touched every day, gives spare slots to larger sets in proportion, cycles every item
before repeating any, presents large sets as a short run rather than one item at a time, and
is a pure function of the day index — no stored cursor, nothing to sync, nothing to leak.

A fully ordained practitioner at six checkpoints sees every vow they hold — all 371 — inside
about six weeks, while touching every set daily. See `GAMIFICATION.md` §5 for the measured
cycle times.

### 1.4 One-Day Vow loop — the app's engine

This is the recurring feature. Someone holding nothing else can run this indefinitely,
and it is the training ground for eventually taking something lifelong.

- **Dawn ceremony flow.** Refuge → motivation → the eight branches recited → confirmation.
  Timestamped. Sets `expires_at` = next local dawn.
- **Eight branches**: four root (killing, stealing, all sexual activity, false claim of
  attainment), three subsidiary (intoxicants; song/dance/ornament/perfume; high or
  luxurious seats), one fasting branch (no solid food after midday).
- **Live day view.** Hours remaining. Midday marker for the fasting branch. Each branch
  tappable to its full record, and each branch observable at any point in the day.
- **Dusk review.** Non-judgmental. "How did each branch go?" Defaults to nothing selected;
  never pre-fills an answer. Feeds the karma engine.
- **Calendar multipliers.** Full moon, new moon, eclipse days surfaced automatically with
  the textual basis for the multiplier stated, not just asserted.
- Notifications: dawn offer, midday fasting marker, dusk review. Each independently
  disableable, and none of them says anything evaluative.

**Midday is true solar noon at the user's coordinates, not clock noon.** The two differ by
up to about an hour under daylight saving plus longitude offset within a zone, and the
error runs one way: clock noon in the western part of a zone in summer is late, so a
practitioner eats past the boundary believing they are inside it. One function,
`dayBoundaries()`, owns both this and dawn. Dawn is civil twilight begin — an astronomical
approximation of the traditional test, and the Settings screen says so rather than
implying precision the calculation does not have.

### 1.5 Vow Browser

Every vow in the corpus as a record. Filterable by tier, by set, by "vows I hold."
Search across Tibetan, ACIP, English, and Sanskrit.

Record layout:
- Name (Tibetan / ACIP / pronunciation / English per HGM)
- Root text line + folio, with commentary excerpt
- **Definition** (mtshan nyid) and **illustration** (mtshan gzhi)
- Exceptions and qualifying conditions
- What constitutes a complete transgression
- Four-school ontology
- Related vows across tiers, and related deeds in the ten
- **Alignment.** A record at `unverified` says so, in plain words, on this screen. It must
  not look identical to one checked against HGM.
- Where a `review_flag` sits on a field, the field renders with the flag's question
  attached. A flagged value is shown with its uncertainty, never silently.

### 1.6 Four-School Ontology screens

Required on every tier. What *is* a vow?

- **Vaibhāṣika** — non-revealing form (avijñapti-rūpa): actual subtle matter, a real
  physical continuum initiated at the ceremony.
- **Sautrāntika** — no such substance; a seed planted in the mental continuum by the
  intention to abstain.
- **Cittamātra** — that seed, held in the foundation consciousness; the objects abstained
  from are one nature with the mind perceiving them.
- **Prāsaṅgika** — a mere absence, a non-affirming negative: the ongoing not-doing,
  imputed on a continuum. Weakest ontology, strongest ethics — precisely because it is
  empty, it can be taken, lost, and restored.

Note that the ten deeds do **not** carry a four-school panel. The schools differ on the
nature of a vow, not on the enumeration of the deeds. Adding one there would imply a
divergence the sources do not draw.

### 1.7 Downfall Analyzer

A situation goes in. Returns:
1. Which of *your held* vows are in play
2. Whether an exception clause applies
3. Which of the four branches of the deed are present (basis, intention — recognition,
   motivation, affliction — action, completion)
4. **For bodhisattva and tantric vows only:** which of the four binding factors
   (*kun nas dkris pa bzhi*) are present, and whether the window held
5. Degree as the texts describe it: complete downfall / gross / minor / not a transgression
6. The specific repair procedure, with timer where the texts specify one

Decision-tree engine, deterministic, fully traceable — every node cites its source. The
output is *always* framed as "the texts say," never "you have broken."

Specific prohibitions, so nobody optimises them away later. No boolean named `isBroken`.
No code path emitting a verdict. No red state, no badge, no notification. `unclear` is
answerable at every step and propagates rather than defaulting. If all factors come back
present, the card says all factors came back present, and stops. The user knows what that
means, or has a teacher.

The four binding factors must not appear on freedom-vow analyses at all — they are not the
frame for that class of vow, and showing them would teach a category error.

Nothing on this screen leaves the device.

### 1.8 Karma Engine

Source: `data/karma_engine.json`. Four frames, shared by every other screen:

- **Four branches of a deed** — the analytic frame, used by the Analyzer and the ten deeds.
- **Four binding factors** — with their scope limits stated, not implied.
- **Four forces of purification** — a guided flow. The third force (restraint) is where
  users overreach; the UI should make a short honest resolve the easy one to enter, not
  the lifetime one.
- **Weight factors and the multiplying field** — why the same act is not the same karma
  twice. The field cuts both ways and both must be shown: the multiplier that makes a harm
  heavy makes a kindness heavy.

### 1.9 Continuum

Observations over time. A sequence of days, not a streak — each day shows what was held and
what was recorded, with no aggregate, no longest run, no percentage, no heat map. The word
"streak" does not appear in this codebase.

What this screen is really drawing is the question the four schools disagree about: what
persists from dawn to dawn, and whether it is one thing or a series. Do not let the visual
design answer it.

### 1.10 Vow Debate mode

Reuses the Rigs Lam FSM. Vows are ideal debate material: tight definitions, formalized
exceptions, clean counter-illustration structure. The Analyzer is already a debate —
thesis, reason, pervasion — so the state table is the reusable part, not a second engine.

### 1.11 Sources and the deviation register

Every root text, commentary, and folio the corpus cites. Plus the **deviation register**:
every record with a `DEVIATION` marker, its justification and authority, listed openly.

The register also lists everything still `unverified`. That list is currently the whole
corpus. It should shrink, and anyone should be able to see whether it is — which is why it
is a screen and not a comment in a JSON file.

### 1.12 Course Links

Table mapping tier → ACI course numbers → external URL. Locked tiers surface this
prominently as the legitimate path forward. ACI 7 is The Bodhisattva Vows; the rest of the
mapping is an open decision, not a guess.

---

## 2. Data model

See `data/vow.schema.json`. Core entities:

- `Vow` — a single vow record
- `Deed` — one of the ten, carrying both its non-virtuous and virtuous standpoint
- `VowSet` — the enumerated set a vow belongs to (e.g. 18 bodhisattva roots)
- `Tier` — a rung on the ladder
- `HeldVowProfile` — what this user holds, with dates
- `VowInstance` — a time-bound holding (one-day vows create one per day)
- `Observation` — `kept` / `strained` / `departed` / `unclear`, against a vow or a deed
- `Source` — root text + commentary + folio
- `SchoolPosition` — one of four, attached to a Vow or Tier
- `Frame` — a karma-engine frame (four branches, four binding factors, four forces, weights)
- `Downfall` — factors, degree, repair
- `ReviewEntry` — dusk review record

Build-time gates, both of which must run in CI:

- `node tools/validate.mjs` — schema and corpus invariants
- `python3 tools/check_tibetan.py` — every Tibetan string round-trips to its ACIP field

---

## 3. Non-goals

- Gamification of moral conduct. **Amended:** gamification of *study, accumulation and
  attendance* is now in scope at full strength — see `GAMIFICATION.md`. What stays out is
  any mechanic that scores, ranks or badges a person's conduct, and any counter that resets.
- No social feed. No sharing of held vows or observations.
- No AI-generated doctrinal content at runtime. All content is authored and cited.
- The app does not determine that a downfall occurred.
- No aggregate score over observations, of any kind, under any name.

## 4. Privacy

Held vows are among the most sensitive data a person could store. Observations are more
sensitive still. Default: on-device only. No analytics on vow content, deed content, or
observations. The empowerment attestation never leaves the device under any setting. If
sync ships, it is opt-in with an explicit explanation.
