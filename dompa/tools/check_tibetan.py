#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Verify that every Tibetan string in the corpus round-trips to its ACIP field.

The rule this enforces (CLAUDE.md): Tibetan is generated from ACIP, never typed.
A hand-typed string is one that cannot be checked. This makes it checkable —
if a Tibetan value does not convert back to the ACIP sitting beside it, one of
the two is wrong and the build stops.

Requires pyewts. Its setup.py is broken on modern setuptools, so:

    pip download --no-deps --no-binary :all: pyewts -d /tmp/pw
    tar xzf /tmp/pw/pyewts-*.tar.gz -C /tmp/pw
    PYTHONPATH=/tmp/pw/pyewts-0.2.0 python3 tools/check_tibetan.py

    python3 tools/check_tibetan.py --generate   # rewrite tibetan fields from acip
"""
import json, glob, os, sys, unicodedata

TSHEG, SHAD, NYIS_SHAD = "་", "།", "༎"

def normalize(w):
    """Trailing shad is punctuation the ACIP field does not carry. Ignore it."""
    return w.strip().rstrip("/").strip()

def walk(node, path=""):
    """Yield (path, dict) for every dict holding both 'tibetan' and 'acip'."""
    if isinstance(node, dict):
        if "tibetan" in node and "acip" in node:
            yield path, node
        for k, v in node.items():
            yield from walk(v, f"{path}.{k}")
    elif isinstance(node, list):
        for i, v in enumerate(node):
            yield from walk(v, f"{path}[{i}]")

def main():
    generate = "--generate" in sys.argv
    try:
        import pyewts
    except ImportError:
        print("pyewts not importable — see the docstring for how to run it from source.",
              file=sys.stderr)
        return 2
    conv = pyewts.pyewts()
    root = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "data")
    problems, checked, generated = [], 0, 0

    for f in sorted(glob.glob(os.path.join(root, "*.json"))):
        if f.endswith(".schema.json"):
            continue
        doc = json.load(open(f, encoding="utf-8"))
        name = os.path.basename(f)
        dirty = False
        for path, node in walk(doc, name):
            acip, tibetan = node.get("acip"), node.get("tibetan")
            if not acip:
                continue
            expected = conv.toUnicode(acip)
            if tibetan is None:
                if generate:
                    node["tibetan"] = expected; dirty = True; generated += 1
                else:
                    problems.append(f"{path}: tibetan is null; acip {acip!r} would give {expected}")
                continue
            checked += 1
            back = normalize(conv.toWylie(tibetan))
            if back != normalize(acip):
                problems.append(
                    f"{path}: tibetan {tibetan!r} converts back to {back!r}, "
                    f"but acip says {acip!r}")
            for ch in tibetan:
                if ch not in (TSHEG, SHAD, NYIS_SHAD) and not (0x0F00 <= ord(ch) <= 0x0FFF):
                    problems.append(f"{path}: non-Tibetan codepoint "
                                    f"U+{ord(ch):04X} ({unicodedata.name(ch, '?')}) in {tibetan!r}")
        if generate and dirty:
            with open(f, "w", encoding="utf-8") as fh:
                json.dump(doc, fh, indent=2, ensure_ascii=False); fh.write("\n")

    if problems:
        print(f"FAIL — {len(problems)} problem(s):")
        for p in problems:
            print("  " + p)
        return 1
    msg = f"OK — {checked} Tibetan string(s) round-trip to their ACIP field."
    if generated:
        msg += f" Generated {generated} missing value(s)."
    print(msg)
    return 0

if __name__ == "__main__":
    sys.exit(main())
