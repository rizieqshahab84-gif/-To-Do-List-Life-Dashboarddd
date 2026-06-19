# Implementation Plan: To-Do List Life Dashboard

## Overview

Build a fully client-side single-page personal productivity dashboard using plain HTML5, CSS3, and Vanilla JavaScript (ES2020+). No build step, framework, or backend is required. The entry point is `index.html`; all styles live in `css/styles.css`; all logic lives in `js/app.js` (single IIFE). Four independent widgets — Greeting, Focus Timer, Task Manager, Quick Links — share the page and communicate only with `localStorage`.

---

## Tasks

- [x] 1. Scaffold project files and HTML shell
  - [x] 1.1 Create `index.html` with semantic structure
    - Create `index.html` at the project root with `<!DOCTYPE html>`, `<head>` (charset, viewport, title, link to `css/styles.css`), and `<body>` containing the `.dashboard` grid container
    - Add widget placeholder sections: `#greeting-widget`, `#focus-timer`, `#task-manager`, `#quick-links`
    - Add `#error-toast` element (hidden, `role="alert"`, `aria-live="assertive"`)
    - Include `<script src="js/app.js" defer></script>` at end of `<body>`
    - _Requirements: 12.5, 13.1_

  - [x] 1.2 Create `css/styles.css` skeleton
    - Create `css/styles.css` with CSS custom properties for colours, spacing, and typography
    - Set base `font-size: 14px` on `body` and `font-size: 18px` on headings
    - Add base reset (box-sizing, margin, padding)
    - _Requirements: 12.3, 12.5_

  - [x] 1.3 Create `js/app.js` IIFE skeleton
    - Create `js/app.js` with a single top-level IIFE wrapping all code
    - Add clearly labelled comment sections: `// --- Storage Helpers ---`, `// --- Greeting Widget ---`, `// --- Focus Timer ---`, `// --- Task Manager ---`, `// --- Quick Links ---`, `// --- Bootstrap ---`
    - Add `DOMContentLoaded` listener at the bottom of the IIFE that will call each `init*` function
    - _Requirements: 12.5, 13.1_


- [x] 2. Implement Storage Helpers
  - [x] 2.1 Implement `storageGet` and `storageSet`
    - Write `storageGet(key, defaultValue)` that wraps `localStorage.getItem` in try/catch, JSON-parses the result, returns `defaultValue` when the key is absent, the value is not a valid JSON array, or `localStorage` is unavailable
    - Write `storageSet(key, value)` that wraps `localStorage.setItem(key, JSON.stringify(value))` in try/catch, returns `true` on success and `false` on any failure
    - Write `generateId()` using `crypto.randomUUID()` with a `Date.now()+Math.random` fallback for older browsers
    - _Requirements: 7.2, 7.3, 7.4, 7.5, 11.2, 11.4, 11.5_

  - [x] 2.2 Implement `showErrorToast`
    - Write `showErrorToast(message)` that creates (on first call) or reuses a single `#error-toast` `<div>` appended to `<body>`, sets its text, makes it visible, and hides it after 4 seconds via `setTimeout`
    - Ensure the element has `role="alert"` and `aria-live="assertive"` so screen readers announce it
    - _Requirements: 3.6, 5.5, 6.4, 8.5, 9.3, 10.4_



- [x] 3. Implement Greeting Widget
  - [x] 3.1 Implement pure formatting functions
    - Write `formatTime(date)` returning `"HH:MM"` (zero-padded 24-hour hours and minutes)
    - Write `formatDate(date)` returning `"DayOfWeek, Month DD, YYYY"` using the `DAYS` and `MONTHS` lookup arrays defined in the design
    - Write `getGreeting(hour)` returning `"Good Morning"` / `"Good Afternoon"` / `"Good Evening"` / `"Good Night"` per the hour-range table in the design
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6_


  - [x] 3.3 Implement `initGreeting` and `tickGreeting`
    - Write `initGreeting()` that reads `new Date()`, populates `#greeting-time`, `#greeting-date`, and `#greeting-text` immediately using the pure functions, then calls `setInterval(tickGreeting, 60000)`
    - Write `tickGreeting()` that re-reads `new Date()` and updates the same three DOM elements
    - Wire `initGreeting()` into the `DOMContentLoaded` bootstrap call
    - _Requirements: 1.1, 1.2, 1.7_


