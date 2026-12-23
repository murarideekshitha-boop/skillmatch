# HireWise AI — Security Specification

## 1. Data Invariants
1. A `UserProfile` document at `/users/{userId}` can only be read, created, or updated by the verified authenticated user whose UID equals `{userId}` and `data.ownerId`.
2. A `Job` document at `/jobs/{jobId}` requires an authenticated verified user, `ownerId == request.auth.uid`, valid bounded strings/arrays, and server timestamps (`request.time`).
3. A `Candidate` document at `/candidates/{candidateId}` contains applicant PII (`email`, `phone`, `fullName`) and MUST only be accessible to its owner (`ownerId == request.auth.uid`). On create, `jobId` must reference an existing `/jobs/{jobId}` document owned by the same user.
4. Once a `Job` status transitions to `'closed'` it cannot be modified by standard status updates unless reopened? Wait — recruiters may close or pause openings; we enforce allowed fields and valid enum transitions via Action-Based Update Rules while keeping `ownerId`, `createdAt`, and `jobId` immutable.
5. An `EvaluationLog` document at `/evaluationLogs/{logId}` is append-only (create, read, delete by owner; no client updates allowed to preserve audit trail integrity).
6. List queries on `/jobs`, `/candidates`, and `/evaluationLogs` MUST explicitly evaluate `resource.data.ownerId == request.auth.uid` inside the security rule (never trusting client filters).

## 2. The "Dirty Dozen" Attack Payloads (All Must Yield `PERMISSION_DENIED`)
1. Unauthenticated read of `/candidates/cand_01`
2. Cross-user read of another recruiter's `/candidates/cand_01` (`auth.uid != resource.data.ownerId`)
3. Spoofed `ownerId` on `/jobs` create (`ownerId: "victim_uid"`)
4. Unverified email user attempting to create a `/jobs` document (`email_verified: false`)
5. Shadow ghost field injection on `/jobs` create (`isAdmin: true`)
6. Oversized document ID poisoning on `/jobs/{150-char-id}`
7. Orphaned `/candidates` create pointing to a non-existent or other user's `jobId`
8. Score poisoning on `/candidates` update (`overallScore: 150`)
9. Mutating immutable `createdAt` or `ownerId` on `/candidates` update
10. Client-forged timestamp on `/jobs` create (`createdAt: "2020-01-01T00:00:00Z"`)
11. Unbounded skills array (`requiredSkills` with 40 entries) on `/jobs` create
12. Mutating an immutable `/evaluationLogs` record after creation
