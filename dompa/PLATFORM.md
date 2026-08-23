# PLATFORM.md — Dompa

Android is now in scope. `CLAUDE.md` recorded SwiftUI + SwiftData, iOS 17+ as an
assumption; this document replaces it with a decision and the evidence for it.

Provenance: sourced survey plus shaping tests actually run (HarfBuzz 14.3.0 /
uharfbuzz 0.56.0), August 2026. **UNVERIFIED** marks reasoned inference or a
secondary source that could not be confirmed at the primary.

---

## 0. The premise I got wrong

I told Adam that Tibetan rendering on Android was the make-or-break constraint and would
drive the stack choice. **That premise is out of date.**

Android's shaper handles Tibetan correctly. HarfBuzz has a dedicated Tibetan shaping model,
not the generic Universal Shaping Engine, and it is the shaper inside Android's Minikin.
Measured, on the font AOSP actually ships:

| Font | 2-stacks failing | base + subjoined + {ya, ra, wa} |
|---|---|---|
| **Noto Serif Tibetan 2.001** (the AOSP build) | 0 / 1936 | 0 / 5808 |
| **Noto Serif Tibetan 2.103** (current upstream) | 0 / 1936 | 0 / 5808 |
| **Jomolhari 1.000** (Google Fonts build) | 1449 / 1936 | 5588 / 5808 |

Reproduced independently in this repo: `tools/check_shaping.py --font nst.ttf --stress`
passes all 7744 combinations and all 56 corpus strings. The same gate on Jomolhari fails
7037 of 7744.

*One correction to the source survey:* it cited `སྒྲྭ` as a Jomolhari failure producing a
mid-syllable dotted circle. That did **not** reproduce here — `སྒྲྭ`, `ཧཱུྃ` and `བྷྲཱུྃ`
all shape cleanly in Jomolhari. The recommendation stands on the breadth of failure across
the synthetic set, not on that example, and the synthetic set includes many combinations
that never occur in real orthography. State it that way.

**What is actually still true**, and what the real risks are:

1. **AOSP ships a 2018 build.** `NotoSerifTibetan-VF.ttf` in AOSP `main` (checked
   2026-08-23) is Version 2.001, 1891 glyphs. Google Fonts currently serves 2.103, 2226
   glyphs. A four-year lag, consistent with an audit finding roughly a third of Noto
   missing from AOSP and only ten fonts updated in two years.
2. **Line-box clipping — this is the real hazard.** Read off the binaries:

   | Font | required line box |
   |---|---|
   | Noto Serif Tibetan | **2.815 em** |
   | Roboto | 1.172 em |

   Tibetan demands about **2.4× the vertical space of Latin**, and every default
   line-height rule in every framework will clip it unless told otherwise. On Android,
   `elegantTextHeight` became default-on in Android 15 and causes font vertical metrics to
   be *ignored* in favour of hard-coded constants; `includeFontPadding` and
   `fallbackLineSpacing` change which font's metrics win; Compose flip-flopped on
   `includeFontPadding` between 1.2.0-alpha05 and beta01. Pin all three deliberately.
3. **OEM stripping.** **UNVERIFIED** for 2024–2026 specifically. Historically documented,
   and irrelevant to the decision anyway — the version lag alone justifies bundling.

So Tibetan rendering is solved by **bundling the font and setting explicit line heights**,
which is possible in every stack under consideration. It stops being a differentiator, and
the decision moves to other grounds.

---

## 1. Decision

**Kotlin Multiplatform for the shared core; native SwiftUI (iOS, watchOS, WidgetKit) and
Jetpack Compose (Android, Glance, Wear OS) for every UI surface.** Compose Multiplatform is
an optional later addition for read-only content screens, not a day-one commitment.

Three reasons, in order of weight:

1. **The thing that must not diverge is the logic, and that is exactly what KMP shares.**
   The restraint lattice, the corpus decoder, `dayBoundaries()`, the four-branch analysis.
   Two native codebases would duplicate all of it in Swift and Kotlin — and a vow boundary
   that computes differently on two platforms is the one correctness failure this project
   cannot absorb.
