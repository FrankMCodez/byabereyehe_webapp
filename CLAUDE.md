# CLAUDE.md — Byabereyehe Web App

Project notes for Claude and the team, plus a change log that updates itself on every commit.

## What this is

**BYABEREYEHE** ("Where's the party?") is a DATANOMICS TECHNOLOGIES Ltd web app for Kigali: discover events and venues, book tickets or tables, plan with friends, and get home safely with **Ride Me Home** (verified night drivers, *Abasare*).

- Repository: https://github.com/FrankMCodez/byabereyehe_webapp. Work on `main`.
- Live site: https://frankmcodez.github.io/byabereyehe_webapp/ (GitHub Pages, from `main`).
- Status: **in development**. Web app only; the mobile app comes later.
- Stack today: plain HTML, CSS and JavaScript ES modules, no build step, no frameworks.
- Target stack: Node.js / NestJS API, PostgreSQL + PostGIS, MoMo / Airtel payments, then Next.js (PWA) front end.

## Structure

See `README.md` for the full tree and the page list. In short:

- `index.html` and `pages/*.html`: one HTML file per page. Each loads `css/main.css`, `js/theme-init.js` and its own module in `js/pages/`.
- `css/`: `tokens` → `base` → `layout` → `components` → `seasons` (imported by `main.css`); `map.css` only on the map page.
- `js/core/`: helpers (DOM templating, router, access/permissions, preferences, storage, formatting, sharing, flash).
- `pages/<role>/`: role areas inside the dashboard shell (`js/components/dashboard-shell.js`, styles in `css/dashboard.css`).
- `js/data/`: seed data. `js/services/`: the only layer that reads data or storage. `js/components/`: shared UI. `js/pages/`: one script per page.
- `docs/concept-note.html`: the project concept note (not part of the app).

## Working rules

- **One page = one HTML file + one script** in `js/pages/`. Register every page in `ROUTES` (`js/core/router.js`) with its `access` and `nav` group.
- **Build links with `url()`**, never hard-coded paths in scripts. Read query parameters with `param()`.
- **Pages never import from `js/data/` or touch storage.** Go through `js/services/`. Keep service functions `async` so they can become API calls without changing the pages.
- **Render with `html`…``** (auto-escaped). Use `raw()` only for markup written in this repo, never for user or API data.
- **No inline `onclick`.** Use `data-action` + `onAction()` delegation.
- **Accessibility:** real `<button>`/`<a>`, labelled form fields, `aria-pressed` on toggles, `aria-live` for updates, visible focus, 44px+ touch targets.
- **Roles and access:** seven roles (`user`, `business`, `organizer`, `driver`, `provider`, `admin`, `superadmin`). Each route's `access` is `public`, `signed-in` or a capability; `js/core/access.js` maps roles to capabilities (the Super Admin can edit the matrix). Demo sign-in lives in `js/services/auth.js`; "Switch role (demo)" signs in as that role's demo account. The server must enforce access once the backend exists.
- **Role areas:** `pages/<role>/<screen>.html` + `js/pages/<role>-<screen>.js`, registered via `ROLE_SCREENS` / `ROLE_NAV` in `js/core/router.js`, rendered inside `initShell()`. Shared logic goes in `js/pages/shared/`.
- **Cross-role actions** go through services that notify the affected role (`services/notifications.js`), log admin actions (`services/audit.js`) and use the shared approvals queue (`services/approvals.js`).
- **Data flows (demo, localStorage):** bookings (`services/bookings.js`) move `requested → confirmed → checked-in` (or `declined / cancelled / no-show`); paid tickets are confirmed at once and charged to the wallet (`services/wallet.js`), cancellations refund. Trips (`services/rides.js`) move `searching → assigned → on-trip → completed` (or `cancelled`); until step 4, `demoDispatch()` assigns the demo driver. Fees and feature flags come from `services/platform.js` (Super Admin edits them in step 6) — read them, never hard-code them.
- **Events and venues (step 3):** organizer events live in `services/events.js` (store) and `services/organizer.js` (actions): `draft → pending → live | rejected`, or `cancelled` (refunds every booking). Only `live` events and venues are public. Venue owners are set by `venue.ownerId`; owner edits are patches in `services/venues.js`.
- **Approvals:** `services/approvals.js` sends each decision to the service that owns the type (`APPLIERS`: event → organizer.js, venue → venues.js, verification → verification.js). A new approval type needs an `applyDecision(item)` there.
- **Demo content:** anything made up (demo venue, organizer events, reviews, earnings history, payouts) carries `demo: true` or a "Demo listing" badge on screen. Never give a real venue an owner, reviews or ratings.
- **Forms:** build fields with `components/form-field.js`, validate with `validateForm()` (inline errors), confirm destructive actions with `confirmAction()` (or `reasonModal()` when the other person needs a reason) from `components/modal.js`, and toast every save.
- **No inline styles in new code;** use `css/dashboard.css` and existing tokens.
- **Honest UI:** sign-in, bookings, payments, ride matching and approvals are demo interactions; the banner and `Demo` tags say so. Seed data other than the sourced event listings is marked demo. Never invent real events, prices, ratings or people.
- **Data:** event listings were checked on 16 Dec 2026 against their Facebook/Instagram sources and link to them. Venue positions are approximate. Map overlays are sample data.
- **Never commit secrets:** `.env` files, keys, keystores and tokens are ignored on purpose.
- **Commit messages** say what changed and why. They become the change log entries below.
- Test locally through a web server (Live Server or `python -m http.server`), not by opening files directly.

