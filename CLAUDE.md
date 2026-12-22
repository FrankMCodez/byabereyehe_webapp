# CLAUDE.md — Byabereyehe Webapp

Project notes for Claude and the team, plus a change log that updates itself on every commit.

## What this is

A clickable web app mockup for **BYABEREYEHE** ("Where's the party?"), a DATANOMICS TECHNOLOGIES Ltd product: discover events and venues in Kigali, plan outings, book tables or tickets, and get home safely with **Ride Me Home** (verified night drivers, *Abasare*).

Tagline: *Discover Kigali. Experience More. Get Home Safe.*

Repository: https://github.com/FrankMCodez/byabereyehe_webapp. Work on the `main` branch.

## Files

| Path | Purpose |
| --- | --- |
| `index.html` | The whole mockup: HTML, CSS and JavaScript in one file, no build step |
| `concept-note.html` | The concept note as its own page (problem, journey, roles, stack, roadmap, logo vote), linked from the app's Concept note button |
| `README.md` | Overview, how to run, next development steps |
| `SETUP-VSCODE-GITHUB.md` | Opening in VS Code and pushing to GitHub |
| `CLAUDE.md` | This file: project notes and the automatic change log |
| `.githooks/post-commit` | Script that writes the change log below after each commit |
| `.gitattributes` | Keeps hook scripts in Unix line endings so they run on every OS |
| `.gitignore` | Keeps secrets, dependencies and Android build files out of Git |

## Run locally

Open `index.html` in a browser, or use VS Code's Live Server, or run:

```sh
python -m http.server 8000
```

Map tiles, Leaflet and fonts load online, so the map needs internet.

## Working rules

- Bookings, payments and rides are demo interactions only. Nothing is really booked or paid.
- Event listings are sample December 2026 data; each links to its source.
- Never commit secrets: `.env` files, keys, keystores and tokens are ignored on purpose.
- Write commit messages that say what changed and why. They become the change log entries.
- Target stack, from the concept deck: Next.js + PWA front end, Node.js/NestJS API, PostgreSQL + PostGIS, MoMo/Airtel payments.

## Next steps

1. Split `index.html` into separate CSS and JS files, or move to Next.js.
2. Replace the sample listings with real event data.
3. Add real sign-in and the seven user roles.
4. Wire up Ride Me Home dispatch, MoMo/Airtel payments and notifications.

## Change log (automatic)

Every commit adds an entry here, newest first: date, author, branch, commit message and the files that changed. Don't edit below the marker by hand.

**Turn it on once per computer**, in the project folder:

```sh
git config core.hooksPath .githooks
```

Each person who clones the repository runs this command once. Git doesn't switch hooks on by itself, for security reasons.

<!-- CHANGELOG:START -->

### 2026-12-22 18:45 · Frank Shimirwa Muyoboke · `develop`
Move concept note to its own page

- Modified: `README.md`
- Added: `concept-note.html`
- Modified: `index.html`

### 2026-12-22 18:22 · Frank Shimirwa Muyoboke · `develop`
Add CLAUDE.md with automatic change log

- Added: `.gitattributes`
- Added: `.githooks/post-commit`

### 2026-12-22 18:03 · Frank Shimirwa Muyoboke · `main`
Initial Byabereye he mockup

- Added: `.gitignore`
- Added: `README.md`
- Added: `SETUP-VSCODE-GITHUB.md`
- Added: `index.html`

