package com.communityrepair.tools;

import jakarta.persistence.Persistence;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.HashMap;
import java.util.Map;

/**
 * Writes the PostgreSQL schema that the production profile expects (hbm2ddl = validate).
 *
 * Hibernate generates it from the entity mappings with the PostgreSQL dialect, without connecting to any
 * database, so the script always matches the entities. Run it after changing an entity:
 *
 *   mvn -q test-compile exec:java ... (or run main() from the IDE)
 *
 * PostgresSchemaScriptTest fails if db/schema-postgresql.sql is out of date.
 */
public final class PostgresSchemaScript {

    public static final Path COMMITTED = Path.of("db", "schema-postgresql.sql");

    private PostgresSchemaScript() {
    }

    public static void main(String[] args) throws IOException {
        Path target = args.length > 0 ? Path.of(args[0]) : COMMITTED;
        generate(target);
        System.out.println("Wrote " + target.toAbsolutePath());
    }

    /** Generates the CREATE statements for every entity of the "repairTest" unit into {@code target}. */
    public static void generate(Path target) throws IOException {
        Files.createDirectories(target.toAbsolutePath().getParent());
        Files.deleteIfExists(target); // Hibernate appends to an existing file
        Map<String, Object> props = new HashMap<>();
        props.put("jakarta.persistence.schema-generation.database.action", "none");
        props.put("jakarta.persistence.schema-generation.scripts.action", "create");
        props.put("jakarta.persistence.schema-generation.scripts.create-target", target.toString());
        props.put("jakarta.persistence.database-product-name", "PostgreSQL");
        props.put("jakarta.persistence.database-major-version", "16");
        props.put("hibernate.dialect", "org.hibernate.dialect.PostgreSQLDialect");
        props.put("hibernate.boot.allow_jdbc_metadata_access", "false");
        props.put("hibernate.hbm2ddl.delimiter", ";");
        props.put("hibernate.format_sql", "true");
        props.put("hibernate.show_sql", "false");
        Persistence.generateSchema("repairTest", props);
    }
}
