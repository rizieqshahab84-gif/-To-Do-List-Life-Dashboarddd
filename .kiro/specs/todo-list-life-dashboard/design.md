# Design Document — To-Do List Life Dashboard

## Overview

The To-Do List Life Dashboard is a fully client-side personal productivity page built with plain HTML5, CSS3, and Vanilla JavaScript (ES2020+). It requires no build step, no framework, and no backend server. The single entry point is `index.html`; all styles live in `css/styles.css`; all logic lives in `js/app.js`.

Four independent widgets share the same page:

| Widget | Purpose | Persistence key |
|--------|---------|-----------------|
| Greeting Widget | Live clock, date, and time-of-day greeting | — (no persistence) |
| Focus Timer | 25-minute Pomodoro countdown | — (no persistence) |
| Task Manager | CRUD to-do list | `"tasks"` |
| Quick Links | URL shortcut launcher | `"quickLinks"` |

All persistent state is stored via the browser `localStorage` API. No external network requests are made at runtime; every asset (CSS, JS, icons) is served from the same origin or inlined.

---

## Architecture

### High-Level Structure

```
index.html          ← shell, semantic HTML, widget markup stubs
css/styles.css      ← all layout, theming, responsive rules
js/app.js           ← all widget logic, event wiring, localStorage helpers
```

The JavaScript module is written as a single IIFE (Immediately Invoked Function Expression) to keep all identifiers out of the global scope. Inside the IIFE, logic is organised into clearly named sections:

```
app.js (IIFE)
  ├─ Storage helpers       (read / write / safe wrappers)
  ├─ Greeting Widget       (formatTime, formatDate, getGreeting, init)
  ├─ Focus Timer           (state machine, tick, formatTimer, controls)
  ├─ Task Manager          (addTask, editTask, toggleTask, deleteTask, render)
  ├─ Quick Links           (addLink, deleteLink, openLink, render)
  └─ Bootstrap             (DOMContentLoaded, wire all widgets)
```

### Component Communication

There is no shared state between widgets. Each widget owns its own data and DOM subtree. Cross-widget coupling is zero — removing any widget does not break the others.

```mermaid
graph TD
    HTML[index.html] --> CSS[css/styles.css]
    HTML --> JS[js/app.js]
    JS --> GW[Greeting Widget]
    JS --> FT[Focus Timer]
    JS --> TM[Task Manager]
    JS --> QL[Quick Links]
    TM -->|read/write JSON| LS1[(localStorage: 'tasks')]
    QL -->|read/write JSON| LS2[(localStorage: 'quickLinks')]
    GW -->|reads| SysClock[System Clock]
    FT -->|setInterval| SysClock
```

### Execution Flow on Page Load

```mermaid
sequenceDiagram
    participant B as Browser
    participant H as index.html
    participant J as js/app.js
    participant LS as localStorage

    B->>H: Parse HTML
    H->>J: DOMContentLoaded fires
    J->>J: initGreeting()  — render time/date/greeting immediately
    J->>J: setInterval(tickGreeting, 60000)
    J->>LS: read 'tasks'
    LS-->>J: JSON string (or null)
    J->>J: initTaskManager(tasks)
    J->>LS: read 'quickLinks'
    LS-->>J: JSON string (or null)
    J->>J: initQuickLinks(links)
    J->>J: initFocusTimer()
```

---

## Components and Interfaces

### 1. Storage Helpers

These helpers centralise all `localStorage` access so that every widget gets safe read/write semantics without duplicating try/catch blocks.

```javascript
/**
 * Reads and JSON-parses a localStorage key.
 * Returns `defaultValue` if the key is absent, unparseable, or localStorage is unavailable.
 */
function storageGet(key, defaultValue = null) { ... }

/**
 * JSON-serialises `value` and writes it to localStorage.
 * Returns true on success, false on failure (quota exceeded, private browsing, etc.).
 */
function storageSet(key, value) { ... }

/**
 * Displays a non-blocking error toast to the user.
 */
function showErrorToast(message) { ... }
```

