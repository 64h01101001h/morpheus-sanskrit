# RESEARCH.md — Tooling and source survey

Answering: *are there skill files, `.md` files, or datasets we can install that make
building Dompa materially better?*

Short version: **yes for the engineering half, no for the doctrinal half.** Three
installable skills are worth adding. Nothing exists for Indo-Tibetan vow corpora, so
two project-local skills are authored in `.claude/skills/` instead. The most useful
find is not a skill at all — it is an architectural pattern (§4) that is close to
exactly what the HGM lock needs.

Status of every claim here: verified by fetching the page, except where marked
`UNVERIFIED`.

---

## 1. Install these — engineering side

Run from the repo root of the Dompa app once it exists. These are `/plugin` commands,
so a human runs them; I cannot.

### 1.1 SwiftUI Pro — `twostraws/SwiftUI-Agent-Skill`

```
/plugin marketplace add twostraws/SwiftUI-Agent-Skill
/plugin install swiftui-pro@swiftui-agent-skill
```

MIT. From Paul Hudson (Hacking with Swift). One skill, aimed squarely at the mistakes
language models make in SwiftUI: VoiceOver gaps, deprecated APIs, performance. Covers
navigation, layout, animation, state management.

**Why it matters here specifically:** the accessibility angle. Dompa's audience skews
toward people who will use it at dawn and dusk, at length, some of them older. VoiceOver
and Dynamic Type are not polish on this app. This skill is the cheapest way to stop that
decaying commit by commit.

### 1.2 iOS Swift Skills — `fal3/claude-skills-collection`

```
/plugin marketplace add https://github.com/fal3/claude-skills-collection
/plugin install ios-swift-skills
```

MIT. Twelve skills. Three earn their place:

| Skill | Relevance |
|---|---|
| `swiftdata-core-data-migrations` | **Highest value in this list.** The corpus will be re-authored many times as folios get filled and review flags close. Every one of those is a SwiftData store migration against a user's real held-vow history, which is data that must never be lost. |
| `ios-accessibility-skill` | VoiceOver, Dynamic Type. Complements 1.1. |
| Swift 6 concurrency migration | Relevant when the astronomical boundary calculations move off the main actor. |

CloudKit is listed as a future addition, not present — which touches the open question
about syncing held vows. Nothing to lean on there yet.

### 1.3 SwiftUI Expert — `avdlee/swiftui-expert`

Antoine van der Lee. Covers iOS 26+ APIs including Liquid Glass, SwiftData, UIKit interop.
Overlaps 1.1; take it if we target iOS 26+, skip if 1.1 is enough.
`UNVERIFIED` — appeared in search listings and on claudepluginhub, repo not fetched
directly. Confirm the install command from its README before running it.

**Not recommended:** the various "academic research writer" and 21-phase manuscript
pipeline skills. They generate citations. This project must never generate a citation —
see `CLAUDE.md` rule 3. Installing a tool whose purpose is to produce plausible references
into a repo whose first rule forbids plausible references is asking for the exact failure
we are trying to engineer out.

---

## 2. Nothing exists for the doctrinal side

Searched the skill marketplaces and the `skill-md` GitHub topic for: Buddhist canon,
Tibetan, Sanskrit, vow, vinaya, ACIP, Wylie, doctrinal corpus, religious-studies
citation. **Zero results.** The user's own claude.ai skill library also returns nothing
for these terms.

So two skills are authored in-repo instead, and they are the ones that will actually
prevent errors day to day:

- `.claude/skills/vow-corpus-authoring/SKILL.md` — how to add a record without breaking
  the HGM lock, when `null` is the correct value, how to raise a review flag rather than
  reason one away, and the four-branch template.
- `.claude/skills/tibetan-terminology/SKILL.md` — ACIP vs. EWTS vs. Unicode, which field
  holds what, why Unicode is generated and never typed, and the HGM terminology
  discipline with the `DEVIATION` marker procedure.

These live with the corpus and travel with the repo. They are the durable part of this
research.

---

## 3. Text and data sources

| Source | What it gives | Access | Verified |
|---|---|---|---|
| **ACIP** (asianclassics.org) | Kangyur (~1,000 works), Tengyur (~3,700 commentaries), Sungbum (~5,000). The house transliteration of this whole project. | Bulk download, free | site returned 503 on fetch; existence and scope confirmed from multiple secondary sources — **re-check the downloads page and its terms directly** |
| **Christian Steinert's archive** | The ACIP corpus converted to Wylie transliteration | Web | listed in search, not fetched |
| **BDRC / BUDA** (bdrc.io) | 17M+ pages; Linked Open Data schema; registered users can download open-access PDFs | Open access, registration | ✅ |
| **rKTs** (Vienna) | Largest database of Tibetan canonical literature; catalogues and canonical-text data. **This is where folio numbers come from.** | Open access | ✅ |
| **84000** (84000.co) | 573 published canonical translations, English | Reading room open; **no open API** — partner agreement by written request | ✅ |

