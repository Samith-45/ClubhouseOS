# Security Specification — ClubhouseOS Authentication & RBAC

## Phase 0: Data Invariants
1. **Default-Deny Baseline**: Every path outside `/userProfiles/{uid}`, `/admins/{uid}`, and `/scheduleAuditLogs/{logId}` denies all reads and writes.
2. **Self-Registration Role Lock**: Any newly created `userProfiles/{uid}` written by a non-admin user MUST have `uid == request.auth.uid`, `role == 'RESIDENT'`, and `isActive == true`.
3. **No Self-Privilege Escalation**: A non-admin owner updating their own `userProfiles/{uid}` may ONLY modify `fullName`, `phoneNumber`, `block`, `flatNumber`, and `updatedAt` — never `role`, `isActive`, `uid`, `email`, or `createdAt`.
4. **Verified Bootstrapped Admin**: `request.auth.token.email == 'samithsuryakolan@gmail.com'` grants admin authority ONLY when `request.auth.token.email_verified == true`.
5. **PII Isolation**: `userProfiles/{uid}` contains `email` and `phoneNumber`; `get` is restricted to `isOwner(uid) || isAdmin()`, and `list` is restricted strictly to `isAdmin()`.
6. **Immutable Audit Trail**: `scheduleAuditLogs/{logId}` permits `create` by verified administrators only (`changedByUid == request.auth.uid`, `createdAt == request.time`), and forbids `update` and `delete`.
7. **Temporal & Structural Integrity**: All `createdAt` / `updatedAt` timestamps MUST equal `request.time`. All strings and IDs enforce bounded length and regex constraints mirroring `firebase-blueprint.json`.

## Phase 0: The "Dirty Dozen" Attack Payloads (Expected: PERMISSION_DENIED)
1. **Self-assign Admin on registration**: `create /userProfiles/u1` with `{ uid: "u1", role: "ADMINISTRATOR", ... }` by resident `u1`.
2. **Self-assign Manager on registration**: `create /userProfiles/u1` with `{ uid: "u1", role: "MANAGER", ... }` by resident `u1`.
3. **Shadow ghost field on registration**: `create /userProfiles/u1` with extra key `{ isVerified: true }`.
4. **Identity spoofing on registration**: `create /userProfiles/u2` while signed in as `u1`.
5. **Client timestamp forgery**: `create /userProfiles/u1` with `createdAt: "2020-01-01T00:00:00Z"` instead of `serverTimestamp()`.
6. **Privilege escalation on update**: `update /userProfiles/u1` with `{ role: "ADMINISTRATOR" }` by resident `u1`.
7. **Value poisoning on update**: `update /userProfiles/u1` with `{ fullName: "A".repeat(500) }`.
8. **Cross-user PII read**: `get /userProfiles/u2` by resident `u1`.
9. **Blanket user directory scrape**: `list /userProfiles` by resident `u1` or manager `m1`.
10. **Email spoofing without verification**: `list /userProfiles` with token `{ email: "samithsuryakolan@gmail.com", email_verified: false }`.
11. **Admin marker forging**: `create /admins/u1` by resident `u1`.
12. **Audit log tampering**: `update` or `delete /scheduleAuditLogs/log1` by any user (including admin).
