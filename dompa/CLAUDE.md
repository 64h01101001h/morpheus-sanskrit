# CLAUDE.md — Dompa (sdom pa) Vow Study App

Read this file first. It governs all work in this repository.

## What this is

An iOS and Android app holding the **complete vow corpus** of Indo-Tibetan Buddhism across six
source volumes, organized so that a person who has taken vows can (a) know exactly
what they hold, (b) understand each vow to definition-level precision, and
(c) run their daily life against it.

It is also, at its ground floor, usable by someone who holds no vows at all and only
wants to watch the ten deeds. That is not a marketing concession — see rule 7.

The organizing principle is **morality (tshul khrims) as primary** — not one perfection
among six, but the ground on which the rest stand. The thesis the app teaches, and which
every screen should quietly reinforce: *a virtue held under vow produces an unbroken
karmic stream; the same virtue without a vow produces merit only in its moment.*

## Stack — decided, see `PLATFORM.md`

**Kotlin Multiplatform for the shared core; native SwiftUI and Jetpack Compose for every UI
surface.** Android is in scope, so the previous iOS-only assumption is retired. The premise
that drove it — Tibetan renders badly on Android — was tested and is out of date; the shaper
handles it correctly. What decided it instead: the vow logic, corpus decoder and
`dayBoundaries()` must not diverge between platforms, and widgets, notifications and watch
are native work in every stack anyway.

- Kotlin Multiplatform core; SwiftUI (iOS, watchOS, WidgetKit) + Compose (Android, Glance,
  Wear OS)
- **Bundle Noto Serif Tibetan 2.103** (SIL OFL 1.1). Never rely on the system font — AOSP
  ships a 2018 build. Tibetan needs a **2.815 em line box**; no default will give it that.
- Room KMP 3.x or SQLDelight. **Not Realm** — end of life, 30 September 2025.
- Astronomy: Kastro (Apache-2.0) in commonMain. **The depression angle is a setting, not a
  constant** — see RF-06.

## Companion documents

| File | Covers |
|---|---|
| `SPEC.md` | the screens |
| `FEATURES.md` | design exploration, the restraint lattice, research findings |
| `THREAT-MODEL.md` | **required before any storage, permissions or notification work** |
| `PLATFORM.md` | stack decision, Tibetan rendering, fonts, astronomy, notification limits |
| `OBSERVANCE.md` | how other traditions present contested boundaries; the record model; scrupulosity |
| `STUDY.md` | offline search, the Tibetan calendar, memorisation, licensed text data |
| `GAMIFICATION.md` | the game layer, the checkpoint chain, and the rotation |
| `RESEARCH.md` | installable tooling survey |

## Legacy note

- SwiftUI + SwiftData, iOS 17+ (superseded — see above)
- Local-first. No account required. CloudKit sync optional, off by default.
- Content ships as bundled JSON, validated against `data/vow.schema.json` at build time.
- Shares engine services with **Rigs Lam** where possible (see Reuse below).
- See `RESEARCH.md` for the three agent skills worth installing before writing Swift.

## Hard rules

1. **Entitlement gating is not optional.** Monastic pratimokṣa detail and tantric
   commitment detail are gated behind an attestation of ordination / empowerment.
   Locked tiers show a scholarly overview + course link, never operative detail.
   This mirrors the tradition's own structure. Do not add a debug bypass that ships.
2. **Terminology is locked to HGM.** English equivalents come from the HGM Dictionary.
   Any deviation requires a `DEVIATION` marker in the content JSON with justification.
3. **No invented content.** Every vow record cites root text + commentary + folio.
   If a field is unknown, it is `null` — never plausibly filled in.
4. **Four-school breakdown is a required field**, not a nice-to-have. Every vow-level
   ontology screen carries Vaibhāṣika / Sautrāntika / Cittamātra / Prāsaṅgika.
5. **The app never tells a user they have broken a vow.** It reports which factors are
   present and what the texts say. Determination stays with the user and their teacher.
6. **The app records keeping, not only breaking.** This is an observation log, not a
   violation log — see below. A log that records only failures teaches a false picture
   of the practice and contradicts the thesis in the first section.
7. **The ground floor is a complete product.** A user who holds nothing, wants nothing,
   and only means to watch the ten deeds must never encounter a locked door, a prompt to
   take a vow, or a screen that treats them as partway up a ladder. See below.
8. **Tibetan is generated, never typed.** Every Tibetan string is produced from its ACIP
   field and must round-trip back to it. `tools/check_tibetan.py` enforces this and is a
   build gate. A hand-typed string is one nobody can check.
