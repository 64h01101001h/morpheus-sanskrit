# STUDY.md — Dompa

Calendar, memorisation, text tooling, and offline search. Sourced survey, August 2026, with
the search findings **reproduced in this repo** rather than taken on trust.
**UNVERIFIED** marks a claim whose primary source could not be reached.

---

## 1. Offline multi-script search — a silent bug, found and fixed

**SQLite FTS5's default `unicode61` tokenizer destroys Tibetan, without erroring.**

Every Tibetan vowel sign (U+0F71–U+0F84) and every subjoined consonant (U+0F90–U+0FBC) has
Unicode general category `Mn` or `Mc`, and `unicode61` treats those as **separators**. Only
**78 of the 218** codepoints in U+0F00–U+0FD9 survive as token characters.

Reproduced here on a real corpus string (SQLite 3.45.1):

```
བྱང་ཆུབ་སེམས་དཔའི་སྡོམ་པ
default  ->  ['ང','ཆ','དཔའ','པ','བ','མ','མས','ས']       shredded
fixed    ->  ['བྱང','ཆུབ','སེམས','དཔའི','སྡོམ','པ']        correct syllables
```

Nothing throws. Search simply returns wrong results forever. **Any app that indexes Tibetan
with default FTS5 settings is quietly broken**, and its developers have no way to know.

### The fix — one tokenizer string covers all three scripts

```sql
tokenize = "unicode61 categories 'L* N* Co Mn Mc' remove_diacritics 2 tokenchars '''' "
```

- `categories … Mn Mc` — combining marks become token characters, so Tibetan stacks hold
  together. The default is `'L* N* Co'`. Raises coverage from 78/218 to 155/218.
- `remove_diacritics 2` — folds IAST, so someone typing `pranatipata` on a phone keyboard
  finds `prāṇātipāta`. **Use 2, never 1**: mode 1 has a documented bug with codepoints
  carrying multiple diacritics.
- `tokenchars ''''` — a single apostrophe, for the Wylie a-chung. Without it `dpa'i` indexes
  as `dpa` + `i`. The quadrupling is SQL string-literal escaping and applies **only** inside
  the CREATE statement.

### The query-side trap

Because `'` is a token character, a raw query containing one is a **syntax error**, not a
no-match:

```
dus ma yin pa'i zas       ->  fts5: syntax error near "'"
"dus ma yin pa'i zas"     ->  HIT           wrap as a phrase
"dus ma yin pa''i zas"    ->  no hit        do NOT double it here
```

I got this wrong on the first attempt, which is the point of writing it down.

### Shipped

`tools/build_search_index.py` builds the index and self-tests it against nine queries a real
user would type — Tibetan whole-word and prefix, Sanskrit with and without diacritics, ACIP
with the a-chung, pronunciation, English. All nine pass on the current corpus.

**Known limitation, recorded rather than hidden:** Tibetan indexes by *syllable*, not word —
FTS5 splits at the tsheg. Phrase queries reconstruct words correctly, but BM25 ranking is
noisy because common grammatical syllables become high-frequency terms. The fix is a
build-time pass with **botok** (Apache-2.0, the only maintained Tibetan word segmenter,
Python-only) writing a segmented `bo_words` column. Python at build time, never at runtime.

### Runtime

- **iOS**: system SQLite has FTS5 since iOS 11. Check at runtime with
  `sqlite3_compileoption_used("SQLITE_ENABLE_FTS5")`.
- **Android**: system SQLite lags years behind and varies by API level. Bundle
  [requery/sqlite-android](https://github.com/requery/sqlite-android) (Apache-2.0, ~1.2 MB
  per ABI) or androidx `BundledSQLiteDriver`. Bundling on both also guarantees the
  `categories` option is available.
- **Not ICU**: the ICU tokenizer is FTS3/4 only. FTS5 would need a custom C tokenizer, and
  the configuration above makes that unnecessary.
- **Tantivy** (MIT, Rust, mobile-proven via UniFFI) is the only serious alternative, and its
  real advantage is pluggable tokenizers — a proper Tibetan word segmenter at query time.
  Cost: a second storage engine to keep in sync. Only reach for it if the botok column
  proves insufficient. **Xapian is GPL-2.0+ and rules itself out.**

---

## 2. The Tibetan calendar

Needed for the multiplier days. Real computation, and more tractable than it looks.

