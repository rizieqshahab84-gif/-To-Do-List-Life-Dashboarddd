# Product: To-Do List Life Dashboard

A fully client-side personal productivity dashboard — a single web page with four independent widgets:

- **Greeting Widget** — live clock, current date, and time-of-day greeting (updates every 60 s)
- **Focus Timer** — 25-minute Pomodoro countdown with Start / Stop / Reset controls
- **Task Manager** — CRUD to-do list (add, edit, toggle complete, delete)
- **Quick Links** — shortcut launcher for user-defined URLs

No backend, no build step, no framework. Runs as a standalone HTML file or browser extension. All user data persists in `localStorage` only — nothing is ever sent over the network.

## Target Users
Personal use; anyone wanting a lightweight, offline-first productivity page in their browser.

## Key Constraints
- Zero external dependencies at runtime (no CDN, no third-party scripts)
- Works in Chrome, Firefox, Edge, and Safari (current stable)
- WCAG 2.1 AA accessible
- Responsive: single-column (< 768px), two-column (768–1279px), multi-column (≥ 1280px)