**Error path**: when `storageSet` returns `false`, the calling widget shows a toast via `showErrorToast` and continues with the in-memory state.

---

### 2. Greeting Widget

**DOM target**: `#greeting-widget`

**Public interface**:

```javascript
function initGreeting()          // called once on DOMContentLoaded
function tickGreeting()          // called by setInterval every 60 s
function formatTime(date)        // pure — returns "HH:MM"
function formatDate(date)        // pure — returns "DayOfWeek, Month DD, YYYY"
function getGreeting(hour)       // pure — returns greeting string for 0–23
```

**Rendering**:
- `#greeting-time` — updated by `formatTime`
- `#greeting-date` — updated by `formatDate`
- `#greeting-text` — updated by `getGreeting`

---

### 3. Focus Timer

**DOM target**: `#focus-timer`

**State machine** (four states):

```
IDLE ──start──► RUNNING ──stop──► PAUSED ──start──► RUNNING
                    │                                    │
                   tick                              (resume)
                    │
               seconds = 0
                    │
                  DONE
```

**Public interface**:

```javascript
function initFocusTimer()         // called once on DOMContentLoaded
function startTimer()             // IDLE/PAUSED → RUNNING
function stopTimer()              // RUNNING → PAUSED
function resetTimer()             // any → IDLE (25:00)
function tickTimer()              // called by setInterval every 1 s
function formatTimer(totalSecs)   // pure — returns "MM:SS"
```

**Control state by timer state**:

| Timer state | Start btn | Stop btn | Reset btn |
|-------------|-----------|----------|-----------|
| IDLE        | enabled   | disabled | disabled  |
| RUNNING     | disabled  | enabled  | enabled   |
| PAUSED      | enabled   | disabled | enabled   |
| DONE        | enabled   | disabled | enabled   |

---

### 4. Task Manager

**DOM target**: `#task-manager`

**Public interface**:

```javascript
function initTaskManager()                  // load + render on startup
function addTask(label)                     // validate, create, persist, render
function beginEditTask(id)                  // swap label for input field
function confirmEditTask(id, newLabel)      // validate, update, persist, render
function cancelEditTask(id)                 // restore original label
function toggleTask(id)                     // flip completed, persist, render
function deleteTask(id)                     // remove, persist, render
function renderTasks()                      // full re-render from in-memory array
function saveTasks()                        // write tasks array to localStorage
function loadTasks()                        // read + parse from localStorage
```

**Task item DOM structure** (per task):

```html
<li class="task-item" data-id="{id}">
  <input type="checkbox" class="task-checkbox" aria-label="Mark {label} as complete">
  <span class="task-label">{label}</span>
  <button class="task-edit-btn" aria-label="Edit task">✎</button>
  <button class="task-delete-btn" aria-label="Delete task">✕</button>
</li>
```

---

### 5. Quick Links

**DOM target**: `#quick-links`

**Public interface**:

```javascript
function initQuickLinks()                   // load + render on startup
function addLink(label, url)               // validate, create, persist, render
function deleteLink(id)                    // remove, persist, render
function openLink(url)                     // normalise URL and window.open
function normalizeUrl(url)                 // prefix https:// if needed
function renderLinks()                     // full re-render from in-memory array
function saveLinks()                       // write links array to localStorage
function loadLinks()                       // read + parse from localStorage
```

**Link button DOM structure** (per link):

```html
<div class="link-item" data-id="{id}">
  <button class="link-btn" aria-label="Open {label}">
    {label}
  </button>
  <button class="link-delete-btn" aria-label="Delete {label} shortcut">✕</button>
</div>
```

---

## Data Models

### Task Object

