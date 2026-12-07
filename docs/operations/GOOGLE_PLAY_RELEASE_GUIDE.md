# Google Play release guide

Checklist for submitting the customer, shop and rider apps to Google Play. Android ships first (H-9).

> **Re-check Google's rules at every submission.** Policies and deadlines change. Facts below were checked on
> 2026-12-07 against the [target API level requirements](https://support.google.com/googleplay/android-developer/answer/11926878)
> and [developer.android.com/google/play/requirements/target-sdk](https://developer.android.com/google/play/requirements/target-sdk).
> A build that compiles is not a build that is ready (brief §12): every box below needs evidence.

Status key: ✅ Complete · 🟡 In progress · ❌ Missing · ⛔ Blocked by an external decision

## 1. Platform requirements

| Requirement (as of 2026-12-07) | Mtaani today | Status |
|---|---|---|
| New apps and updates on phones target **Android 16 (API 36)** or higher (from 31 Aug 2026) | Expo SDK 58 / RN 0.88 defaults: `targetSdk 36`, `compileSdk 37`, `minSdk 24`. Confirm in the built AAB with `bundletool dump manifest`. | ✅ (re-verify per build) |
| Android App Bundle (AAB), signed by Play App Signing | `buildType: app-bundle` in each `eas.json`; EAS manages the upload key | ✅ |
| 16 KB memory page size support for native libraries | Required for apps targeting Android 15+. RN 0.88 and Expo SDK 58 ship 16 KB-aligned libraries; check the Play Console "App bundle explorer" warning on the first upload | 🟡 verify on first upload |

## 2. Accounts and access (owner)

| Item | Status |
|---|---|
| Play Console **organisation** developer account (D-U-N-S, verified) and Expo/EAS organisation (A-9) | ⛔ A-9 |
| Play service account key uploaded to EAS for `eas submit` | ⛔ A-9 |
| Note: **new personal** developer accounts must run a closed test with at least 12 testers for 14 days before production. An organisation account avoids this — confirm the account type before planning dates. | ⛔ A-9 |
| App icons, adaptive icon, splash, feature graphic, screenshots per app (A-5) | ⛔ A-5 |

## 3. Policy declarations (Play Console → App content)

| Declaration | Customer | Shop | Rider |
|---|---|---|---|
| **Privacy policy URL** (public, names the legal entity) | ⛔ B-18 | ⛔ B-18 | ⛔ B-18 |
| **Account deletion**: in-app path **and** a web link that works without the app | In-app ✅ (P1); web link ❌ — needs a public page (not built; no approved design) | In-app ✅; web ❌ | In-app ✅; web ❌ |
| **Data safety** form: phone number, precise/approximate location (customer only), order history, crash data once mobile crash reporting is added (not in the apps yet) | ❌ draft once flows exist | ❌ | ❌ |
| **Location permission**: foreground only, requested at the moment of need with an explanation; no background location (blocked in the manifest, tested in `customer/tests/permissions.test.ts`) | ✅ (C-location flow still to build) | n/a — no location permission | n/a — no location permission yet |
| **Financial features** declaration (payments via M-Pesa) | ⛔ money movement disabled until regulatory and Safaricom approvals | ⛔ | ⛔ |
| Content rating questionnaire (IARC) | ❌ | ❌ | ❌ |
| Target audience: adults (18+); not designed for children | ❌ | ❌ | ❌ |
| Ads: none | ❌ declare | ❌ | ❌ |
| Government / health / news declarations | n/a | n/a | n/a |

Rider: if live-location sharing during a job is later approved, it needs a foreground service of type `location`,
the Play **foreground service** declaration with a video, and (only if truly needed) the background location
declaration. None of these are requested today.

## 4. Reviewer access

Sign-in is phone number + SMS code. Play reviewers need a working login:

- [ ] A reviewer test number on **staging-like production** whose code is fixed in Supabase Auth's test OTP list (not a real person's number), documented in Play Console → App access.
- [ ] For shop and rider: a reviewer shop and rider account, already approved, with no real KYC data.
- [ ] Reviewer accounts can't move money (money movement is disabled — B-gates).

## 5. Quality bar before any production track

- [ ] Every screen in the release is an approved design (`docs/product/screen-register.md`); no navigation shells.
- [ ] No sample or illustrative data reachable in a production build. The component gallery (`app/dev.tsx`) redirects home when `appEnv === 'production'`.
- [ ] Loading, empty, offline, error, permission-denied and success states on every screen (brief §1).
- [ ] Critical journeys pass end-to-end on a real low-end Android device (see TESTING_STRATEGY).
- [ ] Crash-free sessions ≥ 99.5 % on the internal track for at least 7 days (needs mobile crash reporting, not yet added).
- [ ] Pre-launch report in Play Console: no crashes, no accessibility blockers.

## 6. Release mechanics (already built)

| Step | How | Status |
|---|---|---|
| Internal track | Push to the default branch → `deploy-<app>.yml` → EAS build → `eas submit` to **internal** (or OTA if the native runtime is unchanged) | ✅ workflow; ⛔ A-9 credentials |
| Production | Tag `<app>@x.y.z` → required reviewer approval (maker-checker) → store build → **5 % staged rollout** | ✅ workflow; ⛔ A-9, A-11 |
| Rollback | Halt the staged rollout in Play Console; ship the previous tag. OTA updates can be republished from the previous update group. | ✅ documented |
| Versioning | `appVersionSource: remote`, `autoIncrement` per build; version name from `<app>/package.json` | ✅ |

**Deploy triggers run on `main`.** Today the repository's default branch is not named `main`, so merges don't
publish anything until it is renamed.

## Per-app readiness (summary)

| App | Can be submitted? | Main gaps |
|---|---|---|
| Customer | No | Most flows still shells; web account-deletion link; privacy policy approval (X-3); data safety; store assets |
| Shop | No | Most flows still shells; web account-deletion link; privacy policy approval (X-3); store assets |
| Rider | No | Most flows still shells; web account-deletion link; privacy policy approval (X-3); store assets |

See `docs/decisions/reviews/2026-12-07-production-readiness-assessment.md` for the full assessment.
