---
name: vow-corpus-authoring
description: Use when adding, editing, or reviewing any record in dompa/data/ — vow records, the ten deeds, or karma-engine frames. Covers the HGM lock, when null is the correct value, how to raise a review flag instead of reasoning one away, the four-branch template, and which frames apply to which class of vow. Trigger on any edit to a corpus JSON file, any request to "fill in" a folio or citation, and any question about whether the four binding factors apply to a given vow.
---

# Authoring the Dompa corpus

Read `dompa/CLAUDE.md` first — it governs. This is the working procedure that follows
from it.

## Before you write anything

Run both gates and see them pass on the current state, so you know what you broke:

```
node dompa/tools/validate.mjs
python3 dompa/tools/check_tibetan.py     # needs pyewts on PYTHONPATH, see the docstring
```

## The three questions, in order

**1. Do I have the source in front of me?**

If no, the record ships `alignment: "unverified"` and `reconciliation_required: true`.
That is not a failure state — it is the honest one, and it is where every record in the
repo currently sits. What it is not is a licence to write anything plausible.

**2. Is this field known, or does it merely have an obvious-looking answer?**

`null` is a legitimate committed value. Never fill:

- `folio` — from a page count, a search result, or an estimate. Only from reading it.
- `excerpt_tibetan` / `excerpt_english` — only from the source.
- `sanskrit` — only where the standard formula gives it. Otherwise `null`.
- `tibetan` — never by hand at all. See the `tibetan-terminology` skill.

The failure mode this prevents is specific: a plausible folio is indistinguishable from a
real one after the commit lands, and nobody will ever re-check it.

**3. Am I about to resolve an uncertainty by reasoning?**

Then raise a review flag instead. A flag is cleared by reading a source. It is never
cleared by an argument, however good — including arguments that other traditions do it a
certain way, or that one reading is simpler, or that a lot of code depends on the answer.

A well-formed flag:

```json
{
  "id": "RF-nn",
  "question": "A question a person could answer by opening a book. Not a task description.",
  "applies_to": ["record_id#field.path"],
  "candidate_readings": [
    { "reading": "…", "attributed_to": "who says this, or null", "note": "why it is a candidate" }
  ],
  "status": "open", "resolution": null, "blocks_render": true
}
```

`blocks_render: true` means the UI shows the field **with its question attached**. Use it
whenever a bare value would read as settled when it is not.

Every open flag must be carried by at least one record — the validator enforces it. A flag
nobody sees is not a flag.

## The four-branch template

Every deed and every transgression uses the same frame, and `intention` never flattens:

```json
"four_branches": {
  "basis":     "the object the deed is done to or about",
  "intention": {
    "recognition": "correctly identifying the basis as what it is",
    "motivation":  "the wish to do it",
    "affliction":  "which of the three poisons is driving it"
  },
  "action":     "the doing, by oneself or through another",
  "completion": "the culmination this particular deed specifies"
}
```

`completion` differs deed by deed and is the branch most often assumed rather than
checked. If you find yourself writing a generic completion, stop — you have not looked it
up.

## Which frame applies to which vow

Getting this wrong teaches a category error, so the validator refuses it.

| Class | Frame |
|---|---|
| Ten deeds | four branches of a deed |
| Freedom vows (one-day, lay, monastic) | four branches; **not** the binding factors |
| Bodhisattva root vows | four branches **and** the four binding factors |
| Tantric root vows | four branches **and** the four binding factors |

`binding_factors_apply: true` on any tier other than `bodhisattva` or `secret` fails the
build. `binding_factors_ref: null` on a freedom-vow set means *not applicable*, not *not
yet filled*.

Bodhisattva roots 9 and 18, and tantric root 5, are immediate downfalls and do not require
the four — pending `RF-20`.

## Terminology and the DEVIATION marker

English equivalents come from the HGM Dictionary. If you must depart, `hgm_locked` goes
`false` and a `deviation` object becomes required — nature, a justification of real
length, a named authority (not "common practice"), who approved it, and when. Both the
schema and the validator enforce this; there is no way to depart quietly.

## Writing that stays inside rule 5

The corpus is read aloud by the interface. Phrase every transgression record as a
description of the deed, never as an address to the reader.

- Write: "The being dies, and dies before the one who acted."
- Not: "You have completed the act of killing."

No record may contain a verdict, a second-person accusation, or a word implying a tally.
`streak`, `isBroken`, and `days clean` fail the build outright.

## Before you commit

```
node dompa/tools/validate.mjs && python3 dompa/tools/check_tibetan.py
```

Both must pass. If the validator reports unresolved links to tiers not yet authored, that
is a warning and expected — those are forward references to volumes still to be written.