- [x] 4. Implement Focus Timer
  - [x] 4.1 Implement `formatTimer` and timer state object
    - Write `formatTimer(totalSecs)` returning `"MM:SS"` (zero-padded) for any integer in [0, 1500]
    - Declare the `timerState` object `{status: 'IDLE', remaining: 1500, intervalId: null}`
    - _Requirements: 2.1, 2.3_


  - [x] 4.3 Implement `startTimer`, `stopTimer`, `resetTimer`, and `tickTimer`
    - Write `startTimer()` — guard: no-op if `status === 'RUNNING'`; set `status = 'RUNNING'`; call `setInterval(tickTimer, 1000)` and store handle; call `syncTimerControls()`
    - Write `stopTimer()` — guard: no-op if `status !== 'RUNNING'`; `clearInterval`; set `status = 'PAUSED'`; call `syncTimerControls()`
    - Write `resetTimer()` — `clearInterval`; reset `remaining = 1500`, `status = 'IDLE'`; update display; clear "Time's up!" label; call `syncTimerControls()`
    - Write `tickTimer()` — decrement `remaining`; update display; when `remaining <= 0` clear interval, set `status = 'DONE'`, show "Time's up!", call `syncTimerControls()`
    - _Requirements: 2.2, 2.4, 2.5, 2.6, 2.9_

  - [x] 4.4 Implement `syncTimerControls` and wire HTML
    - Write `syncTimerControls()` that enables/disables Start, Stop, Reset buttons per the control-state table in the design
    - Add the timer markup to `#focus-timer` in `index.html`: display `<span>`, "Time's up!" `<span role="status" aria-live="polite">`, and three `<button>` elements (Start, Stop, Reset) with appropriate `aria-label` values
    - Bind click handlers; wire `initFocusTimer()` into bootstrap
    - _Requirements: 2.7, 2.8, 2.9_



- [ ] 5. Checkpoint — storage helpers and greeting verified
  - Ensure all passing property tests (Properties 1, 2, 3, 4, 10, 15) are green. Ask the user if questions arise before continuing.

- [x] 6. Implement Task Manager — data layer and CRUD logic
  - [x] 6.1 Implement `loadTasks` and `saveTasks`
    - Write `loadTasks()` using `storageGet("tasks", [])` and validating that every item has `{id, label, completed}` shape; discard malformed entries
    - Write `saveTasks()` using `storageSet("tasks", tasks)`; on failure call `showErrorToast` with a descriptive message
    - Initialise the in-memory `tasks` array from `loadTasks()` inside `initTaskManager()`
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5_

  - [x] 6.2 Implement `addTask`
    - Write `addTask(label)`: trim input; reject empty/whitespace-only (retain focus, no-op); reject trimmed length > 500 (show inline validation message, retain focus); otherwise create `{id: generateId(), label: trimmed, completed: false}`, push to `tasks`, call `saveTasks()`, call `renderTasks()`, clear input, return focus to input field
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6_


  - [x] 6.4 Implement `toggleTask`
    - Write `toggleTask(id)`: find task by id; flip `completed`; call `saveTasks()`; call `renderTasks()`
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5_


  - [x] 6.6 Implement `deleteTask`
    - Write `deleteTask(id)`: filter task from `tasks`; call `saveTasks()`; call `renderTasks()`
    - _Requirements: 6.1, 6.2, 6.3, 6.4_



- [x] 7. Implement Task Manager — edit flow and rendering
  - [x] 7.1 Implement `beginEditTask`, `confirmEditTask`, and `cancelEditTask`
    - Write `beginEditTask(id)`: replace the task's `<span class="task-label">` with a focused `<input>` pre-populated with the current label; hide edit/delete buttons for that task; attach `keydown` listener for Enter (confirm) and Escape (cancel)
    - Write `confirmEditTask(id, newLabel)`: trim value; if empty/whitespace discard and call `cancelEditTask(id)` without writing to storage; otherwise update task label (max 256 chars), call `saveTasks()`, call `renderTasks()`
    - Write `cancelEditTask(id)`: restore original label span; return focus to the task's edit button
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5_

  - [x] 7.2 Implement `renderTasks` and wire HTML
    - Write `renderTasks()` that empties the `<ul id="task-list">` and re-populates it from the in-memory `tasks` array using the DOM structure from the design (checkbox, label span, edit button, delete button)
    - Apply `text-decoration: line-through` and muted colour class to completed task labels
    - Set each checkbox's `aria-label` to `"Mark {label} as complete"` (or "Mark as incomplete" when checked)
    - Add the task-manager markup to `#task-manager` in `index.html`: label, text input, add button, `<ul id="task-list">`
    - Bind all event handlers (add button click, Enter on input, checkbox change, edit button click, delete button click); wire `initTaskManager()` into bootstrap
    - _Requirements: 3.1, 4.1, 5.1, 5.2, 5.3, 6.1_



