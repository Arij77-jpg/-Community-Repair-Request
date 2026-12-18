# Community Repair Requests

A shared issue tracker for a neighbourhood association. Residents report repair problems (a leaking pipe,
a broken street lamp) through a public form and follow them with a ticket code, without an account.
Technicians log in, claim an issue and move it through its status flow. An administrator manages
categories and assignments. The hard part is claiming: when two technicians claim the same issue at the
same moment, exactly one must win (see [docs/design-note.md](docs/design-note.md) and the section below).

> **Status: web interface and JSON API done (step 4 of the working order).** Reporting, tracking by code,
> the public list, the staff list, claiming (concurrency-safe), status changes, comments, admin assign /
> release and category management work in the web interface and in the REST API
> ([docs/api.md](docs/api.md)). PostgreSQL and `PRODUCTION_CHECKLIST.md` are step 5.

## Roles

| Role | Can do |
|------|--------|
| Resident (no account) | Report an issue and get a ticket code; follow it by code (status, history, public comments); browse the public list. |
| TECHNICIAN | See all issues with filters; claim an open issue; move *their* issues `CLAIMED -> IN_PROGRESS -> RESOLVED -> CLOSED`; comment on their issues (public or internal); "my issues". |
| ADMIN | Everything a technician can do on every issue, plus: reject an open issue, assign / reassign an issue to a technician, release a held issue back to OPEN, manage categories. |

## Pages

| Path | Who | What |
|------|-----|------|
| `/` | everybody | Home page |
| `/report` | everybody | Report form; ends on the tracking page with the ticket code |
| `/track?code=CR-XXXX-XXXX` | everybody | Tracking: status, history, public comments. No reporter data, no staff names, no internal comments |
| `/issues` | everybody | Public list, filtered by status and category, most urgent then oldest first |
| `/login`, `/logout` | staff | Session login (POST), logout (POST) |
| `/app/dashboard` | staff | Number of issues per status |
| `/app/issues` (`?mine=1`) | staff | Staff list with a Claim button on every open issue |
| `/app/issues/detail?id=` | staff | Detail, reporter contact, full history, comments, and the actions the user may use |
| `/app/admin/categories` | admin | List and create categories |

## Default test accounts (development only)

Created by `DataSeeder` when the database has no users, together with 5 categories and 4 demo issues.
These are test credentials: disable them in production with `REPAIR_SEED_DEMO_DATA=false`.

| Username | Password | Role |
|----------|----------|------|
| `admin` | `admin-test-pass` | ADMIN |
| `tech1` | `tech1-test-pass` | TECHNICIAN |
| `tech2` | `tech2-test-pass` | TECHNICIAN |

## The hard part: claiming

Two technicians open the same unclaimed issue and both press "claim". Exactly one may win.

**Chosen approach: a conditional update** (`IssueRepository#claim`, called from the `@Transactional`
`IssueService#claim`):

```sql
UPDATE Issue i
   SET i.claimedBy = :me, i.status = :claimed, i.claimedAt = :now, i.updatedAt = :now, i.version = i.version + 1
 WHERE i.id = :id AND i.claimedBy IS NULL AND i.status = :open
```

- `executeUpdate()` returns **1**: this request won. The service writes the `OPEN -> CLAIMED` history line.
- It returns **0**: the service reads the issue again and throws `IssueAlreadyClaimedException` ("Too late:
  Test Technician One has already claimed this issue"), `InvalidStatusChangeException` (the issue is no
  longer open), or `NotFoundException`. The web page shows the message; the API answers 409 / 404.

**Why it is safe.** The database evaluates the `WHERE` and writes the row in one statement, under the row
lock it takes for the update. The second claimant's `UPDATE` waits for the first transaction to commit, then
sees `claimed_by` is no longer NULL and changes 0 rows. There is no moment where both see NULL.

**Trade-off.** Optimistic locking with `@Version` keeps the rule in Java and is simpler to reason about, but
the loser gets an `OptimisticLockException` and needs retry logic, and for a claim a retry can only fail
again. The conditional update is atomic in one statement and needs no retry, but it moves the rule
("only if nobody holds it") into the query, and a bulk JPQL update bypasses the persistence context: the
service must not use an `Issue` loaded before the update in the same transaction (it reads it after).

