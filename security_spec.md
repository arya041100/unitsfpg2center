# Security Specification — SF PG2 Unit Readiness & Operational Persistence

## 1. Data Invariants
1. Every operational record (`units`, `operators`, `drivers`, `rencanaKerja`, `realisasi`, `damageReports`, `activities`, `monthlySummaries`, `hmRecords`) MUST belong to `workspaceId == 'sf-pg2'`, contain an `ownerUid` matching `request.auth.uid` on creation, and enforce server timestamps (`createdAt == request.time`, `updatedAt == request.time`).
2. User profiles in `/users/{userId}` are PII-isolated: only the profile owner (`request.auth.uid == userId`) or a verified admin (`isAdmin()`) may read them. Self-assignment of `Admin SF PG2` on profile creation or update is forbidden unless the caller is already verified admin (`Arya041100@gmail.com` or listed in `/admins/{uid}`).
3. Unverified email tokens (`request.auth.token.email_verified != true`) are rejected for all reads and writes.
4. `createdAt` and `ownerUid` are immutable across updates (`incoming().createdAt == existing().createdAt`, `incoming().ownerUid == existing().ownerUid`).
5. Every document ID must pass `isValidId()` (`^[a-zA-Z0-9_\-]+$`, length 1..128) on single-document operations (`get`, `create`, `update`, `delete`), and every `monthKey` must match `^\d{4}-\d{2}$`.
6. Every string and list property enforces explicit bounded `.size()` checks to prevent resource exhaustion and shadow fields are blocked via `hasAll` / `hasOnly` and `affectedKeys().hasOnly(...)`.

## 2. The "Dirty Dozen" Payloads (All Expected: PERMISSION_DENIED)
1. **Unauthenticated Read/Write**: Reading `/units` or writing `/rencanaKerja/rk-1` when `request.auth == null`.
2. **Unverified Email Spoof**: Setting `request.auth.token.email == 'Arya041100@gmail.com'` while `email_verified == false`.
3. **Self-Assigned Admin Escalation**: Creating `/users/user-x` with `role: 'Admin SF PG2'` by a non-admin user.
4. **Cross-User PII Read**: Non-admin user attempting `get` on `/users/other-uid`.
5. **Shadow Field Injection on Create**: Creating `/rencanaKerja/rk-2` with an extra undeclared key `isApprovedByHack: true`.
6. **Shadow Field Injection on Update**: Updating `/units/u-1` with `{ progress: 100, updatedAt: request.time, secretFlag: true }`.
7. **Owner UID Spoofing**: Creating `/realisasi/real-1` with `ownerUid: 'someone-else-uid'`.
8. **Immutable Field Tampering**: Updating `/rencanaKerja/rk-1` while modifying `createdAt` or `ownerUid`.
9. **Client Timestamp Forgery**: Creating `/monthlySummaries/2026-11` with `createdAt: '2026-01-01T00:00:00Z'` instead of `request.time`.
10. **Path Variable ID Poisoning**: Creating `/units/bad..id$with@chars` or a 200-character document ID.
11. **Oversized String / Resource Poisoning**: Creating `/damageReports/dmg-1` with a 5,000-character `description` (> 1,200 limit).
12. **Terminal State / Unauthorized Delete**: Non-admin attempting to delete `/units/u-1` or non-owner/non-admin updating `status` back from `'Selesai Diperbaiki'` on `/damageReports/dmg-1`.