## Next steps

1. Backend API (NestJS + PostgreSQL/PostGIS). Replace `js/services/*` bodies with `fetch()` calls.
2. Real sign-in; enforce roles on the server; remove the role switcher.
3. MoMo / Airtel Money payments and real QR tickets.
4. Ride Me Home dispatch (WebSockets), live trip sharing, SOS escalation.
5. Move the front end to Next.js (PWA).

## Change log (automatic)

Every commit adds an entry here, newest first: date, author, branch, commit message and the files that changed. Don't edit below the marker by hand.

**Turn it on once per computer**, in the project folder:

```sh
git config core.hooksPath .githooks
```

Each person who clones the repository runs this command once. Git doesn't switch hooks on by itself, for security reasons.

<!-- CHANGELOG:START -->

### 2026-12-22 22:38 · Frank Shimirwa Muyoboke · `feature/role-dashboards`
Role dashboards step 3: Event organizer and Business owner

- Modified: `README.md`
- Modified: `css/base.css`
- Modified: `css/dashboard.css`
- Added: `js/components/bar-chart.js`
- Modified: `js/components/booking-form.js`
- Modified: `js/components/modal.js`
- Added: `js/components/payout-panel.js`
- Modified: `js/components/source-badge.js`
- Added: `js/components/stars.js`
- Modified: `js/components/venue-card.js`
- Modified: `js/core/router.js`
- Deleted: `js/data/admin.js`
- Modified: `js/data/business.js`
- Added: `js/data/organizer.js`
- Added: `js/data/payouts.js`
- Modified: `js/data/users.js`
- Modified: `js/pages/admin-dashboard.js`
- Added: `js/pages/business-bookings.js`
- Modified: `js/pages/business-dashboard.js`
- Added: `js/pages/business-earnings.js`
- Added: `js/pages/business-offers.js`
- Modified: `js/pages/business-profile.js`
- Added: `js/pages/business-reviews.js`
- Modified: `js/pages/business-settings.js`
- Added: `js/pages/business-staff.js`
- Added: `js/pages/business-venue-edit.js`
- Added: `js/pages/business-venues.js`
- Modified: `js/pages/event.js`
- Added: `js/pages/organizer-attendees.js`
- Modified: `js/pages/organizer-dashboard.js`
- Added: `js/pages/organizer-earnings.js`
- Added: `js/pages/organizer-event-edit.js`
- Added: `js/pages/organizer-events.js`
- Modified: `js/pages/organizer-profile.js`
- Added: `js/pages/organizer-promotion.js`
- Modified: `js/pages/organizer-settings.js`
- Modified: `js/pages/shared/role-home.js`
- Added: `js/pages/shared/role-sections.js`
- Modified: `js/pages/venue.js`
- Deleted: `js/services/admin.js`
- Modified: `js/services/approvals.js`
- Modified: `js/services/bookings.js`
- Modified: `js/services/business.js`
- Added: `js/services/discounts.js`
- Modified: `js/services/events.js`
- Added: `js/services/organizer.js`
- Modified: `js/services/payouts.js`
- Added: `js/services/promotions.js`
- Modified: `js/services/venues.js`
- Added: `js/services/verification.js`
- Added: `pages/business/bookings.html`
- Added: `pages/business/earnings.html`
- Added: `pages/business/offers.html`
- Added: `pages/business/reviews.html`
- Added: `pages/business/staff.html`
- Added: `pages/business/venue-edit.html`
- Added: `pages/business/venues.html`
- Added: `pages/organizer/attendees.html`
- Added: `pages/organizer/earnings.html`
- Added: `pages/organizer/event-edit.html`
- Added: `pages/organizer/events.html`
- Added: `pages/organizer/promotion.html`

