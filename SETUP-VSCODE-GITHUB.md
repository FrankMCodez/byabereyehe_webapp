# Setup: VS Code, GitHub and GitHub Pages

Repository: https://github.com/FrankMCodez/byabereyehe_webapp. Work on the `main` branch.

## 1. Get the code

```sh
git clone https://github.com/FrankMCodez/byabereyehe_webapp.git
cd byabereyehe_webapp
git config core.hooksPath .githooks   # once per clone: turns on the automatic change log
```

## 2. Run it locally

The app uses JavaScript modules, so it must be served over http, not opened as a file.

- **VS Code:** install the **Live Server** extension, right-click `index.html` → **Open with Live Server**.
- **Terminal:** `python -m http.server 8000`, then open http://localhost:8000

## 3. Day-to-day

```sh
git pull                      # get your partners' latest work first
# …make changes…
git add .
git commit -m "Say what changed and why"
git push
```

In VS Code you can do the same from the **Source Control** panel: write a message, **Commit**, then **Sync Changes**. Make sure the branch name in the bottom-left corner says `main`.

Each commit adds an entry to the change log at the bottom of `CLAUDE.md`.

## 4. GitHub Pages (the live site)

Already set up from **Settings → Pages**: *Deploy from a branch*, branch `main`, folder `/ (root)`.

- Live site: https://frankmcodez.github.io/byabereyehe_webapp/
- Every push to `main` republishes the site within a minute or two. Progress shows under the **Actions** tab.
- Make `main` the default branch under **Settings → General → Default branch**.

## Notes

- Map tiles, Leaflet and fonts load from the internet.
- Bookings, payments and rides are simulated until the backend is connected. A banner says so on every page while `env` in `js/config.js` is `'development'`.
- `.gitignore` keeps secrets (`.env`, keys), dependencies and Android build files out of Git.
