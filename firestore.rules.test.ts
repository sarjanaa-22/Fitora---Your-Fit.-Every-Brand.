/**
 * Phase 0 Dirty Dozen Security Rule Verification Spec
 * Maps all 12 adversarial payloads from security_spec.md to expected PERMISSION_DENIED outcomes.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_CASES: DirtyDozenCase[] = [
  { id: 1, name: 'Unauthenticated Profile Read', operation: 'get', path: '/user_profiles/userA', expected: 'PERMISSION_DENIED' },
  { id: 2, name: 'Cross-User Profile Read', operation: 'get', path: '/user_profiles/userA', expected: 'PERMISSION_DENIED' },
  { id: 3, name: 'Self-Assigned Admin Escalation', operation: 'create', path: '/user_profiles/userA', expected: 'PERMISSION_DENIED' },
  { id: 4, name: 'Role Escalation Update', operation: 'update', path: '/user_profiles/userA', expected: 'PERMISSION_DENIED' },
  { id: 5, name: 'Unverified Email Write', operation: 'create', path: '/body_measurements/userA', expected: 'PERMISSION_DENIED' },
  { id: 6, name: 'Spoofed UID in Saved Product', operation: 'create', path: '/saved_products/item1', expected: 'PERMISSION_DENIED' },
  { id: 7, name: 'Unbounded List Query', operation: 'list', path: '/recommendation_history', expected: 'PERMISSION_DENIED' },
  { id: 8, name: 'Shadow Field Injection', operation: 'create', path: '/body_measurements/userA', expected: 'PERMISSION_DENIED' },
  { id: 9, name: 'Path ID Poisoning', operation: 'create', path: '/saved_products/invalid$id..', expected: 'PERMISSION_DENIED' },
  { id: 10, name: 'Client-Forged Timestamp', operation: 'create', path: '/recommendation_history/rec1', expected: 'PERMISSION_DENIED' },
  { id: 11, name: 'Non-Admin Catalog Tampering', operation: 'create', path: '/catalog_overrides/brand_zara', expected: 'PERMISSION_DENIED' },
  { id: 12, name: 'Unverified Admin Email Spoof', operation: 'create', path: '/catalog_overrides/brand_zara', expected: 'PERMISSION_DENIED' },
];
