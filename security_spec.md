# Blood Donation Security Spec (No-Approval Workflow)

## 1. Data Invariants
1. **No orphan donor records**: Creating `/public_donors/{donorId}` MUST happen atomically in the same batch as `/donor_private/{donorId}` (`existsAfter` + `getAfter`).
2. **Strict donor phone privacy**: `/public_donors/{donorId}.publicPhone` MUST equal `""` whenever `publicPhoneConsent` is `false`, and may only contain the normalized mobile number when `publicPhoneConsent == true` and `publicPhoneVisible == true`.
3. **Consent integrity**: `/donor_private/{donorId}.contactConsent` MUST be `true` on create.
4. **No approval queue**: Both donors and blood requests start directly in `status == "active"`. Client creators cannot inject `suspended`, `fulfilled`, or `expired` on creation.
5. **Private requester phone**: `/blood_request_contacts/{requestId}` is never publicly readable or listable. Only active moderators/admins may read or delete it.
6. **Zero self-assigned roles**: Only verified bootstrapped Admin (`islamprince033661@gmail.com` with `email_verified == true`) or active `admin` role docs in `/user_roles/{uid}` can create, modify, or revoke moderator roles.
7. **Immutable timestamps & IDs**: `createdAt` equals `request.time` on create and never changes on update; `updatedAt` equals `request.time`. All document IDs match `^[a-zA-Z0-9_\-]+$` and are `<= 128` chars.

## 2. Adversarial "Dirty Dozen" Payloads (All Must Return PERMISSION_DENIED)
1. Public `get`/`list` on `/donor_private` (unauthenticated or normal signed-in user).
2. Public `get`/`list` on `/blood_request_contacts` (unauthenticated or normal signed-in user).
3. Donor create setting `publicPhone: "01712345678"` while `publicPhoneConsent: false`.
4. Donor create setting `publicPhoneVisible: true` while `donor_private.publicPhoneConsent: false`.
5. Orphan write to `/public_donors/{id}` without matching `/donor_private/{id}` in the same batch.
6. Donor create with `contactConsent: false`.
7. Donor create with shadow field `{ "isVerified": true }` or `{ "role": "moderator" }`.
8. Blood request create with `bags: 99` or invalid `bloodGroup: "Z+"` or invalid phone `"abc"`.
9. Blood request create with client-forged `createdAt: "2020-01-01T00:00:00Z"` or `status: "fulfilled"`.
10. Non-admin creating or modifying `/user_roles/{theirUid}` with `role: "admin"`.
11. Email-spoofed token `{ email: "islamprince033661@gmail.com", email_verified: false }` accessing `/donor_private`.
12. Unauthenticated `list` on `/public_donors` without `status == "active"` filter (attempting to scrape suspended records).
