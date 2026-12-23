# Security Specification — ELMAS 3-Month Goal Tracker

## 1. Data Invariants
1. **Strict Ownership Isolation**: A user's tracker state at `/users/{userId}/tracker/state` can ONLY be read, created, updated, or deleted by the authenticated, email-verified user whose `request.auth.uid == userId`.
2. **No Shadow Fields**: Incoming documents may ONLY contain the 10 blueprint-defined keys (`ownerId`, `startDate`, `endDate`, `theme`, `viewMode`, `manualOverrides`, `notes`, `progress`, `createdAt`, `updatedAt`).
3. **Immutable Identity & Creation Timestamp**: `ownerId` and `createdAt` cannot be modified after creation.
4. **Server Timestamps Only**: `createdAt` (on create) and `updatedAt` (on create and update) must strictly equal `request.time`.
5. **Bounded Maps & Pattern Validation**: `startDate` and `endDate` must match `^\d{4}-\d{2}-\d{2}$` (size 10). `theme` is restricted to `['dark', 'light']`, `viewMode` to `['days', 'weeks']`. Maps are bounded (`progress <= 20`, `manualOverrides <= 400`, `notes <= 400`).
6. **Zero PII Stored in Firestore**: Email and display name stay inside Firebase Auth and are never persisted to Firestore documents.
7. **Single Document Only (`docId == 'state'`)**: No arbitrary sub-documents or collection scraping (`allow list: if false`).

## 2. Dirty Dozen Attack Payloads (All Must Yield PERMISSION_DENIED)
1. **Unauthenticated read**: `GET /users/alice/tracker/state` with `auth == null`.
2. **Cross-user read**: `GET /users/alice/tracker/state` with `auth.uid == 'bob'`.
3. **Cross-user write**: `SET /users/alice/tracker/state` with `auth.uid == 'bob'`.
4. **Unverified email write**: `SET /users/alice/tracker/state` with `email_verified == false`.
5. **Identity spoofing**: Create doc under `/users/alice/tracker/state` with `ownerId: 'bob'`.
6. **Shadow field injection**: Create/update with extra key `isAdmin: true`.
7. **Invalid document ID**: Write to `/users/alice/tracker/evil_other_doc`.
8. **Malformed date string**: Update `startDate: 'not-a-date'`.
9. **Enum bypass**: Update `theme: 'neon'`.
10. **Client-forged timestamp**: Update `updatedAt` to a past client timestamp instead of `request.time`.
11. **Oversized progress map**: Update `progress` with > 20 keys.
12. **Collection list scraping**: `LIST /users/alice/tracker`.
