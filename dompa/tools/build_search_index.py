#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Build the offline multi-script search index, and prove it works.

The three-second lookup (FEATURES.md idea 2) has to find a vow by its English
name, its Tibetan, its ACIP, its pronunciation, or its Sanskrit — typed in ASCII
by someone who cannot produce diacritics on a phone keyboard.

    python3 tools/build_search_index.py --out build/search.db
    python3 tools/build_search_index.py --selftest

## The bug this file exists to prevent

SQLite FTS5's default `unicode61` tokenizer **silently destroys Tibetan.**
Every Tibetan vowel sign (U+0F71-U+0F84) and every subjoined consonant
(U+0F90-U+0FBC) has Unicode general category Mn or Mc, and unicode61 treats
those as *separators*. Only 78 of the 218 codepoints in U+0F00-U+0FD9 survive
as token characters.

Measured, on a real corpus string:

    བྱང་ཆུབ་སེམས་དཔའི་སྡོམ་པ
    default  -> ['ང','ཆ','དཔའ','པ','བ','མ','མས','ས']      shredded
    fixed    -> ['བྱང','ཆུབ','སེམས','དཔའི','སྡོམ','པ']       correct syllables

Nothing errors. Search just quietly returns wrong results forever.

## The fix, and what it buys

One tokenizer string handles all three scripts:

    unicode61 categories 'L* N* Co Mn Mc' remove_diacritics 2 tokenchars ''''

- `categories ... Mn Mc` makes combining marks token characters, so Tibetan
  stacks hold together. Default is 'L* N* Co'.
- `remove_diacritics 2` folds IAST, so a user typing `pranatipata` finds
  `prāṇātipāta`. **Use 2, never 1** — mode 1 has a documented bug with
  codepoints carrying multiple diacritics.
- `tokenchars ''''` is a single apostrophe, for the Wylie a-chung. Without it
  `dpa'i` indexes as `dpa` + `i`. The quadrupling is SQL string-literal
  escaping inside the CREATE statement, and it applies **there only**.

## The query-side trap

Because `'` is a token character, a raw query containing one is an FTS5
*syntax* error, not a no-match:

    dus ma yin pa'i zas      -> fts5: syntax error near "'"
    "dus ma yin pa'i zas"    -> HIT          <- wrap it as a phrase
    "dus ma yin pa''i zas"   -> no hit       <- do NOT double it here

Any query builder must wrap a term containing an apostrophe in double quotes
and pass the apostrophe through unchanged.

## Known limitation

Tibetan indexes by *syllable*, not by word — FTS5 splits at the tsheg. Phrase
queries reconstruct words correctly, but BM25 ranking is noisy because common
grammatical syllables become high-frequency terms. The fix is a build-time pass
with botok (Apache-2.0, the only maintained Tibetan word segmenter) writing a
segmented `bo_words` column. Not done here; it needs Python at build time only,
never at runtime.
"""
import argparse, glob, json, os, sqlite3, sys, unicodedata

TOKENIZER = "unicode61 categories 'L* N* Co Mn Mc' remove_diacritics 2 tokenchars ''''"
COLUMNS = ["record_id", "source_file", "english", "tibetan", "acip", "pronunciation", "sanskrit"]


def nfc(s):
    return unicodedata.normalize("NFC", s) if isinstance(s, str) else s


def quote_term(term):
    """Wrap a query term so an apostrophe or a tsheg cannot break the parser."""
    return '"' + term.replace('"', '""') + '"'


def harvest(data_dir):
    for f in sorted(glob.glob(os.path.join(data_dir, "*.json"))):
        if f.endswith(".schema.json"):
            continue
        doc = json.load(open(f, encoding="utf-8"))
        name = os.path.basename(f)
        for rec in [*doc.get("vows", []), *doc.get("deeds", []), *doc.get("frames", [])]:
            blocks = [rec.get("names"),
                      (rec.get("negative") or {}).get("names"),
                      (rec.get("positive") or {}).get("names")]
            for n in filter(None, blocks):
                yield (rec["id"], name, nfc(n.get("english") or ""), nfc(n.get("tibetan") or ""),
                       nfc(n.get("acip") or ""), nfc(n.get("pronunciation") or ""),
                       nfc(n.get("sanskrit") or ""))


def build(data_dir, out_path):
    if out_path != ":memory:":
        os.makedirs(os.path.dirname(os.path.abspath(out_path)), exist_ok=True)
        if os.path.exists(out_path):
            os.remove(out_path)
    db = sqlite3.connect(out_path)
    db.execute(f'CREATE VIRTUAL TABLE lookup USING fts5({", ".join(COLUMNS)}, '
               f'tokenize="{TOKENIZER}")')
    rows = list(harvest(data_dir))
    db.executemany(f"INSERT INTO lookup VALUES ({','.join('?' * len(COLUMNS))})", rows)
    db.commit()
    return db, len(rows)


def selftest(db):
    """Every one of these is a query a real user would type. All must hit."""
    cases = [
        ("Tibetan, whole word",        'tibetan:' + quote_term("སྲོག་གཅོད་པ")),
        ("Tibetan, prefix",            'tibetan:སྲོག*'),
        ("Sanskrit typed in ASCII",    'sanskrit:' + quote_term("pranatipata")),
        ("Sanskrit with diacritics",   'sanskrit:' + quote_term("prāṇātipāta")),
        ("Sanskrit, ASCII for mṛṣāvāda", 'sanskrit:' + quote_term("mrsavada")),
        ("ACIP with a-chung",          'acip:' + quote_term("dus ma yin pa'i zas")),
        ("ACIP prefix",                'acip:ngag*'),
        ("pronunciation",              'pronunciation:' + quote_term("sok chöpa")),
        ("English",                    'english:killing'),
    ]
    failures = 0
    for label, match in cases:
        try:
            hits = db.execute("SELECT record_id FROM lookup WHERE lookup MATCH ? LIMIT 3",
                              (match,)).fetchall()
            ok = bool(hits)
        except sqlite3.OperationalError as e:
            ok, hits = False, str(e)
        if not ok:
            failures += 1
        print(f"  {'ok  ' if ok else 'FAIL'}  {label:30} {[h[0] for h in hits] if ok else hits}")
    return failures


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", default=":memory:")
    ap.add_argument("--data", default=None)
    ap.add_argument("--selftest", action="store_true")
    args = ap.parse_args()

    data_dir = args.data or os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "data")
    db, n = build(data_dir, args.out)
    print(f"indexed {n} name record(s) from {os.path.abspath(data_dir)}"
          + (f" -> {args.out}" if args.out != ":memory:" else ""))

    if args.selftest:
        print(f"\nself-test (SQLite {sqlite3.sqlite_version}):")
        failures = selftest(db)
        if failures:
            print(f"\nFAIL — {failures} lookup(s) that a user would reasonably type return nothing.")
            return 1
        print("\nOK — every script reachable by the input a user can actually produce.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
