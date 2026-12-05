/* State, persistence, statistics and badges. No DOM code here. */
(function () {
  "use strict";
  const C = window.CURRICULUM;
  const KEY = "cyberpath:v1";
  const VERSION = 1;

  const defaults = () => ({
    v: VERSION,
    name: "",
    theme: "dark",
    done: {},          // { "12": { "0": "2026-12-02T10:00:00.000Z", ... } }
    dayNotes: {},      // { "12": "text" }
    notes: [],         // [{ id, title, body, cat, created, updated }]
    projects: {},      // { projectId: { checks: [bool], notes: "" } }
    badges: {},        // { badgeId: ISO date earned }
    reminder: { enabled: false, time: "19:00", lastShown: "" },
    installHintDismissed: false,
    quiz: {},          // { "3": { best, total, last, attempts, at } }
    missions: {},      // { missionId: ISO date }
    game: { unlocked: 1, levels: {} },   // Operation Blackout: levels { "1": { score, stars } }
  });

  let state = defaults();
  let storageOk = true;
  let saveTimer = null;
  const listeners = new Set();

  /* ---------- helpers ---------- */
  const pad = (n) => String(n).padStart(2, "0");
  const dateKey = (d) => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  const todayKey = () => dateKey(new Date());
  const isObj = (v) => v && typeof v === "object" && !Array.isArray(v);
  const clampInt = (v, lo, hi, d) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : d; };

  /* ---------- load / save ---------- */
  function sanitize(raw) {
    const s = defaults();
    if (!isObj(raw)) return s;
    if (typeof raw.name === "string") s.name = raw.name.slice(0, 40);
    if (raw.theme === "light" || raw.theme === "dark") s.theme = raw.theme;
    if (isObj(raw.done)) {
      for (const [day, tasks] of Object.entries(raw.done)) {
        const n = Number(day);
        if (!Number.isInteger(n) || n < 1 || n > C.TOTAL_DAYS || !isObj(tasks)) continue;
        for (const [i, ts] of Object.entries(tasks)) {
          const idx = Number(i);
          if (idx >= 0 && idx < 4 && typeof ts === "string" && !isNaN(Date.parse(ts))) {
            (s.done[n] = s.done[n] || {})[idx] = ts;
          }
        }
      }
    }
    if (isObj(raw.dayNotes)) {
      for (const [day, text] of Object.entries(raw.dayNotes)) {
        const n = Number(day);
        if (Number.isInteger(n) && n >= 1 && n <= C.TOTAL_DAYS && typeof text === "string" && text) s.dayNotes[n] = text.slice(0, 20000);
      }
    }
    if (Array.isArray(raw.notes)) {
      s.notes = raw.notes.filter((n) => isObj(n) && typeof n.id === "string").slice(0, 2000).map((n) => ({
        id: n.id,
        title: String(n.title || "").slice(0, 200),
        body: String(n.body || "").slice(0, 100000),
        cat: C.NOTE_CATEGORIES.includes(n.cat) ? n.cat : "General",
        created: Number(n.created) || Date.now(),
        updated: Number(n.updated) || Date.now(),
      }));
    }
    if (isObj(raw.projects)) {
      for (const p of C.PROJECTS) {
        const rp = raw.projects[p.id];
        if (!isObj(rp)) continue;
        const checks = p.checklist.map((_, i) => !!(Array.isArray(rp.checks) && rp.checks[i]));
        s.projects[p.id] = { checks, notes: typeof rp.notes === "string" ? rp.notes.slice(0, 20000) : "" };
      }
    }
    if (isObj(raw.badges)) {
      for (const [id, ts] of Object.entries(raw.badges)) if (typeof ts === "string") s.badges[id] = ts;
    }
    if (isObj(raw.reminder)) {
      s.reminder.enabled = !!raw.reminder.enabled;
      if (/^\d{2}:\d{2}$/.test(raw.reminder.time)) s.reminder.time = raw.reminder.time;
      if (typeof raw.reminder.lastShown === "string") s.reminder.lastShown = raw.reminder.lastShown;
    }
    s.installHintDismissed = !!raw.installHintDismissed;
    if (isObj(raw.quiz)) {
      for (const [w, r] of Object.entries(raw.quiz)) {
        const n = Number(w);
        if (!Number.isInteger(n) || n < 1 || n > 12 || !isObj(r)) continue;
        const total = clampInt(r.total, 1, 20, 5);
        s.quiz[n] = { best: clampInt(r.best, 0, total, 0), total, last: clampInt(r.last, 0, total, 0), attempts: clampInt(r.attempts, 1, 9999, 1), at: typeof r.at === "string" ? r.at : "" };
      }
    }
    if (isObj(raw.game)) {
      s.game.unlocked = clampInt(raw.game.unlocked, 1, 8, 1);
      if (isObj(raw.game.levels)) {
        for (const [n, r] of Object.entries(raw.game.levels)) {
          const k = Number(n);
          if (!Number.isInteger(k) || k < 1 || k > 7 || !isObj(r)) continue;
          s.game.levels[k] = { score: clampInt(r.score, 0, 5000, 0), stars: clampInt(r.stars, 1, 3, 1) };
          s.game.unlocked = Math.max(s.game.unlocked, Math.min(8, k + 1));
        }
      }
    }
    if (isObj(raw.missions)) {
      for (const [id, ts] of Object.entries(raw.missions)) {
        if (/^[a-z0-9_-]{1,30}$/.test(id) && typeof ts === "string" && Object.keys(s.missions).length < 50) s.missions[id] = ts;
      }
    }
    return s;
  }

  function load() {
    try {
      const txt = localStorage.getItem(KEY);
      state = txt ? sanitize(JSON.parse(txt)) : defaults();
    } catch (e) {
      console.warn("CYBERPATH: could not read saved data", e);
      storageOk = isStorageWritable();
      state = defaults();
    }
    try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) {}
  }

  function isStorageWritable() {
    try { localStorage.setItem("cyberpath:t", "1"); localStorage.removeItem("cyberpath:t"); return true; } catch (e) { return false; }
  }

  function saveNow() {
    clearTimeout(saveTimer);
    saveTimer = null;
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
      storageOk = true;
    } catch (e) {
      storageOk = false;
      console.warn("CYBERPATH: could not save", e);
    }
  }

  function save(delay) {
    if (delay) {
      clearTimeout(saveTimer);
      saveTimer = setTimeout(saveNow, delay);
    } else saveNow();
  }

  function flush() { if (saveTimer) saveNow(); }

  /* ---------- change events ---------- */
  function emit(kind) { listeners.forEach((fn) => fn(kind)); }
  function subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); }

  /* ---------- tasks ---------- */
  const tasksDone = (day) => (state.done[day] ? Object.keys(state.done[day]).length : 0);
  const isTaskDone = (day, i) => !!(state.done[day] && state.done[day][i]);
  const dayPct = (day) => Math.round((tasksDone(day) / 4) * 100);
  const dayComplete = (day) => tasksDone(day) === 4;

  function setTask(day, i, value) {
    if (value) {
      (state.done[day] = state.done[day] || {})[i] = new Date().toISOString();
    } else if (state.done[day]) {
      delete state.done[day][i];
      if (!Object.keys(state.done[day]).length) delete state.done[day];
    }
    const newBadges = afterChange();
    save();
    emit("tasks");
    return newBadges;
  }

  function resetDay(day) {
    delete state.done[day];
    afterChange();
    save();
    emit("tasks");
  }

  function weekStats(w) {
    const week = C.WEEKS[w - 1];
    let done = 0;
    let complete = 0;
    week.days.forEach((d) => { done += tasksDone(d); if (dayComplete(d)) complete++; });
    const total = week.days.length * 4;
    return { done, total, pct: Math.round((done / total) * 100), daysComplete: complete, days: week.days.length };
  }

  function totals() {
    let tasks = 0;
    let days = 0;
    let minutes = 0;
    for (const [day, t] of Object.entries(state.done)) {
      const keys = Object.keys(t);
      tasks += keys.length;
      keys.forEach((k) => (minutes += C.TASKS[k].minutes));
      if (keys.length === 4) days++;
    }
    return { tasks, days, minutes, pct: Math.round((tasks / (C.TOTAL_DAYS * 4)) * 100) };
  }

  function currentDay() {
    for (let d = 1; d <= C.TOTAL_DAYS; d++) if (!dayComplete(d)) return d;
    return C.TOTAL_DAYS;
  }
  const allDone = () => totals().days === C.TOTAL_DAYS;
  const firstOpenTask = (day) => { for (let i = 0; i < 4; i++) if (!isTaskDone(day, i)) return i; return -1; };

  /* ---------- activity and streaks ---------- */
  function activityMap() {
    const m = {};
    for (const t of Object.values(state.done)) {
      for (const ts of Object.values(t)) {
        const k = dateKey(new Date(ts));
        m[k] = (m[k] || 0) + 1;
      }
    }
    return m;
  }

  function streaks() {
    const m = activityMap();
    const keys = Object.keys(m).sort();
    let best = 0;
    let run = 0;
    let prev = null;
    for (const k of keys) {
      const d = new Date(k + "T12:00:00");
      if (prev && Math.round((d - prev) / 86400000) === 1) run++; else run = 1;
      best = Math.max(best, run);
      prev = d;
    }
    // current streak: ends today or yesterday
    let cur = 0;
    const d = new Date();
    d.setHours(12, 0, 0, 0);
    if (!m[dateKey(d)]) d.setDate(d.getDate() - 1);
    while (m[dateKey(d)]) { cur++; d.setDate(d.getDate() - 1); }
    return { current: cur, best, activeToday: !!m[todayKey()], activeDays: keys.length };
  }

  /* ---------- projects ---------- */
  function projectState(id) {
    const p = C.PROJECTS.find((x) => x.id === id);
    const s = state.projects[id] || { checks: p.checklist.map(() => false), notes: "" };
    const done = s.checks.filter(Boolean).length;
    const pct = Math.round((done / p.checklist.length) * 100);
    const status = pct === 0 ? "Not started" : pct === 100 ? "Completed" : "In progress";
    return { checks: s.checks, notes: s.notes, done, total: p.checklist.length, pct, status };
  }
  function ensureProject(id) {
    if (!state.projects[id]) {
      const p = C.PROJECTS.find((x) => x.id === id);
      state.projects[id] = { checks: p.checklist.map(() => false), notes: "" };
    }
    return state.projects[id];
  }
  function toggleCheck(id, i) {
    const p = ensureProject(id);
    p.checks[i] = !p.checks[i];
    const nb = afterChange();
    save();
    emit("projects");
    return nb;
  }
  function setProjectNotes(id, text) { ensureProject(id).notes = text.slice(0, 20000); save(400); }
  function resetProject(id) {
    delete state.projects[id];
    afterChange();
    save();
    emit("projects");
  }

  /* ---------- notes ---------- */
  function createNote(cat) {
    const n = { id: "n" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), title: "", body: "", cat: cat || "General", created: Date.now(), updated: Date.now() };
    state.notes.unshift(n);
    save();
    return n;
  }
  const getNote = (id) => state.notes.find((n) => n.id === id);
  function updateNote(id, patch) {
    const n = getNote(id);
    if (!n) return;
    Object.assign(n, patch, { updated: Date.now() });
    const fresh = afterChange();
    save(fresh.length ? 0 : 350);
    return fresh;
  }
  function deleteNote(id) {
    state.notes = state.notes.filter((n) => n.id !== id);
    save();
    emit("notes");
  }
  function setDayNote(day, text) {
    if (text) state.dayNotes[day] = text.slice(0, 20000); else delete state.dayNotes[day];
    save(350);
  }

  /* ---------- quizzes and missions ---------- */
  function recordQuiz(week, score, total) {
    const prev = state.quiz[week];
    state.quiz[week] = { best: Math.max(prev ? prev.best : 0, score), total, last: score, attempts: (prev ? prev.attempts : 0) + 1, at: new Date().toISOString() };
    const nb = afterChange();
    save();
    return nb;
  }
  function recordLevel(n, score, stars) {
    const prev = state.game.levels[n];
    state.game.levels[n] = { score: Math.max(prev ? prev.score : 0, score), stars: Math.max(prev ? prev.stars : 1, stars) };
    state.game.unlocked = Math.max(state.game.unlocked, Math.min(8, n + 1));
    const nb = afterChange();
    save();
    return nb;
  }
  function completeMission(id) {
    if (state.missions[id]) return [];
    state.missions[id] = new Date().toISOString();
    const nb = afterChange();
    save();
    return nb;
  }

  /* ---------- badges ---------- */
  const BADGES = [];
  const badge = (id, name, desc, mark, test) => BADGES.push({ id, name, desc, mark, test });
  badge("first-task", "First task", "Complete your first task", "1", (c) => c.totals.tasks >= 1);
  badge("first-day", "Day one done", "Finish all four tasks in a day", "D1", (c) => c.totals.days >= 1);
  [3, 7, 14, 30].forEach((n) => badge("streak-" + n, n + "-day streak", "Study " + n + " days in a row", n + "d", (c) => c.streaks.best >= n));
  [5, 10, 25, 50].forEach((n) => badge("hours-" + n, n + " hours", "Log " + n + " hours of study", n + "h", (c) => c.totals.minutes >= n * 60));
  C.WEEKS.forEach((w) => badge("week-" + w.n, w.title, "Complete every task in week " + w.n, "W" + w.n, (c) => weekStats(w.n).pct === 100));
  badge("first-note", "Note taker", "Write your first note", "N", () => state.notes.some((n) => n.title.trim() || n.body.trim()));
  badge("five-notes", "Notebook", "Keep five notes", "N5", () => state.notes.filter((n) => n.title.trim() || n.body.trim()).length >= 5);
  badge("first-project", "Project shipped", "Complete a project checklist", "P1", () => C.PROJECTS.some((p) => projectState(p.id).pct === 100));
  badge("all-projects", "Full toolkit", "Complete all 12 projects", "P12", () => C.PROJECTS.every((p) => projectState(p.id).pct === 100));
  badge("quiz-first", "Quiz taker", "Finish any weekly quiz", "Q", () => Object.keys(state.quiz).length >= 1);
  badge("quiz-ace", "Perfect score", "Get every answer right in a quiz", "Q5", () => Object.values(state.quiz).some((q) => q.best === q.total));
  badge("quiz-all", "Quiz master", "Pass all 12 quizzes with 4/5 or better", "Q12", () => C.WEEKS.every((w) => state.quiz[w.n] && state.quiz[w.n].best >= 4));
  badge("term-first", "Shell novice", "Complete a terminal mission", "$", () => Object.keys(state.missions).length >= 1);
  badge("term-all", "Shell pro", "Complete all 8 terminal missions", "$8", () => Object.keys(state.missions).length >= 8);
  badge("op-first", "Operator", "Clear the first Operation Blackout level", "OP", () => !!state.game.levels[1]);
  badge("op-stars", "Flawless", "Earn 3 stars on any Operation Blackout level", "3*", () => Object.values(state.game.levels).some((l) => l.stars === 3));
  badge("op-all", "Ghost", "Finish all 7 Operation Blackout levels", "GH", () => Object.keys(state.game.levels).length >= 7);
  badge("halfway", "Halfway", "Complete 45 days", "45", (c) => c.totals.days >= 45);
  badge("graduate", "Graduate", "Complete all 90 days", "90", (c) => c.totals.days >= 90);

  function afterChange() {
    const ctx = { totals: totals(), streaks: streaks() };
    const fresh = [];
    for (const b of BADGES) {
      if (!state.badges[b.id] && b.test(ctx)) {
        state.badges[b.id] = new Date().toISOString();
        fresh.push(b);
      }
    }
    return fresh;
  }

  /* ---------- settings ---------- */
  function setName(v) { state.name = v.slice(0, 40); save(300); }
  function setTheme(t) { state.theme = t === "light" ? "light" : "dark"; save(); emit("theme"); }
  function setReminder(patch) { Object.assign(state.reminder, patch); save(); emit("settings"); }
  function dismissInstallHint() { state.installHintDismissed = true; save(); emit("settings"); }

  /* ---------- export / import / reset ---------- */
  function exportData() {
    return JSON.stringify({ app: "cyberpath", version: VERSION, exportedAt: new Date().toISOString(), data: state }, null, 2);
  }
  function importData(text) {
    let parsed;
    try { parsed = JSON.parse(text); } catch (e) { throw new Error("That is not valid JSON. Paste or choose a file exported from CYBERPATH."); }
    if (!isObj(parsed) || parsed.app !== "cyberpath" || !isObj(parsed.data)) {
      throw new Error("This file was not exported from CYBERPATH.");
    }
    state = sanitize(parsed.data);
    afterChange();
    saveNow();
    emit("import");
  }
  function resetAll() {
    state = defaults();
    saveNow();
    emit("reset");
  }

  load();
  afterChange();

  window.Store = {
    get state() { return state; },
    get storageOk() { return storageOk; },
    BADGES, subscribe, flush, save,
    dateKey, todayKey,
    tasksDone, isTaskDone, dayPct, dayComplete, setTask, resetDay, firstOpenTask,
    weekStats, totals, currentDay, allDone,
    activityMap, streaks,
    projectState, toggleCheck, setProjectNotes, resetProject,
    recordQuiz, completeMission, recordLevel,
    createNote, getNote, updateNote, deleteNote, setDayNote,
    setName, setTheme, setReminder, dismissInstallHint,
    exportData, importData, resetAll,
  };
})();
