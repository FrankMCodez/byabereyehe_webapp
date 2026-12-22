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
| Saved | `pages/saved.html` | Guests (signed-in users go to their area) |
| My bookings | `pages/bookings.html` | Guests see a sign-in prompt |
| Sign in (demo) | `pages/login.html` | Everyone |
| Role areas | `pages/<role>/<screen>.html` | That role only (see below) |
| Not found | `404.html` | Served by GitHub Pages for missing links |
| Concept note | `docs/concept-note.html` | Project document, not part of the app |

## Roles and demo sign-in

Every role has its own area with a dashboard, profile and settings, inside a shared dashboard shell (sidebar on desktop, bottom tab bar on phones). Open **Sign in (demo)** and pick an account, or use **Switch role (demo)** in the header to jump between roles without signing out. Opening a page your role can't use sends you to your own dashboard with a message.

| Role | Demo account | Area |
| --- | --- | --- |
| General user | Keza Mutoni | `pages/user/` |
| Business owner | Jean-Paul Nkurunziza | `pages/business/` |
| Event organizer | Diane Umutoni | `pages/organizer/` |
| Night driver (Umusare) | Patrick Ndayisaba | `pages/driver/` |
| Private car provider | Olivier Mugisha | `pages/provider/` |
| System admin | Sandrine Uwimana | `pages/admin/` |
| Super admin | Innocent Kalisa | `pages/superadmin/` |

All demo accounts are fictional. Sign-in, bookings, payments, rides and approvals are demo interactions stored in your browser (localStorage). The old `pages/business.html` and `pages/admin.html` links redirect to the new dashboards.

**General user area** (`pages/user/`): dashboard (active ride, upcoming bookings, saved events, picks from your interests, Tonight / Weekend / Christmas rails), Saved & groups (saved events and venues, group plans with invite link and voting), My bookings (codes, receipts, cancel with refund, history), Rides (Ride Me Home or private cab, live trip with ETA, SOS and trip sharing, rating, history), Wallet (MoMo / Airtel methods, transactions), Profile and Settings (interests, home area, budget, emergency contact). Booking and requesting rides need a General user account; the public Saved, Bookings and Ride pages send signed-in users to their own area.

**Event organizer area** (`pages/organizer/`): dashboard (events by status, tickets sold, net sales, attendees today, alerts), My events (drafts, in review, live, past, rejected, cancelled), event editor (venue picker, ticket types, table packages; save draft or submit for review), Tickets & check-in (sold / left per type, demo scanner and code entry, attendee list, CSV export), Promotion (sponsored listing request, share links, discount codes), Earnings & payouts, and Settings (organizer profile, verification, payout details, team members).

**Business owner area** (`pages/business/`): dashboard (today's bookings, occupancy, estimated revenue, rating, decisions waiting), Bookings & tables (accept / decline with a reason, two-week calendar, check-in by code, no-shows), My venues (edit profile, photos placeholder, opening hours, tables and capacity; add a venue for review), Offers & events (offers on the venue page, organizer hosting requests, sponsored listing), Reviews (replies show on the venue page), Earnings & payouts, Staff, and Settings (business profile, verification, payout details, default hours).

**Approvals (step 3 stub):** organizer events, new venues and verification documents go to the System admin dashboard, where they're approved or rejected with a reason. Approved events appear in Discover and on the venue page; approved verifications show a "Verified" badge. The full admin queue comes in step 5.

**Demo content:** the demo owner runs a made-up venue, *Demo Rooftop Lounge*, and the demo organizer has made-up events. They carry a **Demo listing** badge, as do its reviews, offer and earnings history. Real listings keep their source badges.

Until drivers accept trips themselves (step 4), a labelled **demo dispatch** assigns the demo night driver a few seconds after a request.

Role areas are being built in steps on the `feature/role-dashboards` branch:

1. Foundation: demo sign-in, role switcher, route guard, dashboard shell, shared components, notifications, settings. ✅
2. General user area. ✅
3. Event organizer and Business owner areas (with the admin approval stub). ✅
4. Night driver and Private car provider areas.
5. System admin area.
6. Super admin area.
7. Polish.

## Project structure

```
index.html                 Home page
404.html                   Not-found page for GitHub Pages
pages/                     One HTML file per page (shell + mount points)
pages/<role>/              Role areas: dashboard, profile, settings…
css/
  main.css                 Entry point: imports the files below in order
  dashboard.css            Role-area shell, stat cards, tables, forms, modal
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
    access.js              Roles, capabilities and the permission matrix
    flash.js               One-time messages across redirects
    preferences.js         Theme, season, role
    storage.js             localStorage wrapper with change events
    format.js              Money and Kigali dates
    share.js               Share sheet / copy link
  data/                    Seed data (replace with API responses)
  services/                Data access used by pages — swap for fetch() later
  components/              Reusable UI: header, dashboard-shell, modal, form-field,
                           data-table, stat-card, status-pill, notification-list…
  pages/                   One script per page (role pages: <role>-<screen>.js)
    shared/                Dashboard, profile and settings logic shared by roles
assets/                    Favicon and images
docs/                      Project documents
.githooks/post-commit      Writes the change log in CLAUDE.md
```

## How the code fits together

- **Pages** (`js/pages/*.js`) call `initPage('<route>')`, then load data through **services** and render with **components**.
- **Role pages** call `initShell('<role>/<screen>')` from `js/components/dashboard-shell.js`, which checks access and draws the shell.
- **Access** is decided by `js/core/access.js`: each route needs a capability (e.g. `area.driver`), and the permission matrix maps roles to capabilities.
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
2. Real sign-in and the seven roles enforced on the server. Remove the demo role switcher.
3. MoMo and Airtel Money payments, booking confirmation and real QR tickets.
4. Ride Me Home dispatch over WebSockets, live trip sharing and SOS escalation.
5. Move the front end to Next.js (PWA) once the API is stable.
6. Mobile app.

See `CLAUDE.md` for working rules and the automatic change log.