```javascript
/**
 * @typedef {Object} Task
 * @property {string} id          - UUID-like identifier (crypto.randomUUID or Date.now fallback)
 * @property {string} label       - Trimmed task description (1–500 chars for add, 1–256 for edit)
 * @property {boolean} completed  - false = incomplete, true = complete
 */
```

**Example stored value** (`localStorage["tasks"]`):
```json
[
  { "id": "a1b2c3", "label": "Write the design doc", "completed": true },
  { "id": "d4e5f6", "label": "Review pull requests", "completed": false }
]
```

### Link Object

```javascript
/**
 * @typedef {Object} Link
 * @property {string} id     - UUID-like identifier
 * @property {string} label  - Display label (1–50 chars)
 * @property {string} url    - Full URL, must start with http:// or https://
 */
```

**Example stored value** (`localStorage["quickLinks"]`):
```json
[
  { "id": "x1y2z3", "label": "GitHub", "url": "https://github.com" },
  { "id": "p9q8r7", "label": "Gmail",  "url": "https://mail.google.com" }
]
```

### Timer State (in-memory only, never persisted)

```javascript
/**
 * @typedef {Object} TimerState
 * @property {'IDLE'|'RUNNING'|'PAUSED'|'DONE'} status
 * @property {number} remaining   - Seconds remaining (0–1500)
 * @property {number|null} intervalId - setInterval handle, or null when not running
 */
```

---

## Key Algorithms

### Greeting — `formatTime(date)`

```javascript
function formatTime(date) {
    const h = String(date.getHours()).padStart(2, '0');
    const m = String(date.getMinutes()).padStart(2, '0');
    return `${h}:${m}`;
}
```

### Greeting — `formatDate(date)`

```javascript
const DAYS   = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const MONTHS = ['January','February','March','April','May','June',
                'July','August','September','October','November','December'];

function formatDate(date) {
    const day   = DAYS[date.getDay()];
    const month = MONTHS[date.getMonth()];
    const dd    = String(date.getDate()).padStart(2, '0');
    const yyyy  = date.getFullYear();
    return `${day}, ${month} ${dd}, ${yyyy}`;
}
```

### Greeting — `getGreeting(hour)`

The 24-hour day is partitioned into four non-overlapping, exhaustive ranges:

| Hours (inclusive) | Greeting |
|-------------------|----------|
| 05 – 11 | Good Morning |
| 12 – 17 | Good Afternoon |
| 18 – 20 | Good Evening |
| 21 – 23, 00 – 04 | Good Night |

```javascript
function getGreeting(hour) {
    if (hour >= 5  && hour <= 11) return 'Good Morning';
    if (hour >= 12 && hour <= 17) return 'Good Afternoon';
    if (hour >= 18 && hour <= 20) return 'Good Evening';
    return 'Good Night'; // 21–23 and 00–04
}
```

### Focus Timer — `formatTimer(totalSecs)`

```javascript
function formatTimer(totalSecs) {
    const m = String(Math.floor(totalSecs / 60)).padStart(2, '0');
    const s = String(totalSecs % 60).padStart(2, '0');
    return `${m}:${s}`;
}
```

### Focus Timer — tick logic

```javascript
function tickTimer() {
    state.remaining -= 1;
    updateTimerDisplay(state.remaining);
    if (state.remaining <= 0) {
        clearInterval(state.intervalId);
        state.intervalId = null;
        state.status = 'DONE';
        showTimesUp();
        syncTimerControls();
    }
}
```

### LocalStorage helpers

```javascript
function storageGet(key, defaultValue = null) {
    try {
        const raw = localStorage.getItem(key);
        if (raw === null) return defaultValue;
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : defaultValue;
    } catch {
        return defaultValue;
    }
}

function storageSet(key, value) {
    try {
        localStorage.setItem(key, JSON.stringify(value));
        return true;
    } catch {
        return false;
    }
}
```

### Task / Link ID generation

```javascript
function generateId() {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) {
        return crypto.randomUUID();
    }
    // Fallback for older browsers
    return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}
```

