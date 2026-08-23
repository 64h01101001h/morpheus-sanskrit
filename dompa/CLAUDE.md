# CLAUDE.md — Dompa

> **Read this file before touching anything else in `dompa/`.**
> It is the governing document. `SPEC.md` describes what to build; this file
> describes what you are not permitted to do while building it.

`dompa` (Tib. *sdom pa*, "vow / restraint") is an application for practitioners
holding the one-day vow. Phase 1 covers the one-day vow only. The corpus format
is designed to extend to the lay lifetime vows, the bodhisattva vows, and the
secret vows without a schema change — do not add fields for those yet.

---

## 0. Layout

```
dompa/
  CLAUDE.md                  <- you are here
  SPEC.md                    <- the eight screens
  schema/vow.schema.json     <- the record shape (JSON Schema 2020-12)
  data/one_day_vows.json     <- the eight branches, authored, schema-valid
  tools/validate.mjs         <- dependency-free validator; `node tools/validate.mjs`
```

Run the validator after any edit to `data/`. It is not a linter, it is the
enforcement point for several rules below.

---

## 1. Governing rules

These are not style preferences. A change that breaks one of them is wrong even
if it passes the validator, and the validator is written to catch most of them.

### 1.1 Entitlement gating

Every rendered string belongs to a tier. The app must never render content above
the viewer's tier — not greyed out, not blurred, not behind a "unlock" teaser
that quotes the first line. Ungated content is *absent*, and the UI says which
tier holds it, not what it says.

The gate is not a paywall and must never be described as one in copy. It exists
because some of this material is taught in sequence and is misread out of order.

### 1.2 HGM lock

HGM is the base presentation. Every claim the app renders either matches HGM or
is a declared deviation carrying a justification. There is no third state at
runtime — but there is one at authoring time:

| `alignment` | Meaning | May render at |
|---|---|---|
| `matches_hgm` | Checked against HGM; folio recorded | up to its own tier |
| `deviation` | Departs from HGM; `deviation.justification` required | up to its own tier, with the deviation visible in the Sources screen |
| `unverified` | Authored from general presentation; **not yet reconciled with HGM** | **T2 maximum, regardless of the record's own tier** |

**All eight seed records currently ship as `unverified`.** That is deliberate and
correct: HGM was not in hand when they were authored. The cap is what makes the
lock real rather than decorative — commentary-tier content cannot appear until
someone sits down with the text. Reconciling the eight records is the first
content task of Phase 1, and it is blocked on open decision **D5**.

### 1.3 No invented content

A folio number, a Tibetan excerpt, a citation, or a date that is not known is
`null`. It is never a plausible value, never a "roughly," never reconstructed
from a page count. `null` is a legitimate committed state and the validator
accepts it everywhere the schema allows it.

Corollaries:

- `name.tib_unicode` is `null` in the corpus **by design**. Tibetan Unicode is
  generated from `name.tib_wylie` at build time by a deterministic transliterator.
  Nobody hand-types Tibetan into `data/`. A hand-typed string is an invented one:
  it cannot be checked against its Wylie and it will silently carry whatever
  stacking error the typist made.
- `source.tib_excerpt` and `source.folio` are `null` until someone reads the
  folio. Filling them from a search result is the failure mode this rule exists
  to prevent.
- Sanskrit is given in the standard *aṣṭāṅgaśīla* formula. It is a cross-check on
  the English, not an independent authority, and it is tier T1 for that reason.

### 1.4 Four schools required

