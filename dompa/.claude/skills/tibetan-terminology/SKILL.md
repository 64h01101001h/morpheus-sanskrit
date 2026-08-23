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
