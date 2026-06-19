# Requirements Document

## Introduction

The To-Do List Life Dashboard is a client-side web application built with HTML, CSS, and Vanilla JavaScript. It provides a single-page personal productivity dashboard containing four core widgets: a time/date greeting panel, a Pomodoro-style focus timer, a task management list, and a quick-links launcher. All persistent data is stored in the browser's Local Storage — no backend server is required. The application must run as a standalone web page or browser extension in modern browsers (Chrome, Firefox, Edge, Safari).

## Glossary

- **Dashboard**: The single HTML page that hosts all widgets.
- **Greeting_Widget**: The UI component that displays the current time, date, and a contextual greeting.
- **Focus_Timer**: The UI component that implements a 25-minute countdown timer.
- **Task_Manager**: The UI component that manages the to-do list.
- **Task**: A single to-do item with a text label and a completion state.
- **Quick_Links**: The UI component that manages and displays user-defined shortcut buttons to external URLs.
- **Link**: A single quick-link entry consisting of a label and a URL.
- **Local_Storage**: The browser's `localStorage` API used for all client-side persistence.
- **User**: The person interacting with the Dashboard in a web browser.

---

## Requirements

### Requirement 1: Display Current Time, Date, and Greeting

**User Story:** As a User, I want to see the current time, date, and a greeting appropriate to the time of day, so that I have an instant overview of when I am working.

#### Acceptance Criteria

1. THE Greeting_Widget SHALL display the current time in HH:MM format (24-hour clock, zero-padded), updated every 60 seconds using `setInterval`.
2. THE Greeting_Widget SHALL display the current date in the format "DayOfWeek, Month DD, YYYY" (e.g., "Friday, June 19, 2026") derived from the local system clock.
3. WHEN the local time is between 05:00 and 11:59, THE Greeting_Widget SHALL display the greeting "Good Morning".
4. WHEN the local time is between 12:00 and 17:59, THE Greeting_Widget SHALL display the greeting "Good Afternoon".
5. WHEN the local time is between 18:00 and 20:59, THE Greeting_Widget SHALL display the greeting "Good Evening".
6. WHEN the local time is between 21:00 and 04:59 (inclusive), THE Greeting_Widget SHALL display the greeting "Good Night".
7. THE Greeting_Widget SHALL update the greeting text immediately on page load, before the first interval tick.

---

### Requirement 2: Focus Timer

**User Story:** As a User, I want a 25-minute countdown timer with Start, Stop, and Reset controls, so that I can manage focused work sessions.

#### Acceptance Criteria

1. THE Focus_Timer SHALL initialise with a countdown value of 25 minutes and 00 seconds (25:00).
2. WHEN the User activates the Start control while the timer is idle or paused, THE Focus_Timer SHALL begin (or resume) counting down in one-second intervals using `setInterval`.
3. WHILE the Focus_Timer is counting down, THE Focus_Timer SHALL update the displayed time every second in MM:SS format.
4. WHEN the User activates the Stop control while the timer is running, THE Focus_Timer SHALL pause the countdown and retain the current remaining time.
5. WHEN the User activates the Reset control, THE Focus_Timer SHALL clear any active interval, stop the countdown, and restore the displayed time to 25:00, returning the timer to the idle state.
6. WHEN the countdown reaches 00:00, THE Focus_Timer SHALL clear the interval, display the label "Time's up!" adjacent to the timer display, and stop decrementing.
7. WHILE the Focus_Timer is counting down, THE Focus_Timer SHALL disable the Start control to prevent duplicate intervals.
8. WHEN the session completes (countdown reaches 00:00), THE Focus_Timer SHALL re-enable the Start control and disable the Stop control.
9. WHEN the User activates the Stop control while the timer is idle or already paused, THE Focus_Timer SHALL take no action. WHEN the User activates the Start control while the timer is already running, THE Focus_Timer SHALL take no action.

---

### Requirement 3: Task Management — Add Tasks

**User Story:** As a User, I want to add new tasks to my to-do list, so that I can track the work I need to complete.

#### Acceptance Criteria

1. THE Task_Manager SHALL provide a text input field and an add control for entering new Tasks.
2. WHEN the User submits a task label (via the add control or Enter key) whose trimmed value is non-empty and does not exceed 500 characters, THE Task_Manager SHALL append a new Task to the list with the trimmed label and a default completion state of incomplete.
3. IF the User submits an empty or whitespace-only task label, THEN THE Task_Manager SHALL not add a Task and SHALL retain focus on the input field.
4. IF the User submits a task label whose trimmed length exceeds 500 characters, THEN THE Task_Manager SHALL not add a Task, SHALL display an inline validation message indicating the limit, and SHALL retain focus on the input field.
5. WHEN a Task is successfully added, THE Task_Manager SHALL persist the updated task list to Local_Storage and clear the text input field.
6. IF a Local_Storage write fails (e.g., quota exceeded), THEN THE Task_Manager SHALL display a non-blocking error notification to the User and retain the Task in the in-memory list for the current session.