2. **A shared UI layer buys less here than in a typical app.** Widgets, notifications, and
   watch are native work in *every* stack. `expo-widgets` reached stable in Expo SDK 56 but
   is **iOS only**; Flutter's `home_widget` is explicitly a data bridge that "does not allow
   writing Widgets with Flutter itself." Those are the surfaces this app most needs — see
   `FEATURES.md` idea 3, where the widget is arguably the product.
3. It preserves the existing SwiftUI/iOS spec rather than discarding it.

**Runner-up: Flutter**, if two UI layers proves unsustainable. Its genuine advantage is one
text engine end to end — Flutter ships its own HarfBuzz and lays out through SkParagraph, so
a bundled font shapes byte-identically on both platforms. Costs: no watchOS (officially not
a supported platform), a larger binary, and an open unfixed bug —
[flutter/flutter#188828](https://github.com/flutter/flutter/issues/188828), "Android default
font fallback reports different text dimensions for Tibetan mixed text," closed while still
labelled waiting-for-response with no fix and no documented workaround.

**Not recommended: React Native / Expo** — no Android widget story, no Wear OS, and two
divergent text engines with two fallback chains and two sets of line-metric rules, which is
precisely the failure mode Tibetan punishes.

**Not recommended: two fully independent native codebases** — see reason 1.

### Consequences to act on

- **Do not adopt Realm.** Atlas Device Sync and the Atlas Device SDKs reached end of life
  30 September 2025. Use Room KMP (start on 3.x — the `androidx.room3` namespace landed
  March 2026 and 2.x is in maintenance) or SQLDelight.
- **Do not adopt any Firebase-backed notification library.** KMPNotifier is FCM-centred and
  contradicts hard rule 9. [Alarmee](https://github.com/Tweener/alarmee) covers local
  scheduled alarms on both platforms from one API — licence **UNVERIFIED**, stated
  Apache-2.0 in the repo.
- If Compose Multiplatform is added later, note the asymmetry: iOS would render through
  Skia/Skiko while Android uses the platform stack, and **Skia has no automatic system font
  fallback**. Bundle and explicitly register the Tibetan face; never rely on fallback.

---

## 2. Fonts

**Bundle Noto Serif Tibetan 2.103. SIL OFL 1.1** — read from the binary's own name table,
not from a listing page. ~735 KB static, 1.1 MB variable. Zero shaping failures across the
full stress set. Ship the OFL text in the acknowledgements.

**You cannot use one font for both scripts.** Noto Serif Tibetan contains **zero** Latin
Extended Additional characters — every IAST diacritic is `.notdef`. Use per-run font
assignment: Tibetan runs → Noto Serif Tibetan; IAST and English → Noto Serif, Noto Sans, or
Inter, all of which cover the full IAST repertoire. On Android, Roboto covers Latin Extended
Additional 256/256, so IAST needs no bundled font there. **UNVERIFIED:** iOS SF Pro coverage
of IAST — test on device rather than assuming.

| Font | Licence | Verdict |
|---|---|---|
| **Noto Serif Tibetan 2.103** | SIL OFL 1.1 ✅ read from binary | **Ship this** |
| Jomolhari 1.000 | OFL ✅ | Display only. Fails 7037/7744 stress combinations. |
| Tibetan Machine Uni | GPL v2 **UNVERIFIED** | Avoid — GPL is awkward for a store binary, and it is the font that broke on Big Sur while Apple's own Tibetan faces rendered correctly |
| Qomolangma family | non-commercial only | Disqualified |
| Monlam Bodyig | **UNRESOLVED — no LICENSE file found** | **Do not ship without written terms** |
| BabelStone Tibetan | terms not stated | Untested; check with the author |

**Known open Noto Tibetan bugs — positioning, not stack formation.** These shape cleanly
and still render wrong, which is exactly what `check_shaping.py` cannot catch:

- [notofonts/tibetan#20](https://github.com/notofonts/tibetan/issues/20) — dependent vowel
  signs misaligned. Open since April 2022.
- [notofonts/tibetan#44](https://github.com/notofonts/tibetan/issues/44) — TTA + subjoined
  HA + subjoined YA with U+0F71 has misplaced anchors and is vertically compressed. Open
  since September 2022. Our gate confirms the glyph exists and no dotted circle appears —
  which is precisely why the gate cannot see the bug.

**Therefore: a human visual pass is not optional.** Render every stack in the corpus to a
sheet, on real iOS and Android devices, and look at it. Half a day. Budget it.

---

## 3. Astronomy

| Target | Library | Licence | Note |
|---|---|---|---|
| **KMP commonMain** | **[Kastro](https://github.com/yoxjames/Kastro)** | Apache-2.0 | **Best fit.** Sunrise, sunset, **noon**, nadir, civil twilight, across iOS/Android/JVM/JS. Ported from commons-suncalc (Meeus). **v0.5.0 — pre-1.0. Pin it and be ready to fork.** |
| Android/JVM | [commons-suncalc](https://shredzone.org/maven/commons-suncalc/) | Apache-2.0 | No runtime dependencies. Civil/nautical/astronomical **plus arbitrary custom angles**. Stated accuracy about a minute. |
| Cross-language | [astronomy-engine](https://github.com/cosinekitty/astronomy) | MIT | ±1 arcminute, tested against NOVAS and JPL Horizons. No Swift, no Dart. |
| iOS/Swift | [ceeK/Solar](https://github.com/ceeK/Solar) | MIT | **Solar noon undocumented** — verify or derive via the equation of time. |
| Dart | [nrel_spa](https://pub.dev/packages/nrel_spa) | MIT **with an NREL third-party notice** | **Legal flag.** NREL's own SPA distribution restricts redistribution; FreeSPA exists as a GPLv3 clean-room precisely because the licence does not allow it. Get counsel before shipping this in a store binary. |

No first-party offline solar API exists on either platform — WeatherKit requires network,
Android's twilight helpers are internal. **UNVERIFIED** as "none found," not "proven none."

### The doctrinal point hiding in the library choice

**−6° civil twilight is an astronomical convention, not a Vinaya definition.** The
traditional dawn test — the light by which the lines on one's palm become visible — does not
map onto a fixed depression angle, and traditions place it differently.

So the depression angle must be **a user-visible setting with a documented default**, never
a hard-coded constant. This is now **RF-06** in the corpus. It also rules out `ceeK/Solar`,
which is the one library above that does not accept a custom angle.

---

## 4. Notifications — two hard platform limits

Both bite this app specifically, because dawn and true solar noon **shift every day**, so a
single repeating trigger cannot express them.

- **iOS keeps only the 64 soonest-firing pending requests and silently discards the rest.**
  Schedule a rolling 14–30 day window and re-schedule on foreground and on background
  refresh.
- **Android `SCHEDULE_EXACT_ALARM` is denied by default** for apps targeting 13+ installed
  on 14+, and Play restricts `USE_EXACT_ALARM` to apps whose *core functionality* requires
  it. A dawn-observance app has a defensible claim. **Write the justification before
  submitting**, and design a graceful inexact fallback.

And from `CLAUDE.md`: notification **text** is a disclosure to everyone in the room. Whatever
the scheduler does, the payload stays empty.

---

## 5. Build gates

Three now, all mechanical, all in CI:

```
node tools/validate.mjs                                    # schema + corpus invariants
python3 tools/check_tibetan.py                             # Tibetan says what the ACIP says
python3 tools/check_shaping.py --font <ship font> --stress # the font can draw it
```

The third is new and came out of this research. It shapes every Tibetan string in the corpus
through HarfBuzz and fails on `.notdef` or a U+25CC dotted circle — the two mechanical
signatures of a stack the shaper could not form. `--stress` additionally walks all 7744
base + subjoined + {ya, ra, wa} combinations.

It does not prove positioning. Nothing mechanical does. See §2.