### URL normalisation — `normalizeUrl(url)`

```javascript
function normalizeUrl(url) {
    if (/^https?:\/\//i.test(url)) return url;
    return `https://${url}`;
}
```

---

## Responsive Layout

CSS Grid is used for the outer dashboard container. Three breakpoint tiers are defined via `@media` queries in `css/styles.css`:

```css
/* Mobile-first base: single column */
.dashboard {
    display: grid;
    grid-template-columns: 1fr;
    gap: 1rem;
    padding: 1rem;
}

/* Two-column: 768px – 1279px */
@media (min-width: 768px) {
    .dashboard {
        grid-template-columns: repeat(2, 1fr);
    }
}

/* Multi-column: 1280px+ */
@media (min-width: 1280px) {
    .dashboard {
        grid-template-columns: repeat(3, 1fr);
    }
}
```

The `Greeting Widget` spans the full width at all breakpoints (using `grid-column: 1 / -1`) to serve as a page header. The remaining three widgets fill the grid cells naturally.

---

## Accessibility Considerations

1. **Semantic HTML**: All interactive controls use native `<button>` and `<input>` elements, not `<div>`/`<span>` with click handlers. Checkboxes use `<input type="checkbox">` with associated `<label>`.

2. **ARIA labels**: Icon-only buttons (`✎`, `✕`) carry descriptive `aria-label` attributes (e.g., `aria-label="Edit task"`). The timer status area uses `role="status"` and `aria-live="polite"` so screen readers announce "Time's up!" without requiring focus.

3. **Focus management**:
   - After adding a task or link, focus returns to the corresponding input field.
   - After cancelling an edit (`Escape`), focus returns to the edit button of that task.
   - The add-task input retains focus when validation fails.

4. **Contrast**: All text/background colour combinations are chosen to meet WCAG 2.1 AA:
   - Body text (≥14px): ≥4.5:1 ratio
   - Heading text (≥18px): ≥3:1 ratio
   - Muted (completed) task text still meets 4.5:1 against its background.

5. **Tap targets**: On viewports below 1024px all buttons and checkboxes use `min-width: 44px; min-height: 44px` via CSS to satisfy the 44×44 CSS pixel minimum.

6. **Keyboard navigation**: All interactive elements are reachable via `Tab`/`Shift+Tab`. The timer reacts to `Space`/`Enter` on focused buttons. Edit fields commit on `Enter` and cancel on `Escape`.

7. **No motion**: No CSS animations depend on preference; if `prefers-reduced-motion: reduce` is set, transitions are removed.

---

## Error Handling

| Scenario | Detection | Response |
|----------|-----------|----------|
| `localStorage` unavailable | `storageGet`/`storageSet` catch block | Session-only mode; toast on first write failure |
| `localStorage` quota exceeded | `storageSet` returns `false` | Toast notification; retain in-memory state |
| Corrupt JSON in `localStorage` | `JSON.parse` throws | Treat as empty array; discard and overwrite on next save |
| Task label empty or whitespace-only | `label.trim() === ''` | Reject silently; retain focus on input |
| Task label > 500 chars | `label.trim().length > 500` | Reject with inline validation message |
| Link URL missing http/https | regex test fails | Reject with inline validation message |
| Link URL empty | `url.trim() === ''` | Reject with inline validation message |
| Timer double-start | guard: `state.status === 'RUNNING'` | No-op |
| Timer stop while idle | guard: `state.status !== 'RUNNING'` | No-op |
| Link button clicked with blank URL | guard in `openLink` | Toast; do not call `window.open` |

**Toast implementation**: A single `#error-toast` element is appended to `<body>` on first use, positioned fixed bottom-right, with `role="alert"` and `aria-live="assertive"`. It auto-hides after 4 seconds via `setTimeout`.

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Time formatting is always valid HH:MM

*For any* `Date` object, `formatTime(date)` shall return a string matching the pattern `HH:MM` where HH ∈ [00, 23] and MM ∈ [00, 59].