---

### Requirement 4: Task Management — Edit Tasks

**User Story:** As a User, I want to edit the text of an existing task, so that I can correct or update task descriptions.

#### Acceptance Criteria

1. THE Task_Manager SHALL provide an edit control for each Task in the task list.
2. WHEN the User activates the edit control for a Task, THE Task_Manager SHALL replace the Task label with an editable text field pre-populated with the current task text and focused for input.
3. WHEN the User confirms the edit with a value that is non-empty and non-whitespace-only after trimming, THE Task_Manager SHALL update the Task label with the trimmed value (maximum 256 characters) and persist the updated task list to Local_Storage.
4. IF the User confirms the edit with an empty or whitespace-only value, THEN THE Task_Manager SHALL discard the edit and restore the original Task label without modifying Local_Storage.
5. WHEN the User cancels the edit by pressing the Escape key or activating a cancel control, THE Task_Manager SHALL discard the edit and restore the original Task label without modifying Local_Storage.

---

### Requirement 5: Task Management — Mark Tasks as Done

**User Story:** As a User, I want to mark tasks as complete or incomplete, so that I can track my progress.

#### Acceptance Criteria

1. THE Task_Manager SHALL display each Task with a checkbox control whose checked state reflects the Task's completion state (unchecked = incomplete, checked = complete).
2. WHEN the User toggles the checkbox of an incomplete Task, THE Task_Manager SHALL mark the Task as complete, apply strikethrough text decoration and a muted color to the Task label.
3. WHEN the User toggles the checkbox of a complete Task, THE Task_Manager SHALL mark the Task as incomplete and remove the strikethrough and muted color from the Task label.
4. WHEN a Task's completion state changes, THE Task_Manager SHALL persist the updated task list to Local_Storage.
5. IF a Local_Storage write fails when saving a completion state change, THEN THE Task_Manager SHALL display a non-blocking error notification to the User and retain the in-memory state change for the current session.

---

### Requirement 6: Task Management — Delete Tasks

**User Story:** As a User, I want to delete tasks from my list, so that I can remove items that are no longer relevant.

#### Acceptance Criteria

1. THE Task_Manager SHALL provide a delete control for each Task in the task list.
2. WHEN the User activates the delete control for a Task, THE Task_Manager SHALL immediately remove that Task from the task list and from the DOM.
3. WHEN a Task is deleted, THE Task_Manager SHALL persist the updated task list to Local_Storage.
4. IF a Local_Storage write fails after deletion, THEN THE Task_Manager SHALL display a non-blocking error notification and retain the deletion in-memory for the current session.

---

### Requirement 7: Task Persistence Across Sessions

**User Story:** As a User, I want my tasks to be saved between browser sessions, so that I do not lose my list when I close and reopen the browser.

#### Acceptance Criteria

1. WHEN the Dashboard loads, THE Task_Manager SHALL read the task list from Local_Storage under the key `"tasks"` and render all previously saved Tasks in their stored order and completion states.
2. IF Local_Storage contains no entry for the key `"tasks"`, THEN THE Task_Manager SHALL render an empty task list without error.
3. WHEN writing tasks to Local_Storage, THE Task_Manager SHALL serialise the task array as a JSON string under the key `"tasks"`.
4. IF the value stored under `"tasks"` cannot be parsed as a valid JSON array on load, THEN THE Task_Manager SHALL treat it as empty, discard the corrupt data, and render an empty task list.
5. IF Local_Storage is unavailable (e.g., private browsing mode blocks access), THEN THE Task_Manager SHALL operate in a session-only mode, rendering an empty list on load without throwing an uncaught exception.

---

### Requirement 8: Quick Links — Add Links

**User Story:** As a User, I want to add shortcut buttons to my favourite websites, so that I can open them quickly from the Dashboard.

#### Acceptance Criteria

1. THE Quick_Links component SHALL provide a label input field (max 50 characters), a URL input field (max 2048 characters), and an add control.
2. WHEN the User submits a non-empty label and a URL that begins with "http://" or "https://", THE Quick_Links component SHALL add a new Link and render it as a clickable button that opens the URL in a new tab.
3. IF the User submits with an empty label, an empty URL, or a URL that does not begin with "http://" or "https://", THEN THE Quick_Links component SHALL not add a Link and SHALL display an inline validation message identifying the invalid field(s).
4. WHEN a Link is successfully added, THE Quick_Links component SHALL persist the updated link list to Local_Storage.
5. IF a Local_Storage write fails when saving a new Link, THEN THE Quick_Links component SHALL display a non-blocking error notification and retain the Link in-memory for the current session.

