# Entity–Relationship Diagram — Community Repair Requests

```mermaid
erDiagram
    USERS ||--o{ ISSUE : "claims (claimed_by, nullable)"
    CATEGORY ||--o{ ISSUE : "classifies"
    ISSUE ||--o{ STATUS_CHANGE : "has history"
    ISSUE ||--o{ ISSUE_COMMENT : "has"
    USERS |o--o{ STATUS_CHANGE : "made (nullable)"
    USERS ||--o{ ISSUE_COMMENT : "writes"

    USERS {
        bigint id PK
        varchar username UK
        varchar password_hash "BCrypt, cost >= 10"
        varchar full_name
        varchar role "TECHNICIAN | ADMIN"
        boolean active
    }

    CATEGORY {
        bigint id PK
        varchar name UK
        varchar description
        boolean active
    }

    ISSUE {
        bigint id PK
        varchar tracking_code UK "random, e.g. CR-7K4M-9QX2"
        varchar title
        text description
        varchar location
        varchar priority "LOW | MEDIUM | HIGH | URGENT"
        varchar status "OPEN | CLAIMED | IN_PROGRESS | RESOLVED | CLOSED | REJECTED"
        varchar reporter_name "private"
        varchar reporter_contact "private"
        timestamp created_at
        timestamp updated_at
        timestamp claimed_at
        bigint category_id FK
        bigint claimed_by FK "NULL while unclaimed"
        bigint version "optimistic lock"
    }

    STATUS_CHANGE {
        bigint id PK
        bigint issue_id FK
        varchar from_status "NULL for the first entry"
        varchar to_status
        timestamp changed_at
        varchar note
        bigint changed_by FK "NULL when reported by a resident"
    }

    ISSUE_COMMENT {
        bigint id PK
        bigint issue_id FK
        bigint author_id FK
        text body
        boolean internal "hidden from residents"
        timestamp created_at
    }
```

## Relationships

| Relationship | Cardinality | JPA mapping |
|---|---|---|
| Category → Issue | 1 to many | `Issue.category` `@ManyToOne(optional = false)` |
| User → Issue (claimed by) | 1 to many, optional | `Issue.claimedBy` `@ManyToOne` (nullable) |
| Issue → StatusChange | 1 to many, bidirectional | `Issue.statusChanges` `@OneToMany(mappedBy = "issue")` ↔ `StatusChange.issue` `@ManyToOne` |
| Issue → Comment | 1 to many, bidirectional | `Issue.comments` `@OneToMany(mappedBy = "issue")` ↔ `Comment.issue` `@ManyToOne` |
| User → StatusChange | 1 to many, optional | `StatusChange.changedBy` `@ManyToOne` (nullable) |
| User → Comment | 1 to many | `Comment.author` `@ManyToOne` |

## Constraints that matter

- `issue.tracking_code` is **unique** — the resident's only key to their request.
- `category.name` and `users.username` are **unique**.
- The table is named `users`, not `user`, because `user` is a reserved word in PostgreSQL.
- `issue.claimed_by IS NULL` is the condition the atomic claim update tests; see the design note, section 5.
- Index on `issue(status, category_id)` for the filtered list `GET /api/issues?status=&category=`.
- The comment table is named `issue_comment`, because `COMMENT` is an SQL keyword (H2, PostgreSQL).
