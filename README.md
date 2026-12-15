# Community Repair Requests

A shared issue tracker for a neighbourhood association. Residents report repair problems (a leaking pipe,
a broken street lamp) through a public form and follow them with a ticket code, without an account.
Technicians log in, claim an issue and move it through its status flow. An administrator manages
categories, technician accounts and assignments. The hard part is claiming: when two technicians claim
the same issue at the same moment, exactly one must win (see [docs/design-note.md](docs/design-note.md)).

> **Status: walking skeleton (step 2 of the working order).** Login, logout, roles, and categories work end
> to end (web and JSON). Issues, claiming, tracking and the full API come in the next step.

## Roles

| Role | Can do (today) | Will also do |
|------|----------------|--------------|
| Resident (no account) | See the home page and the categories | Report an issue, track it by code |
| TECHNICIAN | Log in, see the dashboard | Claim issues, update their status, comment |
| ADMIN | Everything above, list and create categories | Assign issues, manage technicians |

## Default test accounts (development only)

Created by `DataSeeder` when the database has no users. These are test credentials: disable them in
production with `REPAIR_SEED_DEMO_DATA=false`.

| Username | Password | Role |
|----------|----------|------|
| `admin` | `admin-test-pass` | ADMIN |
| `tech1` | `tech1-test-pass` | TECHNICIAN |
| `tech2` | `tech2-test-pass` | TECHNICIAN |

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

| Test class | What it protects |
|------------|------------------|
| `CategoryRepositoryH2Test` | The real JPQL queries run against H2, named parameters bind, and the unique constraint on the category name exists. |
| `CategoryServiceTest` | Category rules with a mocked repository: admin only, duplicate names refused, input trimmed. |
| `AuthServiceTest` | The login decision: right password, wrong password, unknown user, disabled account, blank input. |
| `PasswordHasherTest` | Passwords are stored as salted BCrypt hashes with a cost of at least 10. |

## API (so far)

| Method | Path | Result |
|--------|------|--------|
| GET | `/api/categories` | 200, active categories as JSON |
| GET | `/api/categories/{id}` | 200, or 404 with a JSON error body |

The full contract will be in `docs/api.md`.

## Architecture and bean scopes

```
Servlet / JAX-RS resource  ->  @Stateless service  ->  repository (only place with EntityManager)  ->  JPA
```

| Class | Scope | Why |
|-------|-------|-----|
| `CategoryService`, `AuthService` | `@Stateless` | No state between calls; container-managed transactions; `create` is marked `@Transactional`. |
| `CurrentUser` | `@SessionScoped` | The logged-in user must survive between requests, for one browser session only. Holds plain values, not an entity. |
| `DataSeeder` | `@Singleton @Startup` | Must run exactly once, when the application starts. |
| `CategoryRepository`, `UserRepository`, `PasswordHasher` | `@ApplicationScoped` | Stateless and thread-safe; the injected EntityManager is a container proxy bound to the current transaction. |

## Security (so far)

- Passwords: BCrypt, cost 12. The same answer and the same time for "unknown user" and "wrong password".
- Login: `changeSessionId()` gives a new session id (session fixation). Logout is a POST and calls
  `session.invalidate()`.
- `AuthFilter` guards `/app/*` (login) and `/app/admin/*` (ADMIN). `CategoryService` checks the role again,
  so the REST path cannot bypass it.
- `CsrfFilter`: every form carries a per-session token; a POST without the right token gets 403.
- Output escaping: every user value is printed with `<c:out>` or `fn:escapeXml`.
- Error pages for 400, 403, 404, 405, 500: no stack trace is ever shown.

## Known limitations

- Only categories exist yet: issues, claiming and tracking are the next step.
- The API has no write operation yet, and no CSRF protection for API writes yet.
- The production datasource and `PRODUCTION_CHECKLIST.md` are not written yet.
