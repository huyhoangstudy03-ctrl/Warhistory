# Security Specification: Địa Cầu Quyền Lực 3D

## 1. Data Invariants
1. User profiles at `/users/{userId}` can only be read or written by the authenticated, email-verified owner (`request.auth.uid == userId`), and `uid` inside the document must match `userId`.
2. Cloud save backups at `/users/{userId}/backups/{backupId}` belong strictly to the authenticated, email-verified owner (`request.auth.uid == userId` and `ownerUid == request.auth.uid`), with bounded string sizes (`slotName` 1..100, `countryId` 1..16, `countryName` 1..100, `leaderName` 1..100, `simDateStr` 1..32), native `map` `saveData`, and server-enforced timestamps (`createdAt == request.time`, `updatedAt == request.time`).
3. `createdAt` and `ownerUid` are immutable after creation; `list` queries on `/users/{userId}/backups` verify `resource.data.ownerUid == request.auth.uid`.
4. All unmapped collections are denied by the global catch-all `match /{document=**} { allow read, write: if false; }`.

## 2. Dirty Dozen Adversarial Payloads
1. Unauthenticated read/write to `/users/userA/backups/slot_1` -> `PERMISSION_DENIED`.
2. Authenticated userB attempting `get` or `list` on `/users/userA/backups` -> `PERMISSION_DENIED`.
3. Authenticated userA creating profile with unverified email (`email_verified == false`) -> `PERMISSION_DENIED`.
4. UserA creating backup with `ownerUid: "userB"` (identity spoofing) -> `PERMISSION_DENIED`.
5. UserA creating backup with oversized `backupId` (> 128 chars) or invalid characters (`../hack`) -> `PERMISSION_DENIED`.
6. UserA creating backup with extra shadow field `isAdmin: true` -> `PERMISSION_DENIED` (`hasOnly` check).
7. UserA creating backup with client-forged `createdAt` timestamp != `request.time` -> `PERMISSION_DENIED`.
8. UserA creating backup with non-map `saveData` (e.g. string or boolean) -> `PERMISSION_DENIED`.
9. UserA updating backup and mutating immutable `createdAt` or `ownerUid` -> `PERMISSION_DENIED`.
10. UserA updating backup with oversized `slotName` (> 100 chars) -> `PERMISSION_DENIED`.
11. UserA updating backup with shadow key `verified: true` -> `PERMISSION_DENIED`.
12. UserA reading or writing arbitrary unmapped collection `/admins/userA` -> `PERMISSION_DENIED`.
