# EchoDigest

**Listen Less. Learn More.**

EchoDigest is a university semester project: a podcast knowledge platform where users can explore topics, read summaries and save episodes. The starter database contains illustrative seed entries; catalogue content is managed in PostgreSQL. The Summarize page accepts user audio uploads, direct public audio-file links, and public YouTube video URLs, then asks Gemini to create an on-screen summary.

## Technology Stack

- Frontend: HTML5, CSS3 and Vanilla JavaScript
- Backend: Node.js and Express.js REST APIs
- Database: PostgreSQL with parameterized SQL (`pg`)
- AI summarization: Gemini API, called by the server

## Run Locally

1. Install Node.js 18+ and PostgreSQL.
2. Use the existing PostgreSQL database named `echodigest` if it is already set up. Do not drop or recreate it. For a brand-new local installation only, create it once in pgAdmin or with `createdb -U postgres echodigest`.
3. From PowerShell, install server packages and make your local configuration file:

```powershell
cd server
npm.cmd install
Copy-Item .env.example .env
```

4. Set `DB_HOST`, `DB_PORT` (usually `5432`), `DB_USER`, `DB_PASSWORD`, and `DB_NAME` in `server/.env`. Add a Gemini API key as `GEMINI_API_KEY`. Set a private, long `SESSION_SECRET`; never commit or share `.env`.
5. The current database is already initialized. Do not rerun the schema against it as a setup shortcut. For a new, empty `echodigest` database only, initialize the tables and fictional seed records from the project folder:

```powershell
psql -U postgres -d echodigest -f DATABASE_SCHEMA.sql
```

This SQL uses PostgreSQL syntax and `CREATE TABLE IF NOT EXISTS`; it does not drop tables. It is a starter schema and is not a replacement for future versioned migrations.

For an existing database created before the admin fields were added, apply the additive migration from `server/` (safe to rerun; it preserves existing rows):

```powershell
psql -U postgres -d echodigest -f migrations/001_admin_content_fields.sql
```

After registering the account that should manage content, promote that specific account in pgAdmin's Query Tool or `psql` by replacing the email below:

```sql
UPDATE users SET role = 'admin' WHERE email = 'your_registered_email@example.com';
```

6. Start the server:

```powershell
npm.cmd start
```

7. Open `http://localhost:3000/`. The summarizer is at `http://localhost:3000/summarize.html`.

## Podcast Summarizer

Upload MP3, M4A, WAV, OGG, WebM, AAC, or FLAC audio up to 20 MB, paste a direct HTTPS audio-file URL, or use a public YouTube video URL. Spotify page links are not direct audio links; upload the audio or provide a downloadable audio URL. After Gemini generates a summary, a logged-in user can name it and save it to My Library. These personal generated summaries are stored separately from admin-managed podcast episode summaries.

## Main Pages and API

- `/` - homepage
- `/explore.html` - search and category filters
- `/summarize.html` - upload/link audio and create a summary
- `/admin.html` - administrator-only content dashboard (sign in with an account granted the admin role)
- `/login.html`, `/register.html`, `/library.html` - accounts, saved episodes and personal generated summaries
- `GET /api/health` - PostgreSQL connection health
- `GET /api/categories`, `GET /api/podcasts`, `GET /api/episodes/:id`
- `POST /api/summarize/upload`, `POST /api/summarize/link`
- `GET /api/auth/me`, `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`
- `GET /api/favorites`, `POST /api/favorites`, `DELETE /api/favorites/:episodeId`
- `GET /api/saved-summaries`, `POST /api/saved-summaries`, `DELETE /api/saved-summaries/:id` (logged-in user's generated summaries)
- Admin-only content APIs under `/api/admin` manage categories, podcasts, episodes, summaries and takeaways. They require a logged-in database user with `role = 'admin'`.

All user-provided SQL values use PostgreSQL parameters (`$1`, `$2`, etc.) through the Node.js `pg` package. Passwords are bcrypt hashes and authentication uses an HTTP-only session cookie. The live database also includes `saved_summaries`, which stores personal generated summaries under their owner's user ID. Homepage content loads through Express APIs. The admin dashboard manages categories, podcasts, episodes, summaries and takeaways through protected APIs. Migration `server/migrations/002_saved_generated_summaries.sql` was applied additively to the connected database; run it on other existing installations before using generated-summary saving.

## Git Commands

After reviewing the app, run from the project folder:

```powershell
git add client server DATABASE_SCHEMA.sql README.md PROGRESS.md HANDOVER.md PROJECT_CONTEXT.md
git commit -m "Use PostgreSQL and add podcast summarizer"
git push
```