Two things follow.

**On folios.** rKTs plus BDRC is the realistic path to filling `folio` fields honestly.
That is a research task with a person doing it, not a scrape. The `null`s stay until then.

**On 84000.** No public API means no runtime dependency, which is the right outcome
anyway — content ships bundled. If we ever want their translations in-app, that is a
written agreement, not an integration ticket.

### 3.1 Transliteration — `OpenPecha/pyewts`

```
pip install pyewts
```

Converts EWTS ↔ Tibetan Unicode, **and ACIP → EWTS**, which is the exact conversion this
project needs given that the corpus is authored in ACIP. Adapted from the Java
`ewts-converter`. Licence is ambiguous — the README says MIT (Esukhia, 2018), the repo
header says Apache-2.0. Both permissive; **pick one and record it** before shipping.

No Swift port found. Implication for the build: run pyewts as a **build-time step** that
generates the Unicode field from `names.acip`, and ship the generated strings in the
bundle. No Python in the app. This is also what makes the "never hand-type Tibetan" rule
enforceable rather than aspirational — there is a generator, so a hand-typed string is
detectable as one that does not round-trip.

---

## 4. The find worth copying: `scdenney/open-science-skills`

Not for its content — it is social-science methods. For its **shape**.

It keeps a `knowledge_base/` of Markdown conversions of its source texts, and its
`fact-check` skill reads those directly to verify a claim against its citation, rather
than relying on the model's recall.

That is the HGM lock, already built, by someone else, for a different discipline. The
translation to Dompa:

```
content/hgm/                 <- Markdown conversions of the source volumes
tools/reconcile.mjs          <- walks records with alignment=unverified,
                                reads content/hgm/, proposes matches for a human to accept
```

A record moves `unverified` → `matches_hgm` only when a person accepts a proposed match
against text that is actually in the repo. The model never asserts the match; it locates
candidates and a human confirms. That keeps rule 3 intact while making the reconciliation
backlog tractable instead of a folio-by-folio slog.

This is a Phase 2 item, and it is the single highest-leverage thing in this document.

---

## 5. Course mapping (open decision D1)

ACI course numbers exist and are public — **ACI 7 is The Bodhisattva Vows**, confirmed.
The full 18-course foundation list is published but the page truncated on fetch, so the
tier mapping table is **not** filled in from here. Adam has the catalogue; that remains
the ask. Guessing it would put content behind the wrong gate in both directions, which is
the one failure mode gating exists to prevent.

---

## Sources

- [twostraws/SwiftUI-Agent-Skill](https://github.com/twostraws/swiftui-agent-skill)
- [fal3/claude-skills-collection](https://github.com/fal3/claude-skills-collection)
- [ComposioHQ/awesome-claude-skills](https://github.com/ComposioHQ/awesome-claude-skills)
- [BehiSecc/awesome-claude-skills](https://github.com/BehiSecc/awesome-claude-skills)
- [scdenney/open-science-skills](https://github.com/scdenney/open-science-skills)
- [OpenPecha/pyewts](https://github.com/OpenPecha/pyewts)
- [ACIP — Asian Classics Input Project](https://asianclassics.org/library/downloads/)
- [Christian Steinert — ACIP texts in Wylie](https://www.christian-steinert.de/home/tibetan-texts/all-tibetan-texts-from-the-asian-classics-input-project-converted-to-wylie-transliteration)
- [BDRC / BUDA](https://www.bdrc.io/buda-archive/)
- [rKTs — Resources for Kanjur and Tanjur Studies](https://digitalorientalist.com/2025/02/14/resources-for-kanjur-and-tanjur-studies-introduction-and-review/)
- [84000 Reading Room](https://84000.co/reading-room) · [terms of use](https://84000.co/documents/terms-of-use)
- [Study Buddhism — Root Bodhisattva Vows (four binding factors)](https://studybuddhism.com/en/advanced-studies/prayers-rituals/vows/root-bodhisattva-vows)
- [Study Buddhism — Factors Involved in Transgressing Tantric Vows](https://studybuddhism.com/en/advanced-studies/prayers-rituals/vows/factors-involved-in-transgressing-tantric-vows)
- [Thubten Chodron — Four binding factors](https://thubtenchodron.org/1993/06/four-binding-factors/)
- [Asian Classics Institute — 18 Foundation Courses](https://asianclassicsinstitute.org/18-aci-foundation-courses/)
