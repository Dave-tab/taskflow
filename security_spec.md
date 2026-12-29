# TaskFlow Security Specification (Phase 0)

## 1. Data Invariants

1. **Strict Ownership Isolation**: Every document lives under `/users/{userId}`. Only the authenticated user with `request.auth.uid == userId` may read, create, update, or delete data in that namespace.
2. **PII Isolation**: User profiles (`/users/{userId}`) contain email addresses and must never be readable or listable by any other user (`allow list: if false`).
3. **Referential Integrity**: A task item under `/users/{userId}/lists/{listId}/items/{itemId}` cannot be created or updated unless its parent list `/users/{userId}/lists/{listId}` exists.
4. **Schema & Size Discipline**: No extra shadow fields (`hasOnly`), strict type enforcement (`is string`, `is bool`, `is timestamp`), mandatory `.size()` bounds on all strings, and trimmed non-empty text for list names (`1..100`) and task descriptions (`1..500`).
5. **Immutable Identity & Creation Metadata**: `uid`, `email`, `id`, and `createdAt` are immutable once created. Timestamps (`createdAt` on create, `updatedAt` on create/update) must equal `request.time`.
6. **Path Variable Hardening**: All path IDs (`userId`, `listId`, `itemId`) must match `^[a-zA-Z0-9_-]+$` and have length `<= 128`.

## 2. The "Dirty Dozen" Adversarial Payloads

1. **Cross-User Profile Read**: User B (`uid: "user_b"`) attempts `get(/users/user_a)` -> **PERMISSION_DENIED**.
2. **User Directory Enumeration**: User B attempts `list(/users)` -> **PERMISSION_DENIED**.
3. **Cross-User List Read/Query**: User B attempts `list(/users/user_a/lists)` or `get(/users/user_a/lists/list_1)` -> **PERMISSION_DENIED**.
4. **Cross-User Task Write**: User B attempts `create` or `update` or `delete` on `/users/user_a/lists/list_1/items/item_1` -> **PERMISSION_DENIED**.
5. **Identity Spoofing on Profile Create**: User A (`uid: "user_a"`) attempts to create `/users/user_a` with `uid: "user_b"` -> **PERMISSION_DENIED**.
6. **Shadow / Ghost Field Injection**: User A attempts to create a list with `{ id, name, createdAt, updatedAt, isAdmin: true }` -> **PERMISSION_DENIED**.
7. **Password Field Leakage**: User A attempts to create `/users/user_a` containing a `password` or `passwordHash` field -> **PERMISSION_DENIED**.
8. **Empty / Whitespace-Only List Name or Task Text**: User A attempts to create a list with `name: "   "` or a task with `text: ""` -> **PERMISSION_DENIED**.
9. **Oversized Payload (Denial of Wallet)**: User A attempts to create a task with `text` > 500 characters or a `listId` > 128 characters -> **PERMISSION_DENIED**.
10. **Timestamp Forgery**: User A attempts to create a list with a backdated client `createdAt` instead of `request.time` -> **PERMISSION_DENIED**.
11. **Immutable Field Mutation**: User A attempts to update `createdAt` or `id` on an existing list, or change `email`/`uid` on their user profile -> **PERMISSION_DENIED**.
12. **Orphaned Task Creation**: User A attempts to create `/users/user_a/lists/nonexistent_list/items/item_1` when `nonexistent_list` does not exist -> **PERMISSION_DENIED**.
