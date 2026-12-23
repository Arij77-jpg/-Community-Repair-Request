# AI usage

AI assistant used: Claude (Anthropic), through Claude Code, in the project folder. It read the brief,
wrote code, ran the builds, the tests and the server, and committed. This file logs each use, as section 9
of the brief requires.

> **To complete before submission.** The columns "What I changed" and "What I learned" are mine to write.
> Every line of code in the repository must be one I can explain in the viva without the AI.

| Date | Task (step) | Prompt summary | What the AI gave me | What I changed | What I learned |
|---|---|---|---|---|---|
| 2026-12-15 | Design note and ER diagram (step 1) | "Start part 1 of Project 8" | `docs/design-note.md` (roles, 8 user stories, status flow, the claim problem and its two options, two risks) and `docs/erd.md` | _(to fill in)_ | _(to fill in)_ |
| 2026-12-15 | Walking skeleton (step 2) | "Part 2" | Maven build with dev/prod profiles, `User` and `Category` entities, repositories, services, BCrypt, session login and logout, `AuthFilter`, `CsrfFilter`, the category pages and API, the first 19 tests, deployment on WildFly | _(to fill in)_ | _(to fill in)_ |
| 2026-12-16 | Core flows and the hard part (step 3) | "Start part 3" | `Issue`, `StatusChange` and `Comment` entities, the conditional-update claim and `ConcurrentClaimH2Test`, `IssueService` rules, the report, tracking, list and staff pages, 64 tests. It also checked that the concurrent test fails when the `claimed_by IS NULL` condition is removed | _(to fill in)_ | _(to fill in)_ |
| 2026-12-18 | REST API and tests (step 4) | "Start part 4" | `IssueResource`, `AuthResource`, the CSRF header check for the API, the JSON error mapping, `IssueResourceRestTest` (RESTEasy in memory), `docs/api.md` and the curl collection `docs/api-requests.sh` | _(to fill in)_ | _(to fill in)_ |
| 2026-12-20 | Packaging and production (step 5) | "Start part 5" | PostgreSQL schema script and its test, WildFly driver module and datasource script with `${env.*}` credentials, first admin from the environment, the account management page and `UserServiceTest`, Secure cookie in the prod profile, `PRODUCTION_CHECKLIST.md`, `docs/security.md`, this file | _(to fill in)_ | _(to fill in)_ |
| 2026-12-21 | Running in IntelliJ, page design, settings page | "Why can't I run it in IntelliJ?", "The front is boring" | `jboss-web.xml`, `SessionCookieSetup`, the new CSS and JSP layout, `js/app.js`, the settings page and the password change with its tests | _(to fill in)_ | _(to fill in)_ |
| 2026-12-22 to 2026-12-23 | React front end (removed from `main`, kept on the branch `react-frontend`) | _(to fill in, with the assistant used)_ | A React demo and a CI workflow. Removed because the brief (R2) asks for a server-rendered JSP interface | _(to fill in)_ | _(to fill in)_ |
| 2026-12-23 | Review against the brief, and corrections | "Check that the project respects the brief" | Editing and disabling categories, `ActiveAccountFilter`, home page figures, issue cards, repair progress bar, 12 more tests | _(to fill in)_ | _(to fill in)_ |
| 2026-12-15 to 2026-12-20 | Explanations for the viva | "Explain each part in Tunisian Darija" | A personal explanation of every part, kept outside the repository | (green: understanding) | _(to fill in)_ |

## How I checked the AI's work

- `mvn clean package` and `mvn test` pass: 107 tests.
- I deployed the WAR myself on WildFly, in development (H2) and in production (PostgreSQL).
- The concurrent claim test fails when the protection is removed, so it really tests the hard part.
- _(add your own checks: what you read line by line, what you rewrote, what you tested by hand)_
