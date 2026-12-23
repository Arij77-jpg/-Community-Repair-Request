# API contract

JSON API of Community Repair Requests, served under `/community-repair/api`.
Resources: `IssueResource`, `AuthResource`, `CategoryResource` (package `com.communityrepair.api`).

The API and the web pages call the same service classes (`IssueService`, `CategoryService`, `AuthService`),
so a rule enforced on a page is enforced in the API too. Every body is a DTO record from
`com.communityrepair.dto`: no entity is ever serialised (R5).

A runnable request collection is in [`api-requests.sh`](api-requests.sh). It needs bash and curl:

```bash
bash docs/api-requests.sh
```

It calls every endpoint below, including two simultaneous claims, and checks each status code.
It ends with `46 passed, 0 failed`.

## Conventions

| Topic | Rule |
|---|---|
| Format | `application/json` in and out. A write sent with another `Content-Type` gets **415**. |
| Dates | Text in the server's time zone, `yyyy-MM-dd HH:mm`. `age` is ready to show: `"5 h"`, `"3 days"`. |
| Enums | `priority`: `LOW`, `MEDIUM`, `HIGH`, `URGENT`. `status`: `OPEN`, `CLAIMED`, `IN_PROGRESS`, `RESOLVED`, `CLOSED`, `REJECTED`. Query parameters are case-insensitive; JSON bodies must use upper case. |
| Authentication | Session cookie (`JSESSIONID`). You get it from `POST /api/auth/login`. It is the same session as the web login. |
| CSRF | A write (POST, PUT, PATCH, DELETE) sent with a logged-in session must carry the header `X-CSRF-Token: <csrfToken from login>`. Without it the answer is **403**. A request with no session, such as a resident reporting a problem, needs no token. |
| Optimistic check | `version` in a write body (or `?version=` on DELETE) is the issue version the client last saw. If the issue has changed since, the answer is **409** and nothing is overwritten. Leave it out to skip this check. |
| Unknown fields | Ignored. Fields that are not in the request DTO cannot be set. For example, `"status":"CLOSED"` in a report is ignored. |

### Error body

Every error has the same shape, and no error body ever contains a stack trace:

```json
{
  "status": 400,
  "error": "Bad Request",
  "message": "The request has invalid fields.",
  "fieldErrors": { "title": "Give the problem a short title.", "location": "Say where the problem is." }
}
```

| Code | When | Thrown as |
|---|---|---|
| 400 | Bean Validation failed, a business input is wrong (unknown category, inactive category, not a technician), malformed JSON, unknown enum value | `ValidationFailedException`, `InvalidInputException`, JSON-B error |
| 401 | Not logged in, or wrong username or password. The message is the same whether the username or the password is wrong. Also sent once, with the session ended, when an admin has disabled the account. | `NotAuthenticatedException`, `ActiveAccountFilter` |
| 403 | Wrong role. Or **not yours**: a technician tries to change an issue held by someone else. Or the CSRF header is missing or wrong. | `AccessDeniedException`, `CsrfFilter` |
| 404 | No such issue or ticket code, a non-numeric id, an unknown path | `NotFoundException`, JAX-RS |
| 409 | **Already taken**: the claim was lost or the issue is already held. Also: the move is not allowed from the current status, or the issue changed since `version`. | `IssueAlreadyClaimedException`, `InvalidStatusChangeException`, `ConcurrentChangeException` |
| 415 | The body is not JSON | JAX-RS |
| 500 | A bug. The body says only "An unexpected error occurred." The details go to the server log. | `UnexpectedExceptionMapper` |

`ServiceExceptionMapper` and `UnexpectedExceptionMapper` turn these exceptions into the error body.
`CsrfFilter` writes its own 403 body, which has the same shape.

## Endpoints

