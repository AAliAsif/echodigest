# EchoDigest

**Listen Less. Learn More.**

EchoDigest is a university semester project: a podcast knowledge platform where users can explore topics, read short summaries and save episodes. Podcast and summary data is fictional sample content, manually written for this project. The site does not process audio or generate AI summaries.

## Technology Stack

- Frontend: HTML5, CSS3 and Vanilla JavaScript
- Backend: Node.js and Express.js REST APIs
- Database: MySQL

## Run the Project Locally

1. Install Node.js 18 or newer and MySQL Server.
2. In MySQL Workbench, open and run `DATABASE_SCHEMA.sql` once. It creates and seeds the `echodigest` database.
3. In PowerShell, go to the `server` folder and install the packages:

```powershell
npm.cmd install
Copy-Item .env.example .env
```

4. Edit `server/.env` with your local MySQL user and password. Set a private, long `SESSION_SECRET`. Do not commit `.env` or share its values.
5. Start the application from the `server` folder:

```powershell
npm.cmd start
```

6. Open `http://localhost:3000/`. Pages and API use the same server origin.

## Main Pages

- `/` - homepage
- `/explore.html` - search and category filters
- `/login.html` and `/register.html` - account forms
- `/library.html` - saved episodes (requires login)

## REST API

- `GET /api/health` - checks the MySQL connection
- `GET /api/categories`
- `GET /api/podcasts?search=interview&category=Career`
- `GET /api/episodes/1`
- `GET /api/auth/me`
- `POST /api/auth/register` with `fullName`, `email`, `password`
- `POST /api/auth/login` with `email`, `password`
- `POST /api/auth/logout`
- `GET /api/favorites` (login required)
- `POST /api/favorites` with `episodeId` (login required)
- `DELETE /api/favorites/1` (login required)

API responses use JSON. Prepared SQL statements are used for values supplied by users. Passwords are hashed before storage. Authentication uses an HTTP-only session cookie.

## Checks Completed

- `node --check` passed for all 10 JavaScript source files.
- Local Express server served the homepage and `/api/health` reported `database: connected`.
- Category listing, category filter and episode detail endpoints returned expected sample records.
- Registration, login, favorite add/list/remove were checked with a temporary account; the account was deleted afterward.
- npm dependency installation completed and reported no known vulnerabilities at install time.

## Git Commands

After configuring MySQL and reviewing the app, run from the project folder:

```bash
git add client server DATABASE_SCHEMA.sql README.md PROGRESS.md HANDOVER.md
git commit -m "Completed EchoDigest full stack modules"
git push
```

## Project Documents

- `PROJECT_CONTEXT.md` - project requirements and architecture
- `PROGRESS.md` - module status
- `HANDOVER.md` - current behavior and any remaining local setup
- `DATABASE_SCHEMA.sql` - MySQL tables and fictional seed data
