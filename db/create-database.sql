-- Creates the application's database user and database. Run once, as the PostgreSQL superuser:
--
--   psql -U postgres -v app_password="'choose-a-long-password'" -f db/create-database.sql
--
-- The password is given on the command line (or typed), never written in this file.
-- Then create the tables as the application user:
--
--   psql -U repair -d repair -f db/schema-postgresql.sql

CREATE ROLE repair LOGIN PASSWORD :app_password;
CREATE DATABASE repair OWNER repair ENCODING 'UTF8';
