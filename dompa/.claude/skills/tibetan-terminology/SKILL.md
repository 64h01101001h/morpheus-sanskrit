---
name: tibetan-terminology
description: Use whenever Tibetan, Sanskrit, ACIP, Wylie, or EWTS text is read, written, or displayed in the Dompa project — corpus edits, UI text, search, sorting, or fonts. Explains which field holds what, why Tibetan Unicode is generated from ACIP rather than typed, how to run pyewts when its installer is broken, and the pronunciation-field conventions. Trigger on any task touching a `tibetan`, `acip`, `pronunciation`, or `sanskrit` field, and on any Tibetan rendering or search question.
---

# Tibetan and Sanskrit in Dompa

## The four name fields

| Field | Holds | Authored by |
|---|---|---|
| `acip` | Transliteration, house style — lowercase, tsheg as space | a person |
| `tibetan` | Tibetan Unicode | **generated from `acip`** |
| `pronunciation` | Approximate English-reader pronunciation | a person |
| `sanskrit` | IAST, where the standard formula gives one | a person, else `null` |

`english` sits alongside them and is locked to HGM — see the `vow-corpus-authoring` skill.

## Tibetan is generated, never typed

A hand-typed Tibetan string cannot be checked. It carries whatever stacking error the
typist made, it looks correct, and nobody catches it. A generated one is checkable, so it
is checked:

```
python3 dompa/tools/check_tibetan.py              # verify every string round-trips
python3 dompa/tools/check_tibetan.py --generate   # fill nulls from the acip field
```

The checker converts each `tibetan` value back to transliteration and compares it to the
`acip` sitting beside it. Mismatch fails the build. It also rejects any non-Tibetan
codepoint, which catches the invisible cases — a Latin space, a stray combining mark.

The one thing it normalises is a trailing shad (`།`). That is punctuation the `acip`
field does not carry, so `bsnyen gnas yan lag brgyad` and `བསྙེན་གནས་ཡན་ལག་བརྒྱད།` agree.
All 56 strings in the corpus currently pass, including the eight authored upstream.

## Running pyewts when pip fails

`pip install pyewts` fails on modern setuptools — its `setup.py` uses the removed
`pkg_resources` API. The package itself is pure Python and fine. Get it from source:

```bash
pip download --no-deps --no-binary :all: pyewts -d /tmp/pw
tar xzf /tmp/pw/pyewts-*.tar.gz -C /tmp/pw
PYTHONPATH=/tmp/pw/pyewts-0.2.0 python3 dompa/tools/check_tibetan.py
```

pyewts also converts ACIP → EWTS, which is the conversion this project needs given that
the corpus is authored in ACIP. Licence is stated as MIT in the README and Apache-2.0 in
the repo header — both permissive; pick one and record it before shipping.

No Swift port exists. The consequence for the app: generation is a **build step** and the
generated Unicode ships in the bundle. No Python at runtime.

## House style

- **Case.** The corpus writes ACIP lowercase (`srog gcod pa`), following the upstream
  one-day file. Canonical ACIP is uppercase. This is a settled house choice — do not
  "correct" it, and do not mix the two.
- **Orthographic variants.** Where two spellings are attested, raise a flag rather than
  picking. `RF-12` covers `brdzun` versus `rdzun` and is the worked example.
- **Sanskrit.** IAST with diacritics, in the standard formula for the set. It is a
  cross-check on the English, not an independent authority.
- **Pronunciation.** For an English reader saying it aloud, not a phonological
  transcription. `sok chöpa`, not `/sok tʃʰøpa/`.

## Display

- Tibetan needs a font with the stacking the corpus uses. Do not assume the system font
  renders subjoined letters correctly at every size — check `སྤྱོད` and `བརྫུན`, which
  stack deep.
- Line breaking happens at tsheg (`་`), not at spaces. Tibetan has no spaces.
- Search must index all four fields. A user who knows a vow only by its pronunciation must
  find it, and so must one typing ACIP.
- Sort by `english` or by `index`, never by the Tibetan string — codepoint order is not
  Tibetan alphabetical order.

## Rendering — the constraints that decide the platform

Latin defaults clip Tibetan. These are not polish items.

- **Line height.** Normal Tibetan needs ≥1.8; mantra and dharani runs with complex stacks
  need 2.2–2.4. Latin's 1.5 will clip. **Do not use a single global line-height token** —
  have a stack-safe style for mantra and dharani.
- **Font metrics.** `OS/2` and `hhea` ascender/descender must accommodate the tallest valid
  stack, or the OS clips at accessibility text sizes. Few fonts render complex stacks
  correctly across all shaping engines. **Bundle a vetted Tibetan font. Never assume the
  system font is present and correct** — Android in particular has a poor history here.
- **Line breaking is at tsheg-bar boundaries**, not at characters and not at spaces
  (Tibetan has no spaces). Verify at the largest accessibility size in a narrow container;
  naive breaking splits stacks.
- **Tibetan needs its own scale offset.** The effective minimum legible size for Tibetan is
  larger than for Latin at the same nominal size, because vertical resolution demand is
  higher. One global type slider will underserve exactly the low-vision users who need it.
- **Test with the longest real stack in the corpus**, not with placeholder text.

## Screen readers — three channels, not one

Wylie is an **orthographic** transliteration designed for a typewriter keyboard. It was
never a pronunciation system. A screen reader that speaks `bsgrubs` as an English word
produces gibberish; speaking it as Tibetan produces different gibberish. Three distinct
jobs:

| Element | Treatment |
|---|---|
| Tibetan Unicode | tag the run `lang=bo` with a real Tibetan voice. If no Tibetan voice is installed, **do not let the OS fall back to reading it as English** — supply an explicit label |
| Wylie / ACIP | **spell it out verbatim** — iOS `accessibilitySpeechLanguage` + spell-out, Android `TtsSpan` `TYPE_VERBATIM`. Prefix with a role marker: "Wylie spelling: b, s, g, r, u, b, s." Spelling a spelling is what is semantically correct |
| Pronunciation | read as speech, tagged to the user's own language, with IPA where available |

Set the language **per run of text**, never per screen. Ship a per-user default ("read
Tibetan as: script / spelled out / phonetics / silent") plus a rotor action for the others
— a blind Tibetan-literate monastic, a blind Western student, and a sighted low-vision user
with the reader on want three different behaviours, and reading all three every time is
unbearable at length.

No published guidance on Tibetan-plus-Wylie screen-reader handling appears to exist. The
above is reasoned from the Wylie literature and the platform APIs, and is untested. Treat
it as a starting position to validate with actual users, not as settled practice.

**One more rule:** screen-reader output honours the same "never name the practice"
constraint as the visual UI. Reading a mantra aloud in public is a disclosure event, and
for tantric material it is a samaya concern.
