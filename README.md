# EchoDigest

**Listen Less. Learn More.**

EchoDigest is a university semester project: a podcast knowledge platform where users can explore topics and read short episode summaries and takeaways. The homepage's episode content is fictional sample material. The project does not process audio or generate AI summaries.

## Technology Stack

- Frontend: HTML5, CSS3 and Vanilla JavaScript
- Planned backend: Node.js, Express.js and REST APIs
- Planned database: MySQL

## Current Status

Modules 1 and 2 are implemented. Module 2 adds a responsive homepage and navigation. See `PROGRESS.md` and `HANDOVER.md` for status and next steps.

## Run and Check the Homepage

1. Open `client/index.html` in a modern browser.
2. Review the homepage at desktop and mobile widths.
3. At mobile width, test the menu button, Escape key and navigation links.
4. Check that Login and Sign Up explain that accounts are planned for Module 7.

No installation or backend server is needed for Modules 1-2.

## Git Commands

After reviewing and testing the changes, run these from the project folder:

```bash
git add client/index.html client/css/style.css client/js/main.js README.md PROGRESS.md HANDOVER.md
git commit -m "Created homepage and navigation"
git push
```

## Project Documents

- `PROJECT_CONTEXT.md` - project requirements and architecture
- `PROGRESS.md` - module status
- `HANDOVER.md` - current behavior, limitations and next module
- `DATABASE_SCHEMA.sql` - planned MySQL schema (not connected yet)
