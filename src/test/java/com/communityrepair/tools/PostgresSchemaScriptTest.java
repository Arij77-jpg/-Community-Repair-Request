package com.communityrepair.tools;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.nio.file.Files;
import java.nio.file.Path;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * Protects the production deployment: the committed db/schema-postgresql.sql must be exactly what Hibernate
 * generates from the entities today. Production runs with hbm2ddl = validate, so a stale script would make
 * the WAR refuse to start on PostgreSQL. If this fails, run PostgresSchemaScript.main() and commit the file.
 */
class PostgresSchemaScriptTest {

    @Test
    void committedScriptMatchesTheEntities(@TempDir Path tmp) throws Exception {
        Path fresh = tmp.resolve("schema.sql");
        PostgresSchemaScript.generate(fresh);

        assertTrue(Files.exists(PostgresSchemaScript.COMMITTED),
                "db/schema-postgresql.sql is missing: run PostgresSchemaScript.main()");
        assertEquals(normalize(Files.readString(fresh)), normalize(Files.readString(PostgresSchemaScript.COMMITTED)),
                "db/schema-postgresql.sql is out of date: run PostgresSchemaScript.main() and commit it");
    }

    /** Line endings differ between Windows and Linux checkouts; the content must not. */
    private static String normalize(String sql) {
        return sql.replace("\r\n", "\n").strip();
    }
}
