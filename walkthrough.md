# Security Summary

We completed the production-readiness hardening pass against Firebase project `elaborate-ability-wds98` (database `ai-studio-rajshahiconnect-ad3cc8db-1304-4bda-8912-f87fa1e0b5d4`). All updated Firestore rules passed ESLint cleanly and were deployed via `DeployRules`.

## Issues Resolved

| Area | Issue Found | Fix Applied |
| --- | --- | --- |
| Real-calendar dates | Earlier date regexes accepted calendar-impossible dates such as `2026-02-31`, `2026-02-29` (non-leap year), `1900-02-29`, and `2026-04-31`. | Implemented strict Gregorian leap-year validation (`isLeapYear`, `isRealCalendarDateParts`, `isRealCalendarDate`) in `firestore.rules` and matching UTC round-trip `isValidCalendarDate` in `src/utils/bloodValidation.ts`. Enforced consistently on both donor registration and blood requests. |
| Client/server validation drift | Client validation allowed non-integer bag values (e.g., `1.5`) and did not mirror max field lengths. | Added `Number.isInteger(values.bags)` and max-length checks (`fullName <= 100`, `patientName <= 100`, `area <= 60`, `hospitalLocation <= 160`) in `src/utils/bloodValidation.ts`. |
| Duplicate submissions | No server-side deduplication existed; users could bypass the 30-second `localStorage` cooldown via incognito, storage clearing, or direct SDK calls. | Added write-only, non-readable SHA-256 lock collections `/donor_dedupe/{lockId}` (keyed by canonical BD mobile `01XXXXXXXXX`) and `/request_dedupe/{lockId}` (keyed by canonical mobile + `bloodGroup` + `requiredDate`). Enforced server-side using `hashing.sha256` and atomic `writeBatch` creation/deletion inside `firestore.rules` and `src/services/bloodService.ts`. No raw phone numbers are stored in lock docs. |
| Moderator error feedback | Moderator action buttons in `ModeratorPanelModal.tsx` did not catch failed mutations or pass `dedupeKey` for atomic cleanup. | Updated `deleteDonor` and `deleteBloodRequest` to atomically delete lock docs via `dedupeKey`, and wrapped moderator mutations in `try/catch` displaying Bengali error feedback inside the existing error banner. |
| Non-Vite runtime guard | `import.meta.env.VITE_RECAPTCHA_SITE_KEY` threw if `src/lib/firebase.ts` was imported outside Vite. | Added optional chaining (`import.meta.env?.VITE_RECAPTCHA_SITE_KEY`) in `src/lib/firebase.ts`. |

## Safeguards Verified

| Check | Result |
| --- | --- |
| `npx eslint firestore.rules` | Passed (exit 0, no warnings/errors). |
| Hardened rules deployed (`DeployRules`) | Succeeded (`{}`). |
| Real-calendar date unit checks (`isValidCalendarDate`, form validators, float bags) | 3 / 3 passed (valid dates & leap days accepted; 10 impossible dates rejected). |
| Canonical BD phone SHA-256 key checks across `01...`, `+88 01...`, `8801...` | Passed (matching 67-char lock keys; distinct blood groups do not collide). |
| Live Firestore reads (`public_donors` active filter, `blood_requests` active/fulfilled filter) | Passed (0 documents currently stored). |
| Live Firestore denials on `donor_dedupe` / `request_dedupe` reads, lists, and orphan writes | 6 / 6 rejected with `permission-denied`. |
| Live Firestore denials on impossible dates (`2026-02-31`, `2026-02-29`, `2026-04-31`, `1900-02-29`, `2026-11-31`) | 7 / 7 rejected with `permission-denied`. |
| Live Firestore denials on spoofed `dedupeKey` and missing lock doc | 3 / 3 rejected with `permission-denied`. |
| Live Firestore denials on `donor_private`, `blood_request_contacts`, and `user_roles` escalation | 3 / 3 rejected with `permission-denied`. |

## Needs Follow-Up

- **Live Admin & full CRUD lifecycle testing (NOT executed automatically)**: This workspace has no interactive Google OAuth session for `islamprince033661@gmail.com` (`email_verified == true`), so we did not run positive writes or moderator deletes against the live database (which would leave undeletable test documents behind without Admin auth). Sign in interactively with `islamprince033661@gmail.com` to test Donor Registration, public phone consent visibility, Moderator suspend/reactivate/delete, Blood Request publication, emergency sorting, fulfilled/expired/delete actions, and clean up test records afterwards. Also note: `ModeratorPanelModal.tsx` currently provides suspend/reactivate/delete for donors (an in-modal donor edit UI is not yet present; `firestore.rules` already enforces safe paired updates for moderators).
- **Firebase App Check (NOT active / NOT enforced)**: `firebase-applet-config.json` has `"recaptchaSiteKey": ""` and no `VITE_RECAPTCHA_SITE_KEY` is configured. Configure a reCAPTCHA v3 site key in Firebase Console -> App Check, set `VITE_RECAPTCHA_SITE_KEY`, monitor unverified vs. verified metrics first, and only enable Firestore enforcement after valid traffic is confirmed.
- **Anonymous rate limiting**: Firestore rules alone cannot limit global anonymous submissions by IP address (rules have no `request.ip` and shared counters create write contention/DoS risk). Keep the `localStorage` 30-second cooldown only as double-click UX help. For full anti-spam protection at scale, route anonymous public submissions through a server-side endpoint / Cloud Functions (Gen 2) with App Check verification and per-IP/per-device rate limiting.
- **Donor duplicate probing trade-off**: While `donor_dedupe` cannot be read or listed, an attacker could probe whether a mobile number is already registered by attempting a donor submission. App Check + server-side rate limiting mitigate this.
- **Emergency toggle in request form**: `BloodRequestForm.tsx` submits `isEmergency: false` because the finalized compact form omits an emergency checkbox; moderators can toggle emergency status in the Moderator Panel.

## PoC Verification

All **25 / 25** checks passed against live project `elaborate-ability-wds98` (`ai-studio-rajshahiconnect-ad3cc8db-1304-4bda-8912-f87fa1e0b5d4`) with zero junk records written:

- **Strict calendar rejection**: Donor batches with `2026-02-31`, `2026-02-29`, `2026-04-31`, and `1900-02-29`, and blood request batches with `2026-02-31`, `2026-02-29`, and `2026-11-31` -> all `permission-denied`.
- **Dedupe lock privacy & integrity**: `GET`/`LIST` on `donor_dedupe` and `request_dedupe`, orphan lock creates, donor/request writes with spoofed SHA-256 `dedupeKey`, and donor write missing its `donor_dedupe` lock -> all `permission-denied`.
- **Unchanged isolation safeguards**: `GET donor_private`, `LIST blood_request_contacts`, and `SET user_roles` admin escalation -> all `permission-denied`.
