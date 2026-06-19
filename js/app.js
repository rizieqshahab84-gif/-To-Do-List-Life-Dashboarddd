/**
 * To-Do List Life Dashboard
 * All application logic lives inside a single IIFE to keep identifiers
 * out of the global scope.
 */
(function () {
    'use strict';

    // --- Storage Helpers ---

    /**
     * Retrieves a JSON-parsed value from localStorage.
     * Returns `defaultValue` when the key is absent, the stored value is not a
     * valid JSON array, or localStorage is unavailable.
     *
     * @param {string} key
     * @param {*} defaultValue
     * @returns {Array|*}
     */
    function storageGet(key, defaultValue) {
        if (defaultValue === undefined) { defaultValue = null; }
        try {
            const raw = localStorage.getItem(key);
            if (raw === null) return defaultValue;
            const parsed = JSON.parse(raw);
            return Array.isArray(parsed) ? parsed : defaultValue;
        } catch (e) {
            return defaultValue;
        }
    }

    /**
     * Serialises `value` to JSON and writes it to localStorage.
     * Returns `true` on success, `false` on any failure (quota exceeded, etc.).
     *
     * @param {string} key
     * @param {*} value
     * @returns {boolean}
     */
    function storageSet(key, value) {
        try {
            localStorage.setItem(key, JSON.stringify(value));
            return true;
        } catch (e) {
            return false;
        }
    }

    /**
     * Generates a unique string ID.
     * Uses crypto.randomUUID() when available, otherwise falls back to a
     * Date.now() + Math.random() combination for older browsers.
     *
     * @returns {string}
     */
    function generateId() {
        if (typeof crypto !== 'undefined' && crypto.randomUUID) {
            return crypto.randomUUID();
        }
        return Date.now() + '-' + Math.random().toString(36).slice(2, 9);
    }

    /**
     * Displays an error message in the #error-toast element.
     * Creates the element on first call if it is not found in the DOM.
     * The toast is visible for 4 seconds then hides automatically.
     * The element carries role="alert" and aria-live="assertive" so screen
     * readers announce the message immediately.
     *
     * @param {string} message
     */
    function showErrorToast(message) {
        let toast = document.getElementById('error-toast');
        if (!toast) {
            toast = document.createElement('div');
            toast.id = 'error-toast';
            toast.setAttribute('role', 'alert');
            toast.setAttribute('aria-live', 'assertive');
            document.body.appendChild(toast);
        }
        toast.textContent = message;
        toast.removeAttribute('hidden');
        toast.classList.add('is-visible');
        setTimeout(function () {
            toast.classList.remove('is-visible');
            toast.setAttribute('hidden', '');
        }, 4000);
    }


    // --- Greeting Widget ---

    const DAYS   = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
    const MONTHS = ['January','February','March','April','May','June',
                    'July','August','September','October','November','December'];

    /**
     * Formats a Date object as a zero-padded 24-hour "HH:MM" string.
     * @param {Date} date
     * @returns {string}
     */
    function formatTime(date) {
        const h = String(date.getHours()).padStart(2, '0');
        const m = String(date.getMinutes()).padStart(2, '0');
        return `${h}:${m}`;
    }

    /**
     * Formats a Date object as "DayOfWeek, Month DD, YYYY".
     * @param {Date} date
     * @returns {string}
     */
    function formatDate(date) {
        const day   = DAYS[date.getDay()];
        const month = MONTHS[date.getMonth()];
        const dd    = String(date.getDate()).padStart(2, '0');
        const yyyy  = date.getFullYear();
        return `${day}, ${month} ${dd}, ${yyyy}`;
    }

    /**
     * Returns a time-of-day greeting string for a 24-hour hour value.
     *   05–11 → "Good Morning"
     *   12–17 → "Good Afternoon"
     *   18–20 → "Good Evening"
     *   21–23, 00–04 → "Good Night"
     * @param {number} hour  Integer in [0, 23]
     * @returns {string}
     */
    function getGreeting(hour) {
        if (hour >= 5  && hour <= 11) return 'Good Morning';
        if (hour >= 12 && hour <= 17) return 'Good Afternoon';
        if (hour >= 18 && hour <= 20) return 'Good Evening';
        return 'Good Night'; // 21–23 and 00–04
    }

    /**
     * Reads the current time and updates #greeting-time, #greeting-date,
     * and #greeting-text.  Starts a 60-second interval to keep the display live.
     */
    function initGreeting() {
        tickGreeting();
        setInterval(tickGreeting, 60000);
    }

    /**
     * Re-reads the current time and refreshes all three greeting DOM elements.
     */
    function tickGreeting() {
        const now  = new Date();
        const timeEl = document.getElementById('greeting-time');
        const dateEl = document.getElementById('greeting-date');
        const textEl = document.getElementById('greeting-text');

        if (timeEl) timeEl.textContent = formatTime(now);
        if (dateEl) dateEl.textContent = formatDate(now);
        if (textEl) textEl.textContent = getGreeting(now.getHours());
    }


    // --- Focus Timer ---

    /**
     * Formats a total number of seconds as a zero-padded "MM:SS" string.
     * Valid input range: [0, 1500] (0:00 – 25:00).
     *
     * @param {number} totalSecs  Integer in [0, 1500]
     * @returns {string}
     */
    function formatTimer(totalSecs) {
        const m = String(Math.floor(totalSecs / 60)).padStart(2, '0');
        const s = String(totalSecs % 60).padStart(2, '0');
        return `${m}:${s}`;
    }

    /**
     * In-memory timer state.  Never persisted to localStorage.
     * @type {{ status: 'IDLE'|'RUNNING'|'PAUSED'|'DONE', remaining: number, intervalId: number|null }}
     */
    const timerState = {
        status: 'IDLE',
        remaining: 1500,   // 25 minutes in seconds
        intervalId: null
    };

    /**
     * Updates the #timer-display element with the formatted remaining seconds.
     * @param {number} secs
     */
    function updateTimerDisplay(secs) {
        const el = document.getElementById('timer-display');
        if (el) el.textContent = formatTimer(secs);
    }

    /**
     * Shows or hides the "Time's up!" announcement element.
     * @param {boolean} visible
     */
    function setTimesUpVisible(visible) {
        const el = document.getElementById('timer-timesup');
        if (!el) return;
        if (visible) {
            el.textContent = "Time's up!";
            el.removeAttribute('hidden');
        } else {
            el.textContent = '';
            el.setAttribute('hidden', '');
        }
    }

    /**
     * Enables/disables Start, Stop, and Reset buttons based on the current
     * timer state, per the control-state table in the design:
     *
     * | State   | Start    | Stop     | Reset    |
     * |---------|----------|----------|----------|
     * | IDLE    | enabled  | disabled | disabled |
     * | RUNNING | disabled | enabled  | enabled  |
     * | PAUSED  | enabled  | disabled | enabled  |
     * | DONE    | enabled  | disabled | enabled  |
     */
    function syncTimerControls() {
        const startBtn = document.getElementById('timer-start');
        const stopBtn  = document.getElementById('timer-stop');
        const resetBtn = document.getElementById('timer-reset');
        if (!startBtn || !stopBtn || !resetBtn) return;

        const s = timerState.status;
        startBtn.disabled = (s === 'RUNNING');
        stopBtn.disabled  = (s !== 'RUNNING');
        resetBtn.disabled = (s === 'IDLE');
    }

    /**
     * Called by setInterval every second while the timer is RUNNING.
     * Decrements remaining, updates display, and transitions to DONE when
     * the countdown reaches zero.
     */
    function tickTimer() {
        timerState.remaining -= 1;
        updateTimerDisplay(timerState.remaining);
        if (timerState.remaining <= 0) {
            clearInterval(timerState.intervalId);
            timerState.intervalId = null;
            timerState.status = 'DONE';
            setTimesUpVisible(true);
            syncTimerControls();
        }
    }

    /**
     * Starts (or resumes) the countdown.
     * No-op when timer is already RUNNING.
     */
    function startTimer() {
        if (timerState.status === 'RUNNING') return;
        timerState.status = 'RUNNING';
        timerState.intervalId = setInterval(tickTimer, 1000);
        syncTimerControls();
    }

    /**
     * Pauses the countdown.
     * No-op when timer is not RUNNING.
     */
    function stopTimer() {
        if (timerState.status !== 'RUNNING') return;
        clearInterval(timerState.intervalId);
        timerState.intervalId = null;
        timerState.status = 'PAUSED';
        syncTimerControls();
    }

    /**
     * Resets the timer to its initial IDLE state (25:00), clearing any active
     * interval and hiding the "Time's up!" label.
     */
    function resetTimer() {
        clearInterval(timerState.intervalId);
        timerState.intervalId = null;
        timerState.remaining  = 1500;
        timerState.status     = 'IDLE';
        updateTimerDisplay(timerState.remaining);
        setTimesUpVisible(false);
        syncTimerControls();
    }

    /**
     * Wires up the Focus Timer widget: binds button click handlers and sets
     * the initial display and control state.  Called once on DOMContentLoaded.
     */
    function initFocusTimer() {
        const startBtn = document.getElementById('timer-start');
        const stopBtn  = document.getElementById('timer-stop');
        const resetBtn = document.getElementById('timer-reset');

        if (startBtn) startBtn.addEventListener('click', startTimer);
        if (stopBtn)  stopBtn.addEventListener('click', stopTimer);
        if (resetBtn) resetBtn.addEventListener('click', resetTimer);

        // Render initial display (25:00) and sync button enabled states
        updateTimerDisplay(timerState.remaining);
        syncTimerControls();
    }


    // --- Task Manager ---

    /** In-memory task list; source of truth for all renders. */
    let tasks = [];

    /**
     * Reads the task list from localStorage under the key "tasks".
     * Validates that every item has the required {id, label, completed} shape;
     * silently discards any malformed entries.
     *
     * @returns {Array<{id: string, label: string, completed: boolean}>}
     */
    function loadTasks() {
        const raw = storageGet('tasks', []);
        return raw.filter(function (item) {
            return (
                item !== null &&
                typeof item === 'object' &&
                typeof item.id === 'string' &&
                typeof item.label === 'string' &&
                typeof item.completed === 'boolean'
            );
        });
    }

    /**
     * Persists the current in-memory `tasks` array to localStorage.
     * If the write fails, displays a non-blocking error toast.
     */
    function saveTasks() {
        const ok = storageSet('tasks', tasks);
        if (!ok) {
            showErrorToast('Could not save tasks. Storage may be full.');
        }
    }

    /**
     * Adds a new task from the #task-input field.
     * Validates the label (non-empty, ≤ 500 chars), shows inline errors on
     * failure, or creates and persists a new task on success.
     *
     * @param {string} label  Raw value from the input field.
     */
    function addTask(label) {
        const input    = document.getElementById('task-input');
        const errorEl  = document.getElementById('task-error');
        const trimmed  = label.trim();

        if (trimmed === '') {
            if (input) input.focus();
            return;
        }

        if (trimmed.length > 500) {
            if (errorEl) errorEl.textContent = 'Task label must be 500 characters or fewer.';
            if (input)   input.focus();
            return;
        }

        if (errorEl) errorEl.textContent = '';

        const task = {
            id:        generateId(),
            label:     trimmed,
            completed: false
        };

        tasks.push(task);
        saveTasks();
        renderTasks();

        if (input) {
            input.value = '';
            input.focus();
        }
    }

    /**
     * Flips the completed boolean of the task identified by `id`,
     * then persists and re-renders.
     *
     * @param {string} id
     */
    function toggleTask(id) {
        const task = tasks.find(function (t) { return t.id === id; });
        if (!task) return;
        task.completed = !task.completed;
        saveTasks();
        renderTasks();
    }

    /**
     * Removes the task with the given `id` from the list,
     * then persists and re-renders.
     *
     * @param {string} id
     */
    function deleteTask(id) {
        tasks = tasks.filter(function (t) { return t.id !== id; });
        saveTasks();
        renderTasks();
    }

    /**
     * Puts the task identified by `id` into edit mode.
     * Replaces the task's label `<span>` with a focused `<input>` pre-populated
     * with the current label text, hides the edit and delete buttons, and
     * attaches keyboard shortcuts: Enter → confirmEditTask, Escape → cancelEditTask.
     *
     * Requirements: 4.1, 4.2, 4.5
     *
     * @param {string} id
     */
    function beginEditTask(id) {
        const li = document.querySelector('#task-list [data-id="' + id + '"]');
        if (!li) return;

        const labelSpan = li.querySelector('.task-label');
        const editBtn   = li.querySelector('.task-edit-btn');
        const deleteBtn = li.querySelector('.task-delete-btn');
        if (!labelSpan) return;

        const currentLabel = labelSpan.textContent;

        // Build the edit input
        const input = document.createElement('input');
        input.type        = 'text';
        input.className   = 'task-edit-input';
        input.value       = currentLabel;
        input.maxLength   = 256;
        input.setAttribute('aria-label', 'Edit task label');

        // Keyboard shortcuts
        input.addEventListener('keydown', function (e) {
            if (e.key === 'Enter') {
                e.preventDefault();
                confirmEditTask(id, input.value);
            } else if (e.key === 'Escape') {
                e.preventDefault();
                cancelEditTask(id);
            }
        });

        // Swap span → input
        li.replaceChild(input, labelSpan);

        // Hide edit and delete buttons
        if (editBtn)   editBtn.hidden   = true;
        if (deleteBtn) deleteBtn.hidden = true;

        // Focus and select all text for quick replacement
        input.focus();
        input.select();
    }

    /**
     * Commits an in-progress task edit.
     * Trims `newLabel`; if it is empty or whitespace-only, discards the edit and
     * delegates to cancelEditTask without touching localStorage.
     * Otherwise truncates to 256 characters, updates the in-memory task, persists
     * via saveTasks(), and re-renders via renderTasks().
     *
     * Requirements: 4.1, 4.2, 4.3, 4.4
     *
     * @param {string} id
     * @param {string} newLabel  Raw value taken from the edit input.
     */
    function confirmEditTask(id, newLabel) {
        const trimmed = newLabel.trim();

        if (trimmed === '') {
            cancelEditTask(id);
            return;
        }

        const task = tasks.find(function (t) { return t.id === id; });
        if (!task) return;

        // Enforce 256-char maximum (input.maxLength handles UI, but guard programmatically too)
        task.label = trimmed.slice(0, 256);
        saveTasks();
        renderTasks();
    }

    /**
     * Cancels an in-progress task edit without persisting anything.
     * Restores the original label `<span>`, un-hides the edit and delete buttons,
     * and returns focus to the task's edit button.
     *
     * Requirements: 4.3, 4.5
     *
     * @param {string} id
     */
    function cancelEditTask(id) {
        const li = document.querySelector('#task-list [data-id="' + id + '"]');
        if (!li) return;

        const editInput = li.querySelector('.task-edit-input');
        const editBtn   = li.querySelector('.task-edit-btn');
        const deleteBtn = li.querySelector('.task-delete-btn');

        if (editInput) {
            // Retrieve the original label from the in-memory task
            const task = tasks.find(function (t) { return t.id === id; });
            const originalLabel = task ? task.label : '';

            const span = document.createElement('span');
            span.className   = 'task-label';
            span.textContent = originalLabel;

            li.replaceChild(span, editInput);
        }

        // Restore button visibility
        if (editBtn)   editBtn.hidden   = false;
        if (deleteBtn) deleteBtn.hidden = false;

        // Return focus to the edit button (requirement 4.5)
        if (editBtn) editBtn.focus();
    }

    /**
     * Fully re-renders the task list from the in-memory `tasks` array.
     * Empties `<ul id="task-list">` then builds one `<li>` per task using
     * the canonical DOM structure from the design document:
     *
     *   <li class="task-item" data-id="{id}">
     *     <input type="checkbox" class="task-checkbox" aria-label="…">
     *     <span class="task-label [task-label--done]">{label}</span>
     *     <button class="task-edit-btn" aria-label="Edit task">✎</button>
     *     <button class="task-delete-btn" aria-label="Delete task">✕</button>
     *   </li>
     *
     * Completed tasks receive the `task-label--done` class on the label span
     * (line-through + muted colour via CSS).
     * The checkbox aria-label reads "Mark {label} as incomplete" when checked,
     * "Mark {label} as complete" when unchecked.
     *
     * Requirements: 3.1, 4.1, 5.1, 5.2, 5.3, 6.1
     */
    function renderTasks() {
        const list = document.getElementById('task-list');
        if (!list) return;

        // Clear existing items
        list.innerHTML = '';

        tasks.forEach(function (task) {
            const li = document.createElement('li');
            li.className = 'task-item';
            li.setAttribute('data-id', task.id);

            // Checkbox
            const checkbox = document.createElement('input');
            checkbox.type      = 'checkbox';
            checkbox.className = 'task-checkbox';
            checkbox.checked   = task.completed;
            checkbox.setAttribute(
                'aria-label',
                task.completed
                    ? 'Mark ' + task.label + ' as incomplete'
                    : 'Mark ' + task.label + ' as complete'
            );

            // Label span
            const labelSpan = document.createElement('span');
            labelSpan.className  = 'task-label' + (task.completed ? ' task-label--done' : '');
            labelSpan.textContent = task.label;

            // Edit button
            const editBtn = document.createElement('button');
            editBtn.className = 'task-edit-btn';
            editBtn.setAttribute('aria-label', 'Edit task');
            editBtn.textContent = '✎';

            // Delete button
            const deleteBtn = document.createElement('button');
            deleteBtn.className = 'task-delete-btn';
            deleteBtn.setAttribute('aria-label', 'Delete task');
            deleteBtn.textContent = '✕';

            li.appendChild(checkbox);
            li.appendChild(labelSpan);
            li.appendChild(editBtn);
            li.appendChild(deleteBtn);
            list.appendChild(li);
        });
    }

    /**
     * Initialises the Task Manager: loads persisted tasks, renders them,
     * and wires up the add button, Enter-key shortcut, and delegated events
     * on the task list for checkbox, edit, and delete interactions.
     * Called once on DOMContentLoaded.
     */
    function initTaskManager() {
        tasks = loadTasks();
        renderTasks();

        const input  = document.getElementById('task-input');
        const addBtn = document.getElementById('task-add-btn');

        if (addBtn) {
            addBtn.addEventListener('click', function () {
                addTask(input ? input.value : '');
            });
        }

        if (input) {
            input.addEventListener('keydown', function (e) {
                if (e.key === 'Enter') {
                    addTask(input.value);
                }
            });
        }

        // Event delegation on #task-list handles checkbox, edit, and delete
        const taskList = document.getElementById('task-list');
        if (taskList) {
            taskList.addEventListener('change', function (e) {
                if (e.target.classList.contains('task-checkbox')) {
                    const li = e.target.closest('[data-id]');
                    if (li) toggleTask(li.getAttribute('data-id'));
                }
            });

            taskList.addEventListener('click', function (e) {
                const li = e.target.closest('[data-id]');
                if (!li) return;
                const id = li.getAttribute('data-id');

                if (e.target.classList.contains('task-edit-btn')) {
                    beginEditTask(id);
                } else if (e.target.classList.contains('task-delete-btn')) {
                    deleteTask(id);
                }
            });
        }
    }


    // --- Quick Links ---

    /** In-memory link list; source of truth for all renders. */
    let links = [];

    /**
     * Normalises a URL by prepending "https://" when the URL does not already
     * start with "http://" or "https://" (case-insensitive).
     *
     * @param {string} url
     * @returns {string}
     */
    function normalizeUrl(url) {
        if (/^https?:\/\//i.test(url)) return url;
        return 'https://' + url;
    }

    /**
     * Reads the link list from localStorage under the key "quickLinks".
     * Validates that every item has the required {id, label, url} shape;
     * silently discards any malformed entries.
     *
     * @returns {Array<{id: string, label: string, url: string}>}
     */
    function loadLinks() {
        const raw = storageGet('quickLinks', []);
        return raw.filter(function (item) {
            return (
                item !== null &&
                typeof item === 'object' &&
                typeof item.id === 'string' &&
                typeof item.label === 'string' &&
                typeof item.url === 'string'
            );
        });
    }

    /**
     * Persists the current in-memory `links` array to localStorage.
     * If the write fails, displays a non-blocking error toast.
     */
    function saveLinks() {
        const ok = storageSet('quickLinks', links);
        if (!ok) {
            showErrorToast('Could not save quick links. Storage may be full.');
        }
    }

    /**
     * Adds a new link after validating label and URL.
     * - label: non-empty, at most 50 characters
     * - url: non-empty, starts with "http://" or "https://", at most 2048 characters
     * Shows inline validation messages for invalid fields; on success creates
     * {id, label, url}, pushes to links, persists, and re-renders.
     *
     * @param {string} label  Raw value from the label input field.
     * @param {string} url    Raw value from the URL input field.
     */
    function addLink(label, url) {
        const labelInput  = document.getElementById('link-label-input');
        const urlInput    = document.getElementById('link-url-input');
        const labelError  = document.getElementById('link-label-error');
        const urlError    = document.getElementById('link-url-error');

        const trimmedLabel = label.trim();
        const trimmedUrl   = url.trim();

        let valid = true;

        // Clear previous errors
        if (labelError) labelError.textContent = '';
        if (urlError)   urlError.textContent   = '';

        // Validate label
        if (trimmedLabel === '') {
            if (labelError) labelError.textContent = 'Label is required.';
            valid = false;
        } else if (trimmedLabel.length > 50) {
            if (labelError) labelError.textContent = 'Label must be 50 characters or fewer.';
            valid = false;
        }

        // Validate URL
        if (trimmedUrl === '') {
            if (urlError) urlError.textContent = 'URL is required.';
            valid = false;
        } else if (!/^https?:\/\//i.test(trimmedUrl)) {
            if (urlError) urlError.textContent = 'URL must start with http:// or https://.';
            valid = false;
        } else if (trimmedUrl.length > 2048) {
            if (urlError) urlError.textContent = 'URL must be 2048 characters or fewer.';
            valid = false;
        }

        if (!valid) {
            // Focus the first invalid field
            if (labelError && labelError.textContent && labelInput) {
                labelInput.focus();
            } else if (urlInput) {
                urlInput.focus();
            }
            return;
        }

        const link = {
            id:    generateId(),
            label: trimmedLabel,
            url:   trimmedUrl
        };

        links.push(link);
        saveLinks();
        renderLinks();

        // Clear inputs and return focus to label input
        if (labelInput) { labelInput.value = ''; }
        if (urlInput)   { urlInput.value   = ''; }
        if (labelInput) { labelInput.focus(); }
    }

    /**
     * Opens the given URL in a new browser tab.
     * Guards against blank/empty URLs and shows a toast in that case.
     * Normalises the URL via normalizeUrl() before opening.
     *
     * @param {string} url
     */
    function openLink(url) {
        if (!url || url.trim() === '') {
            showErrorToast('This link has no URL.');
            return;
        }
        window.open(normalizeUrl(url), '_blank');
    }

    /**
     * Removes the link with the given `id` from the list,
     * then persists and re-renders.
     *
     * @param {string} id
     */
    function deleteLink(id) {
        links = links.filter(function (l) { return l.id !== id; });
        saveLinks();
        renderLinks();
    }

    /**
     * Fully re-renders the link list from the in-memory `links` array.
     * Empties `<div id="link-list">` then builds one `<div>` per link using
     * the canonical DOM structure from the design document:
     *
     *   <div class="link-item" data-id="{id}">
     *     <button class="link-btn" aria-label="Open {label}">{label}</button>
     *     <button class="link-delete-btn" aria-label="Delete {label} shortcut">✕</button>
     *   </div>
     *
     * Requirements: 8.1, 9.1, 10.1
     */
    function renderLinks() {
        const list = document.getElementById('link-list');
        if (!list) return;

        // Clear existing items
        list.innerHTML = '';

        links.forEach(function (link) {
            const item = document.createElement('div');
            item.className = 'link-item';
            item.setAttribute('data-id', link.id);

            const openBtn = document.createElement('button');
            openBtn.className = 'link-btn';
            openBtn.setAttribute('aria-label', 'Open ' + link.label);
            openBtn.textContent = link.label;

            const deleteBtn = document.createElement('button');
            deleteBtn.className = 'link-delete-btn';
            deleteBtn.setAttribute('aria-label', 'Delete ' + link.label + ' shortcut');
            deleteBtn.textContent = '✕';

            item.appendChild(openBtn);
            item.appendChild(deleteBtn);
            list.appendChild(item);
        });
    }

    /**
     * Initialises the Quick Links widget: loads persisted links, renders them,
     * and wires up the add button and delegated click events on the link list.
     * Called once on DOMContentLoaded.
     */
    function initQuickLinks() {
        links = loadLinks();
        renderLinks();

        const labelInput = document.getElementById('link-label-input');
        const urlInput   = document.getElementById('link-url-input');
        const addBtn     = document.getElementById('link-add-btn');

        if (addBtn) {
            addBtn.addEventListener('click', function () {
                addLink(
                    labelInput ? labelInput.value : '',
                    urlInput   ? urlInput.value   : ''
                );
            });
        }

        // Allow pressing Enter in either input field to trigger add
        function handleLinkInputKeydown(e) {
            if (e.key === 'Enter') {
                addLink(
                    labelInput ? labelInput.value : '',
                    urlInput   ? urlInput.value   : ''
                );
            }
        }
        if (labelInput) labelInput.addEventListener('keydown', handleLinkInputKeydown);
        if (urlInput)   urlInput.addEventListener('keydown', handleLinkInputKeydown);

        // Event delegation on #link-list handles open and delete
        const linkList = document.getElementById('link-list');
        if (linkList) {
            linkList.addEventListener('click', function (e) {
                const item = e.target.closest('[data-id]');
                if (!item) return;
                const id = item.getAttribute('data-id');

                if (e.target.classList.contains('link-btn')) {
                    const link = links.find(function (l) { return l.id === id; });
                    if (link) openLink(link.url);
                } else if (e.target.classList.contains('link-delete-btn')) {
                    deleteLink(id);
                }
            });
        }
    }


    // --- Bootstrap ---

    document.addEventListener('DOMContentLoaded', function () {
        initGreeting();
        initFocusTimer();
        initTaskManager();
        initQuickLinks();
    });

}());

// Node.js module export guard — allows pure functions to be imported by the test runner
// without affecting browser execution.
if (typeof module !== 'undefined') {
    module.exports = {
        storageGet,
        storageSet,
        generateId,
        formatTime,
        formatDate,
        getGreeting,
        formatTimer,
        loadTasks,
        saveTasks,
        addTask,
        toggleTask,
        deleteTask,
        beginEditTask,
        confirmEditTask,
        cancelEditTask,
        renderTasks,
        normalizeUrl,
        loadLinks,
        saveLinks,
        addLink,
        openLink,
        deleteLink,
        renderLinks
    };
}
