# EchoDigest - Progress

Last updated: 2026-12-24

## Status

- **Completed modules:** Modules 1-5.
- **Database:** Existing PostgreSQL 19 database `echodigest` is connected and contains seven tables and existing rows. Preserve its data; no recreation is needed.
- **Previous module:** Homepage categories, featured episodes and summary preview now load from PostgreSQL-backed APIs.
- **Latest module:** PostgreSQL admin roles and protected content APIs are implemented; the additive migration is applied. The admin page UI is not built yet.
- **GitHub push:** Not verified. No commit or push was made.

## Module Checklist

| Module | Status |
|---|---|
| 1. Project setup and basic structure | Complete |
| 2. Homepage and navigation | Complete |
| 3. Explore podcasts and categories | Complete |
| 4. Podcast details and summaries | Complete |
| 5. Express backend and REST APIs | Complete |
| 6. PostgreSQL design and connection | Connected and inspected read-only on 2026-12-24 |
| 7. Frontend integration, authentication, favourites | Implemented; current live flows not rerun during this inspection |
| 8. Testing, responsive design, final docs | Historical checks documented; current status needs updated end-to-end testing |

## Homepage API Integration - 2026-12-24

- Replaced fixed homepage category tiles and episode cards with content fetched from `GET /api/categories` and `GET /api/podcasts`.
- The featured episode preview loads its summary and takeaways from `GET /api/episodes/:id`.
- Added loading, empty and retryable error states. Category cards link to Explore with the selected database category.
- Preserved the existing mobile navigation behavior in `client/js/main.js`.
- Verified JavaScript syntax and live read-only requests to health, categories, episodes, episode details and homepage HTML. The connected database returned 6 categories, 6 episodes and a saved summary. No database writes or schema changes were made.

## Admin Roles and Content APIs - 2026-12-24

- Added and applied `server/migrations/001_admin_content_fields.sql`; it adds a checked user role, publication flags and a podcast cover URL without dropping tables or rows.
- Added authenticated admin-only APIs for category, podcast and episode CRUD, summary upsert/delete, and replacing episode takeaways.
- Public catalogue APIs now hide unpublished categories, podcasts and episodes. Deletion endpoints reject records that still have dependent content or saved favorites.
- Verified anonymous admin access returns 401, a normal account returns 403, and a temporary promoted admin can create/read/update/publish/delete temporary content through the APIs. Temporary test account/content was cleaned up.
- Confirmed existing row counts remain categories 6, podcasts 6, episodes 6, summaries 6, takeaways 12, users 1 and favorites 2. JavaScript syntax checks passed.
- The dashboard UI and selecting/promoting the real administrator account remain for the next module.

## Modules 6-8 - Completed Work

- Added a PostgreSQL connection pool configured through `server/.env` and a tracked `.env.example` template.
- The PostgreSQL starter schema uses `CREATE TABLE IF NOT EXISTS` and does not drop existing tables. PostgreSQL does not support `CREATE DATABASE IF NOT EXISTS`; create a database manually only for a new installation.
- Replaced in-memory API records with parameterized PostgreSQL queries for categories, episode search/filter and episode detail/takeaways.
- Added registration, login, logout and current-account endpoints. Passwords are hashed with bcrypt and sessions use an HTTP-only cookie.
- Added protected favorite list/add/remove endpoints and frontend account, library and save/remove flows.
- Connected Explore and episode pages to the Express API and added loading/error states.
- Added responsive login, registration and library layouts and updated setup documentation.
- Ran `node --check` successfully on all 10 JavaScript source files. Homepage and database health returned HTTP 200; category, search/filter and detail endpoints returned expected data.
- Checked registration, session, favorite add/list/remove and login with a temporary account, then deleted that account. npm install reported 0 known vulnerabilities at install time.

## Local Run

PostgreSQL is already configured and connected. Do not recreate the `echodigest` database or rerun setup as a destructive reset. In PowerShell from `server/`, run `npm.cmd start`, then open `http://localhost:3000/`. The local `.env` remains ignored by Git and must stay private.

## Podcast Audio Summarizer

- Added a separate /summarize.html page for audio upload and direct HTTPS audio links.
- Added Gemini server-side summary requests at /api/summarize/upload and /api/summarize/link using GEMINI_API_KEY from server/.env.
- Supports MP3, M4A, WAV, OGG, WebM, AAC, and FLAC up to 20 MB. Generated summaries appear on screen and are not written to the fictional sample episode database.
- Direct audio file links and public YouTube URLs are supported; Spotify page links need an audio file.
- JavaScript syntax checks passed for the updated server and new client files. A live Gemini request was not re-run after the database migration.


## PostgreSQL Migration

- Replaced the MySQL driver with pg and converted server routes to PostgreSQL parameters and result handling.
- Rewrote DATABASE_SCHEMA.sql for PostgreSQL with safe sample inserts.
- Updated `.env.example` to PostgreSQL defaults. On 2026-12-24, read-only inspection confirmed PostgreSQL 19, database `echodigest`, and the seven expected public tables. No schema or data was changed.
- Added public YouTube URL support and limited retries for transient Gemini overload responses.