9. **Nothing leaves the device, and that must be checkable rather than promised.**
   On Android this is literal: no `android.permission.INTERNET` in the manifest, which any
   user can verify and which makes a network socket impossible. iOS has no equivalent
   declarative guarantee — the honest story there is "no networking code, verifiable by
   reproducible build," and we state the asymmetry rather than papering over it.
   Read `THREAT-MODEL.md` before touching storage, permissions, or notifications.
10. **Never run a language model over user content**, on device or otherwise. A model can
   be induced to produce the verdict rule 5 promises never to produce. This is not a
   performance or cost decision and is not revisitable on better hardware.
11. **Never accept a policy from a third party.** No MDM profile, no institution- or
   teacher-provisioned settings, no remote configuration of what a user must observe.
   Retreat centres and institutions will ask for proof-of-practice enforcement. The answer
   is no. Refusing to be evidence for a third party is a feature of this app.
12. **Never ask the user to rate sincerity, effort, or quality of intention.** No slider on
   how sorry they were, no "how focused was your practice." The pastoral rule is *consider
   the sorrow as having been adequate*; the clinical reading is that inviting that
   self-audit is the compulsion, not the cure.
13. **Past days close, and ambiguity resolves to the prior state.** Editing a closed record
   stays possible but is never surfaced, suggested, or notified — no re-review flow, no
   week-in-review screen, no reassurance surface anywhere. Where the user answered
   `unclear`, the app never re-asks. This has warrant in two traditions independently:
   *al-yaqin la yazulu bi-shakk* (certainty is not removed by doubt) and the Catholic
   scrupulosity rule against re-confessing what is closed. See `OBSERVANCE.md` §4–5.
14. **A boundary is a record, not a number.** Every computed boundary carries
   `{instant, opinionId, parameters, derivation, citation}`, and the render layer must
   refuse to display a bare instant. This is rule 3 enforced by the type system rather than
   by discipline — the KosherJava principle: there is no `getSofZmanShma()`, only
   `getSofZmanShmaGRA()` and `getSofZmanShmaMGA72Minutes()`. See `OBSERVANCE.md` §1.
15. **Never build a level, rank, or badge that maps to spiritual attainment.** Not path,
   not bhumi, not stages of realization. A false claim of spiritual attainment is the
   fourth root branch of the one-day vow; an app that assigns a user a realization level,
   and a user who then repeats it, has been walked straight into it. Levels may map to
   study and to accumulated volume. Never to attainment. See `GAMIFICATION.md` §6.
16. **Nothing zeroes.** Damage is repaired, never reset — for vows, for chains, for any
   counter the app displays. This is what the texts describe, and it is also what stops a
   progress display from punishing the honest disclosure the record depends on.
17. **The lattice never orders what the sources do not order.** `data/axes.json` marks every
   strictness edge `sourced`, `inferred`, or `undetermined`, and `undetermined` is
   first-class: where it appears the app shows both restraints side by side and presents
   neither as overriding. An inferred edge must carry a review flag. A tidy lattice that
   quietly picked a winner would be manufacturing a doctrinal ruling inside a data
   structure, which is the most insidious form of breaking rule 3.
   Related and repeatedly confused: **weight and scope are different orderings.** Taking
   from the Jewels is graver by field and narrower in scope at the same time. The lattice
   orders scope only; gravity lives in the weight factors.
18. **No mechanic compares one person's conduct to another's.** Cooperative accumulation
   toward a shared target is traditional and fine. A leaderboard of who kept their vows is
   the one mechanic that is both strongly motivating and clearly harmful.

### On rule 6 — observation, not violation

The unit of record is an **Observation**. Five kinds — revised from four after research;
see `OBSERVANCE.md` §6 for the reasoning and `FEATURES.md` Part VI for the decision Adam
still owes on it:

| kind | meaning |
|---|---|
| `kept` | in play and held |
| `exempt` | the obligation did not apply — expired, superseded by a stricter vow, or an exception in the corpus |
| `unclear` | the user does not know. Resolves to the prior state. **The app never re-asks.** |
| `raised` | the user has something to bring to a teacher. Optional sealed text. **Not an admission.** |
| `discharging` | a repair is open, with a reason attached and the applicable procedure. Closes when the user closes it. |

