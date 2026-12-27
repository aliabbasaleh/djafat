# Application: `apps/courier`

The courier's phone app: go online, receive delivery offers, pick up, deliver, confirm with the
customer's code, see earnings. It is the **only** interface a courier has.

|              |                                                                                                                    |
| ------------ | ------------------------------------------------------------------------------------------------------------------ |
| **State**    | **Broken** — cannot be bundled ([`MOB-01`](../FINDINGS.md#mob-01))                                                 |
| **Stack**    | Expo 53 · React Native 0.79.2 · expo-router · expo-location · expo-secure-store · `@djafat/sdk` · socket.io-client |
| **Size**     | 25 files, ≈1 500 lines                                                                                             |
| **Tests**    | 9 unit tests (formatting, idempotency-key helper)                                                                  |
| **Build**    | ❌ `expo export` fails: `Unable to resolve module regenerator-runtime/runtime`                                     |
| **Evidence** | Screens and logic read in source; **nothing was run on a device or simulator**                                     |

_(updated 2026-12-04, sync S-065)_ **FEAT-025, on `main` and on the server since 0.31.0 (PR #42):** Logo above « Livreur » on a white sign-in screen, `djafat/icon.png` as the app icon, splash screen and browser tab, the logo's colours; button colours live in `lib/button-colours.ts` and a test measures each. The font stays the system's until the courier phase of the overhaul. Not seen on a phone: the round Android icon.

_(updated 2026-12-27, sync S-126)_ **FEAT-046, on our branch `feat/livreur-finitions` (`d8ac35a`, 0.53.0), not on `main` until its pull request merges — CODE, and RUN in a browser on the bench (production build behind Caddy, mock providers); not tried on a phone:** a courier signs up in the app (`app/(auth)/signup.tsx`: « Vous », then vehicle, neighbourhood, birth date and terms; the code sent by e-mail; « Compte livreur créé », then « Compléter mon dossier ») with the existing `POST /auth/register`; an account without the courier role gets « Devenir livreur avec ce compte » (`components/BecomeCourier.tsx`, `lib/become.ts`, the existing `POST /me/roles/courier`), its session held in memory only until the end; the screen kept on while the courier works (`lib/screen-keeper.ts`, [`COUR-01`](../FINDINGS.md#cour-01) note); without network the home screen stays, with a banner (`components/OfflineBanner.tsx`, the SDK's shared code); the web build precompressed ([`FE-18`](../FINDINGS.md#fe-18) note); its screens measured at 7 widths by `pnpm test:e2e` (`scripts/e2e/browser/courier-app.spec.mjs`, `courier-signup.spec.mjs`). New dependency `expo-keep-awake` ~14.1.4, already in the tree through Expo. The tables below still describe the audit of 2026-11-10.

_(updated 2026-12-27, sync S-127)_ **0.53.1 on the same branch (`9601d7b`), the fixes for PR #83's first CI — CODE, and RUN locally:** the phone field (`components/PhoneInput.tsx`: the sign-in, the sign-up, the courier's file and Mobile Money) may now shrink below its font's default width (`minWidth: 0`), so it stays inside a 320 px window with Linux's wider fonts; `scripts/precompress.mjs` loses its `#!` line, which kept Vitest from loading it on Windows.

_(updated 2026-12-27, sync S-128)_ **FEAT-046 is on `main` since PR #83 (`7b0484a`, 0.53.1)**, the two notes above included; not deployed by us.

## 1. Structure

```text
app/
├── (auth)/login.tsx       OTP login
├── (app)/home.tsx         online/offline, incoming offers
├── (app)/delivery.tsx     active delivery: details, pickup, code entry, report a problem
├── (app)/earnings.tsx     balance: pending and available
└── index.tsx · _layout.tsx
components/   BigButton · Badge · Screen
lib/          api · auth-context · auth-storage (secure store) · location · realtime · idempotency · format
```

## 2. Features (from source)

| Feature                                  | State                   | Notes                                                                                        |
| ---------------------------------------- | ----------------------- | -------------------------------------------------------------------------------------------- |
| Login by one-time code                   | Implemented, unverified | Tokens kept in the device's secure store (appropriate)                                       |
| Go online / offline                      | Implemented, unverified | API verified LIVE                                                                            |
| Send position                            | Partially Completed     | Foreground only (`watchPositionAsync`)                                                       |
| Receive an offer, accept or refuse       | Implemented, unverified | API verified LIVE; offers last 30 seconds                                                    |
| See pickup and drop-off details          | Implemented, unverified | Restaurant name, address, phone; drop-off landmark and phone                                 |
| Confirm pickup                           | Implemented, unverified | API verified LIVE                                                                            |
| Enter the customer's delivery code       | Implemented, unverified | API verified LIVE; five wrong attempts lock the delivery ([`DLV-02`](../FINDINGS.md#dlv-02)) |
| Report a failed delivery                 | Implemented, unverified | API verified by role test                                                                    |
| Earnings                                 | Partially Completed     | Two totals; no history, no payout ([`PAY-06`](../FINDINGS.md#pay-06))                        |
| Map and navigation                       | Not Implemented         | Addresses as text only                                                                       |
| Push notification of an offer            | Not Implemented         | Mock push provider server-side ([`NOTIF-01`](../FINDINGS.md#notif-01))                       |
| Background location                      | Not Implemented         | Called out in the source as the main remaining work                                          |
| Cash handling (amount to collect, float) | Not Implemented         | Tied to [`PAY-02`](../FINDINGS.md#pay-02)                                                    |
| Onboarding, documents, vehicle           | Not Implemented         | An administrator grants the role through the API                                             |
| Stay logged in                           | Not Implemented         | 15-minute session ([`FE-02`](../FINDINGS.md#fe-02))                                          |

According to the block report (`docs/36-bloc-13-hardening.md`) and the helper in `lib/idempotency.ts`,
each mutating action sends a fresh idempotency key and disables its button while in flight; this
was not re-checked.

## 3. Why it cannot work in the field yet

1. **It does not build.** Metro cannot resolve React Native's own dependencies under pnpm's
   isolated `node_modules` layout. The real distribution path (`eas build`) has never been tried.
2. **A courier with the screen locked becomes invisible.** Dispatch only considers couriers whose
   position is newer than 120 seconds, and the app reports position only while in the foreground
   ([`COUR-01`](../FINDINGS.md#cour-01)).
3. **Offers expire in 30 seconds and nothing announces them** unless the app is open on screen.
4. **The session ends every 15 minutes.**
5. **Cash, the expected payment method, is not supported** end to end.

## 4. Outstanding tasks

T-210 (bundle, device build) → T-211 (background location, push) → T-207 (token refresh) →
T-202 (cash) → T-216 (earnings history, payouts) → maps and navigation (not yet a task; add when
T-210 is done).

Last updated: 2026-11-11 (evidence collected 2026-11-10)
