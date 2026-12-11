# FletBox website

The framework's landing page — a big product-style page (hero, live code
sample, features, widget categories, quick start) built **with FletBox
itself**, importing `'flet-box'` like any generated app (see the
`npm link` step below).

Pages (framework router): `/` landing and `/install` — the install hub,
whose hero follows the Expo Go pattern (platform tabs, a scannable QR
to this page, a phone mockup and store-style install badges),
with per-app modes for Documentation, Live gallery, Studio, FletBox
Runner, Templates and the coming-next Store (SPA) (Web app, Android install, iOS
install), framework install commands, Studio APK builds and the Studio
API (Node + Python FastAPI) endpoints. A selector (app + platform) completes the chosen version
on the same page, keeping /install short; each app also opens its own
introduction page (`/install/docs`, `/install/gallery`,
`/install/studio`, `/install/runner`, `/install/store`,
`/install/templates`, `/install/servicios`,
`/install/guantanamera`) with the three
platform cards, their download steps and real assets (live URLs, PWA
manifests, build commands/artifacts) — including Servicios
Gastronómicos and Guantanamera, real apps made with FletBox and published
on Apklis with their direct download links wired. `/projects` is the storehouse page of finished apps made with FletBox
(Servicios Gastronómicos, Guantanamera). The website itself is 100%
FletBox — see the source-code section at the bottom of `/install`.

## Run it locally

Like any generated FletBox app: link this repo's framework into
`node_modules/flet-box` **once**, then use `run-spa` inside this folder.

```bash
cd tools/website
npm link flet-box                      # -> node_modules/flet-box = repo root
node ../../bin/cli.js run-spa --port 9090
# -> http://localhost:9090
```

Without the link the page stays blank: the importmap resolves
`flet-box` to `./node_modules/flet-box/src/index.js`, and `run-spa`
only serves this folder.

Serving the repo root also works (`python3 -m http.server 8765`, open
`/tools/website/`) — but it still needs the link above for the module
to resolve.

## Build the bundle

The build must run **inside this folder** (from the repo root,
`createBundle tools/website/www` would bundle the root demo app instead):

```bash
cd tools/website
node ../../bin/cli.js createBundle www
```

Output: `tools/website/www/` — a single-file bundle with OTA loader, PWA shell
and service worker.

## Publish (GitHub Pages)

`.github/workflows/pages.yml` builds `www/` and deploys it to GitHub
Pages for the `flet-box` repo: **https://kuko53348.github.io/flet-box/**

One-time setup in the repo: Settings → Pages → Build and deployment →
Source: **GitHub Actions**. Pushes to `refactory`/`main` (or a manual
run) redeploy automatically.
