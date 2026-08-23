#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Shape every Tibetan string in the corpus and fail on a broken stack.

Companion gate to check_tibetan.py. That one proves the Tibetan says what the
ACIP says. This one proves the font we ship can actually draw it.

Two failure signals, both mechanical:
  .notdef (glyph id 0)  — the font has no glyph for this
  U+25CC dotted circle  — the shaper could not form the stack and inserted a
                          placeholder. This is what a broken Tibetan stack
                          looks like to a shaping engine.

Neither catches a *misplaced* glyph. Known open bugs in Noto Serif Tibetan
(notofonts/tibetan#20, #44) are anchor-positioning bugs that shape "cleanly"
and still render wrong. A human visual pass over rendered stacks on real
devices remains necessary. This gate removes the mechanical failures so that
pass has something worth looking at.

    pip install uharfbuzz fontTools
    python3 tools/check_shaping.py --font path/to/NotoSerifTibetan.ttf
    python3 tools/check_shaping.py --font ... --stress   # all 2- and 3-stacks
"""
import argparse, glob, json, os, sys

TIBETAN = range(0x0F00, 0x1000)
DOTTED_CIRCLE = 0x25CC
# Assigned Tibetan consonants and their subjoined forms, minus the two unassigned.
BASES = [c for c in range(0x0F40, 0x0F6D) if c != 0x0F48]
SUBJOINED = [c for c in range(0x0F90, 0x0FBD) if c != 0x0F98]


def tibetan_strings(data_dir):
    """Every distinct Tibetan-bearing string in the corpus, with where it came from."""
    found = {}

    def walk(node, path):
        if isinstance(node, dict):
            for k, v in node.items():
                walk(v, f"{path}.{k}")
        elif isinstance(node, list):
            for i, v in enumerate(node):
                walk(v, f"{path}[{i}]")
        elif isinstance(node, str) and any(ord(ch) in TIBETAN for ch in node):
            found.setdefault(node, path)

    for f in sorted(glob.glob(os.path.join(data_dir, "*.json"))):
        if f.endswith(".schema.json"):
            continue
        walk(json.load(open(f, encoding="utf-8")), os.path.basename(f))
    return found


def shaper(font_path):
    import uharfbuzz as hb
    blob = hb.Blob.from_file_path(font_path)
    face = hb.Face(blob)
    font = hb.Font(face)

    def shape(text):
        buf = hb.Buffer()
        buf.add_str(text)
        buf.guess_segment_properties()
        hb.shape(font, buf)
        names = []
        for info in buf.glyph_infos:
            gid = info.codepoint
            try:
                names.append(font.glyph_to_string(gid) or f"gid{gid}")
            except Exception:
                names.append(f"gid{gid}")
        return [i.codepoint for i in buf.glyph_infos], names

    return shape


def broken(gids, names):
    reasons = []
    if any(g == 0 for g in gids):
        reasons.append("missing glyph (.notdef)")
    if any("dottedcircle" in n.lower() or "25CC" in n.upper() for n in names):
        reasons.append("dotted circle — stack did not form")
    return reasons


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--font", required=True, help="the font the app will ship")
    ap.add_argument("--stress", action="store_true",
                    help="also shape every base+subjoined and base+sub+{ya,ra,wa} combination")
    ap.add_argument("--data", default=None)
    args = ap.parse_args()

    data_dir = args.data or os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "data")
    try:
        shape = shaper(args.font)
    except ImportError:
        print("uharfbuzz not installed — pip install uharfbuzz fontTools", file=sys.stderr)
        return 2

    failures = []
    strings = tibetan_strings(data_dir)
    for text, where in sorted(strings.items()):
        gids, names = shape(text)
        for reason in broken(gids, names):
            failures.append(f"{where}: {text!r} — {reason}")

    stressed = 0
    if args.stress:
        for b in BASES:
            for s in SUBJOINED:
                for extra in ("", "ྱ", "ྲ", "ྭ"):
                    text = chr(b) + chr(s) + extra
                    stressed += 1
                    gids, names = shape(text)
                    if broken(gids, names):
                        failures.append(f"stress: U+{b:04X}+U+{s:04X}"
                                        + (f"+U+{ord(extra):04X}" if extra else "")
                                        + " — stack fails")

    font_name = os.path.basename(args.font)
    if failures:
        print(f"FAIL — {font_name}: {len(failures)} problem(s)")
        for f in failures[:40]:
            print("  " + f)
        if len(failures) > 40:
            print(f"  … and {len(failures) - 40} more")
        return 1

    msg = f"OK — {font_name} shapes all {len(strings)} corpus string(s) cleanly."
    if args.stress:
        msg += f" {stressed} stress combinations pass."
    print(msg)
    print("     Not proven: glyph positioning. Anchor bugs shape cleanly and still")
    print("     render wrong. A human visual pass on real devices is still required.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
