# Security note: where each check happens

Each check below happens on the server. Hiding a button in a JSP never protects anything: every action is checked again when it is submitted.

| Threat / rule | Check | Where |
|---|---|---|
| Stolen password database | BCrypt with cost 12 and a random salt per password | `PasswordHasher` |
| Guessing which usernames exist | The same message for every failed login, and the same time: an unknown user is still checked against a dummy hash | `AuthService.authenticate` |
| Disabled account | `active = false` is refused at login, and a session already open is ended at its next request (web: login page, API: 401) | `AuthService.authenticate`, `ActiveAccountFilter` |
| Changing a password on a session left open | The current password is asked again | `UserService.changeOwnPassword` |
| Session fixation | New session id at login (`changeSessionId()`), web and API | `LoginServlet`, `AuthResource.login` |
| Session left open | Logout is a POST, `session.invalidate()`, 30 min timeout | `LogoutServlet`, `AuthResource.logout`, `web.xml` |
| Cookie theft | `HttpOnly`; `Secure` in production (`REPAIR_SECURE_COOKIE=true`, HTTPS); cookies only, no `;jsessionid` in URLs | `web.xml`, `SessionCookieSetup` |
| Staff page without login | Redirect to `/login` | `AuthFilter` (`/app/*`) |
| Admin page as technician | 403 | `AuthFilter` (`/app/admin/*`), **and** `currentUser.requireRole(ADMIN)` in the service |
| Any staff action through the API | 401 if not logged in, 403 for the wrong role | `CurrentUser.requireRole`, called first in every `IssueService`, `CategoryService` and `UserService` method that needs it |
| "Not yours": changing another technician's issue | 403 unless the caller holds the issue or is an admin | `IssueService.requireHolderOrAdmin` (status change, comment) |
| Two claims at once ("already taken") | One conditional `UPDATE ... WHERE claimed_by IS NULL`, exactly one winner, 409 for the other | `IssueRepository.claim`, `IssueService.claim` |
| Overwriting a change made by someone else | `@Version` on `Issue` plus the version the page showed: 409 | `IssueService.checkVersion`, `flush()` |
| CSRF on forms | A per-session token in every form (`_csrf`); a POST without it gets 403; a new token at login | `CsrfFilter` |
| CSRF on the API | A write made with a session must send `X-CSRF-Token`; another site cannot set this header | `CsrfFilter` |
| SQL injection | JPQL with named parameters or the Criteria API, never string concatenation | All repositories |
| XSS | Every user value is printed with `<c:out>` or `fn:escapeXml`; no scriptlets | All JSPs |
| Private data | Residents and the public list get `PublicIssueDto`: no reporter contact, no ids, no staff names. Internal comments are filtered **in the query** | `PublicIssueDto`, `HistoryEntryDto.forPublic`, `IssueRepository.findComments` |
| Guessing ticket codes | `SecureRandom`, `CR-XXXX-XXXX`, about 8.5 × 10^11 values. The code is not the database id | `TrackingCodeGenerator` |
| Mass assignment | Request bodies are DTOs with only the allowed fields: a report cannot set its status or holder | `ReportForm`, `StatusChangeRequest`... |
| Bad input | Bean Validation at the boundary (400 with field messages), business checks in the service | Servlets, `ApiInput`, services |
| Leaking internals in errors | Error pages and JSON error bodies; never a stack trace. A 500 says only "An unexpected error occurred." | `error.jsp`, `ServiceExceptionMapper`, `UnexpectedExceptionMapper` |
| Open redirect | Redirects go to fixed paths only; no URL is taken from the request | `WebSupport.redirect`, `ClaimServlet` |
| Credentials in the repository | No real password is in the source. The database URL, user and password come from the server environment (`${env.REPAIR_DB_*}`), and the first admin from `REPAIR_ADMIN_PASSWORD`. The demo accounts exist only when `REPAIR_SEED_DEMO_DATA` is not `false` | `deploy/wildfly-prod.cli`, `DataSeeder`, `.gitignore` |

## Known gaps

- Login has no attempt limit or lockout. A reverse proxy should rate-limit `/login` and `/api/auth/login`.
- Changing a password does not end the other open sessions of that account.
- No reset of a forgotten password. An admin can disable an account and create a new one.