### 2026-12-22 21:59 · Frank Shimirwa Muyoboke · `feature/role-dashboards`
Role dashboards step 2: General user area

- Modified: `README.md`
- Modified: `css/dashboard.css`
- Modified: `css/tokens.css`
- Modified: `index.html`
- Modified: `js/app.js`
- Added: `js/components/booking-card.js`
- Modified: `js/components/booking-code.js`
- Added: `js/components/booking-form.js`
- Modified: `js/components/dashboard-shell.js`
- Modified: `js/components/empty-state.js`
- Added: `js/components/event-rails.js`
- Modified: `js/components/header.js`
- Added: `js/components/receipt.js`
- Added: `js/components/ride-form.js`
- Added: `js/components/trip-card.js`
- Modified: `js/core/access.js`
- Modified: `js/core/router.js`
- Deleted: `js/data/plan.js`
- Added: `js/data/plans.js`
- Added: `js/data/platform.js`
- Modified: `js/data/rides.js`
- Added: `js/data/wallet.js`
- Modified: `js/pages/bookings.js`
- Modified: `js/pages/event.js`
- Modified: `js/pages/home.js`
- Modified: `js/pages/ride.js`
- Modified: `js/pages/saved.js`
- Modified: `js/pages/shared/profile-page.js`
- Added: `js/pages/user-bookings.js`
- Modified: `js/pages/user-dashboard.js`
- Added: `js/pages/user-plan.js`
- Modified: `js/pages/user-profile.js`
- Added: `js/pages/user-rides.js`
- Added: `js/pages/user-saved.js`
- Modified: `js/pages/user-settings.js`
- Added: `js/pages/user-wallet.js`
- Modified: `js/pages/venue.js`
- Modified: `js/services/bookings.js`
- Deleted: `js/services/plan.js`
- Added: `js/services/plans.js`
- Added: `js/services/platform.js`
- Modified: `js/services/rides.js`
- Modified: `js/services/saved.js`
- Added: `js/services/wallet.js`
- Modified: `pages/bookings.html`
- Modified: `pages/ride.html`
- Modified: `pages/saved.html`
- Added: `pages/user/bookings.html`
- Added: `pages/user/plan.html`
- Added: `pages/user/rides.html`
- Added: `pages/user/saved.html`
- Added: `pages/user/wallet.html`

### 2026-12-22 18:18 · Frank Shimirwa Muyoboke · `feature/role-dashboards`
Role dashboards step 1: demo auth, role shell and shared components

