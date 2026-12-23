# PROJECT_CONTEXT.md - EchoDigest

> Read this file first. It contains everything needed to continue the project without any earlier chat history.

## 1. Overview

- **Name:** EchoDigest - Podcast Knowledge & Insights Platform
- **Tagline:** Listen Less. Learn More.
- **Type:** University semester project (Web Technology course). NOT a commercial app.
- **Purpose:** Help students and busy people learn from podcasts without listening to full episodes. Users explore podcasts, browse categories, read ~5-minute summaries, view key takeaways, and save favourites.
- **Summary behavior:** Episode pages read editor-managed summaries and takeaways from PostgreSQL. The separate Summarize page accepts uploaded audio, a direct public audio URL, or a public YouTube video URL and calls Gemini server-side; generated results are displayed but not automatically saved to PostgreSQL.
- **Originality rule:** Do not copy the branding, logo, text or interface of Podly or any other platform.

## 2. Technology Stack (strict)

| Layer | Allowed |
|---|---|
| Frontend | HTML5, CSS3, Vanilla JavaScript |
| Backend | Node.js, Express.js, REST APIs |
| Database | PostgreSQL with SQL queries |
| Data exchange | JSON |
| Version control | Git and GitHub |

**Forbidden:** React, Next.js, Angular, Vue, TypeScript, MongoDB, and any unnecessary framework/package. LocalStorage must NOT replace the main database.

## 3. Features

1. Modern homepage with navigation
2. Explore podcast episodes
3. Categories: Business, Technology, Career, Fitness, Personal Development, Mental Health
4. Search podcasts
5. Filter by category
6. Podcast details page
7. Short summaries (5-minute read)
8. Key takeaways
9. User registration and login
10. Save and remove favourites
11. Personal library of saved episodes

## 4. Folder Structure

Final planned structure (files marked *(Mx)* are created in that module, not before):

```
echodigest/
├── client/
│   ├── index.html                 (M1 placeholder, rebuilt in M2)
│   ├── explore.html               (M3)
│   ├── podcast.html               (M4)
│   ├── login.html                 (M7)
│   ├── register.html              (M7)
│   ├── library.html               (M7)
│   ├── css/
│   │   └── style.css              (M1 tokens, extended each module)
│   ├── js/
│   │   └── main.js                (M1, extended; page scripts added per module)
│   └── assets/
│       └── images/
│           └── logo.svg           (M1)
├── server/
│   ├── .gitkeep                   (M1, removed in M5)
│   ├── package.json               (M5)
│   ├── app.js                     (M5)
│   ├── config/db.js               (M6)
│   ├── routes/                    (M5)
│   └── controllers/               (M5)
├── DATABASE_SCHEMA.sql
├── PROJECT_CONTEXT.md
├── PROGRESS.md
├── HANDOVER.md
├── README.md
└── .gitignore
```

Rule: keep this structure consistent. Use separate HTML, CSS and JS files. New page-specific JS files go in `client/js/`.

## 5. Design Identity

- **Logo concept:** navy rounded badge, an orange dot (the voice) with three teal echo arcs (long audio condensed into key points). File: `client/assets/images/logo.svg`.
- **Palette (CSS variables in `style.css`):**
  - `--color-ink` #0e1b3d (navy), `--color-echo` #2ec4b6 (teal), `--color-spark` #ff8a4c (orange)
  - `--color-bg` #f6f8fc, `--color-surface` #ffffff, `--color-text` #1a2238, `--color-muted` #5f6b85, `--color-border` #e1e6f0
- **Fonts:** system font stack (no external downloads).
- **Style:** modern, clean, card-based, responsive (desktop and mobile).

## 6. Database Architecture (implemented in Module 6)

Full SQL in `DATABASE_SCHEMA.sql`. Database name: `echodigest`.

| Table | Purpose | Key relationships |
|---|---|---|
| users | Registered users (hashed passwords, `user` or `admin` role) | - |
| categories | Categories with publication state | - |
| podcasts | Podcast shows, optional cover URL and publication state | category_id -> categories |
| episodes | Episodes with publication state | podcast_id -> podcasts |
| summaries | One summary per episode | episode_id -> episodes (1-to-1, UNIQUE) |
| takeaways | Key points per episode | episode_id -> episodes (1-to-many) |
| favorites | Saved episodes | user_id -> users, episode_id -> episodes, UNIQUE(user_id, episode_id) |

Note: `takeaways` is a 7th table added beyond the six listed in the brief, to keep key points relational.

## 7. REST API (implemented across Modules 5-7)

- `GET /api/categories`
- `GET /api/podcasts` (supports `?search=` and `?category=`)
- `GET /api/episodes/:id` (with summary and takeaways)
- `POST /api/auth/register`, `POST /api/auth/login`
- `POST /api/auth/logout`, `GET /api/auth/me`
- `GET /api/favorites`, `POST /api/favorites`, `DELETE /api/favorites/:episodeId`
- Admin-only category, podcast and episode CRUD under `/api/admin`, plus summary upsert/delete and takeaway replacement APIs.

All data is exchanged as JSON. Episode/category data comes from PostgreSQL. Login uses an HTTP-only session cookie; sessions use the development MemoryStore and clear when the server restarts. The current PostgreSQL instance has eight application tables, including personal generated-summary storage, and existing data. Do not recreate it or run destructive SQL.

## 8. Development Rules

1. Build in **8 modules**, **one at a time**. Never generate several modules at once.
2. Do not start the next module until the user explicitly asks.
3. Provide complete working code with the exact file path for every file.
4. Explain each file's purpose and important code in simple English.
5. Do not create unnecessary files or dependencies.
6. Do not modify completed modules unnecessarily; keep modules compatible.
7. If a feature depends on a future module, prepare structure only and do not pretend it works.
8. Beginner-friendly, readable code using university-level concepts.
9. After every module: list files created/modified, explain how to test, give exact Git commands, suggest a commit message.
10. Never assume a GitHub push succeeded unless the user confirms.
11. After every module update `PROGRESS.md`, `HANDOVER.md`, `DATABASE_SCHEMA.sql` (if the DB changed) and this file (if architecture changed). Documentation must match the code.

## 9. Modules

| # | Module | Commit message |
|---|---|---|
| 1 | Project setup and basic structure | Initial project setup |
| 2 | Homepage and navigation | Created homepage and navigation |
| 3 | Explore podcasts and category functionality | Added podcast exploration functionality |
| 4 | Podcast details and summary pages | Implemented podcast summary pages |
| 5 | Node.js, Express.js backend and REST APIs | Created Express backend APIs |
| 6 | PostgreSQL database design and connection | PostgreSQL schema and connection |
| 7 | Frontend-backend integration, authentication, favourites | Integrated frontend with backend |
| 8 | Testing, responsive design, final documentation | Completed testing and documentation |

The current app uses PostgreSQL through the `pg` pool configured in `server/config/db.js` and credentials in the ignored `server/.env`. The homepage, Explore and episode detail pages load catalogue content through APIs; authentication and favorites also use APIs. The admin dashboard at `client/admin.html` uses protected APIs to manage categories, podcasts, episodes, summaries and takeaways. The summarizer can save generated text to a per-user `saved_summaries` table and the Library lists/removes those records. The currently configured database is PostgreSQL 19, database `echodigest`; preserve it and its records. Migration `server/migrations/001_admin_content_fields.sql` adds role, publication and cover URL fields; `server/migrations/002_saved_generated_summaries.sql` adds personal generated-summary storage without deleting existing data.
