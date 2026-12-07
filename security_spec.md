# KawanUMKM Firestore Security Specification

## 1. Data Invariants
1. **Campaign Integrity**: Only valid campaign IDs (`kopi_dusun`, `batik_sejahtera`) can be created; public reads contain zero PII; non-admin updates can only monotonically increase `collectedAmount` and increment `supporterCount` by 1 with server timestamp `request.time`.
2. **Support / Donation Integrity**: Every `supports/{supportId}` document must have `uid == request.auth.uid`, `amount >= 10000`, `status == 'recorded'` on creation, and `createdAt == request.time`. Users can list/read only their own records unless admin.
3. **Equipment Application PII Isolation**: `applications/{applicationId}` stores `whatsapp` PII and must enforce `existing().uid == request.auth.uid || isAdmin()` on `get` and `list`. Creation requires verified auth, valid phone regex, `status == 'pending'`, and `createdAt == request.time`. Funded applications (`status == 'funded'`) are terminal unless overridden by admin.
4. **Membership PII Isolation**: `memberships/{userId}` stores `email` PII, requires `userId == request.auth.uid` on create/update/get, forbids non-admin `list`, and locks `uid` and `createdAt` immutably.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Write**: `supports` create with `request.auth == null` -> `PERMISSION_DENIED`.
2. **Unverified Email Write**: `applications` create with `email_verified == false` -> `PERMISSION_DENIED`.
3. **Identity Spoofing**: `supports` create where `uid` != `request.auth.uid` -> `PERMISSION_DENIED`.
4. **Shadow Field Injection**: `applications` create including `"isApproved": true` -> `PERMISSION_DENIED`.
5. **Client Timestamp Forgery**: `supports` create with backdated `createdAt` != `request.time` -> `PERMISSION_DENIED`.
6. **Privilege Escalation on Status**: `applications` create with `status: "funded"` -> `PERMISSION_DENIED`.
7. **Campaign Amount Tampering**: `campaigns` update decreasing `collectedAmount` or modifying `targetAmount` -> `PERMISSION_DENIED`.
8. **ID Poisoning**: Single-doc access with invalid/oversized ID `../evil` or 200-char ID -> `PERMISSION_DENIED`.
9. **PII Blanket Read**: Non-owner attempting `get` on another user's `applications/{id}` -> `PERMISSION_DENIED`.
10. **PII Collection Scraping**: Non-admin attempting `list` on `memberships` or unfiltered `list` on `applications` -> `PERMISSION_DENIED`.
11. **Terminal State Bypass**: Non-admin updating an `applications` doc whose `status == 'funded'` -> `PERMISSION_DENIED`.
12. **Type/Boundary Poisoning**: `supports` create with `amount: 500` (< 10000) or 1MB `donorDisplayName` string -> `PERMISSION_DENIED`.