**Both are used, for different things.** `Issue` keeps a `@Version`. The claim increments it, so an admin
screen that loaded the issue before the claim cannot silently overwrite it: its assign fails with "changed
by someone else". Status changes, assign and release also send the version shown on the page and are
refused if it is old.

**Proof.** `ConcurrentClaimH2Test` runs the real service and repository on H2, one EntityManager and one
transaction per thread, and releases the threads together with a `CountDownLatch`: 2 technicians (repeated
10 times) and 8 technicians on one issue give exactly one winner, clean `IssueAlreadyClaimedException`s for
the others, the winner stored as holder, and one `CLAIMED` history line. With the
`claimedBy IS NULL AND status = :open` condition removed, the test fails ("expected: <1> but was: <2>"):
this was checked. The same race over real HTTP on WildFly (two simultaneous `curl` claims) gives one
"You claimed the issue" and one "Too late" message.

## Run in development (H2)

Needs JDK 21 or newer, Maven 3.9+, and WildFly 36+ (tested on WildFly 41.0.0.Final with JDK 25).

1. Build the WAR (also runs the tests):
   ```
   mvn clean package
   ```
2. Start WildFly from a terminal, not from the IDE:
   ```
   <WILDFLY_HOME>/bin/standalone.bat        (Windows)
   <WILDFLY_HOME>/bin/standalone.sh         (Linux / macOS)
   ```
3. Copy `target/community-repair.war` into `<WILDFLY_HOME>/standalone/deployments/`.
   WildFly creates `community-repair.war.deployed` when it is running.
4. Open http://localhost:8080/community-repair/

The dev profile uses `java:jboss/datasources/ExampleDS`, the in-memory H2 datasource that ships with
WildFly. Nothing to configure, but the data is lost when the server stops, and the seeder recreates it.

## Run in production (PostgreSQL)

Prepared, not finished yet (step 5). `mvn clean package -Pprod` builds a WAR that uses the
`java:jboss/datasources/RepairDS` datasource (to be defined on the server, with credentials from the
environment) and `hibernate.hbm2ddl.auto=validate`.

## Tests

```
mvn test
```

84 tests, all passing.

| Test class | What it protects |
|------------|------------------|
| `ConcurrentClaimH2Test` | **The hard part**: simultaneous claims by 2 and by 8 technicians give exactly one winner and clean failures; a claim on a claimed or rejected issue is refused; an admin's assign on a stale issue loses to a claim made in between. |
| `IssueResourceRestTest` | **The REST layer**: real requests through RESTEasy (routing, JSON-B, Bean Validation, exception mappers) give the documented codes: 200/201/204, 400 with one message per field (missing fields, malformed JSON, unknown enum), 401, 403 "not yours", 404 as JSON, 409 for a lost claim, a forbidden move and a stale version, and 500 without internal details. Bad input never reaches the service. |
| `IssueRepositoryH2Test` | The issue queries on H2: filters, urgency-then-age ordering, tracking-code lookup, internal comments hidden from residents, and the conditional claim (1 row, then 0, version bumped). |
| `IssueServiceTest` | Issue rules with mocked repositories: reporting, each claim outcome, "not yours", allowed status moves, stale versions, optimistic-lock conflicts, admin-only actions, and no private data on the tracking page. |
| `TrackingCodeGeneratorTest` | Ticket codes have the `CR-XXXX-XXXX` format, no confusable characters, and do not repeat. |
| `CategoryRepositoryH2Test` | The category and user queries on H2, named parameters bind, and the unique constraint on the category name exists. |
| `CategoryServiceTest` | Category rules with a mocked repository: admin only, duplicate names refused, input trimmed. |
| `AuthServiceTest` | The login decision: right password, wrong password, unknown user, disabled account, blank input. |
| `PasswordHasherTest` | Passwords are stored as salted BCrypt hashes with a cost of at least 10. |

## API

The full contract (every endpoint, body, status code and error) is in [docs/api.md](docs/api.md).