**The reference is Svante Janson, "Tibetan calendar mathematics" (2nd ed., 2014, 86pp,
[arXiv:1401.6285](https://arxiv.org/abs/1401.6285))** — the complete algorithm in modern
notation, and the basis of every modern implementation.

Two things that make this much easier than expected:

1. **Full and new moon are definitional, not astronomical.** Janson, Remark 7: *"By
   definition, new moon is (exactly) at the end of lunar day 30 and full moon is at the end
   of lunar day 15."* So the multiplier days fall out of the calendar arithmetic. **No
   ephemeris required.**
2. The core arithmetic treats **67 lunar months as exactly 65 solar months** — integer and
   rational arithmetic throughout, roughly 300–600 lines.

**Implementation: Edward Henning's TCG v1.06 is MIT-licensed** (verbatim MIT text in `tc.h`),
~4,800 lines of C, by the field's leading authority, covering **five** epochs: Phugpa,
Tsurphu, Zhonnu Pal, *mkhas pa'i snying nor*, and New Genden/Mongolian. It compiles for iOS
and Android. Alternatives with verified licences: `hnw/date-tibetan` (MIT, JS/TS),
`CodingWithTashi/tibetan_calendar` (MIT, Dart). **Avoid** Reingold & Dershowitz's code
(personal/non-commercial) and anything vendoring Swiss Ephemeris (AGPL or paid).

### The traditions genuinely disagree

| | Phugpa | Tsurphu |
|---|---|---|
| Used by | Gelug, Sakya, Nyingma, Bon; Dharamsala / Men-Tsee-Khang | Karma Kagyu; Rumtek; Nitartha |
| Mean motions | same | same |
| Epoch values, leap-month rule | ix = 48 or 49 | **ix = 0 or 1** |
| Month naming | month 11 = Tiger | month 1 = Tiger |

They disagree on **Losar in some years**. Bhutan inserts the leap month *before* rather than
after; Mongolia uses a 1747 reform. **The tradition must be user-selectable, and the app must
disclaim.** This is the same shape as the boundary-opinion problem in `OBSERVANCE.md` §1 and
should use the same provenance-carrying record.

Documented divergences even within a tradition: almanacs typically use the simplified anomaly
constant `1/28` where Henning uses the exact value, giving calendars that differ "at most one
day in 1512 on the average"; some Tsurphu almanacs apply the *karaṇa* solar equation, which
Janson estimates produces **~5 differing days a year and a differing New Year about twice a
century**. Janson himself says of the holiday-shift rules: *"These rules are given by [21],
but I have not checked them against published calendars."*

**UNVERIFIED, and a real gap:** no published day-by-day comparison of a computed calendar
against Men-Tsee-Khang's printed one appears to exist. **Validate against a printed calendar
for several years before shipping.**

**Eclipses.** Two different problems. The traditional almanac derives them from Rahu (Janson
App. D.6 gives the motion — retrograde, period exactly 230 lunar months). For astronomical
eclipses use **Astronomy Engine** (MIT, no external data files, ±1 arcminute), which also
covers the solar boundaries in `PLATFORM.md` §3.

### The multiplier days are editorial, not computable

This is the finding that matters most for `CLAUDE.md` rule 3. Published merit multipliers for
the great holy days **conflict wildly** — ×100,000, ×10 million, ×100 million, ×300 million,
depending on the source.

**The app must never compute or assert a multiplier.** It ships them as *sourced editorial
claims*, attributed, with the disagreement visible. This is now **RF-40**.

Also: **no machine-readable canonical list of Tibetan Buddhist special days appears to
exist.** Janson defers to a book; the one existing open implementation
(`christiansteinert/TibetanBuddhistPracticeDates`, GPL-3.0 so unusable for us, but readable)
hard-codes its rules. That list is content we will have to author and flag like everything
else.

---

## 3. Memorisation

**Algorithm: FSRS.** From the [SRS Benchmark](https://github.com/open-spaced-repetition/srs-benchmark)
— 9,999 Anki collections, ~350M reviews. FSRS-7 scores 0.3414 log loss against 0.3945 for the
trivial baseline and 0.4694 for Duolingo's HLR. **But FSRS-7 with default, unoptimised
parameters scores 0.3629** — barely better than baseline on some measures. **Budget for
shipping the optimiser, not just the scheduler.**

**Licences, all verified by reading the file:**

| Target | Repo | Licence |
|---|---|---|
| Swift | `swift-fsrs` | MIT |
| Rust scheduler | `rs-fsrs` | MIT |
| Rust + optimiser | `fsrs-rs` | BSD-3-Clause |
| TypeScript | `ts-fsrs` | MIT |
| Dart | `dart-fsrs` | MIT — but stuck at v4.5 |
| **Kotlin** | `FSRS-Kotlin` | ⚠️ **NO LICENSE FILE AT ALL.** Cannot ship. |
| Anki's SM-2 | `anki-sm-2` | **AGPL-3.0.** Never copy Anki's scheduler. |

Given the Kotlin gap, the architecture is **one Rust core (`fsrs-rs` + `rs-fsrs`) exposed to
Swift and Kotlin via UniFFI** — which is what at least one shipping app already does, and
which fits the KMP decision in `PLATFORM.md` cleanly.

Two claims circulating that are **not** supported by the benchmark or the Anki manual and
should not be repeated: "FSRS needs 20–30% fewer reviews than SM-2", and that FSRS is now
Anki's default.

### The finding that changes the design

**No published SRS research treats enumerated or ordered lists as a scheduling problem.**
Every algorithm models a single item's recall. And the obvious workaround is actively harmful:

**Part-set cuing impairment** — giving some list members as retrieval cues *reliably impairs*
recall of the remaining members. Robust over fifty years of replication. An overlapping-cloze
card that shows items 1, 2, 4, 5 and asks for 3 is textbook part-set cuing. It trains
recognition-in-context while **degrading the ability to enumerate the list unaided** — which
is exactly what a vow-holder needs when actually running the eight branches at dusk.

**So model each list as a parent object:** N per-item cards, *plus* one **whole-list
free-recall card with its own independent FSRS state**, introduced only once the item cards
reach a stability threshold, graded by self-reported count of items produced. Every scheduled
object stays a vanilla independent FSRS item — so the libraries above work unmodified — while
the card that actually matters is immune to part-set cuing.

The Qur'ān *ḥifẓ* app ecosystem is the mature analogue and schedules **contiguous spans** with
audio-first prompting rather than isolated pairs. **No Buddhist or Tibetan SRS app, and no
open Anki deck for vows, appears to exist.** Genuinely open ground.

---

## 4. Text tooling and what is actually licensed

**The best legally shippable Buddhist terminology data is 84000's glossaries** — **CC BY 4.0,
commercial use permitted with attribution**, Sanskrit/Tibetan/English term triples. Note the
asymmetry: their *translations* are CC BY-NC-ND 4.0 and there is no open API.

| Resource | Licence | Use |
|---|---|---|
| **84000 glossaries / translation memory** | **CC BY 4.0, commercial OK** ✅ | ship it |
| Cologne Digital Sanskrit Lexicon (Monier-Williams, Apte…) | **CC BY-SA 4.0** ✅ | ship it — but BY-SA is copyleft *on the data*; a cleaned-up version must be shared alike |
| **Vidyut** (Sanskrit morphology, segmentation, transliteration) | **MIT**, Rust ✅ | **best fit** — cross-compiles to both platforms |
| **botok** (Tibetan word segmenter) | **Apache-2.0** ✅ | build-time only, Python |
| `MonlamIT/Tibetan-Lexicon` | Apache-2.0 ✅ | usable |
| `Esukhia/Corpora` | CC BY 4.0 ✅ | usable |
| Lotsawa House | CC BY-**NC** 4.0 | non-commercial only |
| Rangjung Yeshe / Tsadra dictionary | ⚠️ **no open licence found; site 403'd** | **contact Tsadra before any use** |
| `christiansteinert/tibetan-dictionary` | code GPL; **data copyright is with the respective authors** | **cannot lift the data** |
| Mahāvyutpatti (Csoma de Kőrös scan) | public domain ✅ | usable |

**Audio is the weak spot.** No permissively licensed Tibetan TTS exists — Meta's `mms-tts-bod`
is CC-BY-**NC**, and no OS ships a Tibetan voice. Sanskrit is better served
(`ai4bharat/indic-parler-tts`, Apache-2.0, supports Sanskrit) and is usable to **pre-render
audio at build time** and ship the files.

**Recommendation: commission and record the liturgical audio.** A few hundred passages
actually matter. Nothing available is simultaneously good enough and licensed for a shipped
app, and a recording made by a teacher in the lineage is better content anyway.

---

## 5. What could not be verified

Carried forward so nobody inherits it as settled: no day-by-day validation of a computed
Tibetan calendar against Men-Tsee-Khang's printed one; per-dictionary licences inside
`christiansteinert/tibetan-dictionary`; Rangjung Yeshe / Tsadra licensing; DILA Mahāvyutpatti
reuse terms; licences for the Sanskrit recitation corpora and the Tibetan ASR datasets;
whether iOS or Android ship any Tibetan or Sanskrit TTS voice (test on device); and which
SQLite release introduced the `categories` tokenizer option (moot if we bundle).