| Method and path | Who | Success | Errors |
|---|---|---|---|
| `GET /api/issues?status=&category=` | anybody | 200 | 400 |
| `GET /api/issues?view=staff&mine=` | technician, admin | 200 | 400, 401, 403 |
| `POST /api/issues` | anybody | 201 | 400, 415 |
| `GET /api/issues/track/{code}` | anybody | 200 | 404 |
| `GET /api/issues/{id}` | technician, admin | 200 | 401, 403, 404 |
| `POST /api/issues/{id}/claim` | technician, admin | 200 | 401, 403, 404, 409 |
| `DELETE /api/issues/{id}/claim?version=` | admin | 204 | 401, 403, 404, 409 |
| `PATCH /api/issues/{id}/status` | holder, admin | 200 | 400, 401, 403, 404, 409 |
| `PUT /api/issues/{id}/assignee` | admin | 200 | 400, 401, 403, 404, 409 |
| `POST /api/issues/{id}/comments` | holder, admin | 201 | 400, 401, 403, 404 |
| `POST /api/auth/login` | anybody | 200 | 401 |
| `GET /api/auth/me` | logged in | 200 | 401 |
| `POST /api/auth/logout` | logged in | 204 | 403 (no CSRF header) |
| `GET /api/categories` | anybody | 200 | |
| `GET /api/categories/{id}` | anybody | 200 | 404 |

### GET /api/issues

Lists issues with the urgent ones first. Within the same priority, the oldest comes first.

| Parameter | Meaning |
|---|---|
| `status` | Optional. One status, such as `OPEN` or `open`. An unknown value gives 400, and the message lists the accepted values. |
| `category` | Optional. A category id (`1`) or a name in any case, with `_` for spaces: `PLUMBING`, `street_lighting`. An unknown value gives 400, not an empty list, so a typo in the filter is visible. |
| `view` | `public` (the default) or `staff`. |
| `mine` | Only with `view=staff`. `true` keeps only the issues the caller holds. |

`view=public` returns what anybody may see. It has no id, no ticket code and no reporter details:

```json
[{"title":"Deep pothole","category":"Roads and pavements","location":"Avenue Habib Bourguiba",
  "priority":"URGENT","status":"OPEN","reportedAt":"2026-12-18 00:53","age":"20 h"}]
```

`view=staff` (`StaffIssueDto`) returns these extra fields:

- `id` and `trackingCode`
- `description`
- `reporterName` and `reporterContact`
- `claimedById`, `claimedByName` and `claimedAt`
- `version`, which is what a later write sends back
- `claimable`, which is true when the issue is OPEN and has no holder

### POST /api/issues

A resident reports a problem. No login is needed. The body uses the same `ReportForm`, with the same validation rules, as the HTML form.

```http
POST /community-repair/api/issues
Content-Type: application/json

{"categoryId": 1, "title": "Leaking pipe", "description": "Water on the stairs",
 "location": "5 Rue de Marseille", "priority": "HIGH", "reporterName": "Amel", "reporterContact": "22 000 000"}
```

| Field | Rule |
|---|---|
| `categoryId` | Required. Must be an active category. |
| `title` | Required, at most 120 characters. |
| `description` | Required, at most 2000 characters. |
| `location` | Required, at most 200 characters. |
| `priority` | Required. |
| `reporterName` | Optional, at most 100 characters. |
| `reporterContact` | Optional, at most 120 characters. |

The answer is **201 Created**, with `Location: .../api/issues/track/CR-4NFA-JPP6` and this body:

```json
{"trackingCode": "CR-4NFA-JPP6", "trackUrl": "http://localhost:8080/community-repair/api/issues/track/CR-4NFA-JPP6"}
```

The new issue is always `OPEN` with no holder, whatever the body says.

### GET /api/issues/track/{code}

Returns the resident's view of a request. The code is case-insensitive.

The answer (`TrackingDto`) has four parts:

- `trackingCode`
- `issue`: the public fields
- `history`: each entry has `fromStatus`, `toStatus`, `changedAt`, `by` and `note`. `by` is `"You"` or `"Repair team"`; staff names are never shown.
- `comments`: public comments only. Internal comments are never included.

### GET /api/issues/{id}

Returns the staff detail (`IssueDetailDto`):

- `issue`: a `StaffIssueDto`
- `history`, with staff names
- `comments`, internal ones included
- `nextStatuses`: the moves this caller may make
- `canComment`, `canRelease` and `canAssign`

These flags only help a client decide which actions to offer. Each action is checked again on the server when it is sent.

### POST /api/issues/{id}/claim (the hard part)