- [ ] 8. Checkpoint — Task Manager fully functional
  - Ensure Properties 5–9 pass, unit tests for task edit/edge cases pass, and the task list renders correctly in the browser. Ask the user if questions arise before continuing.

- [x] 9. Implement Quick Links — data layer and CRUD logic
  - [x] 9.1 Implement `loadLinks`, `saveLinks`, and `normalizeUrl`
    - Write `loadLinks()` using `storageGet("quickLinks", [])` with shape validation
    - Write `saveLinks()` using `storageSet("quickLinks", links)`; on failure call `showErrorToast`
    - Write `normalizeUrl(url)`: if `url` already starts with `http://` or `https://` (case-insensitive) return as-is; otherwise prepend `"https://"`
    - _Requirements: 9.2, 11.1, 11.2, 11.3, 11.4, 11.5_

  - [x] 9.3 Implement `addLink`
    - Write `addLink(label, url)`: validate label non-empty (≤50 chars) and URL starts with `http://` or `https://` (≤2048 chars); on failure show inline validation messages identifying the invalid fields; on success create `{id: generateId(), label, url}`, push to `links`, call `saveLinks()`, call `renderLinks()`
    - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5_


  - [x] 9.5 Implement `openLink` and `deleteLink`
    - Write `openLink(url)`: guard — if `url` is blank/empty show toast and return; otherwise call `window.open(normalizeUrl(url), '_blank')`
    - Write `deleteLink(id)`: filter from `links`; call `saveLinks()`; call `renderLinks()`
    - _Requirements: 9.1, 9.3, 10.1, 10.2, 10.3, 10.4_


  - [x] 9.7 Implement `renderLinks` and wire HTML
    - Write `renderLinks()` that empties `<div id="link-list">` and re-populates it using the DOM structure from the design (`.link-item` > `.link-btn` + `.link-delete-btn`) with appropriate `aria-label` attributes
    - Add quick-links markup to `#quick-links` in `index.html`: label input, URL input, add button, link list container
    - Bind all event handlers (add button, link button click via `openLink`, delete button); wire `initQuickLinks()` into bootstrap
    - _Requirements: 8.1, 9.1, 10.1_



- [ ] 10. Checkpoint — Quick Links fully functional
  - Ensure Properties 11–15 pass, unit tests for Quick Links edge cases pass, and link buttons open URLs in a new tab. Ask the user if questions arise before continuing.

- [x] 11. Implement responsive CSS layout
  - [x] 11.1 Add mobile-first base layout and breakpoints
    - In `css/styles.css`, style `.dashboard` as a single-column CSS Grid (`grid-template-columns: 1fr`) at base (< 768px)
    - Add `@media (min-width: 768px)` rule for two-column grid (`repeat(2, 1fr)`)
    - Add `@media (min-width: 1280px)` rule for three-column grid (`repeat(3, 1fr)`)
    - Ensure `#greeting-widget` uses `grid-column: 1 / -1` at all breakpoints
    - Verify no horizontal scrollbar appears at 375px, 768px, or 1280px viewport widths
    - _Requirements: 12.1_

  - [x] 11.2 Add tap-target sizing and touch-friendly styles
    - Add a `@media (max-width: 1023px)` rule applying `min-width: 44px; min-height: 44px` to all `button` and `input[type="checkbox"]` elements
    - Ensure interactive controls remain properly aligned and labelled after sizing
    - _Requirements: 12.4_

- [x] 12. Apply accessibility enhancements
  - [x] 12.1 Audit and fix ARIA and semantic HTML
    - Verify all icon-only buttons (`✎`, `✕`) have descriptive `aria-label` attributes matching the patterns in the design
    - Ensure the timer "Time's up!" span has `role="status"` and `aria-live="polite"`
    - Ensure the error toast has `role="alert"` and `aria-live="assertive"`
    - Ensure all `<input type="checkbox">` elements are associated with visible or `aria-label`-provided labels
    - _Requirements: 12.2_ (accessibility aspect)

  - [x] 12.2 Implement focus management
    - After `addTask`: return focus to the task text input
    - After `cancelEditTask` (Escape): return focus to the corresponding edit button
    - After failed validation (empty label, label > 500, invalid link): retain focus on the offending input field
    - After `addLink`: return focus to the label input
    - _Requirements: 3.3, 3.4, 4.5_

  - [x] 12.3 Add `prefers-reduced-motion` support
    - Add `@media (prefers-reduced-motion: reduce)` block in `css/styles.css` that sets all CSS `transition` and `animation` properties to `none`
    - _Requirements: 12.2_

  - [x] 12.4 Verify WCAG 2.1 AA colour contrast
    - Review all text/background colour pairs defined in CSS custom properties
    - Ensure normal text (< 18px / < 14px bold) achieves ≥ 4.5:1 contrast ratio
    - Ensure large text (≥ 18px or ≥ 14px bold) achieves ≥ 3:1 contrast ratio
    - Ensure completed/muted task text still meets 4.5:1 against its background
    - Adjust colour values in `css/styles.css` as needed to meet targets
    - _Requirements: 12.2_


