# CLAUDE.md — Dompa (sdom pa) Vow Study App

Read this file first. It governs all work in this repository.

## What this is

An iOS app holding the **complete vow corpus** of Indo-Tibetan Buddhism across six
source volumes, organized so that a person who has taken vows can (a) know exactly
what they hold, (b) understand each vow to definition-level precision, and
(c) run their daily life against it.

It is also, at its ground floor, usable by someone who holds no vows at all and only
wants to watch the ten deeds. That is not a marketing concession — see rule 7.

The organizing principle is **morality (tshul khrims) as primary** — not one perfection
among six, but the ground on which the rest stand. The thesis the app teaches, and which
every screen should quietly reinforce: *a virtue held under vow produces an unbroken
karmic stream; the same virtue without a vow produces merit only in its moment.*

## Stack (assumed — confirm before first build)

- SwiftUI + SwiftData, iOS 17+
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

### On rule 6 — observation, not violation

The unit of record is an **Observation**, and it has four kinds:

| kind | meaning |
|---|---|
| `kept` | the branch was in play and held |
| `strained` | it came under pressure and held |
| `departed` | the user's own assessment that it did not hold |
| `unclear` | the user does not know, and says so |

`unclear` is a first-class answer that propagates through the Analyzer without collapsing
to either side. `departed` is entered **by the user, never by the app** — that is rule 5
restated at the data layer, and it is why the field is called `departed` and not `broken`.

Most of a practising life is `kept`, and the app should look like that. If the interface
makes `departed` the visually loud state, it has inverted the thesis: the vow's whole
claim is that it generates continuously, including through every hour nobody was watching.

Do not aggregate these into a score. Rule: no streaks, no percentages, no badges.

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
| `data/vow.schema.json` | Record shape for vow-set documents | — | covers vow sets; ten-deeds and karma-engine schemas are a Phase 1 gap, structurally checked meanwhile |

Everything above ships `alignment: "unverified"` and is capped accordingly. See §HGM lock.

### The HGM lock, operationally

| `alignment` | Meaning | Ceiling |
|---|---|---|
| `matches_hgm` | Checked against HGM; folio recorded | its own tier |
| `deviation` | Departs from HGM; `DEVIATION` marker with justification required | its own tier, deviation visible on the Sources screen |
| `unverified` | Authored from general presentation, not yet reconciled | **overview tiers only — no commentary-tier render** |

Every record in the repo is currently `unverified`, because HGM was not in hand when they
were authored. That is the honest state and the cap is what makes rule 2 structural rather
than aspirational. `RESEARCH.md` §4 describes the reconciliation tool that closes this.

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
- Which HGM edition and folio system is canonical? Blocks every `folio` field, and
  therefore every `unverified` → `matches_hgm` transition, and therefore all commentary tier.
- Does the corpus model the pratimokṣa one-day vow, the Mahayana one-day vow, or both as
  variants? They share the eight branches and differ on motivation, on who may confer, and
  on what is lost.

## Review flags

`review_flags` mark places where a commentary check is owed. **They are cleared by reading,
never by reasoning.** Currently open: RF-01, RF-02, RF-03, RF-10, RF-11, RF-12, RF-20,
RF-21, RF-22 — see the corpus files. A flag with `blocks_render: true` means the field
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

## What not to build

Streaks, badges, or any aggregate over days. A social feed. Sharing of held vows. A teacher
dashboard, ever. A "confess" button. Notifications that fire at a boundary to tell someone
they are late. Any server that receives observation data. Runtime AI generation of
doctrinal content — or runtime AI reading of it, per rule 10. A decoy vault. Biometrics as
the sole unlock.