**Validates: Requirements 1.1**

---

### Property 2: Date formatting is always well-formed

*For any* `Date` object, `formatDate(date)` shall return a string of the form `"DayName, MonthName DD, YYYY"` where DayName is a valid English day name, MonthName is a valid English month name, DD is zero-padded, and YYYY is a four-digit year.

**Validates: Requirements 1.2**

---

### Property 3: Greeting function covers all hours exhaustively

*For any* integer hour in [0, 23], `getGreeting(hour)` shall return exactly one of `"Good Morning"`, `"Good Afternoon"`, `"Good Evening"`, or `"Good Night"`, with the correct greeting for the given hour range (morning: 5–11, afternoon: 12–17, evening: 18–20, night: 0–4 and 21–23).

**Validates: Requirements 1.3, 1.4, 1.5, 1.6**

---

### Property 4: Timer display is always valid MM:SS

*For any* integer `totalSecs` in [0, 1500], `formatTimer(totalSecs)` shall return a string matching `MM:SS` where MM ∈ [00, 25] and SS ∈ [00, 59].

**Validates: Requirements 2.3**

---

### Property 5: Adding any valid task persists it

*For any* non-empty, non-whitespace-only string of at most 500 characters, calling `addTask(label)` shall (a) add a task with the trimmed label and `completed = false` to the in-memory list, and (b) cause `storageGet("tasks")` to contain a task with that exact trimmed label.

**Validates: Requirements 3.2, 3.5, 7.3**

---

### Property 6: Whitespace-only labels are always rejected

*For any* string composed entirely of whitespace characters (spaces, tabs, newlines), calling `addTask(label)` shall leave the task list unchanged and shall not write a new entry to `localStorage["tasks"]`.

**Validates: Requirements 3.3**

---

### Property 7: Task checkbox state always reflects completion

*For any* array of tasks with mixed completion states, after `renderTasks()`, each rendered checkbox's `checked` attribute shall equal the corresponding task's `completed` property.

**Validates: Requirements 5.1**

---

### Property 8: Completion toggle is its own inverse

*For any* task, calling `toggleTask(id)` twice in succession shall leave `task.completed` equal to its original value.

**Validates: Requirements 5.2, 5.3**

---

### Property 9: Delete removes exactly the targeted task

*For any* task list and any task id present in that list, calling `deleteTask(id)` shall result in a task list that does not contain a task with that id, and all other tasks shall remain unchanged.

**Validates: Requirements 6.2, 6.3**

---

### Property 10: Task persistence round-trip

*For any* valid array of task objects, `saveTasks(tasks)` followed by `loadTasks()` shall return an array that is structurally equivalent to the original (same ids, labels, and completion states in the same order).

**Validates: Requirements 7.1, 7.3**

---

### Property 11: Link add validation — valid inputs always accepted

*For any* non-empty label of at most 50 characters and any URL starting with `"http://"` or `"https://"` of at most 2048 characters, calling `addLink(label, url)` shall add the link to the in-memory list and persist it.

**Validates: Requirements 8.2, 8.4**

---

### Property 12: Link add validation — invalid inputs always rejected

*For any* input where the label is empty, or the URL is empty, or the URL does not start with `"http://"` or `"https://"`, calling `addLink(label, url)` shall leave the link list unchanged and display a validation message.

**Validates: Requirements 8.3**

---

### Property 13: URL normalisation always produces an http/https URL

*For any* string `url`, `normalizeUrl(url)` shall return a string that starts with `"https://"` or `"http://"`.

**Validates: Requirements 9.2**

---

### Property 14: Link delete removes exactly the targeted link

*For any* link list and any link id present in that list, calling `deleteLink(id)` shall result in a link list that does not contain a link with that id, and all other links shall remain unchanged.

**Validates: Requirements 10.2, 10.3**

---