This endpoint has no body. The claim is decided by one conditional UPDATE: `... WHERE id = :id AND claimed_by IS NULL AND status = 'OPEN'`. If one row changed, the caller won.

| Answer | Meaning |
|---|---|
| **200** | The caller won. The body is the issue, now `CLAIMED` and held by the caller. |
| **409** | Another technician won first: `"Too late: Test Technician One has already claimed this issue."` |
| **409** | The caller already holds the issue: `"You already hold this issue."` |
| **409** | The issue is no longer OPEN, for example because it was rejected. |

If two technicians claim at the same moment, exactly one gets 200 and the other gets 409. `ConcurrentClaimH2Test` proves this with threads against H2. The request collection shows it over HTTP, with two curl calls in parallel.

### DELETE /api/issues/{id}/claim?version=3

Admin only. A `CLAIMED` or `IN_PROGRESS` issue goes back to `OPEN` with no holder, so anyone can claim it again.

The answer is **204 No Content**. It is 409 if the status does not allow a release, or if `version` is stale.

### PATCH /api/issues/{id}/status

```json
{"status": "IN_PROGRESS", "version": 3, "note": "On my way"}
```

`status` is required. `version` is optional. `note` is optional, at most 500 characters.

Allowed moves:

| Who | Allowed moves |
|---|---|
| Holder (or admin) | `CLAIMED -> IN_PROGRESS -> RESOLVED -> CLOSED` |
| Admin only | `OPEN -> REJECTED` |

| Answer | Meaning |
|---|---|
| **200** | The body is the updated issue. |
| **403** | Not yours. |
| **409** | The move is not allowed (such as `CLAIMED -> CLOSED`), or the version is stale. |
| **400** | Unknown status. |

### PUT /api/issues/{id}/assignee

Admin only. The body is `{"technicianId": 2, "version": 3}`.

The admin gives an `OPEN` issue to a technician, which makes it `CLAIMED`. The admin can also reassign a held issue.

| Answer | Meaning |
|---|---|
| **200** | The body is the updated issue. |
| **400** | The user is not an active technician, or already holds the issue. |
| **409** | The status does not allow this, or the version is stale. |

### POST /api/issues/{id}/comments

Holder or admin. The body is `{"body": "Part ordered", "internal": true}`.

- `body` is required, at most 1000 characters.
- `internal` defaults to false. An internal comment is never shown to the resident.

The answer is **201**, with `Location: .../api/issues/{id}` and the comment (`CommentDto`) as the body.

### Authentication

```http
POST /community-repair/api/auth/login
Content-Type: application/json

{"username": "tech1", "password": "<password>"}
```

The answer is **200** with this body:

```json
{"username":"tech1","fullName":"Test Technician One","role":"TECHNICIAN","csrfToken":"Qm9..."}
```

Login also does two things to the session:

- It gives the client a new session id (the session-fixation defence also used by `LoginServlet`).
- It creates a new CSRF token.

Wrong credentials give **401** `"Invalid username or password."`.

`GET /api/auth/me` returns the same body again, which is useful to recover the token. `POST /api/auth/logout` invalidates the session and answers **204**.

With curl, use a cookie jar:

```bash
curl -c jar -b jar -H 'Content-Type: application/json' \
     -d '{"username":"tech1","password":"..."}' http://localhost:8080/community-repair/api/auth/login
curl -b jar -H "X-CSRF-Token: <csrfToken>" -X POST http://localhost:8080/community-repair/api/issues/5/claim
```

## Where each check happens

| Check | Place |
|---|---|
| JSON is well formed, enum values exist, the content type | RESTEasy and JSON-B, turned into a JSON error by `UnexpectedExceptionMapper` |
| Field format (required, length) | `ApiInput.valid` (Bean Validation) in the resource, before the service is called |
| Role, "not yours", allowed moves, atomic claim, versions | `IssueService` (the same code as the web pages) |
| CSRF header on writes | `CsrfFilter` (the servlet filter, before JAX-RS) |
| Status code and error body | `ServiceExceptionMapper`, `UnexpectedExceptionMapper` |

`IssueResourceRestTest` sends real requests through RESTEasy, in memory, and checks these codes and bodies.
