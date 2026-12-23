# EchoDigest - Handover

Date: 2026-12-24

## Latest Module: Admin Dashboard

- Added `client/admin.html` and `client/js/admin.js`, with forms for categories, podcasts, episodes, summaries and takeaways.
- The interface calls the protected `/api/admin` endpoints; edit/delete, publish controls, cover image URL, logout and admin-only navigation are wired up.
- Updated login's safe redirect list to allow `admin.html` after an admin signs in.
- No account was promoted automatically. Grant the intended account `role = 'admin'` with the SQL statement in README.md.
- API CRUD/auth checks passed. Browser click-through is still pending because the browser access host was unavailable during the latest review.
- `/api/auth/me` reads the current role from PostgreSQL, so granting admin permission no longer depends on an old role value in the session.

## Previous Module: Admin Roles and Content APIs

- Added and applied the additive `server/migrations/001_admin_content_fields.sql` migration for roles, publication flags and podcast cover URLs.
- Added `/api/admin` routes protected by login and `role = 'admin'`. They support category/podcast/episode CRUD, summaries and takeaways.
- Public APIs exclude unpublished catalogue records. Delete routes prevent removal of records that still have dependent episodes or user favorites.
- Verified anonymous access (401), normal-user rejection (403), temporary admin CRUD and public visibility changes. Temporary test records were removed; counts returned to the values immediately before those tests.
- Latest observed favorite count is 1; an earlier inspection recorded 2. The two-user test restored the count observed when that test began, and no existing user or favorite was intentionally changed. The difference between the separate observations is unexplained.
- To grant admin access to a chosen account, register it and run the documented `UPDATE users SET role = 'admin' ...` statement.

## Previous Module: Dynamic Homepage

- Homepage categories use `GET /api/categories`; each links to Explore with that database category selected.
- Featured cards use `GET /api/podcasts`; the hero preview loads the first episode's saved summary and takeaways from `GET /api/episodes/:id`.
- Loading, empty and retryable error states are present. Existing responsive navigation remains in `client/js/main.js`.
- Verified JavaScript syntax and live read-only API/page requests against PostgreSQL 19. Six categories, six episodes and a saved featured summary were returned. No database writes or schema changes were made.
- Current project files are not committed or pushed.

## Completed

Modules 1-8 have been implemented in the project. Modules 6-8 were completed together after the user requested all remaining modules at once.

## Current App Behavior

- Express serves the site from `http://localhost:3000/` and exposes REST APIs.
- PostgreSQL-backed API endpoints provide categories, search/filter results and episode detail/takeaways.
- Users can register, log in, log out, save episodes, view their library and remove saved episodes.
- Passwords are bcrypt hashes. Session cookies are HTTP-only and SameSite Lax.
- Explore and episode detail pages use the API. Login, register and library pages use the authentication/favorites APIs.
- `DATABASE_SCHEMA.sql` seeds six fictional podcast episode records and does not drop an existing database.

## Files Added or Updated for Modules 6-8

- `server/config/db.js` - PostgreSQL connection pool
- `server/.env.example` - local configuration template; actual `.env` is ignored
- `server/routes/api.js` - PostgreSQL category, episode list/search/filter and detail queries
- `server/routes/auth.js` - register, login, logout and current-user routes
- `server/routes/favorites.js` - protected favorites list/add/remove routes
- `server/app.js`, `server/package.json`, `server/package-lock.json`
- `client/explore.html`, `client/js/explore.js` - API powered Explore
- `client/podcast.html`, `client/js/podcast.js` - API powered detail and save action
- `client/login.html`, `client/register.html`, `client/library.html`
- `client/js/auth.js`, `client/js/library.js`
- `client/index.html`, `client/css/style.css`
- `DATABASE_SCHEMA.sql`, `README.md`, `PROGRESS.md`, `HANDOVER.md`
- Removed browser and server in-memory sample data modules after API/database migration.

## Verified

- JavaScript syntax check passed for all 10 source files using `node --check`.
- Local server served the homepage and `/api/health` reported the database connected.
- Category listing, Technology filter, episode detail and takeaways endpoints returned expected results.
- Registration, session lookup, favorite add/list/remove and relogin passed with a temporary account; the account was removed afterward.
- npm dependency installation completed and reported no known vulnerabilities at installation time.
- Responsive styles are present for homepage, Explore, detail, account and library screens.

## Local Setup

PostgreSQL 19 is installed and the existing `echodigest` database is connected. It has the original users, categories, podcasts, episodes, summaries, takeaways and favorites tables plus the additive `saved_summaries` table. Existing records were preserved. Start the app from `server/` with `npm.cmd start` and visit `http://localhost:3000/`. Do not recreate this database.

Personal summaries generated on `summarize.html` can now be saved to My Library. The additive `server/migrations/002_saved_generated_summaries.sql` migration was applied to the connected database and creates a `saved_summaries` table. The saved-summary API requires login and scopes list/delete operations by the session user's ID. The Library shows generated summaries alongside favorited episodes. The API save/list/delete flow passed; Gemini provider generation and browser click-through still need a manual check.

Do not commit or share `server/.env`. `express-session` uses its in-memory development store, so sessions clear when the server restarts; this is suitable for this class project demo, not production hosting.

## Current Next Step

Keep PostgreSQL for the whole project. The existing database and `pg` connection are working. Finish browser click-through of the admin dashboard when browser access is available. Changes are not committed or pushed.

## Added Podcast Summarizer

- Open http://localhost:3000/summarize.html to upload supported audio or paste a direct HTTPS audio-file URL.
- Set GEMINI_API_KEY in server/.env; server/.env.example includes the setting name. Restart the server after adding a key.
- Maximum size is 20 MB. YouTube links are supported. Spotify page links are not direct audio URLs. Summaries are returned on screen and are not saved to PostgreSQL.
- Live Gemini summarization was not re-tested after the PostgreSQL migration.


## PostgreSQL Setup

- The server uses the pg driver and PostgreSQL $1 query parameters.
- The existing database is `echodigest`; retain it and its rows. Configure credentials in `server/.env` (normally PostgreSQL port 5432). For a new, empty database only, run `psql -U postgres -d echodigest -f DATABASE_SCHEMA.sql` from the project root to create starter tables and sample rows.
- EchoDigest uses PostgreSQL only. The SQL file is a starter schema, not a migration for altering existing tables.
- Current PostgreSQL connection verified from the app health endpoint and direct read-only `pg` inspection. No database recreation or writes were performed.