- [-] 13. Set up testing infrastructure and run all tests
  - [-] 13.1 Install fast-check and configure test runner
    - Create `package.json` (if not already present) and add `fast-check` as a dev dependency
    - Add a test script entry (e.g., `"test": "node --experimental-vm-modules node_modules/.bin/jest"` or equivalent) that runs all `*.test.js` files without watch mode
    - Create `tests/` directory and an `app.test.js` (or split by module) that imports the pure functions exported from `js/app.js` (or a helper module)
    - _Requirements: 13.1_

  - [ ] 13.2 Extract and export pure functions for testing
    - At the bottom of `js/app.js`, inside a guard (`if (typeof module !== 'undefined') { module.exports = {...} }`) export `formatTime`, `formatDate`, `getGreeting`, `formatTimer`, `normalizeUrl`, `storageGet`, `storageSet`, and the task/link mutation helpers for test access
    - Ensure the export guard does not affect browser execution
    - _Requirements: 13.1_


- [ ] 14. Final checkpoint — all tests pass and dashboard is wired end-to-end
  - Ensure all property-based tests (15 properties) and all unit tests pass with zero failures
  - Verify `DOMContentLoaded` bootstrap calls `initGreeting`, `initFocusTimer`, `initTaskManager`, and `initQuickLinks` in that order
  - Verify no external network requests are made (all assets are local)
  - Ask the user if questions arise before marking complete.


---

## Notes

- Tasks marked with `*` are optional and can be skipped for a faster MVP
- Each task references specific requirements for traceability
- Checkpoints (tasks 5, 8, 10, 14) ensure incremental validation before moving to the next phase
- Property-based tests use **fast-check** with a minimum of 100 runs per property
- Unit tests cover state machine transitions, boundary values, and error-path guards
- Pure functions (`formatTime`, `formatDate`, `getGreeting`, `formatTimer`, `normalizeUrl`) must be exported from `js/app.js` via a `module.exports` guard so they are importable by the test runner without affecting browser execution
- All 15 correctness properties defined in the design document map 1-to-1 to PBT sub-tasks tagged with `// Feature: todo-list-life-dashboard, Property N: ...`
- No CDN or third-party resources — every asset is served from the same origin or inlined

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "1.2", "1.3"] },
    { "id": 1, "tasks": ["2.1", "2.2"] },
    { "id": 2, "tasks": ["2.3", "3.1"] },
    { "id": 3, "tasks": ["3.2", "3.3"] },
    { "id": 4, "tasks": ["4.1"] },
    { "id": 5, "tasks": ["4.2", "4.3"] },
    { "id": 6, "tasks": ["4.4", "4.5"] },
    { "id": 7, "tasks": ["6.1"] },
    { "id": 8, "tasks": ["6.2"] },
    { "id": 9, "tasks": ["6.3", "6.4"] },
    { "id": 10, "tasks": ["6.5", "6.6"] },
    { "id": 11, "tasks": ["6.7", "7.1"] },
    { "id": 12, "tasks": ["7.2"] },
    { "id": 13, "tasks": ["7.3"] },
    { "id": 14, "tasks": ["9.1"] },
    { "id": 15, "tasks": ["9.2", "9.3"] },
    { "id": 16, "tasks": ["9.4", "9.5"] },
    { "id": 17, "tasks": ["9.6", "9.7"] },
    { "id": 18, "tasks": ["9.8"] },
    { "id": 19, "tasks": ["11.1", "11.2"] },
    { "id": 20, "tasks": ["12.1", "12.2", "12.3", "12.4"] },
    { "id": 21, "tasks": ["13.1"] },
    { "id": 22, "tasks": ["13.2"] },
    { "id": 23, "tasks": ["13.3", "13.4"] }
  ]
}
```
