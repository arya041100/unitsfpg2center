/**
 * Security Rules Verification Spec ("Dirty Dozen" Payloads)
 * Reference verification suite corresponding to security_spec.md and firestore.rules.
 */

export const DIRTY_DOZEN_CASES = [
  {
    name: '1. Unauthenticated Read/Write',
    path: 'rencanaKerja/rk-1',
    operation: 'create',
    auth: null,
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '2. Unverified Email Spoof',
    path: 'units/u-1',
    operation: 'update',
    auth: { uid: 'spoof', token: { email: 'Arya041100@gmail.com', email_verified: false } },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '3. Self-Assigned Admin Escalation',
    path: 'users/user-x',
    operation: 'create',
    auth: { uid: 'user-x', token: { email: 'op@example.com', email_verified: true } },
    payload: { uid: 'user-x', email: 'op@example.com', displayName: 'Op', role: 'Admin SF PG2' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '4. Cross-User PII Read',
    path: 'users/other-uid',
    operation: 'get',
    auth: { uid: 'user-x', token: { email: 'op@example.com', email_verified: true } },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '5. Shadow Field Injection on Create',
    path: 'rencanaKerja/rk-shadow',
    operation: 'create',
    payload: { id: 'rk-shadow', workspaceId: 'sf-pg2', isApprovedByHack: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '6. Shadow Field Injection on Update',
    path: 'units/u-1',
    operation: 'update',
    payload: { progress: 100, secretFlag: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '7. Owner UID Spoofing',
    path: 'realisasi/real-spoof',
    operation: 'create',
    auth: { uid: 'user-x', token: { email: 'op@example.com', email_verified: true } },
    payload: { id: 'real-spoof', workspaceId: 'sf-pg2', ownerUid: 'other-uid' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '8. Immutable Field Tampering',
    path: 'rencanaKerja/rk-1',
    operation: 'update',
    payload: { createdAt: 'tampered', ownerUid: 'tampered' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '9. Client Timestamp Forgery',
    path: 'monthlySummaries/2026-11',
    operation: 'create',
    payload: { monthKey: '2026-11', createdAt: '2026-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '10. Path Variable ID Poisoning',
    path: 'units/bad..id$with@chars',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '11. Oversized String / Resource Poisoning',
    path: 'damageReports/dmg-big',
    operation: 'create',
    payload: { description: 'x'.repeat(5000) },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '12. Terminal State / Unauthorized Delete',
    path: 'damageReports/dmg-closed',
    operation: 'update',
    payload: { status: 'Menunggu Penanganan' },
    expected: 'PERMISSION_DENIED',
  },
] as const;
