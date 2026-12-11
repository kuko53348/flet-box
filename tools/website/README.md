# FletBox website

The framework's landing page — a big product-style page (hero, live code
sample, features, widget categories, quick start) built **with FletBox
itself**, importing the framework by relative path (`../../src/index.js`).

## Run it locally

From the framework repo root, serve the repo and open `/tools/website/`:

```bash
python3 -m http.server 8765
# -> http://localhost:8765/tools/website/
```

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
