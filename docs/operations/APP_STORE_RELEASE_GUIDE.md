# App Store release guide

Checklist for submitting the customer, shop and rider apps to Apple's App Store. Android ships first (H-9); iOS
build profiles are kept ready but **no iOS release pipeline runs today** (the mobile workflows default to
`platform: android`).

> **Re-check Apple's rules at every submission.** Facts below were checked on 2026-12-07 against
> [Apple's upcoming requirements](https://developer.apple.com/news/upcoming-requirements/) and
> [App Store submission guidance](https://developer.apple.com/app-store/submitting/), and the current
> [App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/).
> A build that compiles is not a build that is ready (brief §12).

Status key: ✅ Complete · 🟡 In progress · ❌ Missing · ⛔ Blocked by an external decision

## 1. Platform requirements

| Requirement (as of 2026-12-07) | Mtaani today | Status |
|---|---|---|
| Since 28 Apr 2026, uploads must be built with **Xcode 26+ and the iOS 26 SDK** (the minimum iOS the app *supports* can be lower) | EAS builds on its current macOS image; pin `"ios": { "image": "latest" }` (or a named Xcode 26 image) in `eas.json` before the first iOS build | ❌ add iOS image to `eas.json` |
| Privacy manifest (`PrivacyInfo.xcprivacy`) covering required-reason APIs for the app and its SDKs | Expo SDK 58 generates one from `ios.privacyManifests` and its modules; add any crash-reporting SDK's entries when one is added, and verify the merged file in the archive | ❌ |
| Bundle identifiers `ke.mtaani.{customer,shop,rider}` (+ `.staging`) | Set in each `app.config.ts` | ✅ |
| iPhone only (no iPad layouts designed) | `supportsTablet: false` | ✅ |

## 2. Accounts and access (owner)

| Item | Status |
|---|---|
| Apple Developer Program membership as an **organisation** (D-U-N-S, legal entity name B-18) | ⛔ A-9, B-18 |
| App Store Connect API key in EAS for `eas submit` | ⛔ A-9 |
| App icons (1024 px, no alpha), screenshots for the required iPhone sizes (A-5) | ⛔ A-5 |

## 3. Guideline checks

| Guideline | What it means here | Customer | Shop | Rider |
|---|---|---|---|---|
| 5.1.1(v) **Account deletion** | Users who can create an account must be able to start deleting it *in the app* (not just "email us"). Retention of financial records is allowed and must be explained. | ✅ (P1; periods pending X-1) | ✅ | ✅ |
| 5.1.1 **Privacy policy** link in the app and in App Store Connect | | ⛔ B-18 | ⛔ B-18 | ⛔ B-18 |
| 5.1.1 / 5.1.2 **Permission purpose strings** specific to the feature | Customer: `NSLocationWhenInUseUsageDescription` and the temporary full-accuracy string only; no "Always" location, no motion, no camera | ✅ (tested) | ✅ none requested | ✅ none requested |
| **App Privacy** ("nutrition label") in App Store Connect | Phone number, location (customer), purchases/orders (and crash data once crash reporting exists) — linked to identity | ❌ | ❌ | ❌ |
| 2.1 **App completeness** | No placeholder screens, no dead buttons, no sample data. Navigation shells must not ship. | ❌ | ❌ | ❌ |
| 2.1 **Reviewer access** | A demo phone number with a fixed SMS code (Supabase test OTP), plus approved demo shop/rider accounts | ❌ | ❌ | ❌ |
| 3.1.3(e) / 3.1.5 **Payments** | Goods and delivery consumed outside the app may use M-Pesa instead of In-App Purchase. Still subject to money movement staying **disabled** until regulatory and Safaricom approvals. | ⛔ | ⛔ | ⛔ |
| 4.2 **Minimum functionality** | Shop and rider are business tools; reviewers must be able to see a real workflow with the demo accounts | — | ❌ | ❌ |
| 4.8 **Sign in with Apple** | Not required: sign-in is phone number only, no third-party social login | ✅ | ✅ | ✅ |
| 5.1.1(ix) **Regulated services** | Payment handling may need to be submitted by the licensed entity; confirm with counsel alongside the Safaricom arrangement | ⛔ | ⛔ | ⛔ |

## 4. Release mechanics

| Step | How | Status |
|---|---|---|
| TestFlight | `eas build --profile staging --platform ios` then `eas submit` → internal testers | ❌ add `platform: ios` runs to `deploy-<app>.yml` when iOS starts |
| Production | Tag `<app>@x.y.z` → approval → build → submit for review → **phased release** (7-day) | ❌ |
| OTA updates | Same rules as Android: JavaScript-only changes that keep the app's reviewed purpose (Guideline 2.5.2). Native changes need a new build. | ✅ mechanism |

## Per-app readiness (summary)

| App | Can be submitted? | Main gaps |
|---|---|---|
| Customer | No | Flows still shells; privacy policy approval (X-3); privacy manifest; iOS pipeline; store assets |
| Shop | No | As above |
| Rider | No | As above |

See `docs/decisions/reviews/2026-12-07-production-readiness-assessment.md` and `GOOGLE_PLAY_RELEASE_GUIDE.md`.