- Modified: `README.md`
- Modified: `css/components.css`
- Added: `css/dashboard.css`
- Modified: `css/main.css`
- Modified: `js/app.js`
- Added: `js/components/dashboard-shell.js`
- Added: `js/components/data-table.js`
- Added: `js/components/form-field.js`
- Modified: `js/components/header.js`
- Added: `js/components/modal.js`
- Added: `js/components/notification-list.js`
- Added: `js/components/role-switcher.js`
- Added: `js/components/stat-card.js`
- Added: `js/components/status-pill.js`
- Modified: `js/core/access.js`
- Added: `js/core/flash.js`
- Modified: `js/core/format.js`
- Modified: `js/core/preferences.js`
- Modified: `js/core/router.js`
- Added: `js/data/users.js`
- Added: `js/pages/admin-dashboard.js`
- Added: `js/pages/admin-profile.js`
- Added: `js/pages/admin-settings.js`
- Deleted: `js/pages/admin.js`
- Added: `js/pages/business-dashboard.js`
- Added: `js/pages/business-profile.js`
- Added: `js/pages/business-settings.js`
- Deleted: `js/pages/business.js`
- Added: `js/pages/driver-dashboard.js`
- Added: `js/pages/driver-profile.js`
- Added: `js/pages/driver-settings.js`
- Modified: `js/pages/event.js`
- Added: `js/pages/login.js`
- Added: `js/pages/organizer-dashboard.js`
- Added: `js/pages/organizer-profile.js`
- Added: `js/pages/organizer-settings.js`
- Added: `js/pages/provider-dashboard.js`
- Added: `js/pages/provider-profile.js`
- Added: `js/pages/provider-settings.js`
- Modified: `js/pages/ride.js`
- Added: `js/pages/shared/profile-page.js`
- Added: `js/pages/shared/role-home.js`
- Added: `js/pages/shared/settings-page.js`
- Added: `js/pages/superadmin-dashboard.js`
- Added: `js/pages/superadmin-profile.js`
- Added: `js/pages/superadmin-settings.js`
- Added: `js/pages/user-dashboard.js`
- Added: `js/pages/user-profile.js`
- Added: `js/pages/user-settings.js`
- Added: `js/services/approvals.js`
- Added: `js/services/audit.js`
- Added: `js/services/auth.js`
- Added: `js/services/notifications.js`
- Added: `js/services/payouts.js`
- Added: `js/services/settings.js`
- Added: `js/services/users.js`
- Modified: `pages/admin.html`
- Added: `pages/admin/dashboard.html`
- Added: `pages/admin/profile.html`
- Added: `pages/admin/settings.html`
- Modified: `pages/business.html`
- Added: `pages/business/dashboard.html`
- Added: `pages/business/profile.html`
- Added: `pages/business/settings.html`
- Added: `pages/driver/dashboard.html`
- Added: `pages/driver/profile.html`
- Added: `pages/driver/settings.html`
- Added: `pages/login.html`
- Added: `pages/organizer/dashboard.html`
- Added: `pages/organizer/profile.html`
- Added: `pages/organizer/settings.html`
- Added: `pages/provider/dashboard.html`
- Added: `pages/provider/profile.html`
- Added: `pages/provider/settings.html`
- Added: `pages/superadmin/dashboard.html`
- Added: `pages/superadmin/profile.html`
- Added: `pages/superadmin/settings.html`
- Added: `pages/user/dashboard.html`
- Added: `pages/user/profile.html`
- Added: `pages/user/settings.html`

### 2026-12-22 19:20 · Frank Shimirwa Muyoboke · `develop`
Restructure into a multi-page web app

- Added: `404.html`
- Modified: `README.md`
- Modified: `SETUP-VSCODE-GITHUB.md`
- Added: `assets/favicon.svg`
- Added: `css/base.css`
- Added: `css/components.css`
- Added: `css/layout.css`
- Added: `css/main.css`
- Added: `css/map.css`
- Added: `css/seasons.css`
- Added: `css/tokens.css`
- Renamed: `concept-note.html → docs/concept-note.html`
- Modified: `index.html`
- Added: `js/app.js`
- Added: `js/components/booking-code.js`
- Added: `js/components/empty-state.js`
- Added: `js/components/event-card.js`
- Added: `js/components/footer.js`
- Added: `js/components/header.js`
- Added: `js/components/source-badge.js`
- Added: `js/components/toast.js`
- Added: `js/components/venue-card.js`
- Added: `js/config.js`
- Added: `js/core/access.js`
- Added: `js/core/dom.js`
- Added: `js/core/format.js`
- Added: `js/core/preferences.js`
- Added: `js/core/router.js`
- Added: `js/core/share.js`
- Added: `js/core/storage.js`
- Added: `js/data/admin.js`
- Added: `js/data/business.js`
- Added: `js/data/categories.js`
- Added: `js/data/events.js`
- Added: `js/data/map-layers.js`
- Added: `js/data/plan.js`
- Added: `js/data/rides.js`
- Added: `js/data/venues.js`
- Added: `js/pages/admin.js`
- Added: `js/pages/bookings.js`
- Added: `js/pages/business.js`
- Added: `js/pages/event.js`
- Added: `js/pages/events.js`
- Added: `js/pages/home.js`
- Added: `js/pages/map.js`
- Added: `js/pages/ride.js`
- Added: `js/pages/saved.js`
- Added: `js/pages/venue.js`
- Added: `js/pages/venues.js`
- Added: `js/services/admin.js`
- Added: `js/services/bookings.js`
- Added: `js/services/business.js`
- Added: `js/services/events.js`
- Added: `js/services/plan.js`
- Added: `js/services/rides.js`
- Added: `js/services/saved.js`
- Added: `js/services/venues.js`
- Added: `js/theme-init.js`
- Added: `pages/admin.html`
- Added: `pages/bookings.html`
- Added: `pages/business.html`
- Added: `pages/event.html`
- Added: `pages/events.html`
- Added: `pages/map.html`
- Added: `pages/ride.html`
- Added: `pages/saved.html`
- Added: `pages/venue.html`
- Added: `pages/venues.html`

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