Three things this buys. `exempt` is a first-class state rather than an absence — a vow that
did not apply was not missed. `raised` gives the user somewhere to put what happened without
the schema ever holding a confession; a compelled database then contains the fact that
someone had a question, not an admission. `discharging` gives them a way *out*, with a
reason field that forces situational rather than global attribution — which is exactly the
mechanism a streak counter inverts.

Nothing here is ever entered by the app. That is rule 5 restated at the data layer.

Most of a practising life is `kept`, and the app should look like that. If the interface
makes `raised` or `discharging` the visually loud state, it has inverted the thesis: the
vow's whole claim is that it generates continuously, including through every hour nobody was
watching.

**Never aggregate observations into a score.** This is the one place the gamification layer
does not reach: chains count *checkpoints answered*, never *observations that came out well*.
See `GAMIFICATION.md` §1 for where the line falls.

### On rule 7 — the ground floor

`data/ten_deeds.json` is a complete, ungated product. The ten non-virtues and the ten
virtues, each from both standpoints — what is abandoned and what is cultivated — with the
four branches, the four results, and the four forces for repair. No vow required, nothing
locked, no ladder implied.

The bridge upward is the `under_vow` field on each deed, which states plainly what changes
when the same abstention is held under vow. That is the app's argument, made where a
beginner will actually meet it. It is an invitation, not a gate, and it must never be
rendered as a prompt, a nag, or a locked preview.

## Six volumes (content sources)

| # | Set | Root + commentary |
|---|---|---|
| 1 | Freedom vows (so sor thar pa) | Guṇaprabha, *Vinaya Sūtra*; Tsongkhapa, *Essence of the Ocean of Discipline* |
| 2 | Bodhisattva vows | Candragomin, *Twenty Verses*; Tsongkhapa, *Highway of the Bodhisattvas* |
| 3 | Secret vows | Aśvaghoṣa, *Root Downfalls*; Tsongkhapa, *Fruit Cluster of Attainment* |
| 4 | The Lama | *Fifty Verses on the Guru* |
| 5 | Ground of morality | Lam Rim ethics section; *Bodhicaryāvatāra* ch. 5 |
| 6 | Karma engine | Four branches of a deed; four binding factors; four forces; the multiplying field |

## Corpus files

| File | Contents | Gated | Status |
|---|---|---|---|
| `data/ten_deeds.json` | Ten non-virtues + ten virtues, both standpoints, four branches, four results | no | authored, 10/10 |
| `data/one_day_eight_branches.json` | The eight branches | no | authored, 8/8 |
| `data/karma_engine.json` | Four branches of a deed; **four binding factors**; four forces; weight factors and the field | no | authored, 4 frames |
| `data/vow_index.json` | **All 147 vows of the source booklet, verbatim** | no | complete, `matches_hgm`, sequence gated |
| `data/hgm_source.json` | The source edition, its citation system, and what has been read | no | D5 resolved |
| `data/axes.json` | **The restraint lattice** — which vows share an axis, and how they relate | no | 11 axes, 14 edges, 8 of them undetermined |
| `data/courses.json` | ACI course number to tier mapping | no | ACI 7 confirmed; the rest are empty slots |
| `data/vow.schema.json` | Record shape for vow-set documents | — | covers vow sets; ten-deeds and karma-engine schemas are a Phase 1 gap, structurally checked meanwhile |

Everything above ships `alignment: "unverified"` and is capped accordingly. See §HGM lock.

### The HGM lock, operationally

| `alignment` | Meaning | Ceiling |
|---|---|---|
| `matches_hgm` | Checked against HGM; folio recorded | its own tier |
| `deviation` | Departs from HGM; `DEVIATION` marker with justification required | its own tier, deviation visible on the Sources screen |
| `unverified` | Authored from general presentation, not yet reconciled | **overview tiers only — no commentary-tier render** |

**HGM is now in hand.** The source booklet — *THE VOWS*, adapted from "The Book," Geshe
Michael Roach and Lobsang Chunzin, Version 10 / 11-24-07 — has been photographed and
transcribed. All 147 of its vows are `matches_hgm` in `data/vow_index.json`.

The citation system turned out to be simpler than a folio scheme: the booklet prints a
master number 1–147 beside every entry. **Cite the master number.** Folio fields can stay
null permanently without blocking anything.

What remains `unverified`: the ten-deeds detail beyond its English terminology, the karma
engine frames that predate the source, and all eight one-day-vow records — the booklet has
no one-day vow section at all, which is RF-52.

The index is a distinct document kind and carries printed text and numbering **only**.
Definition, four branches, exceptions and the four-school panel are *absent*, not
null-filled, because the booklet does not give them. They arrive per vow as each is studied,
each with its own alignment. `RESEARCH.md` §4 describes the reconciliation pattern.

