# Design Note — Community Repair Requests

Jakarta EE 2026 · Project 8 · Step 1 of the working order (design before code)

## 1. The problem

A neighbourhood association receives repair requests by phone. Nobody knows what is urgent, what is
done, or who is working on what. The system is a small shared issue tracker: residents report problems
through a public form and follow them with a ticket code, technicians claim issues and update their
status, and an administrator manages categories, users and assignments. The backlog becomes visible to
everyone, and every issue has exactly one owner at a time.

## 2. Users and roles

| Role | Account? | What they can do |
|------|----------|------------------|
| **Resident** (public visitor) | No | Report an issue; track it by ticket code; browse the public issue list. |
| **TECHNICIAN** | Yes (BCrypt, session login) | See the issue list; claim an unclaimed issue; update the status of issues *they* hold; add comments; see "my issues". |
| **ADMIN** | Yes | Everything a technician can do, plus: assign / reassign / release an issue, reject an issue, manage categories, manage technician accounts. |

The two authenticated roles are `TECHNICIAN` and `ADMIN`. Residents are deliberately anonymous: the brief
asks for tracking "without an account", so the ticket code is the resident's only credential.

## 3. User stories

1. **As a resident**, I want to report a problem with a category, location, description and priority, so that
   the association knows about it — and I receive a ticket code.
2. **As a resident**, I want to enter my ticket code and see the current status and history of my request,
   without creating an account.
3. **As a technician**, I want to see open issues filtered by status and category, sorted by priority and age,
   so that I know what to work on next.
4. **As a technician**, I want to claim an unclaimed issue, so that nobody else works on it — and if a
   colleague claimed it a moment before me, I want a clear "already claimed" message, not an error page.
5. **As a technician**, I want to move my issue through `CLAIMED → IN_PROGRESS → RESOLVED` and add a
   comment, so that the resident and the admin can see progress.
6. **As an admin**, I want to assign, reassign or release an issue, so that I can fix a stuck backlog.
7. **As an admin**, I want to create, rename and deactivate categories, so that the report form stays
   relevant.
8. **As an admin**, I want to create and disable technician accounts.

These give more than the eight user-visible operations required, across two authenticated roles
(plus the public side).

## 4. Data model (summary — full diagram in [erd.md](erd.md))

Five entities, four relationships:

- **User** — `username`, `passwordHash` (BCrypt), `fullName`, `role`, `active`.
- **Category** — `name` (unique), `description`, `active`.
- **Issue** — `trackingCode` (unique), `title`, `description`, `location`, `priority`, `status`,
  `reporterName`, `reporterContact`, `createdAt`, `updatedAt`, `claimedAt`, `version`;
  many-to-one `category`, many-to-one `claimedBy` (nullable).
- **StatusChange** — `fromStatus`, `toStatus`, `changedAt`, `note`; many-to-one `issue`, many-to-one
  `changedBy` (nullable: the initial "reported" entry has no user).
- **Comment** — `body`, `createdAt`, `internal` (internal comments are hidden from residents);
  many-to-one `issue`, many-to-one `author`.

Required one-to-many with many-to-one inverse: `Issue.statusChanges` ↔ `StatusChange.issue`
(and `Issue.comments` ↔ `Comment.issue`).

**Status flow** (rules live in one place, `IssueService`):

```
OPEN ──claim──▶ CLAIMED ──▶ IN_PROGRESS ──▶ RESOLVED ──▶ CLOSED
  │                │
  │                └──release (admin)──▶ OPEN
  └──reject (admin)──▶ REJECTED
```

Only the technician holding the issue (or an admin) may change its status. No backwards moves except
an admin release.

**Public vs. private data.** The tracking page and public list use a `PublicIssueDto` (code, title,
category, location, priority, status, age, public history). The reporter's name and contact and the
internal comments only go into the `StaffIssueDto`. Entities are never serialised directly.

**Ticket code.** Generated with `SecureRandom` (e.g. `CR-7K4M-9QX2`, no ambiguous characters), unique
constraint in the database. It is not the database id, so it cannot be guessed by counting.

## 5. The hard part: claiming

Two technicians open the same unclaimed issue and both press "claim". Exactly one may win.

**Why the obvious code is wrong.** `if (issue.getClaimedBy() == null) issue.setClaimedBy(me)` lets both
requests read `null` before either one writes. Both "win", and the last write silently overwrites the first.

**Chosen approach: conditional update** (in `IssueRepository`, called from a `@Transactional` service method):

```sql
UPDATE Issue i
   SET i.claimedBy = :me, i.status = :claimed, i.claimedAt = :now, i.version = i.version + 1
 WHERE i.id = :id AND i.claimedBy IS NULL AND i.status = :open
```

- `executeUpdate()` returns **1** → this request won. Record a `StatusChange`.
- It returns **0** → re-read the issue: missing → `IssueNotFoundException` (404); otherwise
  `IssueAlreadyClaimedException` (409 from the API, a friendly message on the web page).

The database evaluates the `WHERE` and the `SET` atomically under the row lock it takes for the update, so
the second claimant always sees `claimedBy IS NOT NULL` and matches zero rows. No retry loop is needed.

**Trade-off (to be repeated in the README).** Optimistic locking with `@Version` keeps the logic in Java
and is easy to read, but the loser gets an `OptimisticLockException` and needs retry logic, and on a claim a
retry can only ever fail. The conditional update is atomic in one statement and needs no retry, but moves
the rule into the query, and a bulk JPQL update bypasses the persistence context — so the service must not
reuse an `Issue` loaded earlier in the same transaction. `@Version` is still kept on `Issue` to protect the
other edits (two screens changing status at once).

**Proof.** An integration test against H2 starts two threads behind a `CountDownLatch`, has two
technicians claim the same issue at the same time, and asserts: exactly one success, exactly one
`IssueAlreadyClaimedException`, and the stored `claimedBy` is the winner. A second test claims an already
claimed issue sequentially and expects the clean failure. Removing the `claimedBy IS NULL` condition must
make the first test fail.

## 6. Architecture outline

`Servlet / JAX-RS resource → @Stateless service (@Transactional) → repository (EntityManager only here) → JPA`

- `@Stateless IssueService`, `CategoryService`, `UserService` — business rules and transactions.
- `@SessionScoped CurrentUser` — the logged-in user across requests.
- `@Singleton @Startup DataSeeder` — creates default categories and test accounts in development.
- `AuthFilter` + `CsrfFilter` — web-path checks; role checks repeated in the service layer so the REST path
  is protected too.

**Minimum API** (from the brief): `GET /api/issues?status=&category=`, `POST /api/issues`,
`POST /api/issues/{id}/claim`, `PATCH /api/issues/{id}/status`, `GET /api/issues/track/{code}`.

## 7. The two risks I worry about most

1. **The claim works only when clicking slowly.** A conditional update that is not really reached (for
   example, an entity loaded first and the claim done through `setClaimedBy`), or a test that runs the two
   claims one after the other, would hide the bug. Mitigation: the concurrent test with a latch is written
   with the claim feature, not at the end, and is checked by temporarily removing the `IS NULL` condition.
2. **The environment does not agree with itself.** WildFly, the datasource, H2 for development, PostgreSQL
   for production and the Maven profiles must all line up, and the WAR must deploy outside the IDE.
   Mitigation: the next step is a walking skeleton — deployed WAR, login, and one entity listed end to end —
   before any other feature.
