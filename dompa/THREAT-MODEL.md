# THREAT-MODEL.md — Dompa

The data this app holds is which religious vows a person has taken — including monastic
ordination and tantric empowerment — plus their own assessments of their conduct. In some
countries that is dangerous to disclose. This document says what we are defending against,
what we are not, and the concrete mechanics.

Read `CLAUDE.md` first. Several hard rules there exist because of findings here.

Research provenance: sourced survey, August 2026. Items marked **UNVERIFIED** are reasoned
inference or came from secondary reporting, and are marked so they can be checked rather
than inherited.

---

## 0. Two precedents that should decide the architecture

These are not hypotheticals. Both happened, to apps in exactly this category.

**Muslim Pro** (150M+ downloads) sent granular location, Wi-Fi SSID and timestamps to
X-Mode, which sold onward to US defence contractors and US Special Operations Command.
([Vice](https://www.vice.com/en/article/muslim-pro-location-data-military-xmode/),
[Religion News](https://religionnews.com/2020/11/18/muslim-prayer-times-app-stops-providing-user-data-to-firm-selling-to-us-military/))

**The Pillar** bought commercial app location data and used it to publicly out a senior
Catholic priest in 2021. A Catholic group later confirmed a program of buying app data
specifically to trace clergy.
([NBC](https://www.nbcnews.com/tech/security/priest-outed-grindr-app-highlights-rampant-data-tracking-rcna1493),
[Gizmodo](https://gizmodo.com/grindr-data-track-gay-priests-catholic-laity-clergy-1850207618))

Mozilla's *Privacy Not Included* found prayer and mental-health apps the worst category
they had ever reviewed — 28 of 32 flagged, 25 failing minimum security standards.
([Mozilla](https://www.mozillafoundation.org/en/privacynotincluded/articles/top-mental-health-and-prayer-apps-fail-spectacularly-at-privacy-security/))

And this community specifically: Citizen Lab has documented a decade of targeted campaigns
against Tibetan organisations, including the first documented iOS one-click exploits.
([Poison Carp](https://citizenlab.ca/research/poison-carp-tibetan-groups-targeted-with-1-click-mobile-exploits/),
[Communities at Risk](https://citizenlab.ca/research/communities-at-risk/))

The conclusion is not "be careful with the SDK." It is that **nothing may leave the device,
and the architecture should make that checkable rather than promised.** See §5.

---

## 1. Adversaries, ranked by likelihood × harm

Not by sophistication. In rough order:

**1. The person in the room.** Shared and borrowed phones are the dominant real threat.
Sambasivan et al. (SOUPS 2018) found phone sharing culturally expected in South Asia, with
users developing "performative privacy" — neutral-looking apps, decoy content — because a
lock is socially unavailable to them.
([USENIX](https://www.usenix.org/conference/soups2018/presentation/sambasivan))
For a monastic in a shared household, or a lay practitioner whose family objects, **the
adversary can simply ask.** A passphrase you cannot refuse to type is not protection.

**2. Inspection by eye at a checkpoint.** In Xinjiang, police inspect phones with tooling
whose watchlist includes ordinary non-violent religious material.
([HRW](https://www.hrw.org/news/2023/05/04/china-phone-search-program-tramples-uyghur-rights))
Here **the presence of the app is the disclosure**, before any data is read. EFF's border
guidance is that the strongest move is carrying less, not encrypting more.
([EFF](https://www.eff.org/press/releases/digital-privacy-us-border-new-how-guide-eff))

**3. Forensic extraction.** The distinction that matters is BFU (before first unlock) vs
AFU (after first unlock). In AFU, commercial tools recover a great deal; in BFU, very
little. ([Cellebrite](https://cellebrite.com/en/blog/what-can-be-recovered-from-bfu-data-collection/))
**Our protection-class choice decides which of those we are.** See §2.

**4. Cloud backup leakage.** The leak most apps actually suffer. iCloud Advanced Data
Protection is opt-in and off by default; Android's backup encryption is passcode-derived
and Titan-gated. Neither protects against the user's own account being compelled.

**5. Third-party SDK exfiltration.** See §0.

**6. Targeted intrusion.** Against a full-device implant, app-level encryption buys
nothing. **Say so in the app.** An app that overclaims here does more harm than one that is
honest about its ceiling.

**7. Legal compulsion of the key.** UK RIPA Part III carries up to two years for
non-disclosure. US compelled-decryption law is unsettled and jurisdiction-dependent, and
biometrics have generally received weaker protection than memorised passcodes.
→ **Never make biometrics the only unlock.** Biometric to open, passphrase to unseal.

**8. Regulatory.** Religious belief is Article 9 GDPR special-category data. A strictly
on-device app with no controller-side processing is the cleanest possible answer — which
is a commercial argument for the architecture, not only an ethical one.

---

## 2. Platform mechanics

### iOS — do not accept the default

Third-party app data defaults to **Class C**
(`NSFileProtectionCompleteUntilFirstUserAuthentication`), whose key survives lock. That is
precisely the class that makes AFU forensic extraction productive.

**Use Class A (`NSFileProtectionComplete`)** and accept that background work while locked
becomes impossible. For this app that is the right price.

Two traps:

- **Set it on every file, not the database.** SQLite's `-wal` and `-shm` siblings hold
  recent rows; Core Data has defaulted to WAL since iOS 7. Temp files, caches, exports and
  indexes too. Teams routinely protect the main store and leave the rest.
- **Keychain:** `kSecAttrAccessibleWhenUnlockedThisDeviceOnly` — `ThisDeviceOnly` items do
  not migrate to a new device and never enter iCloud Keychain.

**The Secure Enclave cannot hold the database key.** It supports NIST P-256 EC keys only,
not AES. The pattern is: random 256-bit DB key → ECIES-encrypted to an SE-resident P-256
public key → store the wrapped blob. Access control `.biometryCurrentSet` invalidates the
key when a new fingerprint or face is enrolled, which is a meaningful anti-coercion
property in a shared household. **UNVERIFIED:** the P-256-only restriction is well
established but the exact algorithm constant and access-control flags need checking against
[current Apple docs](https://developer.apple.com/documentation/security/protecting-keys-with-the-secure-enclave).

### Android

Credential-encrypted storage is roughly the Class C equivalent — FBE alone does not give
Class-A behaviour. Get it by wrapping the DB key with a Keystore key created with
`setUnlockedDeviceRequired(true)`; from Android 12 Keystore additionally super-encrypts
those keys while locked.
([AOSP](https://source.android.com/docs/security/features/keystore/features))
Add `setIsStrongBoxBacked(true)` where available, and `setUserAuthenticationRequired(true)`
with a short timeout — noting AOSP's caveat that timeouts do not survive reboot.

Unlike iOS, Android Keystore *can* hold a symmetric AES key in hardware.

### Layer, do not substitute

Platform data protection defends a stolen locked device. Our own DB encryption defends
against a bad backup, a misconfigured file, a malicious sibling app — and gives us a key we
can destroy. Do both.

**Encryption library.** SQLCipher Community is BSD-style but carries a hard attribution
obligation: the licence must appear in an about screen or linked documentation
([Zetetic](https://www.zetetic.net/sqlcipher/license/)). For this app that attribution is
itself a small disclosure — "SQLCipher" in an About screen tells a reader the app encrypts
something. [SQLite3 Multiple Ciphers](https://utelle.github.io/SQLite3MultipleCiphers/) is
MIT, supports a SQLCipher-compatible scheme plus ChaCha20-Poly1305, and carries no such
obligation. **Recommended.**

### Backup exclusion — and the cliff it creates

iOS: `isExcludedFromBackup` on the store **and every sibling**, set at creation time (a
file backed up once stays in the existing backup). Android: `allowBackup="false"` *and*
`dataExtractionRules` with explicit excludes, for coverage across API levels.

**Both also disable device-to-device migration.** A user upgrading their phone will find
the app empty. That is correct behaviour and a serious usability cliff, and it means a
deliberate, passphrase-wrapped manual export is a **launch requirement, not a v2 feature**.
Most privacy-first apps discover this after shipping.

---

## 3. Is having the app installed itself a disclosure?

Yes, through six channels. Icon disguise is the weakest mitigation and the one everyone
reaches for first.

1. **Visual inspection.** Mitigated by iOS 18 Hide & Require Face ID and Android 15 Private
   Space — OS features we should *teach*, not reimplement.
2. **Alternate app icons.** iOS supports them; Android has no first-party equivalent and
   the `activity-alias` hack is fragile.
3. **Other apps enumerating ours.** Both stores class the installed-app list as sensitive,
   but enforcement is leaky. Do not publish a custom URL scheme with a religious name.
4. **Store account records.** An Apple Family Sharing organiser sees every family member's
   App Store transaction. → **Ship free, so there is no transaction to see**, and document
   "hide this purchase" in the safety guide.
5. **Store availability as a political fact.** Apple removed Quran Majeed and the Olive
   Tree Bible app from the China App Store in 2021 at regulators' request.
   ([TechCrunch](https://techcrunch.com/2021/10/15/apple-removes-a-popular-quran-app-in-china-after-request-from-local-regulators))
   → Plan for storefront takedown. Ship an F-Droid / direct-APK path and reproducible builds.
6. **Checkpoint tools matching known bundle IDs.** A neutral bundle identifier matters as
   much as a neutral icon.

**The strong move is a genuinely neutral product identity, not a disguise.** See §4.

---

## 4. On decoys — why not to build one

Decoy vaults and duress PINs exist (GrapheneOS ships a duress password that wipes;
Guardian Project's PanicKit defines an Android-wide panic contract), but:

- The academic record on deniable storage is poor. Hidden volumes have been defeated via
  outer-volume artefacts and filesystem differencing, and deniability fails on *ecosystem*
  traces nobody controls — file sizes, mtimes, OS logs, usage stats, the user's own muscle
  memory.
- **A decoy that is disbelieved converts a data-privacy problem into a physical-safety
  problem.**
- There is live legal risk: the US DOJ is prosecuting a man who allegedly entered a
  GrapheneOS duress PIN during a border search.
- **No mainstream app ships one.** Treat that as a signal.
- Aspire News disguised itself as a news reader — and then leaked 4,000+ victim voice
  recordings from an unsecured S3 bucket. **A disguise on the front is worthless if there
  is a server on the back.**

**Recommended instead — architectural absence over fabricated presence.** The app's real,
honest, publicly described identity is a calendar and reference tool, genuinely useful to
anyone who opens it. The personal layer is not a hidden partition to be found; it is
materialised by a passphrase and has no separate presence.

The property that makes this work: a coerced user's statement *"it's a calendar app"* is
**true**. Truthful deniability survives interrogation in a way a decoy does not.

Implementation detail that makes or breaks it: allocate the encrypted blob at **fixed size
from install, filled with random bytes**, so "never used" and "wiped" are
byte-indistinguishable. Most panic-wipe designs die on the inference *you clearly deleted
something*.

Honest limit: this defends against the common case — a family member, a routine inspection.
It does not defend against a targeted investigator who has read our documentation.

---

## 5. The refusal list, made checkable

A screen enumerating what the app will never do, with each item backed by something
verifiable rather than a promise.

The strongest item: **an Android app that does not declare `android.permission.INTERNET`
cannot open a network socket**, and any user can verify its absence in the manifest. That
is a checkable guarantee. Pair with reproducible builds and an F-Droid listing.

**State the asymmetry honestly: iOS has no equivalent declarative guarantee.** The honest
iOS story is "no networking code, verifiable by reproducible build," which is weaker. Do
not paper over that. **UNVERIFIED** that no iOS equivalent exists — but none was found.

The list:

- Never declares a vow broken. That is the sangha's and the teacher's function, not a
  machine's — this is doctrinally correct, not merely a privacy nicety.
- Never asks a yes/no question about conduct.
- Never assigns a number to a person. No streaks, no ranking of vows by difficulty.
- Never sends anything anywhere. No account, no analytics, no crash reporting containing
  content.
- **Never shows text in a notification.** A lock-screen banner is a disclosure to everyone
  in the room.
- **Never accepts a policy from a third party** — no MDM profile, no institution-provisioned
  settings. Retreat centres *will* ask for proof-of-practice enforcement. The answer is no.
  Refusing to be evidence for a third party is the feature.
- **Never runs a language model over the content**, on device or otherwise — because a model
  can be induced to produce the verdict the app has promised not to produce.
- Never uses biometrics as the sole unlock. Biometric to open, passphrase to unseal.
- **Never stores the name of a tantric practice or deity in plaintext.** The user assigns a
  private label at setup. A decrypted database should yield "the morning one, dawn, in
  force" — not the name of a yidam. This is data minimisation applied to religious
  semantics, and it serves samaya directly.

---

## 6. Open questions for Adam

1. **The strongest privacy finding conflicts with an explicit requirement.** Research
   recommends a schema with *no field capable of expressing "I broke X"* — the only
   recordable object being a question the user wants to raise. That makes rule 5 a
   structural impossibility rather than a policy, and means a compelled database contains
   no admission, only the fact that someone had a question. But you asked for the app to
   record where vows are broken as well as kept. Proposed synthesis in `FEATURES.md`
   Part VI — **this is your call, not ours.**
2. Ship free to avoid the Family Sharing transaction record — does that fit the plan?
3. Do we commit to reproducible builds and an F-Droid listing? It is what makes §5
   checkable rather than rhetorical.
4. Teacher review before launch. *Confession: A Roman Catholic App* obtained an imprimatur
   before shipping. The equivalent here is lineage-holder review — and the vow hand-back
   feature in particular should not ship without it.