---

### Requirement 9: Quick Links — Open Links

**User Story:** As a User, I want to click a quick-link button to open the associated website, so that I can navigate to my favourite sites with one click.

#### Acceptance Criteria

1. WHEN the User clicks or keyboard-activates a Link button, THE Quick_Links component SHALL open the associated URL in a new browser tab using `window.open(url, '_blank')`.
2. THE Quick_Links component SHALL prefix URLs that do not begin with "http://" or "https://" with "https://" before opening.
3. IF a Link button has a blank or missing URL, THEN THE Quick_Links component SHALL not attempt to open a tab and SHALL display a non-blocking error notification to the User.

---

### Requirement 10: Quick Links — Delete Links

**User Story:** As a User, I want to remove quick-link buttons I no longer need, so that I can keep the launcher tidy.

#### Acceptance Criteria

1. THE Quick_Links component SHALL provide a visible delete control for each Link button.
2. WHEN the User activates the delete control for a Link, THE Quick_Links component SHALL immediately remove that Link button from the launcher and from the DOM.
3. WHEN a Link is deleted, THE Quick_Links component SHALL persist the updated link list to Local_Storage.
4. IF a Local_Storage write fails after deletion, THEN THE Quick_Links component SHALL display a non-blocking error notification and retain the deletion in-memory for the current session.

---

### Requirement 11: Quick Links Persistence Across Sessions

**User Story:** As a User, I want my quick links to be saved between browser sessions, so that I do not need to re-enter them each time.

#### Acceptance Criteria

1. WHEN the Dashboard loads, THE Quick_Links component SHALL read the link list from Local_Storage under the key `"quickLinks"` and render all previously saved Links as clickable buttons.
2. IF Local_Storage contains no entry for the key `"quickLinks"`, THEN THE Quick_Links component SHALL render an empty launcher with no buttons and without error.
3. WHEN writing links to Local_Storage, THE Quick_Links component SHALL serialise the link array as a JSON string under the key `"quickLinks"`.
4. IF the value stored under `"quickLinks"` cannot be parsed as a valid JSON array on load, THEN THE Quick_Links component SHALL treat it as empty, discard the corrupt data, and render an empty launcher.
5. IF Local_Storage is unavailable, THEN THE Quick_Links component SHALL operate in session-only mode, rendering an empty launcher on load without throwing an uncaught exception.

---

### Requirement 12: Responsive and Accessible Layout

**User Story:** As a User, I want the Dashboard to be readable and usable across different screen sizes, so that I can use it on desktops, laptops, and tablets.

#### Acceptance Criteria

1. THE Dashboard SHALL use a CSS layout that renders all widgets in a single-column stack for viewport widths below 768px, a two-column grid for widths 768px–1279px, and a multi-column grid for widths 1280px–2560px, without triggering a horizontal scrollbar at any breakpoint.
2. THE Dashboard SHALL meet WCAG 2.1 AA contrast requirements: normal text (below 18px / 14px bold) SHALL have a contrast ratio of at least 4.5:1 against its background; large text (18px+ or 14px+ bold) SHALL have a contrast ratio of at least 3:1.
3. THE Dashboard SHALL use a minimum body font size of 14px and a minimum heading font size of 18px across all breakpoints.
4. THE Dashboard SHALL ensure all interactive controls (buttons, checkboxes, inputs) have a minimum tap target size of 44×44 CSS pixels on viewport widths below 1024px.
5. THE Dashboard SHALL use a single CSS file located at `css/styles.css` and a single JavaScript file located at `js/app.js`.

---

### Requirement 13: Performance

**User Story:** As a User, I want the Dashboard to load and respond instantly, so that I am never waiting for the interface.

#### Acceptance Criteria

1. WHEN the User navigates to the Dashboard, all four widgets SHALL be visible and fully interactive within 2 seconds on Chrome, Firefox, Edge, and Safari (current stable versions) with no network throttling applied.
2. WHEN the User interacts with any control (add, edit, delete, timer buttons, checkboxes), THE Dashboard SHALL reflect the visual state change within 100 milliseconds; background Local_Storage persistence is excluded from this window.
3. THE Dashboard SHALL make no requests to external origins at runtime; all scripts, stylesheets, fonts, and icons SHALL be served from the same origin or inlined, with no CDN or third-party resource dependencies.
