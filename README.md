# BYABEREYEHE — web app

Discover events and venues in Kigali, book a ticket or a table, plan with friends, and get home safely with **Ride Me Home** (verified night drivers, *Abasare*).

A product of **DATANOMICS TECHNOLOGIES Ltd**, Kigali. Tagline: *Discover Kigali. Experience More. Get Home Safe.*

**Status:** in development. The front end is plain HTML, CSS and JavaScript (ES modules, no build step). Bookings, payments and ride dispatch run through service modules that simulate the backend until the API exists. The mobile app comes later; this repository is the web app only.

Live site (GitHub Pages): https://frankmcodez.github.io/byabereyehe_webapp/

## Run it locally

The pages load JavaScript modules, so open them through a local web server, not by double-clicking the file.

- **VS Code:** install the Live Server extension, then right-click `index.html` → **Open with Live Server**.
- **Terminal:** in the project folder run `python -m http.server 8000`, then open http://localhost:8000

## Pages

| Page | File | Who can open it |
| --- | --- | --- |
| Discover (home) | `index.html` | Everyone |
| Events (search and filters) | `pages/events.html` | Everyone |
| Event detail and booking | `pages/event.html?id=<id>` | Everyone |
| Venues | `pages/venues.html` | Everyone |
| Venue profile | `pages/venue.html?id=<venue-id>` | Everyone |
| Map | `pages/map.html?venue=<venue-id>` | Everyone |
| Ride Me Home | `pages/ride.html?from=<pickup>&to=<destination>` | Everyone |
| Saved & Plan | `pages/saved.html` | Everyone (their own data) |
| My bookings | `pages/bookings.html` | Everyone (their own data) |
| Business dashboard | `pages/business.html` | Business owners, event organizers, super admins |
| Admin console | `pages/admin.html` | System admins, super admins |
| Not found | `404.html` | Served by GitHub Pages for missing links |
| Concept note | `docs/concept-note.html` | Project document, not part of the app |

Until real sign-in exists, the **Role** switcher in the header (development builds only) sets which partner and admin pages you can open.

## Project structure

```
index.html                 Home page
404.html                   Not-found page for GitHub Pages
pages/                     One HTML file per page (shell + mount points)
css/
  main.css                 Entry point: imports the files below in order
  tokens.css               Colour tokens: light/dark × normal/festive
  base.css                 Reset, typography, utilities
  layout.css               Header, navigation, page layout, footer
  components.css           Buttons, cards, forms, panels, badges, toast…
  seasons.css              Season-specific component colours
  map.css                  Map page only (Leaflet, controls, legend)
js/
  config.js                App name, environment, time zone, storage prefix
  theme-init.js            Applies saved theme/season before first paint
  app.js                   Page bootstrap: header, footer, access check
  core/                    Framework-free helpers
    dom.js                 Safe html`` templates, queries, event delegation
    router.js              Route registry (pages, access, nav) and url()
    access.js              Roles and who can open what
    preferences.js         Theme, season, role
    storage.js             localStorage wrapper with change events
    format.js              Money and Kigali dates
    share.js               Share sheet / copy link
  data/                    Seed data (replace with API responses)
  services/                Data access used by pages — swap for fetch() later
  components/              Reusable UI: header, footer, cards, toast…
  pages/                   One script per page
assets/                    Favicon and images
docs/                      Project documents
.githooks/post-commit      Writes the change log in CLAUDE.md
```

## How the code fits together

- **Pages** (`js/pages/*.js`) call `initPage('<route>')`, then load data through **services** and render with **components**.
- **Services** are the only place that reads seed data or device storage. Their functions are `async` and named like API calls (`listEvents`, `getEvent`, `createBooking`), so moving to the backend means changing the service bodies, not the pages.
- **Links** are built with `url('event', { id })` from `js/core/router.js`. Never hard-code page paths in scripts.
- **HTML** is rendered with the `html` tagged template, which escapes values automatically. Use `raw()` only for markup written in this codebase.
- **Events** use `data-action` attributes and delegated listeners, not inline `onclick`.

## Data

- Event listings were checked on 16 December 2026 against their Facebook Events and Instagram sources. Each event links to its source, so confirm times and prices there.
- Venue map positions are approximate (neighbourhood level).
- Map tiles: © OpenStreetMap contributors. Satellite tiles © Esri — Source: Esri, Maxar, Earthstar Geographics, and the GIS User Community.
- Transit, traffic, walking and biking layers are sample data until live feeds are connected.

## Roadmap

1. Backend: Node.js / NestJS API with PostgreSQL + PostGIS. Replace each `js/services/*` module with API calls.
2. Sign-in and the seven roles enforced on the server. Remove the development role switcher.
3. MoMo and Airtel Money payments, booking confirmation and real QR tickets.
4. Ride Me Home dispatch over WebSockets, live trip sharing and SOS escalation.
5. Move the front end to Next.js (PWA) once the API is stable.
6. Mobile app.

See `CLAUDE.md` for working rules and the automatic change log.
