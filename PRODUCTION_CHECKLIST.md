# Production checklist

Production test environment:

- PostgreSQL 17.12 on `localhost:5432`.
- WildFly 41.0.0.Final, freshly unzipped (a clean instance), configured with `deploy/wildfly-prod.cli`.
- The WAR built with `mvn clean package -Pprod`.
- JDK 25.

Date of the run: 2026-12-20. Items 4 and 11 were run again on 2026-12-23 with the current version: 46 passed
on PostgreSQL, 0 ERROR lines, and the category and disabled-account flows checked over HTTPS.

| # | Item | Status | How it is done / evidence |
|---|---|---|---|
| 1 | Credentials are read from the environment or the server, not from source | ✅ | The `RepairDS` datasource stores `${env.REPAIR_DB_URL}`, `${env.REPAIR_DB_USER}` and `${env.REPAIR_DB_PASSWORD}` as expressions: `standalone.xml` contains no password. The first admin comes from `REPAIR_ADMIN_PASSWORD`. No `.env`, password or key file is committed (`.gitignore`). |
| 2 | The production persistence unit uses PostgreSQL, not H2 | ✅ | The `prod` Maven profile filters `persistence.xml` to `java:jboss/datasources/RepairDS` (PostgreSQL driver module `org.postgresql`). Checked inside the built WAR. |
| 3 | `hbm2ddl.auto` is `validate` (or migrations) | ✅ | `validate` in the `prod` profile. The schema is created once from `db/schema-postgresql.sql`, which is generated from the entities. `PostgresSchemaScriptTest` fails if the script and the entities drift apart. The WAR started with `validate` against that schema with no error. |
| 4 | The WAR was deployed to a clean server and the main flow was exercised | ✅ | Clean WildFly, `community-repair.war.deployed`, 0 ERROR lines in `server.log`. Main flow over HTTPS: admin login, creation of two technician accounts on `/app/admin/accounts`, then `docs/api-requests.sh` (`BASE=https://localhost:8543/community-repair INSECURE=1`). The run covered: report, tracking, two simultaneous claims (one 200, one 409 "Too late"), status changes, comments, release and assign. Result: **46 passed, 0 failed**. After a restart the data was still there and nothing was seeded again. |
| 5 | Session cookies are `HttpOnly`; `Secure` when served over HTTPS | ✅ | `web.xml` sets `<http-only>true</http-only>`. `SessionCookieSetup` adds `Secure` when the server has `REPAIR_SECURE_COOKIE=true`, as production does. The same WAR still runs on a development server over plain HTTP. Observed: `Set-Cookie: JSESSIONID=…; path=/community-repair; secure; HttpOnly`. The site must be served over HTTPS. WildFly listens on 8443 with a self-signed certificate; a real deployment needs a real certificate or a TLS reverse proxy. |
| 6 | Logout invalidates the session on the server | ✅ | `LogoutServlet` and `POST /api/auth/logout` call `session.invalidate()`. Checked: after logout, `GET /api/auth/me` with the old cookie returns 401. |
| 7 | BCrypt cost is at least 10 | ✅ | Cost 12 (`PasswordHasher.COST`, `PasswordHasherTest`). In PostgreSQL every `password_hash` starts with `$2a$12$`. |
| 8 | Error pages do not expose stack traces | ✅ | `error.jsp` handles 400, 403, 404, 405, 500 and `Throwable`. API errors use the JSON body from `ServiceExceptionMapper` and `UnexpectedExceptionMapper`: a 500 says only "An unexpected error occurred." (`IssueResourceRestTest.anUnexpectedErrorIs500WithAGenericMessage`). |
| 9 | Default test accounts are documented and disabled or changed for production | ✅ | The test accounts (`admin`, `tech1`, `tech2` with `*-test-pass`) are documented in the README and are only created when `REPAIR_SEED_DEMO_DATA` is not `false`. Production sets it to `false`. Checked: logging in with `tech1-test-pass` returns 401. The real accounts are one admin from the environment, plus technicians created by that admin. |
| 10 | The database backup and restore steps are written down | ✅ | See below. Tested on 2026-12-20: dump, restore into a new database, the row counts matched. |
| 11 | `mvn clean package` from a clean checkout; `mvn test` passes | ✅ | 107 tests, 0 failures. |
| 12 | Demo data off in production | ✅ | Server log: `Demo data disabled by REPAIR_SEED_DEMO_DATA=false`. |
| 13 | After the first start, remove `REPAIR_ADMIN_PASSWORD` from the environment | ✅ | The restart test ran without this variable. The admin is only created when the user table is empty, so a restart never creates it again. |

## Environment of the WildFly process

| Variable | Example | Secret |
|---|---|---|
| `REPAIR_DB_URL` | `jdbc:postgresql://localhost:5432/repair` | no |
| `REPAIR_DB_USER` | `repair` | no |
| `REPAIR_DB_PASSWORD` | (long random value) | **yes** |
| `REPAIR_SEED_DEMO_DATA` | `false` | no |
| `REPAIR_SECURE_COOKIE` | `true` | no |
| `REPAIR_ADMIN_USERNAME` | `admin` | no |
| `REPAIR_ADMIN_PASSWORD` | (12+ characters, first start only) | **yes** |

Keep the secret values in the server's service configuration or a protected file, never in the repository.

## Backup

Daily, as the application user. The custom format is compressed and can be restored selectively:

```
pg_dump -h localhost -U repair -d repair -Fc -f repair-YYYY-MM-DD.dump
```

Keep at least 7 daily dumps on another disk or machine. The dump contains reporter contacts, so store it with the same care as the database.

## Restore

1. Stop WildFly, or undeploy the WAR, so that nothing writes during the restore.
2. Recreate an empty database, as the PostgreSQL superuser:
   ```
   dropdb -h localhost -U postgres repair
   createdb -h localhost -U postgres -O repair repair
   ```
3. Restore the dump:
   ```
   pg_restore -h localhost -U repair -d repair --no-owner repair-YYYY-MM-DD.dump
   ```
4. Start WildFly. `hbm2ddl=validate` checks that the restored schema matches the application.

Test of 2026-12-20: `pg_dump` (15 KB), then `pg_restore` into a new database `repair_restore_test`. Both databases had 1 issue and 3 users. The test database was then dropped.

## Before a real deployment

- A real TLS certificate, or a reverse proxy that terminates HTTPS. Plain HTTP must redirect to HTTPS.
- Rate limiting on `/login` and `/api/auth/login` at the proxy (the application has no lockout).
- A unique `node-identifier` in the transactions subsystem if more than one server runs.
- A scheduled backup job, and a restore test from time to time.
