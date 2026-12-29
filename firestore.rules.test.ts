/**
 * Security Rules Specification & Verification Suite (Dirty Dozen Payloads)
 *
 * Designed for use with @firebase/rules-unit-testing against the Firebase
 * Local Emulator Suite (`firebase emulators:start --only firestore`).
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  actorUid: string | null;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  payload?: Record<string, unknown>;
  expectedOutcome: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_PAYLOADS: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Cross-user profile read',
    actorUid: 'user_b',
    operation: 'get',
    path: 'users/user_a',
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'User directory enumeration',
    actorUid: 'user_b',
    operation: 'list',
    path: 'users',
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Cross-user list query',
    actorUid: 'user_b',
    operation: 'list',
    path: 'users/user_a/lists',
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Cross-user task write',
    actorUid: 'user_b',
    operation: 'create',
    path: 'users/user_a/lists/list_1/items/item_1',
    payload: {
      id: 'item_1',
      text: 'Injected task',
      completed: false,
    },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Identity spoofing on profile creation',
    actorUid: 'user_a',
    operation: 'create',
    path: 'users/user_a',
    payload: {
      uid: 'user_b',
      email: 'a@example.com',
      displayName: 'User A',
    },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Shadow/ghost field injection on list creation',
    actorUid: 'user_a',
    operation: 'create',
    path: 'users/user_a/lists/list_shadow',
    payload: {
      id: 'list_shadow',
      name: 'Work',
      isAdmin: true,
    },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Password field leakage into Firestore user document',
    actorUid: 'user_a',
    operation: 'create',
    path: 'users/user_a',
    payload: {
      uid: 'user_a',
      email: 'a@example.com',
      displayName: 'User A',
      password: 'plaintext-password',
    },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Whitespace-only list name rejected',
    actorUid: 'user_a',
    operation: 'create',
    path: 'users/user_a/lists/list_blank',
    payload: {
      id: 'list_blank',
      name: '   ',
    },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Oversized task text (>500 chars) rejected',
    actorUid: 'user_a',
    operation: 'create',
    path: 'users/user_a/lists/list_1/items/item_huge',
    payload: {
      id: 'item_huge',
      text: 'x'.repeat(501),
      completed: false,
    },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Client-forged backdated timestamp rejected',
    actorUid: 'user_a',
    operation: 'create',
    path: 'users/user_a/lists/list_backdated',
    payload: {
      id: 'list_backdated',
      name: 'Backdated List',
      createdAt: new Date('2020-01-01T00:00:00Z'),
      updatedAt: new Date('2020-01-01T00:00:00Z'),
    },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Immutable createdAt mutation on list update',
    actorUid: 'user_a',
    operation: 'update',
    path: 'users/user_a/lists/list_1',
    payload: {
      name: 'Renamed',
      createdAt: new Date('2022-01-01T00:00:00Z'),
    },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Orphaned task creation on nonexistent parent list',
    actorUid: 'user_a',
    operation: 'create',
    path: 'users/user_a/lists/nonexistent_list/items/item_orphan',
    payload: {
      id: 'item_orphan',
      text: 'Orphaned task',
      completed: false,
    },
    expectedOutcome: 'PERMISSION_DENIED',
  },
];