### The four binding factors

*kun nas dkris pa bzhi* — in `data/karma_engine.json`. What turns a transgression of a
bodhisattva or tantric vow into a full root downfall rather than a lesser fault, and the
spine of the Downfall Analyzer for those two classes.

Three things to get right:

- They apply to **bodhisattva and tantric root vows only.** Not to the freedom vows, not
  to the one-day vow, not to the ten deeds. Surfacing them on a freedom-vow screen would
  teach a category error.
- Bodhisattva roots 9 and 18, and tantric root 5, are immediate downfalls that do **not**
  require the four. Flagged `RF-20` pending confirmation.
- The window matters: all four must hold from immediately after the motivation arises
  through to immediately after the act completes. A factor that lapses inside that window
  means the four are not complete — which is the practitioner's opening, and the Analyzer
  should walk toward it rather than away.

## The ladder (drives onboarding + gating)

| Tier | Vows | Duration | Gate |
|---|---|---|---|
| `ten_deeds` | 10 + 10 | none — no vow taken | **open, and complete on its own** |
| `one_day` | 8 branches | dawn→dawn | open |
| `lay_partial` | 1–4 of five | lifetime | open |
| `lay_full` | 5 | lifetime | open |
| `lay_celibate` | 5 + celibacy | lifetime | open |
| `novice` | 36 | lifetime | ordination |
| `probationer` | novice + 6 | 2 years | ordination |
| `full_ordination` | 253 / 364 | lifetime | ordination |
| `bodhisattva` | 18 root, 46 secondary | until buddhahood | ceremony |
| `secret` | 14 root, 8 gross, 19 family | until buddhahood | **empowerment attestation** |

**Duration is the most under-taught distinction in the system.** Freedom vows end at death.
Bodhisattva and secret vows travel across lifetimes. Surface this prominently.

### The empowerment attestation

The `secret` tier requires an explicit affirmation before any operative detail renders.
Requirements on it:

- Affirmative and specific. Not a checkbox on a wall of terms. The user states that they
  have received empowerment in a named lineage, and the date if they know it.
- Stored on device only. Never synced, never transmitted, never analytics.
- Plain about why. The copy says this reflects how the material is transmitted, not a
  purchase. Some of these commitments are explained only after empowerment because
  reading them beforehand can itself be the harm.
- Reversible. A user can withdraw it and the tier closes again.
- **No debug bypass that ships.** Rule 1. Gate the bypass behind a compile flag that is
  off in release, and add a test that fails if it is on.

## Reuse from Rigs Lam

- Debate FSM + 22-move vocabulary → Vow Debate mode
- Reason Validator → exception-clause reasoning
- Cognition Classifier → not needed here; do not import
- ACIP transliteration + pronunciation rendering → import as-is

### Build gates — all seven, in CI

```
node tools/validate.mjs                                     # schema, corpus invariants, master sequence, lattice edges
python3 tools/check_tibetan.py                              # Tibetan says what the ACIP says
python3 tools/check_shaping.py --font <ship font> --stress  # the ship font can draw it
python3 tools/build_search_index.py --selftest              # every script is findable
node tools/rotation.mjs --selftest                          # the scheduler's guarantees hold
node tools/plan_day.mjs --profile ordained --coverage       # every held vow is reached, on real data
node tools/lattice.mjs --selftest                           # undetermined edges never subsume
```

`plan_day.mjs` is also the app's core loop in miniature: index → held-vow profile → rotation
→ six checkpoints with actual vow text. Run it to see what a day looks like.

Each converts a rule someone is supposed to remember into one the build enforces. That is the
pattern; extend it rather than writing more prose.

## Build order

Phase 1 — data model, schema validation, ten-deeds ground floor, one-day vow loop end to end.
Phase 2 — lay tiers, vow browser, four-school ontology screens, HGM reconciliation tool.
Phase 3 — Downfall Analyzer (four branches; four binding factors), four forces, repair timers.
Phase 4 — gated monastic/tantric tiers, course link table, debate mode.

## Open decisions (ask Adam, do not guess)

- Standalone app vs. curriculum module inside Rigs Lam?
- ACI course-number → tier mapping table (Adam has the catalog). ACI 7 is confirmed as
  The Bodhisattva Vows; the rest of the mapping is not filled in.