Any doctrinal point where the four schools (*grub mtha'*) diverge carries a
per-school reading or an explicit `not_differentiated` marker. A single
undifferentiated answer to a differentiated question is a bug, not a
simplification.

For the one-day vow the divergence that actually bites is the **nature of the
vow itself** — what kind of thing is acquired at dawn and lost at dawn. Lower
schools treat it as a subtle form (*rig byed ma yin pa'i gzugs*); the upper
schools do not. This is not trivia: it determines what the Continuum screen is
drawing a line through, and whether "losing the vow" names an event or a
description. Do not let the UI presuppose one answer.

*Assumption to confirm:* "four schools" is read here as the four philosophical
schools, not the four Tibetan lineages. If that is wrong, say so — it changes
the shape of the per-school panel, not just its labels.

### 1.5 The app never declares a downfall

This is the one to get right.

The Downfall Analyzer walks the practitioner through the factors and shows what
it found. It renders **analysis**, never a verdict. There is no code path that
emits "you broke your vow," no boolean named `isBroken`, no red state, no badge,
no notification. The practitioner concludes. The app lays out the reasoning and
stops.

Concretely, this is banned:

```js
if (factors.every(Boolean)) return { broken: true }   // NO
```

and this is the shape:

```js
return { factorsPresent: [...], factorsAbsent: [...], factorsUnclear: [...],
         whatThisSettles: null }   // the practitioner fills that in, or nobody does
```

Rationale, so nobody "improves" it later: a downfall has four factors, one of
which is a state of mind at the time that the app has no access to and the
practitioner may not have had clear access to either. Software that reports a
verdict on that is reporting on something it cannot see. And a practitioner who
learns to ask the app instead of examining has been given a worse instrument
than the one they came with.

The same rule governs copy. No streaks. No "days clean." No congratulation on
a run and no consolation on its end.

---

## 2. The ladder

Tiers are ordinal. A viewer at tier N sees everything at N and below.

| Tier | Name | Unlocks | Gate |
|---|---|---|---|
| T0 | Open | Branch names, the dawn boundary, that the vow exists and is daily | none |
| T1 | Taker | Full restraint text of all eight branches, Sanskrit/Wylie, the ceremony, the one-day loop | has taken the vow at least once from a preceptor — self-attested, not audited |
| T2 | Student | Four-factor breakdowns, exceptions, the Downfall Analyzer | ACI course completion — **mapping TBD, see D1** |
| T3 | Commentary | HGM excerpts, folios, the four-school panel, variant readings | ACI course completion — **mapping TBD, see D1** |
| T4 | Teacher | Write access to the deviation register; corpus editing | designated by a teacher; not self-attested |

Two hard constraints on the ladder:

- T1 is self-attested on purpose. Do not build verification for it. A person who
  says they have taken the vow has taken it as far as this app is concerned.
- T4 is the only tier that is not self-attested, and it is the only tier that
  can write. Read tiers and write tiers are the same ladder; do not fork them.

---

## 3. Rigs Lam reuse map

If Dompa ships as a Rigs Lam module (see **D2**), these are already there. If it
ships standalone, this table is the port list — and its size is most of the
argument for the module.

| Rigs Lam piece | Dompa use | Mode |
|---|---|---|
| Debate FSM (thesis → reason → pervasion → response) | Downfall Analyzer walk | **import as-is**, new state table only |
| Three-response vocabulary (*'dod* / *rtags ma grub* / *khyab pa ma byung*) | Analyzer branch labels: accepted / factor not established / does not follow | rename at the view layer, keep the enum |
| Transcript renderer | Day Record entries, Analyzer output cards | import |
| Term glossary + hover cards | Branch Detail source panel | import; extend the term table |
| Course-entitlement guard | The ladder in §2 | import — **this is the piece that makes D2 lopsided** |
| Wylie → Unicode transliterator | Build-step generation of `tib_unicode` (§1.3) | import; do not reimplement |
| Spaced review scheduler | not used in Phase 1 | skip |

The Analyzer is a debate. Subject, reason, pervasion — "this act was a full
downfall, because all four factors were present" is a thesis with a reason, and
the practitioner's job is to accept it, deny the reason, or deny the pervasion.
That is the Rigs Lam FSM with different nouns. Writing a second FSM to do it
would be building the same machine twice.

---

## 4. Open decisions — ask, do not guess

Five. Do not resolve any of these by picking the reasonable-looking option.
Each one is load-bearing and each one has a person who knows the answer.

**D1 — ACI course-number → tier mapping.**
Blocks: the entire ladder above T1; every `entitlement.tier` value at T2/T3 is
currently a placeholder assignment. Needed: which course numbers gate T2, which
gate T3, and whether the gate is completion or enrollment.

**D2 — Standalone app or Rigs Lam module.**
Blocks: the first commit of Phase 1. Standalone means writing a new FSM and a
new entitlement guard; module means an import and a state table. §3 says module.
Do not act on that until it is confirmed — the answer may be organizational
rather than technical.

**D3 — What "midday" means.**
Specced as **true solar noon at the practitioner's coordinates**, not clock noon.
The two differ by up to about an hour under daylight saving plus longitude
offset within a zone, and the error is one-directional: clock noon in the western
part of a zone in summer is *late*, so a practitioner eats after the boundary
believing they are inside it. Worth settling before someone in Ouray spends a
summer an hour off. Alternatives: clock noon; a community-published time. Needs
a decision, not a default.

**D4 — Which vow the corpus models.** *(surfaced while authoring the branches)*
The *pratimokṣa* one-day vow (*bsnyen gnas*, Skt. *upavāsa*) and the Mahayana
one-day vow (*theg chen gso sbyong*) share the eight branches but differ in
motivation, in who may confer them, in whether an image may stand in for a
preceptor, and in what is lost when a branch goes. The seed corpus is authored
at the level the two share, with `variant_notes` where they part. Phase 1 must
decide: model one, or model both as variants. This changes the ceremony screen
and several branch records.

**D5 — HGM edition and folio system.**
Blocks: every `source.folio` field, and therefore the whole `unverified` →
`matches_hgm` transition in §1.2, and therefore all T3 content. Needed: which
printing is canonical and which folio numbering to cite.

---

## 5. Corpus conventions

- **Ordinals follow the grouping, not any one source.** 1–4 are the branches of
  morality (*tshul khrims kyi yan lag*), 5 is the branch of conscientiousness
  (*bag yod kyi yan lag*), 6–8 are the branches of ascetic practice
  (*brtul zhugs kyi yan lag*). Source orderings within groups vary; the `ordinal`
  field is an index into this corpus and is **not** a citation. Never render it
  as "the sixth branch, as the text has it."
- **Four factors** are `basis` (*gzhi*), `intention` (*bsam pa*), `action`
  (*sbyor ba*), `completion` (*mthar thug*). `intention` decomposes into
  recognition (*'du shes*), motivation (*kun slong*), and affliction
  (*nyon mongs*). Do not flatten it.
- **`review_flags`** mark places where a real commentary check is owed. They are
  not TODOs and must not be cleared by reasoning; only by reading. Three ship in
  the seed data — see `data/one_day_vows.json`.
- **Damage vs. destruction.** *nyams pa* (damaged, repairable within the day) and
  *btang ba* (lost, the vow is gone until the next dawn) are different events
  with different consequences. Never collapse them to a single "broken" state.
  Which branches admit which is itself a flagged question.

---

## 6. What not to build in Phase 1

Notifications that fire at the midday boundary. Streaks, counters, or any
aggregate over days. Social features. A "confess" button. Anything that stores
the practitioner's answers to Analyzer questions on a server. The Day Record is
local, and the reason is in §1.5.
