# Tech Stack

## Core Technologies
- **HTML5** — semantic markup, single entry point `index.html`
- **CSS3** — all styles in `css/styles.css`; CSS custom properties for theming; CSS Grid for layout
- **Vanilla JavaScript (ES2020+)** — all logic in `js/app.js` as a single IIFE; no transpilation needed

## No Build Step
This project has no bundler, no transpiler, and no framework. Open `index.html` directly in a browser or serve it with any static file server.

## Testing
- **[fast-check](https://github.com/dubzzz/fast-check)** — property-based testing (PBT) for pure functions
- **Jest** — test runner for both property tests and unit/example tests
- Tests live in `tests/`; pure functions are exported from `js/app.js` via a `module.exports` guard

## Browser APIs Used
- `localStorage` — all persistence (`"tasks"` and `"quickLinks"` keys)
- `setInterval` / `clearInterval` — greeting ticker (60 s) and focus timer (1 s)
- `crypto.randomUUID()` — ID generation (with `Date.now()` fallback)
- `window.open(url, '_blank')` — opening quick links

## Common Commands

```bash
# Install dev dependencies (fast-check + Jest)
npm install

# Run all tests (property-based + unit) — single pass, no watch mode
npm test
```

> There is no `npm run dev` or build command. Just open `index.html` in a browser.

## Dependency Rules
- **Zero runtime dependencies** — no CDN links, no `import` from external URLs
- Dev dependencies (test tooling) are the only entries in `package.json`
- Pin exact versions in `package.json` (e.g. `"fast-check": "3.22.0"` not `"*"`)
