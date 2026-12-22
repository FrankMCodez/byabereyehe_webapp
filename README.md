# Byabereyehe Webapp

A clickable web application mockup for discovering events and venues in
Kigali, Rwanda, with a verified ride-home concept ("Ride Me Home").

By Datanomics Technologies. Tagline: *Discover Kigali. Experience More.
Get Home Safe.*

## What's inside

- `index.html` — the whole webapp mockup in one self-contained file
  (HTML + CSS + JavaScript, no build step). It includes:
  - Web app and Mobile app views (the Concept note button opens
    `concept-note.html`)
  - Event discovery with search and category/date/budget filters
    (December 2026 Kigali listings sourced from Facebook Events and
    Instagram, each with its source link)
  - Event detail with mock table/ticket booking (MoMo/Airtel, QR confirmation)
  - Venues, saved events with group voting, business and admin previews,
    and a seven-role switcher
  - Map with OpenStreetMap (Default) and Esri/Maxar satellite tiles,
    plus Transit / Traffic / Walk / Biking mock layers and a mock
    Street View preview
  - Light/Dark mode and a Normal/Festive season switch with distinct
    colour palettes (Rwandan-inspired colours and imigongo patterns)
  - Ride Me Home flow: fare estimate, verified driver, SOS, trip sharing
- `concept-note.html` — the concept note on its own page: problem, journey,
  modules and phases, roles, architecture, roadmap, seasonal themes and
  the logo vote
- `CLAUDE.md` — project notes and an automatic change log (see the file
  for the one-time `git config core.hooksPath .githooks` setup)
- `SETUP-VSCODE-GITHUB.md` — step-by-step: open in VS Code, run locally,
  create the GitHub repo and push, so development continues from there

The mobile/Android version is kept aside for now and is not in this zip.

## Status

Concept mockup only. Bookings, payments and ride matching are demo
interactions — nothing is really booked or paid. Event listings were
checked on 16 December 2026; confirm on the linked source before going.
Map tiles (OpenStreetMap / Esri), the Leaflet library and fonts load
online, so the map needs an internet connection; the rest is bundled.

Map data: © OpenStreetMap contributors. Satellite tiles © Esri —
Source: Esri, Maxar, Earthstar Geographics, and the GIS User Community.

## Run it

Open `index.html` in any modern browser, or serve the folder:

```sh
python -m http.server 8000
# then visit http://localhost:8000
```

In VS Code, install the recommended Live Server extension, then
right-click `index.html` → **Open with Live Server**.

## Next development steps

1. Split `index.html` into `css/` and `js/` files (or move to Next.js,
   as in the concept deck: Next.js + PWA, Node/NestJS API, PostgreSQL/PostGIS).
2. Replace the hard-coded December listings with real event data.
3. Add authentication and the seven roles for real.
4. Wire Ride Me Home dispatch, MoMo/Airtel payments and notifications.