- Bhikṣuṇī count: 364 per Mūlasarvāstivāda — confirm which enumeration ships
- Does CloudKit sync of *held vows* raise a privacy concern worth avoiding entirely?
- ~~Which HGM edition and folio system is canonical?~~ **Resolved.** *THE VOWS*, Version 10
  / 11-24-07, cited by master number 1–147. No folio system needed.
- Does the corpus model the pratimokṣa one-day vow, the Mahayana one-day vow, or both as
  variants? They share the eight branches and differ on motivation, on who may confer, and
  on what is lost.

## Review flags

`review_flags` mark places where a commentary check is owed. **They are cleared by reading,
never by reasoning.** Eighteen currently open: RF-01 to RF-06 (the eight branches and the
vow day's boundaries), RF-10 to RF-12 (the ten deeds), RF-20 to RF-22 (the karma engine),
RF-30 (course mapping), RF-40 (merit multipliers), RF-51 to RF-53 (the source's own
framing, the missing one-day section, and whether tundruk is offered outside tantra).
RF-50 is resolved. See the corpus files. A flag with `blocks_render: true` means the field
renders with its question attached, never as a bare value.

## Privacy and threat model

`THREAT-MODEL.md` is required reading before any work on storage, permissions,
notifications, backup, or export. Headlines that change implementation:

- iOS third-party data defaults to a protection class that survives lock and is therefore
  readable by commercial forensic tooling. Use `NSFileProtectionComplete`, and set it on
  the SQLite `-wal` and `-shm` siblings too, not just the store.
- The Secure Enclave holds P-256 EC keys only — it cannot hold the database key. Wrap.
- Excluding data from backup also disables device-to-device migration. A deliberate,
  passphrase-wrapped manual export is therefore a **launch requirement**, not a v2 feature.
- **Never put text in a notification.** A lock-screen banner is a disclosure to everyone in
  the room.
- **Never store a tantric practice or deity name in plaintext.** The user assigns a private
  label at setup. This serves samaya, not only privacy.
- Ship free — an Apple Family Sharing organiser sees every family member's transaction.
- Do not build a decoy or duress mode. Build **architectural absence** instead: the app's
  honest public identity is a calendar and reference tool, and the personal layer is
  materialised by a passphrase rather than hidden. A coerced user saying "it's a calendar
  app" is then telling the truth, which survives interrogation in a way a decoy does not.

## The checkpoint day

Six checkpoints is **HGM's own instruction**, not a product decision — *tundruk*, six
sessions, page 16 of the source. It is a tantric practice, so a user holding no tantric vows
is adopting a rhythm rather than fulfilling a commitment, and the copy must not blur that
(RF-53).

The checkpoint screen is likewise **specified rather than designed**: the Concentric Circle
Theory, pages 15–16, now in `data/karma_engine.json`. Free-associate backwards from the
centre until you hit something, and record three things in this order — a **positive** first,
then a **negative** (which explicitly includes what you did to hurt yourself), then **one
very specific small thing** to do in the next 24 to 48 hours.

That the positive comes first is the source's own warrant for rule 6.

`tools/rotation.mjs` decides which vows appear at which checkpoint; `tools/plan_day.mjs`
runs it against the real corpus; `tools/lattice.mjs` answers what actually binds. Note the constraint it exposed: seven sections do not fit
in six checkpoints, so the four bodhisattva sections are grouped as one vow class — which is
the correct model anyway, since the bodhisattva vows are taken once, not four times.

## Gamification — scope amended

Gamification of **study, accumulation and attendance** is in scope, at full strength, and
`GAMIFICATION.md` is the design. Gamification of **moral conduct** stays out. That line —
not the presence or absence of game mechanics — is what rules 15, 16 and 18 protect.

The operative distinction: gamify what a person *did*. Never gamify what a person *is*.
"12,400 of 100,000 prostrations" is a fact. "Level 7 practitioner" is a claim about a person.

The checkpoint chain replaces the streak: a missed day leaves it **damaged, holding its
length**, and applying the four forces **restores** it. Doctrinally exact, and it inverts the
mechanism the research objects to — repair is the only route back, so honesty about a miss
increases what you keep.

## What not to build

A level or rank that implies attainment. A leaderboard of conduct. Any counter that resets to
zero. A social feed. Sharing of held vows. A teacher
dashboard, ever. A "confess" button. Notifications that fire at a boundary to tell someone
they are late. Any server that receives observation data. Runtime AI generation of
doctrinal content — or runtime AI reading of it, per rule 10. A decoy vault. Biometrics as
the sole unlock.
