# Setup: VS Code + GitHub

Goal: open this webapp in VS Code, run it locally, put it on GitHub
under **FrankMCodez/byabereyehe-webapp**, and continue developing from there.
The mobile/Android version stays aside for later.

## 1. Open in VS Code

1. Unzip `byabereyehe-webapp.zip`.
2. In VS Code: **File → Open Folder…** and select the unzipped
   `byabereyehe-webapp` folder.
3. VS Code will suggest the recommended extension (Live Server) —
   install it.
4. Right-click `index.html` → **Open with Live Server**.
   The webapp opens in your browser and reloads as you edit.

No Live Server? Use the VS Code terminal instead:

```sh
python -m http.server 8000
# visit http://localhost:8000
```

## 2. Create the GitHub repository

1. Go to https://github.com/new (signed in as FrankMCodez).
2. Repository name: `byabereyehe-webapp`
3. Visibility: **Private** is recommended while it is still a concept;
   choose Public if you want it showable.
4. Do **not** tick "Add a README", ".gitignore" or a licence —
   this folder already has them. Create the empty repository.

## 3. Push from VS Code (easiest)

1. In VS Code, open the **Source Control** panel (branch icon).
2. Click **Initialize Repository**.
3. Type a commit message, e.g. `Initial Byabereyehe webapp mockup`,
   and click **Commit** (accept "stage all" if asked).
4. Click **Publish Branch** / **Publish to GitHub**, sign in to GitHub
   if VS Code asks, and pick the `byabereyehe-webapp` repository
   (or let VS Code create it, private or public).

## 3 (alternative). Push from the terminal

In the VS Code terminal, inside the `byabereyehe-webapp` folder:

```sh
git init
git add .
git commit -m "Initial Byabereyehe webapp mockup"
git branch -M main
git remote add origin https://github.com/FrankMCodez/byabereyehe-webapp.git
git push -u origin main
```

Git for Windows: https://git-scm.com/download/win
Sign in to GitHub when prompted (browser sign-in or a personal access token).

## 4. Continue developing

- Edit, then commit and push from VS Code's Source Control panel
  (**Commit**, then **Sync Changes**).
- Once the repo is on GitHub and connected, tell Ziggy — Muse's GitHub
  access is already linked to FrankMCodez, so we can review, fix and
  build on the same code from there. If the repo is private, select it
  for Muse in the GitHub App settings so Ziggy can see it.
- Suggested first refactor: split `index.html` into separate CSS/JS
  files, then grow toward the deck's stack (Next.js + PWA front end,
  Node/NestJS API, PostgreSQL/PostGIS).

## Notes

- Map tiles (OpenStreetMap / Esri-Maxar), Leaflet and fonts need internet.
- Bookings, payments and rides in the mockup are demos only.
- `.gitignore` already excludes APKs, keystores and OS junk, so the
  mobile build artifacts won't be pushed by accident later.
