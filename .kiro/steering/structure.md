# Project Structure

## File Layout

```
index.html            ← single entry point; all widget markup stubs
css/
  styles.css          ← all layout, theming, responsive rules
js/
  app.js              ← all widget logic (single IIFE)
tests/
  properties.test.js  ← property-based tests (fast-check)
  unit.test.js        ← unit/example tests (Jest)
package.json          ← dev dependencies only (fast-check, Jest)
```

## JavaScript Organization (`js/app.js`)

The entire JS codebase is one IIFE. Internal sections are separated by comments in this order:

```
// --- Storage Helpers ---
// --- Greeting Widget ---
// --- Focus Timer ---
// --- Task Manager ---
// --- Quick Links ---
// --- Bootstrap ---
```

At the bottom, pure functions are exported via a Node guard for test access:
```js
if (typeof module !== 'undefined') { module.exports = { formatTime, formatDate, ... }; }
```

## Widget DOM Targets

| Widget          | Root element      |
|-----------------|-------------------|
| Greeting Widget | `#greeting-widget` |
| Focus Timer     | `#focus-timer`    |
| Task Manager    | `#task-manager`   |
| Quick Links     | `#quick-links`    |
| Error toast     | `#error-toast`    |

## localStorage Keys

| Key           | Widget       | Value type                              |
|---------------|--------------|-----------------------------------------|
| `"tasks"`     | Task Manager | JSON array of `{id, label, completed}`  |
| `"quickLinks"`| Quick Links  | JSON array of `{id, label, url}`        |

## CSS Conventions
- All colours, spacing, and font sizes defined as CSS custom properties (`:root { --... }`)
- Layout uses CSS Grid on `.dashboard`; breakpoints at 768px and 1280px
- `#greeting-widget` always spans full width (`grid-column: 1 / -1`)
- Tap-target rule (`min-width/height: 44px`) applied inside `@media (max-width: 1023px)`
- Reduced-motion overrides inside `@media (prefers-reduced-motion: reduce)`

## Naming Conventions
- **CSS classes**: kebab-case (`.task-item`, `.link-delete-btn`)
- **JS functions**: camelCase (`addTask`, `renderLinks`, `storageGet`)
- **JS data attributes**: `data-id="{uuid}"` on each task/link element
- **Test tags**: every PBT assertion includes a comment `// Feature: todo-list-life-dashboard, Property N: ...`