### Property 15: Link persistence round-trip

*For any* valid array of link objects, `saveLinks(links)` followed by `loadLinks()` shall return an array that is structurally equivalent to the original (same ids, labels, and URLs in the same order).

**Validates: Requirements 11.1, 11.3**

---

## Testing Strategy

### Dual Approach

Both **unit/example tests** and **property-based tests** are used. They are complementary: unit tests nail specific scenarios and error paths; property tests verify universal invariants across large randomised input spaces.

### Property-Based Testing

The feature has rich pure-function logic (formatters, validators, state transitions, serialisation helpers) that benefits strongly from PBT. The chosen library is **[fast-check](https://github.com/dubzzz/fast-check)** (JavaScript), which runs each property a minimum of 100 times with varied generated inputs.

Each property-based test is tagged with a comment in the format:
```
// Feature: todo-list-life-dashboard, Property N: <property text>
```

**Properties to implement as PBT (fast-check)**:

| Property | `fc` Arbitraries | Min runs |
|----------|-----------------|----------|
| 1 — Time formatting | `fc.date()` | 100 |
| 2 — Date formatting | `fc.date()` | 100 |
| 3 — Greeting coverage | `fc.integer({min:0, max:23})` | 100 |
| 4 — Timer display | `fc.integer({min:0, max:1500})` | 100 |
| 5 — Task add persists | `fc.string({minLength:1}).filter(s=>s.trim()!=='').map(s=>s.slice(0,500))` | 100 |
| 6 — Whitespace rejected | `fc.stringOf(fc.constantFrom(' ','\t','\n'), {minLength:1})` | 100 |
| 7 — Checkbox state | `fc.array(fc.record({id:fc.uuid(), label:fc.string({minLength:1}), completed:fc.boolean()}))` | 100 |
| 8 — Toggle inverse | `fc.record({id:fc.uuid(), label:fc.string({minLength:1}), completed:fc.boolean()})` | 100 |
| 9 — Delete by id | `fc.array(...)` with id selection | 100 |
| 10 — Task round-trip | `fc.array(taskArb)` | 100 |
| 11 — Valid link add | `fc.record({label:..., url:fc.webUrl()})` | 100 |
| 12 — Invalid link rejected | generated invalid inputs | 100 |
| 13 — URL normalisation | `fc.string()` | 100 |
| 14 — Link delete by id | `fc.array(linkArb)` with id selection | 100 |
| 15 — Link round-trip | `fc.array(linkArb)` | 100 |

### Unit / Example Tests

Unit tests (Jest or plain test runner) cover:

- **Timer state machine**: each state transition (IDLE→RUNNING, RUNNING→PAUSED, PAUSED→RUNNING, RUNNING→DONE, any→IDLE via Reset)
- **Timer boundary**: tick from `remaining = 1` reaches DONE, shows "Time's up!", clears interval
- **Double-start guard**: calling `startTimer()` while RUNNING is a no-op
- **Stop while idle guard**: calling `stopTimer()` while IDLE is a no-op
- **Edit task confirm with empty string**: edit is discarded, original label restored
- **Edit task Escape**: original label restored without localStorage write
- **localStorage unavailable**: mock throws on access; no uncaught exception; session-only mode
- **Corrupt JSON in localStorage**: returns empty array without throwing
- **Link button with blank URL**: `openLink('')` does not call `window.open`
- **Page load with no localStorage data**: both widgets render empty without error
- **Task label exactly 500 chars**: accepted; label exactly 501 chars: rejected
- **Link URL with exactly `http://`**: accepted; URL `ftp://example.com`: rejected

### Smoke / Integration Checks

- Responsive layout: manually verified (or Playwright screenshot) at 375px, 768px, 1280px
- WCAG contrast: checked with browser DevTools / axe-core
- No external requests: verified via DevTools Network tab (all resources local)
- Page load time: verified under 2s on local file:// serve in DevTools Performance panel
