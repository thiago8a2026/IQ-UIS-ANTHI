# Security Specification — IQ-UIS Lab

## 1. Data Invariants
1. **Default Deny:** Every path not explicitly matched is denied for both read and write.
2. **PII Isolation:** Student emails live exclusively inside `users/{userId}` and are readable only by `owner` (`request.auth.uid == userId`) or `admin`. Public mentor data lives in `publicProfiles/{userId}` with zero PII.
3. **Immutable Ownership & Timestamps:** `authorId`, `uid`, and `createdAt` cannot be modified after creation. All creates must satisfy `createdAt == request.time` and all updates must satisfy `updatedAt == request.time`.
4. **Exam Moderation Gate:** Every student-submitted exam MUST be created with `status == 'pendiente'` and `moderationNote == ''`. Only a verified `admin` may transition `status` to `'publicado'` or `'rechazado'`.
5. **Query-Side Boundary Enforcement:** Non-admin `list` and `get` operations on `exams` strictly allow `resource.data.status == 'publicado'` or `resource.data.authorId == request.auth.uid`.
6. **Atomic Vote / Report Counters:** Incrementing `tips.helpfulCount` requires a synchronized create of `tips/{tipId}/votes/{uid}` (verified with `existsAfter` and `!exists`). Decrementing requires synchronized delete (`!existsAfter` and `exists`). Same pattern governs `tips.outdatedCount` and `tips/{tipId}/reports/{uid}`.
7. **URL Safety:** `exams.externalUrl` must start with `https://` and contain no whitespace (max 500 chars).
8. **Size & Type Hardening:** Every string field enforces `.size()` limits, every array enforces `.size()` and first-element type validation, and document IDs match `^[a-zA-Z0-9_\-]+$` (max 128 chars).

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Self-Published Exam:** Authenticated student creates `/exams/e1` with `status: "publicado"` (bypassing moderation). -> Expected: `PERMISSION_DENIED`.
2. **Author Spoofing:** Authenticated student creates `/tips/t1` with `authorId: "other-user-uid"`. -> Expected: `PERMISSION_DENIED`.
3. **Shadow Field Injection:** User creates `/publicProfiles/{uid}` with extra field `isAdmin: true`. -> Expected: `PERMISSION_DENIED`.
4. **Cross-User PII Read:** Student B calls `get('/users/student-a-uid')`. -> Expected: `PERMISSION_DENIED`.
5. **Unverified Admin Email Spoof:** Auth token carries admin email string with `email_verified: false`. -> Expected: `PERMISSION_DENIED`.
6. **Status Escalation on Update:** Author updates their own `pendiente` exam changing `status` to `'publicado'`. -> Expected: `PERMISSION_DENIED`.
7. **Insecure JavaScript URL:** Student creates exam with `externalUrl: "javascript:alert(1)"`. -> Expected: `PERMISSION_DENIED`.
8. **Orphan Counter Inflation:** User increments `tips/{id}.helpfulCount` by `+10` without creating vote doc. -> Expected: `PERMISSION_DENIED`.
9. **Client Timestamp Forgery:** User creates tip with `createdAt: 2020-01-01T00:00:00Z` instead of `request.time`. -> Expected: `PERMISSION_DENIED`.
10. **ID Poisoning:** User creates `/tips/` with a 200-char ID or invalid characters (`../hack`). -> Expected: `PERMISSION_DENIED`.
11. **Value Poisoning on Update:** Author updates `tips/{id}.title` with a boolean `true` or 2000-char string. -> Expected: `PERMISSION_DENIED`.
12. **Unscoped Exam Scraping:** Unauthenticated visitor queries `/exams` without `where('status', '==', 'publicado')`. -> Expected: `PERMISSION_DENIED`.
