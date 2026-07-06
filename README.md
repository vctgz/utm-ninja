# UTM Ninja 🥷

A fast little UTM builder - paste one or many destination URLs, fill in the `utm_*`
params (or hit a preset), and copy clean tagged links. Lives at [utm.ninja](https://utm.ninja).

Mostly a fun project / internal tool I kept reaching for, so I put it online.

## What it does

- Tag a single URL or a whole list at once (one per line)
- Quick presets for the usual channels (Google Ads, Email, Meta, X, …)
- Handles the URL edge cases correctly: params go **before** `#fragments`, an
  existing `utm_*` is **replaced** rather than duplicated, and non-web schemes
  (`mailto:`, `tel:`, …) are left untouched
- Remembers your last inputs (`localStorage`)
- Light and dark mode - follows your system, with a manual toggle (CSS `light-dark()`, no duplicated theme styles)

## Stack

Plain HTML, CSS, and one small vanilla `app.js`. No framework, no build step, no bundler.

- **Zero third-party requests** — the three fonts are self-hosted as Latin-subset
  `woff2` (JetBrains Mono, Permanent Marker, Space Grotesk); nothing loads from a CDN
- Locked-down `Content-Security-Policy`: `script-src 'self'`, no inline script, no `eval`
- User input is only ever written with `textContent`, never `innerHTML`

## Run it

It's static. Serve the folder so the fonts resolve (`file://` won't fetch them):

```sh
python3 -m http.server
# open http://localhost:8000
```

## Deploy

Static site on Cloudflare Pages, connected to this repo (no build step, output dir `/`). Push to `main` and it deploys; security headers and font caching come from `_headers`.

## Credits

Built with [Claude](https://claude.com/claude-code) (Claude Code) in VS Code, the original look came together with Claude Design, then I trimmed it down to plain static HTML/JS and shipped it.