| Method | Path | Who | Success |
|--------|------|-----|---------|
| GET | `/api/issues?status=OPEN&category=PLUMBING` (`&view=staff&mine=true`) | anybody (staff view: technician, admin) | 200 |
| POST | `/api/issues` | anybody | 201 + Location |
| GET | `/api/issues/track/{code}` | anybody | 200 |
| GET | `/api/issues/{id}` | technician, admin | 200 |
| POST | `/api/issues/{id}/claim` | technician, admin | 200, or 409 if somebody else won |
| DELETE | `/api/issues/{id}/claim` | admin (release) | 204 |
| PATCH | `/api/issues/{id}/status` | holder, admin | 200 |
| PUT | `/api/issues/{id}/assignee` | admin | 200 |
| POST | `/api/issues/{id}/comments` | holder, admin | 201 |
| POST / GET / POST | `/api/auth/login`, `/api/auth/me`, `/api/auth/logout` | | 200 / 200 / 204 |
| GET | `/api/categories`, `/api/categories/{id}` | anybody | 200 |

The resources only translate HTTP: they validate the JSON body (Bean Validation), call the same
`IssueService` methods as the servlets, and return DTOs. Errors become a JSON body
`{status, error, message, fieldErrors}` through `ServiceExceptionMapper` and `UnexpectedExceptionMapper`.

**Request collection**: [docs/api-requests.sh](docs/api-requests.sh) (bash + curl) calls every endpoint
against a running server, including two parallel claims, and checks each status code:

```
bash docs/api-requests.sh          # 46 passed, 0 failed
```

## Architecture and bean scopes

```
Servlet / JAX-RS resource  ->  @Stateless service  ->  repository (only place with EntityManager)  ->  JPA
```

| Class | Scope | Why |
|-------|-------|-----|
| `IssueService`, `CategoryService`, `AuthService` | `@Stateless` | No state between calls; container-managed transactions; write methods are marked `@Transactional`. All issue rules live in `IssueService`. |
| `CurrentUser` | `@SessionScoped` | The logged-in user must survive between requests, for one browser session only. Holds plain values, not an entity. |
| `DataSeeder` | `@Singleton @Startup` | Must run exactly once, when the application starts. |
| `IssueRepository`, `CategoryRepository`, `UserRepository`, `PasswordHasher`, `TrackingCodeGenerator` | `@ApplicationScoped` | Stateless and thread-safe; the injected EntityManager is a container proxy bound to the current transaction. |

Entities: `User`, `Category`, `Issue`, `StatusChange`, `Comment` (table `issue_comment`). `Issue.statusChanges`
and `Issue.comments` are one-to-many, with `StatusChange.issue` and `Comment.issue` as the many-to-one side.
The filtered issue list uses the Criteria API (optional filters without building a query string); every other
query is JPQL with named parameters. Pages and the API get DTOs (`PublicIssueDto`, `StaffIssueDto`,
`TrackingDto`...), never entities: the public DTOs have no reporter data and no internal comments.

## Security

- Passwords: BCrypt, cost 12. The same answer and the same time for "unknown user" and "wrong password".
- Login: `changeSessionId()` gives a new session id (session fixation). Logout is a POST and calls
  `session.invalidate()`.
- `AuthFilter` guards `/app/*` (login) and `/app/admin/*` (ADMIN). The services check the role again, so the
  REST path cannot bypass it.
- "Not yours": `IssueService` lets only the technician holding an issue (or an admin) change its status or
  comment on it; anybody else gets 403.
- `CsrfFilter`: every form, the public report form included, carries a per-session token; a POST without
  the right token gets 403. API writes made with a logged-in session must send the same token in the
  `X-CSRF-Token` header (returned by `POST /api/auth/login`); a request with no session needs none.
- API login (`POST /api/auth/login`) uses the same session, the same `changeSessionId()` and the same
  `CurrentUser` as the web login, so the role checks in the services are the same for both paths.
- Ticket codes come from `SecureRandom`, not the database id, so they cannot be guessed by counting.
- Output escaping: every user value is printed with `<c:out>` or `fn:escapeXml`.
- Error pages for 400, 403, 404, 405, 500: no stack trace is ever shown. The API answers with a JSON error body instead.

## Known limitations

- Technician accounts are created by the seeder only; there is no account management page yet.
- The production datasource and `PRODUCTION_CHECKLIST.md` are not written yet (step 5).
