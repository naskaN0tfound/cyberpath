/* CYBERPATH app: router, views and interactions. State lives in store.js. */
(function () {
  "use strict";

  const C = window.CURRICULUM;
  const S = window.Store;
  const $ = (sel, root) => (root || document).querySelector(sel);
  const view = $("#view");

  const esc = (s) =>
    String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
  const fmtDate = (d, opts) => new Date(d).toLocaleDateString(undefined, opts || { month: "short", day: "numeric" });
  const fmtDateTime = (d) => new Date(d).toLocaleString(undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
  const plural = (n, w) => n + " " + w + (n === 1 ? "" : "s");

  function fmtMinutes(min) {
    const h = Math.floor(min / 60);
    const m = min % 60;
    if (!h) return m + "<small>m</small>";
    return h + "<small>h</small> " + (m ? m + "<small>m</small>" : "");
  }

  /* ---------- icons ---------- */
  const P = {
    back: "M15 18l-6-6 6-6",
    gear: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z",
    check: "M5 12.5l4.5 4.5L19 7.5",
    plus: "M12 5v14M5 12h14",
    search: "M11 19a8 8 0 1 1 0-16 8 8 0 0 1 0 16zM21 21l-4.3-4.3",
    trash: "M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3",
    ext: "M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5",
    next: "M5 12h14M13 6l6 6-6 6",
    prev: "M19 12H5M11 6l-6 6 6 6",
    chevR: "M9 6l6 6-6 6",
    down: "M12 4v12M6 11l6 6 6-6M5 20h14",
    up: "M12 20V8M6 13l6-6 6 6M5 4h14",
    reset: "M3 12a9 9 0 1 0 3-6.7M3 4v5h5",
  };
  const ico = (n) => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + P[n] + '"/></svg>';

  /* ---------- toast and modal ---------- */
  const toastEl = $("#toast");
  let toastTimer;
  function toast(msg, isErr) {
    toastEl.textContent = msg;
    toastEl.className = "toast show" + (isErr ? " err" : "");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (toastEl.className = "toast"), isErr ? 4200 : 2600);
  }
  function toastBadges(list) {
    if (list && list.length) toast("Badge earned: " + list.map((b) => b.name).join(", "));
  }

  const modalEl = $("#modal");
  function confirmBox(o) {
    return new Promise((resolve) => {
      modalEl.innerHTML =
        '<div class="box" role="dialog" aria-modal="true" aria-labelledby="mt"><h3 id="mt">' + esc(o.title) + "</h3><p>" + esc(o.text) +
        '</p><div class="btns"><button class="btn" data-m="no">Cancel</button><button class="btn ' + (o.danger ? "danger" : "primary") +
        '" data-m="yes">' + esc(o.ok || "Confirm") + "</button></div></div>";
      modalEl.hidden = false;
      const prevFocus = document.activeElement;
      const done = (v) => {
        modalEl.hidden = true;
        modalEl.innerHTML = "";
        modalEl.onclick = null;
        document.removeEventListener("keydown", onKey);
        if (prevFocus && prevFocus.focus) try { prevFocus.focus({ preventScroll: true }); } catch (e) {}
        resolve(v);
      };
      const onKey = (e) => { if (e.key === "Escape") done(false); };
      document.addEventListener("keydown", onKey);
      modalEl.onclick = (e) => {
        const b = e.target.closest("[data-m]");
        if (b) done(b.dataset.m === "yes");
        else if (e.target === modalEl) done(false);
      };
      $('[data-m="no"]', modalEl).focus();
    });
  }

  /* ---------- theme ---------- */
  function applyTheme() {
    const light = S.state.theme === "light";
    document.documentElement.setAttribute("data-theme", light ? "light" : "dark");
    const m = $("#themeColor");
    if (m) m.setAttribute("content", light ? "#f3f6f5" : "#050607");
  }

  /* ---------- environment ---------- */
  const isStandalone = () => window.navigator.standalone === true || window.matchMedia("(display-mode: standalone)").matches;
  const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  let deferredInstall = null;
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredInstall = e;
    if (route().name === "home") render(true);
  });
  window.addEventListener("appinstalled", () => { deferredInstall = null; toast("CYBERPATH installed"); render(true); });

  /* ---------- routing ---------- */
  function route() {
    const h = location.hash.replace(/^#\/?/, "");
    const parts = h.split("?");
    const seg = parts[0].split("/").filter(Boolean);
    return { name: seg[0] || "home", arg: seg[1], q: new URLSearchParams(parts[1] || "") };
  }
  const NAV_OF = { home: "home", settings: "home", roadmap: "roadmap", week: "roadmap", day: "roadmap", projects: "projects", project: "projects", resources: "resources", notes: "notes", note: "notes", lab: "lab", terminal: "lab", tool: "lab", quizzes: "lab", quiz: "lab", game: "home" };
  let lastKey = null;
  let editingNote = null;

  function leaveNoteEditor() {
    if (!editingNote) return;
    const n = S.getNote(editingNote);
    editingNote = null;
    if (n && !n.title.trim() && !n.body.trim()) S.deleteNote(n.id);
  }

  function render(keepScroll) {
    const r = route();
    if (r.name === "continue") {
      const d = S.currentDay();
      const t = S.firstOpenTask(d);
      location.replace("#/day/" + d + (t > 0 ? "?t=" + t : ""));
      return;
    }
    if (editingNote && !(r.name === "note" && r.arg === editingNote)) leaveNoteEditor();
    if (window.Game && r.name !== "game") window.Game.leave();
    const key = r.name + "/" + (r.arg || "");
    const y = keepScroll && key === lastKey ? window.scrollY : 0;

    let html;
    try {
      switch (r.name) {
        case "home": html = viewHome(); break;
        case "settings": html = viewSettings(); break;
        case "roadmap": html = viewRoadmap(); break;
        case "week": html = viewWeek(Number(r.arg)); break;
        case "day": html = viewDay(Number(r.arg)); break;
        case "projects": html = viewProjects(); break;
        case "project": html = viewProject(r.arg); break;
        case "resources": html = viewResources(); break;
        case "notes": html = viewNotes(); break;
        case "note": html = viewNote(r.arg); break;
        case "lab": case "terminal": case "tool": case "quizzes": case "quiz": html = window.Lab.html(r.name, r.arg); break;
        case "game": html = window.Game.html(r.arg); break;
        default: html = null;
      }
    } catch (e) {
      console.error(e);
      html = '<div class="empty"><h3>Something went wrong</h3><p>This page could not be shown.</p><p style="margin-top:14px"><a class="btn" href="#/home">Go home</a></p></div>';
    }
    if (html === null) { location.replace("#/home"); return; }
    view.innerHTML = html;
    lastKey = key;
    document.querySelectorAll("[data-nav]").forEach((a) => {
      const on = a.dataset.nav === NAV_OF[r.name];
      a.classList.toggle("on", on);
      if (on) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
    window.scrollTo(0, y);
    document.body.classList.toggle("gaming", r.name === "game");
    if (r.name === "game") window.Game.mount(r.arg);
    if (window.Lab && NAV_OF[r.name] === "lab") window.Lab.mount(r.name, r.arg);
    afterRender(r);
  }

  function afterRender(r) {
    const ring = $("#ringval");
    if (ring) requestAnimationFrame(() => (ring.style.strokeDashoffset = ring.dataset.to));
    if (r.name === "day" && r.q.get("t")) {
      const el = $("#task-" + r.q.get("t"));
      if (el) el.scrollIntoView({ block: "center" });
    }
    if (r.name === "note" && editingNote) {
      const n = S.getNote(editingNote);
      if (n && !n.title && !n.body) { const t = $("#ntitle"); if (t) t.focus(); }
    }
  }

  window.addEventListener("hashchange", () => render(false));

  /* =====================================================================
     HOME
     ===================================================================== */
  const calState = { month: new Date(new Date().getFullYear(), new Date().getMonth(), 1) };

  function reminderDue() {
    const r = S.state.reminder;
    if (!r.enabled) return false;
    const now = new Date();
    const [h, m] = r.time.split(":").map(Number);
    return now.getHours() * 60 + now.getMinutes() >= h * 60 + m && !S.streaks().activeToday && !S.allDone();
  }

  function ringHTML(pct) {
    const R = 52;
    const circ = 2 * Math.PI * R;
    const to = circ * (1 - pct / 100);
    return '<div class="ring" role="img" aria-label="' + pct + ' percent complete"><svg viewBox="0 0 124 124"><circle class="track" cx="62" cy="62" r="' + R + '" fill="none"/><circle id="ringval" class="val" cx="62" cy="62" r="' + R +
      '" fill="none" stroke="var(--accent)" stroke-dasharray="' + circ.toFixed(2) + '" style="stroke-dashoffset:' + circ.toFixed(2) + '" data-to="' + to.toFixed(2) +
      '"/></svg><div class="num"><div>' + pct + '%<small>COMPLETE</small></div></div></div>';
  }

  function viewHome() {
    const t = S.totals();
    const st = S.streaks();
    const day = S.currentDay();
    const d = C.DAYS[day - 1];
    const wk = C.WEEKS[d.week - 1];
    const ws = S.weekStats(wk.n);
    const finished = S.allDone();
    const started = t.tasks > 0;
    const nextTask = S.firstOpenTask(day);
    const name = S.state.name.trim();
    const hr = new Date().getHours();
    const greet = !started ? "Welcome" : hr < 12 ? "Good morning" : hr < 18 ? "Good afternoon" : "Good evening";

    let banners = "";
    if (!S.storageOk) banners += '<div class="banner warn" role="alert"><div><b>Progress cannot be saved.</b> Your browser is blocking storage (private mode?). Use Settings to export a backup.</div></div>';
    if (reminderDue()) banners += '<div class="banner"><div><b>Time to study.</b> Day ' + day + " is waiting. One hour is all it takes.</div></div>";
    if (!S.state.installHintDismissed && !isStandalone()) {
      if (deferredInstall) {
        banners += '<div class="banner"><div><b>Install CYBERPATH</b> for full-screen, offline use.<div style="margin-top:8px"><button class="btn small primary" data-act="install">Install app</button></div></div><button data-act="dismiss-install" aria-label="Dismiss">Hide</button></div>';
      } else if (isIOS()) {
        banners += '<div class="banner"><div><b>Install on iPhone:</b> tap the Share button in Safari, then <b>Add to Home Screen</b>.</div><button data-act="dismiss-install" aria-label="Dismiss">Hide</button></div>';
      }
    }

    const cta = finished
      ? '<a class="btn primary" href="#/roadmap"><span>Course complete<small>Review the roadmap</small></span>' + ico("next") + "</a>"
      : '<a class="btn primary" href="#/continue"><span>' + (started ? "Continue learning" : "Start learning") + "<small>Day " + day + " · " +
        (nextTask === -1 ? "Review" : C.TASKS[nextTask].type + " · " + C.TASKS[nextTask].minutes + " min") + "</small></span>" + ico("next") + "</a>";

    const cells = C.DAYS.map((x) => {
      const p = S.tasksDone(x.n);
      const cls = (p === 4 ? "full" : p > 0 ? "part" : "") + (x.n === day && !finished ? " now" : "");
      return '<a href="#/day/' + x.n + '" class="' + cls + '" aria-label="Day ' + x.n + ", " + S.dayPct(x.n) + ' percent">' + x.n + "</a>";
    }).join("");

    const earned = S.BADGES.filter((b) => S.state.badges[b.id]).length;
    const badges = S.BADGES.map((b) => {
      const on = !!S.state.badges[b.id];
      return '<button class="badge' + (on ? " on" : "") + '" data-act="badge" data-id="' + b.id + '" aria-label="' + esc(b.name) + (on ? ", earned" : ", locked") + '"><div class="hex">' + esc(b.mark) + '</div><div class="n">' + esc(b.name) + "</div></button>";
    }).join("");

    return (
      '<div class="top"><div class="grow"><div class="label"><b>CYBER</b>PATH</div><h1 class="title" style="margin-top:10px">' + greet + (name ? ", " + esc(name) : "") + "</h1>" +
      '<p class="muted sm" style="margin-top:4px">' + (finished ? "You finished all 90 days." : started ? "Keep the streak alive." : "90 days from beginner to ethical-hacking fundamentals.") + "</p></div>" +
      '<a class="icon-btn" href="#/settings" aria-label="Settings">' + ico("gear") + "</a></div>" +
      banners +
      '<div class="card"><div class="hero">' + ringHTML(t.pct) + '<div><div class="label">Day <b>' + day + "</b> / 90</div><h2>" + esc(d.title) + '</h2><div class="topic">Week ' + wk.n + " · " + esc(wk.title) + "</div></div></div></div>" +
      '<div class="cta">' + cta + "</div>" +
      '<a class="card gamecta" href="#/game"><span class="glitch xs" data-t="BLACKOUT">BLACKOUT</span><span class="gc-t"><b>Operation Blackout</b><span class="muted sm">A hacking game · ' + Object.keys(S.state.game.levels).length + " / 7 missions cleared</span></span>" + '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></a>' +
      '<div class="stats">' +
      '<div class="stat"><div class="label">Streak</div><div class="v">' + st.current + " <small>" + (st.current === 1 ? "day" : "days") + '</small></div><div class="s">Best ' + st.best + "</div></div>" +
      '<div class="stat"><div class="label">Study time</div><div class="v">' + fmtMinutes(t.minutes) + '</div><div class="s">' + plural(t.tasks, "task") + " done</div></div>" +
      '<div class="stat"><div class="label">Lessons</div><div class="v">' + t.days + " <small>/ 90</small></div><div class=\"s\">days completed</div></div>" +
      '<div class="stat"><div class="label">Week</div><div class="v">' + wk.n + " <small>/ 12</small></div><div class=\"s\">" + ws.pct + "% of " + esc(wk.title) + "</div></div></div>" +
      tipHTML() +
      '<h2 class="sec">Practice lab</h2><div class="labgrid"><a class="card" href="#/terminal"><b class="mono">&gt;_</b><h3>Terminal</h3><span class="muted sm">' + Object.keys(S.state.missions).length + ' / 8 missions</span></a><a class="card" href="#/lab"><b class="mono">&#9881;</b><h3>Tools</h3><span class="muted sm">6 visual helpers</span></a><a class="card" href="#/quizzes"><b class="mono">?</b><h3>Quizzes</h3><span class="muted sm">' + C.WEEKS.filter((w) => (S.state.quiz[w.n] || {}).best >= 4).length + ' / 12 passed</span></a></div>' +
      '<h2 class="sec">90-day map</h2><div class="map">' + cells + '</div><div class="legend"><span><i></i>Not started</span><span><i class="part"></i>In progress</span><span><i class="full"></i>Complete</span><span><i class="now"></i>Today\'s lesson</span></div>' +
      '<h2 class="sec">Study calendar</h2><div class="card" id="calbox">' + calHTML() + "</div>" +
      '<h2 class="sec">Badges · ' + earned + " / " + S.BADGES.length + '</h2><div class="badges">' + badges + "</div>" +
      '<p class="muted sm" style="margin-top:28px;text-align:center">Only practise on systems you own or authorised training platforms.</p>'
    );
  }

  /* ---------- hacker tip of the day ---------- */
  const tipState = { offset: 0 };
  function tipIndex() {
    const n = (window.TIPS || []).length || 1;
    const d = new Date();
    const doy = Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(d.getFullYear(), 0, 0)) / 86400000);
    return (doy + tipState.offset) % n;
  }
  function tipHTML() {
    if (!window.TIPS || !window.TIPS.length) return "";
    const t = window.TIPS[tipIndex()];
    return '<div class="card tip"><div class="row between"><span class="label"><b>Hacker tip</b> · ' + esc(t[0]) + '</span><button class="btn small ghost" data-act="tip-next">Another</button></div><p id="tiptext">' + esc(t[1]) + "</p></div>";
  }

  function calHTML() {
    const y = calState.month.getFullYear();
    const m = calState.month.getMonth();
    const lead = (new Date(y, m, 1).getDay() + 6) % 7;
    const days = new Date(y, m + 1, 0).getDate();
    const act = S.activityMap();
    const today = S.todayKey();
    let cells = ["M", "T", "W", "T", "F", "S", "S"].map((x) => '<div class="dow">' + x + "</div>").join("");
    for (let i = 0; i < lead; i++) cells += '<span class="e"></span>';
    for (let d = 1; d <= days; d++) {
      const k = S.dateKey(new Date(y, m, d));
      const c = act[k] || 0;
      cells += '<button class="' + (c ? "l" + Math.min(4, c) : "") + (k === today ? " today" : "") + '" data-act="cal-day" data-k="' + k + '" aria-label="' + fmtDate(new Date(y, m, d), { month: "long", day: "numeric" }) + ", " + plural(c, "task") + '">' + d + "</button>";
    }
    return '<div class="cal-head"><button class="icon-btn" data-act="cal-prev" aria-label="Previous month">' + ico("back") + "</button><b>" +
      calState.month.toLocaleDateString(undefined, { month: "long", year: "numeric" }) + '</b><button class="icon-btn" data-act="cal-next" aria-label="Next month">' + ico("chevR") + '</button></div><div class="cal">' + cells +
      '</div><div class="cal-note" id="calnote">' + plural(S.streaks().activeDays, "active study day") + " in total. Tap a day for details.</div>";
  }

  /* =====================================================================
     ROADMAP, WEEK, DAY
     ===================================================================== */
  function viewRoadmap() {
    const t = S.totals();
    const curWeek = C.DAYS[S.currentDay() - 1].week;
    let html = '<div class="top"><div class="grow"><div class="label">90-day plan</div><h1 class="title" style="margin-top:10px">Roadmap</h1></div></div>' +
      '<div class="card"><div class="row between"><span class="label">Overall</span><b class="mono">' + t.pct + '%</b></div><div class="bar" style="margin-top:10px"><i style="width:' + t.pct + '%"></i></div>' +
      '<p class="muted sm" style="margin-top:10px">' + t.days + " of 90 days complete</p></div>";
    C.MONTHS.forEach((mo) => {
      html += '<div class="month-h"><h2>Month ' + mo.n + ": " + esc(mo.title) + '</h2><span class="label">Weeks ' + mo.weeks[0] + "–" + mo.weeks[1] + "</span></div><div class=\"stack\">";
      C.WEEKS.filter((w) => w.n >= mo.weeks[0] && w.n <= mo.weeks[1]).forEach((w) => {
        const ws = S.weekStats(w.n);
        html += '<a class="card wk" href="#/week/' + w.n + '"><div class="n">W' + w.n + '</div><div><h3>' + esc(w.title) +
          (w.n === curWeek && !S.allDone() ? ' <span class="pill green" style="margin-left:6px">Now</span>' : "") + "</h3><p>" + esc(w.goal) +
          '</p><div class="bar"><i style="width:' + ws.pct + '%"></i></div></div><div class="pc">' + ws.pct + "%</div></a>";
      });
      html += "</div>";
    });
    return html;
  }

  function viewWeek(n) {
    if (!Number.isInteger(n) || n < 1 || n > 12) return null;
    const w = C.WEEKS[n - 1];
    const ws = S.weekStats(n);
    const cur = S.currentDay();
    const proj = C.PROJECTS.find((p) => p.id === w.project);
    const ps = S.projectState(proj.id);
    const rows = w.days.map((dn) => {
      const d = C.DAYS[dn - 1];
      const segs = [0, 1, 2, 3].map((i) => "<i" + (S.isTaskDone(dn, i) ? ' class="on"' : "") + "></i>").join("");
      return '<a class="card dayrow' + (dn === cur ? " now" : "") + '" href="#/day/' + dn + '"><div class="dn">D' + dn + "</div><div><h3>" + esc(d.title) + '</h3><div class="segs">' + segs + '</div></div><div class="pc">' + S.dayPct(dn) + "%</div></a>";
    }).join("");
    return (
      '<a class="back" href="#/roadmap">' + ico("back") + "Roadmap</a>" +
      '<div class="label">Week <b>' + n + "</b> · Days " + w.first + "–" + w.last + '</div><h1 class="title" style="margin:10px 0 8px">' + esc(w.title) + "</h1>" +
      '<p class="muted">' + esc(w.goal) + "</p>" +
      '<div class="card" style="margin-top:16px"><div class="row between"><span class="label">Week progress</span><b class="mono">' + ws.pct + '%</b></div><div class="bar" style="margin-top:10px"><i style="width:' + ws.pct + '%"></i></div><p class="muted sm" style="margin-top:10px">' + ws.daysComplete + " of " + ws.days + " days complete</p></div>" +
      (w.safety ? '<div class="banner warn" style="margin-top:10px"><div><b>Stay in bounds.</b> ' + esc(w.safety) + "</div></div>" : "") +
      '<h2 class="sec">Topics</h2><ul class="topics" style="margin-top:0">' + w.topics.map((t) => "<li>" + esc(t) + "</li>").join("") + "</ul>" +
      '<h2 class="sec">Daily lessons</h2><div class="stack">' + rows + "</div>" +
      '<h2 class="sec">Week project</h2><a class="card proj" href="#/project/' + proj.id + '"><div class="row wrap">' + diffPill(proj.difficulty) + '<span class="pill ' + statusClass(ps.status) + '">' + ps.status + "</span></div><h3>" + esc(proj.name) + "</h3><p>" + esc(proj.desc) + '</p><div class="bar"><i style="width:' + ps.pct + '%"></i></div></a>' +
      '<div class="pager">' + (n > 1 ? '<a class="btn" href="#/week/' + (n - 1) + '">' + ico("prev") + "Week " + (n - 1) + "</a>" : "<span></span>") + (n < 12 ? '<a class="btn" href="#/week/' + (n + 1) + '">Week ' + (n + 1) + ico("next") + "</a>" : "<span></span>") + "</div>"
    );
  }

  function viewDay(n) {
    if (!Number.isInteger(n) || n < 1 || n > 90) return null;
    const d = C.DAYS[n - 1];
    const w = C.WEEKS[d.week - 1];
    const done = S.tasksDone(n);
    const minsLeft = C.TASKS.reduce((a, t, i) => a + (S.isTaskDone(n, i) ? 0 : t.minutes), 0);
    const list = (arr) => '<ul class="topics" style="margin:8px 0 12px">' + arr.map((x) => "<li>" + esc(x) + "</li>").join("") + "</ul>";

    const tasks = C.TASKS.map((t, i) => {
      const isDone = S.isTaskDone(n, i);
      let body;
      if (t.key === "th") body = list(d.theory);
      else if (t.key === "pr") body = list(d.practical);
      else if (t.key === "pj") body = '<p class="d">' + esc(d.project) + '</p><p class="sm" style="margin:-4px 0 12px"><a class="mono" style="color:var(--blue)" href="#/project/' + w.project + '">Open the week project →</a></p>';
      else body = '<p class="d">' + esc(d.notesPrompt) + '</p><textarea id="daynote" placeholder="Your notes for day ' + n + '…" aria-label="Notes for day ' + n + '">' + esc(S.state.dayNotes[n] || "") + "</textarea>";
      return '<div class="task' + (isDone ? " done" : "") + '" id="task-' + i + '"><button class="check" data-act="task" data-i="' + i + '" aria-pressed="' + isDone + '" aria-label="' + (isDone ? "Mark " + t.type + " not done" : "Mark " + t.type + " done") + '">' + ico("check") + "</button><div>" +
        '<div class="row between wrap"><h3>' + t.type + '</h3><span class="pill' + (isDone ? " green" : "") + '">' + t.minutes + " min</span></div>" + body +
        '<div class="acts">' + (isDone ? '<button class="btn small ghost" data-act="task-reset" data-i="' + i + '">Reset task</button><span class="muted sm" style="align-self:center">Done ' + fmtDateTime(S.state.done[n][i]) + "</span>" : '<button class="btn small primary" data-act="task" data-i="' + i + '">Mark complete</button>') + "</div></div></div>";
    }).join("");

    const segs = [0, 1, 2, 3].map((i) => "<i" + (S.isTaskDone(n, i) ? ' class="on"' : "") + "></i>").join("");
    return (
      '<a class="back" href="#/week/' + w.n + '">' + ico("back") + "Week " + w.n + " · " + esc(w.title) + "</a>" +
      '<div class="dayhead"><div class="label">Day <b>' + n + "</b> / 90</div><h1 class=\"title\" style=\"margin:10px 0 12px\">" + esc(d.title) + '</h1><div class="segs">' + segs + '</div><div class="row between" style="margin-top:10px"><span class="muted sm">' +
      (done === 4 ? "All tasks complete" : done + " of 4 done · " + minsLeft + " min left") + '</span><b class="mono">' + S.dayPct(n) + "%</b></div></div>" +
      (w.safety ? '<div class="banner warn" style="margin-top:14px"><div><b>Stay in bounds.</b> ' + esc(w.safety) + "</div></div>" : "") +
      '<div class="stack" style="margin-top:16px">' + tasks + "</div>" +
      (done === 4 ? '<div class="done-banner"><h3>Day ' + n + " complete</h3><p class=\"muted sm\">" + (n < 90 ? "Nice work. Day " + (n + 1) + " is ready when you are." : "You finished the full 90-day path.") + "</p></div>" : "") +
      '<div class="pager">' + (n > 1 ? '<a class="btn" href="#/day/' + (n - 1) + '">' + ico("prev") + "Day " + (n - 1) + "</a>" : "<span></span>") + (n < 90 ? '<a class="btn' + (done === 4 ? " primary" : "") + '" href="#/day/' + (n + 1) + '">Day ' + (n + 1) + ico("next") + "</a>" : "<span></span>") + "</div>" +
      (done > 0 ? '<p style="text-align:center;margin-top:16px"><button class="btn small ghost" data-act="day-reset">Reset this day</button></p>' : "")
    );
  }

  /* =====================================================================
     PROJECTS
     ===================================================================== */
  const projFilter = { v: "All" };
  const diffPill = (d) => '<span class="pill ' + (d === "Beginner" ? "green" : d === "Intermediate" ? "blue" : "warn") + '">' + esc(d) + "</span>";
  const statusClass = (s) => (s === "Completed" ? "green" : s === "In progress" ? "blue" : "");

  function viewProjects() {
    const done = C.PROJECTS.filter((p) => S.projectState(p.id).pct === 100).length;
    const chips = ["All", "Not started", "In progress", "Completed"].map((f) => '<button class="chip' + (projFilter.v === f ? " on" : "") + '" data-act="proj-filter" data-v="' + f + '">' + f + "</button>").join("");
    const items = C.PROJECTS.map((p) => ({ p, s: S.projectState(p.id) })).filter((x) => projFilter.v === "All" || x.s.status === projFilter.v);
    const cards = items.length
      ? items.map(({ p, s }) =>
          '<a class="card proj" href="#/project/' + p.id + '"><div class="row wrap"><span class="pill">Week ' + p.week + "</span>" + diffPill(p.difficulty) + '<span class="pill ' + statusClass(s.status) + '">' + s.status + "</span></div><h3>" + esc(p.name) + "</h3><p>" + esc(p.desc) +
          '</p><div class="meta"><span class="muted">' + s.done + " / " + s.total + ' steps</span><span>' + s.pct + '%</span></div><div class="bar"><i style="width:' + s.pct + '%"></i></div></a>').join("")
      : '<div class="empty"><h3>Nothing here</h3><p>No projects match this filter.</p></div>';
    return '<div class="top"><div class="grow"><div class="label">' + done + " of " + C.PROJECTS.length + ' complete</div><h1 class="title" style="margin-top:10px">Projects</h1></div></div><div class="chips" style="margin-bottom:14px">' + chips + '</div><div class="stack">' + cards + "</div>";
  }

  function viewProject(id) {
    const p = C.PROJECTS.find((x) => x.id === id);
    if (!p) return null;
    const s = S.projectState(id);
    const items = p.checklist.map((t, i) =>
      '<button class="checkitem' + (s.checks[i] ? " done" : "") + '" data-act="pcheck" data-i="' + i + '" aria-pressed="' + !!s.checks[i] + '"><span class="check">' + ico("check") + '</span><span class="t">' + esc(t) + "</span></button>").join("");
    return (
      '<a class="back" href="#/projects">' + ico("back") + "Projects</a>" +
      '<div class="row wrap"><span class="pill">Week ' + p.week + "</span>" + diffPill(p.difficulty) + '<span class="pill ' + statusClass(s.status) + '" id="pstatus">' + s.status + '</span></div>' +
      '<h1 class="title" style="margin:12px 0 8px">' + esc(p.name) + '</h1><p class="muted">' + esc(p.desc) + "</p>" +
      '<div class="card" style="margin-top:16px"><div class="row between"><span class="label">Completion</span><b class="mono" id="ppct">' + s.pct + '%</b></div><div class="bar" style="margin-top:10px"><i id="pbar" style="width:' + s.pct + '%"></i></div></div>' +
      '<h2 class="sec">Checklist</h2><div class="card" style="padding:4px 10px">' + items + "</div>" +
      '<h2 class="sec">Notes</h2><textarea id="pnotes" placeholder="Links, findings, what to fix next…" aria-label="Project notes">' + esc(s.notes) + "</textarea>" +
      '<div class="row wrap" style="margin-top:16px"><a class="btn small" href="#/week/' + p.week + '">View week ' + p.week + '</a><button class="btn small danger" data-act="proj-reset">Reset project</button></div>'
    );
  }

  /* =====================================================================
     RESOURCES
     ===================================================================== */
  const resFilter = { v: "All" };
  function viewResources() {
    const cats = ["All"].concat(Array.from(new Set(C.RESOURCES.map((r) => r.category))));
    const chips = cats.map((c) => '<button class="chip' + (resFilter.v === c ? " on" : "") + '" data-act="res-filter" data-v="' + esc(c) + '">' + esc(c) + "</button>").join("");
    const cards = C.RESOURCES.filter((r) => resFilter.v === "All" || r.category === resFilter.v).map((r) =>
      '<div class="card res"><div class="row wrap"><span class="pill blue">' + esc(r.category) + '</span><span class="pill ' + (/paid/i.test(r.cost) ? "warn" : "green") + '">' + esc(r.cost) + "</span></div><h3>" + esc(r.name) + "</h3><p>" + esc(r.desc) + '</p><div class="cost">' + esc(r.note) +
      '</div><a class="btn" href="' + esc(r.url) + '" target="_blank" rel="noopener noreferrer">Open ' + esc(r.name.split(" ")[0]) + " " + ico("ext") + "</a></div>").join("");
    return '<div class="top"><div class="grow"><div class="label">Free learning platforms</div><h1 class="title" style="margin-top:10px">Resources</h1></div></div><div class="chips" style="margin-bottom:14px">' + chips + '</div><div class="stack">' + cards + "</div>";
  }

  /* =====================================================================
     NOTES
     ===================================================================== */
  const noteFilter = { q: "", cat: "All" };

  function notesListHTML() {
    const q = noteFilter.q.trim().toLowerCase();
    const list = S.state.notes
      .filter((n) => (noteFilter.cat === "All" || n.cat === noteFilter.cat) && (!q || (n.title + " " + n.body + " " + n.cat).toLowerCase().includes(q)))
      .sort((a, b) => b.updated - a.updated);
    if (!list.length) {
      return S.state.notes.length
        ? '<div class="empty"><h3>No matches</h3><p>Try a different search or category.</p></div>'
        : '<div class="empty"><h3>Your notebook is empty</h3><p>Tap + to write your first note. Commands, ideas and lab findings all belong here.</p></div>';
    }
    return '<div class="stack">' + list.map((n) =>
      '<a class="card note" href="#/note/' + n.id + '"><h3>' + esc(n.title.trim() || "Untitled note") + "</h3><p>" + esc(n.body.trim() || "No content") + '</p><div class="meta"><span class="pill">' + esc(n.cat) + "</span><span>" + fmtDate(n.updated) + "</span></div></a>").join("") + "</div>";
  }

  function purgeEmptyNotes() {
    S.state.notes
      .filter((n) => n.id !== editingNote && !n.title.trim() && !n.body.trim())
      .forEach((n) => S.deleteNote(n.id));
  }

  function viewNotes() {
    purgeEmptyNotes();
    const chips = ["All"].concat(C.NOTE_CATEGORIES).map((c) => '<button class="chip' + (noteFilter.cat === c ? " on" : "") + '" data-act="note-filter" data-v="' + esc(c) + '">' + esc(c) + "</button>").join("");
    return '<div class="top"><div class="grow"><div class="label">' + plural(S.state.notes.length, "note") + '</div><h1 class="title" style="margin-top:10px">Notebook</h1></div></div>' +
      '<div class="search">' + ico("search") + '<input class="field" id="nsearch" type="search" placeholder="Search notes" value="' + esc(noteFilter.q) + '" aria-label="Search notes" autocomplete="off"></div>' +
      '<div class="chips" style="margin-bottom:14px">' + chips + '</div><div id="nlist">' + notesListHTML() + "</div>" +
      '<button class="fab" data-act="note-new" aria-label="New note">' + ico("plus") + "</button>";
  }

  function viewNote(id) {
    const n = S.getNote(id);
    if (!n) return null;
    editingNote = id;
    return '<a class="back" href="#/notes">' + ico("back") + "Notebook</a>" +
      '<div class="editor"><input class="field title-in" id="ntitle" placeholder="Title" value="' + esc(n.title) + '" aria-label="Note title" maxlength="200" autocomplete="off">' +
      '<div class="row between" style="margin-bottom:12px"><select id="ncat" aria-label="Category" style="width:auto">' + C.NOTE_CATEGORIES.map((c) => "<option" + (c === n.cat ? " selected" : "") + ">" + esc(c) + "</option>").join("") + '</select><span class="saved ok" id="nsaved">Saved</span></div>' +
      '<textarea id="nbody" placeholder="Write here. Everything saves automatically." aria-label="Note body">' + esc(n.body) + "</textarea>" +
      '<div class="row between" style="margin-top:14px"><span class="muted sm">Created ' + fmtDate(n.created) + '</span><button class="btn small danger" data-act="note-delete">' + ico("trash") + "Delete</button></div></div>";
  }

  /* =====================================================================
     SETTINGS
     ===================================================================== */
  function viewSettings() {
    const s = S.state;
    const notifSupported = "Notification" in window;
    const perm = notifSupported ? Notification.permission : "unsupported";
    const offline = "serviceWorker" in navigator && navigator.serviceWorker.controller;
    return (
      '<a class="back" href="#/home">' + ico("back") + "Home</a><h1 class=\"title\" style=\"margin:4px 0 18px\">Settings</h1>" +
      '<div class="card set">' +
      '<div><h3>Your name</h3><p>Shown in the home greeting. Optional.</p><input class="field" id="sname" style="margin-top:10px" value="' + esc(s.name) + '" maxlength="40" placeholder="Name" autocomplete="off" aria-label="Your name"></div>' +
      '<div><h3>Theme</h3><p>Dark AMOLED is the default.</p><div class="seg" role="group" aria-label="Theme"><button class="' + (s.theme === "dark" ? "on" : "") + '" data-act="theme" data-v="dark" aria-pressed="' + (s.theme === "dark") + '">Dark</button><button class="' + (s.theme === "light" ? "on" : "") + '" data-act="theme" data-v="light" aria-pressed="' + (s.theme === "light") + '">Light</button></div></div>' +
      '<div><button class="tog" data-act="reminder-toggle" role="switch" aria-checked="' + s.reminder.enabled + '"><span><h3>Study reminder</h3><p>' +
      (perm === "unsupported" ? "Shows a reminder on the home screen when you open the app. System notifications need the app installed on the Home Screen (iOS 16.4 or later)."
        : perm === "denied" ? "Notifications are blocked in your browser settings. You will still see an in-app reminder."
        : "A nudge at your chosen time if you have not studied. It appears while the app is open; phones cannot schedule offline alerts without a server.") +
      '</p></span><span class="switch" aria-hidden="true" style="pointer-events:none" ' + 'aria-checked="' + s.reminder.enabled + '"></span></button>' +
      (s.reminder.enabled ? '<div class="row" style="margin-top:10px"><label class="muted sm" for="rtime">Remind me at</label><input class="field" type="time" id="rtime" value="' + esc(s.reminder.time) + '" style="width:auto"></div>' : "") + "</div>" +
      '<div><h3>Backup</h3><p>Export all progress, notes and project data as a JSON file, or restore from one.</p><div class="setbtns"><button class="btn" data-act="export">' + ico("down") + 'Export</button><button class="btn" data-act="import">' + ico("up") + "Import</button></div></div>" +
      '<div><h3>Install on iPhone</h3><ol class="topics" style="margin-top:8px"><li>Open this page in <b>Safari</b>.</li><li>Tap the <b>Share</b> button.</li><li>Choose <b>Add to Home Screen</b>, then <b>Add</b>.</li></ol><p style="margin-top:8px">' + (isStandalone() ? "You are running the installed app." : "Not installed yet.") + " Offline: " + (offline ? "ready" : "available after the first full load") + ".</p></div>" +
      '<div><h3>Reset all progress</h3><p>Deletes every completed task, note and project from this device.</p><button class="btn danger block" style="margin-top:12px" data-act="reset-all">' + ico("trash") + "Reset everything</button></div>" +
      "</div>" +
      '<p class="muted sm" style="margin-top:20px;text-align:center">CYBERPATH · all data stays on this device.<br>' + (navigator.storage && navigator.storage.persist ? "" : "") + "Practise only on systems you own or authorised training labs.</p>"
    );
  }

  async function doExport() {
    const text = S.exportData();
    const name = "cyberpath-backup-" + S.todayKey() + ".json";
    try {
      if (window.matchMedia("(pointer: coarse)").matches && navigator.canShare && window.File) {
        const file = new File([text], name, { type: "application/json" });
        if (navigator.canShare({ files: [file] })) {
          await navigator.share({ files: [file], title: "CYBERPATH backup" });
          toast("Backup ready");
          return;
        }
      }
    } catch (e) {
      if (e && e.name === "AbortError") return;
    }
    try {
      const url = URL.createObjectURL(new Blob([text], { type: "application/json" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      toast("Backup downloaded");
    } catch (e) {
      toast("Could not create the backup file", true);
    }
  }

  function readFile(file) {
    return new Promise((resolve, reject) => {
      const fr = new FileReader();
      fr.onload = () => resolve(String(fr.result));
      fr.onerror = () => reject(new Error("Could not read that file."));
      fr.readAsText(file);
    });
  }

  $("#importFile").addEventListener("change", async (e) => {
    const file = e.target.files && e.target.files[0];
    e.target.value = "";
    if (!file) return;
    if (file.size > 8 * 1024 * 1024) { toast("That file is too large to be a CYBERPATH backup.", true); return; }
    try {
      const text = await readFile(file);
      const parsed = JSON.parse(text);
      if (!parsed || parsed.app !== "cyberpath" || !parsed.data) throw new Error("This file was not exported from CYBERPATH.");
      const ok = await confirmBox({ title: "Replace current progress?", text: "Importing replaces everything on this device with the contents of " + file.name + ".", ok: "Import", danger: true });
      if (!ok) return;
      S.importData(text);
      toast("Progress imported");
    } catch (err) {
      toast(err instanceof SyntaxError ? "That is not valid JSON." : err.message, true);
    }
  });

  /* ---------- reminders ---------- */
  async function notify(body) {
    try {
      if ("Notification" in window && Notification.permission === "granted" && "serviceWorker" in navigator) {
        const reg = await navigator.serviceWorker.ready;
        await reg.showNotification("CYBERPATH", { body, icon: "icons/icon-192.png", badge: "icons/favicon-32.png", tag: "cyberpath-reminder" });
        return;
      }
    } catch (e) {}
    toast(body);
  }
  function checkReminder() {
    if (!reminderDue()) return;
    const today = S.todayKey();
    if (S.state.reminder.lastShown === today) return;
    S.state.reminder.lastShown = today;
    S.save();
    notify("Time to study. Day " + S.currentDay() + " is waiting.");
    if (route().name === "home") render(true);
  }

  /* =====================================================================
     EVENTS
     ===================================================================== */
  document.addEventListener("click", async (e) => {
    const el = e.target.closest("[data-act]");
    if (!el) return;
    const act = el.dataset.act;
    const r = route();
    const day = Number(r.arg);

    switch (act) {
      case "task": {
        const i = Number(el.dataset.i);
        const was = S.isTaskDone(day, i);
        const before = S.dayComplete(day);
        const nb = S.setTask(day, i, !was);
        render(true);
        if (!was && !before && S.dayComplete(day)) toast("Day " + day + " complete!");
        toastBadges(nb);
        break;
      }
      case "task-reset":
        S.setTask(day, Number(el.dataset.i), false);
        render(true);
        toast("Task reset");
        break;
      case "day-reset":
        if (await confirmBox({ title: "Reset day " + day + "?", text: "All four tasks for this day will be marked as not done. Your notes are kept.", ok: "Reset day", danger: true })) {
          S.resetDay(day);
          render(true);
          toast("Day reset");
        }
        break;
      case "pcheck": {
        const nb = S.toggleCheck(r.arg, Number(el.dataset.i));
        const scroll = window.scrollY;
        render(true);
        window.scrollTo(0, scroll);
        toastBadges(nb);
        break;
      }
      case "proj-reset":
        if (await confirmBox({ title: "Reset this project?", text: "The checklist and project notes will be cleared.", ok: "Reset project", danger: true })) {
          S.resetProject(r.arg);
          render(true);
          toast("Project reset");
        }
        break;
      case "proj-filter": projFilter.v = el.dataset.v; render(true); break;
      case "res-filter": resFilter.v = el.dataset.v; render(true); break;
      case "note-filter": noteFilter.cat = el.dataset.v; render(true); break;
      case "note-new": {
        const n = S.createNote(noteFilter.cat !== "All" ? noteFilter.cat : "General");
        location.hash = "#/note/" + n.id;
        break;
      }
      case "note-delete":
        if (await confirmBox({ title: "Delete this note?", text: "This cannot be undone.", ok: "Delete", danger: true })) {
          const id = editingNote;
          editingNote = null;
          S.deleteNote(id);
          location.hash = "#/notes";
          toast("Note deleted");
        }
        break;
      case "cal-prev": calState.month = new Date(calState.month.getFullYear(), calState.month.getMonth() - 1, 1); $("#calbox").innerHTML = calHTML(); break;
      case "cal-next": calState.month = new Date(calState.month.getFullYear(), calState.month.getMonth() + 1, 1); $("#calbox").innerHTML = calHTML(); break;
      case "cal-day": {
        const c = S.activityMap()[el.dataset.k] || 0;
        $("#calnote").textContent = fmtDate(el.dataset.k + "T12:00:00", { weekday: "long", month: "long", day: "numeric" }) + ": " + (c ? plural(c, "task") + " completed" : "no activity");
        break;
      }
      case "badge": {
        const b = S.BADGES.find((x) => x.id === el.dataset.id);
        const ts = S.state.badges[b.id];
        toast(b.name + ": " + b.desc + (ts ? " (earned " + fmtDate(ts) + ")" : ""));
        break;
      }
      case "tip-next": {
        tipState.offset++;
        const t = window.TIPS[tipIndex()];
        $("#tiptext").textContent = t[1];
        $(".tip .label").innerHTML = "<b>Hacker tip</b> · " + esc(t[0]);
        break;
      }
      case "dismiss-install": S.dismissInstallHint(); render(true); break;
      case "install":
        if (deferredInstall) {
          deferredInstall.prompt();
          try { await deferredInstall.userChoice; } catch (err) {}
          deferredInstall = null;
          render(true);
        }
        break;
      case "theme": S.setTheme(el.dataset.v); applyTheme(); render(true); break;
      case "reminder-toggle": {
        const enable = !S.state.reminder.enabled;
        if (enable && "Notification" in window && Notification.permission === "default") {
          try { await Notification.requestPermission(); } catch (err) {}
        }
        S.setReminder({ enabled: enable, lastShown: "" });
        render(true);
        toast(enable ? "Reminder on" : "Reminder off");
        checkReminder();
        break;
      }
      case "export": doExport(); break;
      case "import": $("#importFile").click(); break;
      case "reset-all":
        if (await confirmBox({ title: "Reset all progress?", text: "This permanently deletes your progress, notes, projects and badges from this device. Export a backup first if you might want them back.", ok: "Reset everything", danger: true })) {
          S.resetAll();
          toast("All progress reset");
        }
        break;
    }
  });

  document.addEventListener("input", (e) => {
    const t = e.target;
    const r = route();
    switch (t.id) {
      case "daynote": S.setDayNote(Number(r.arg), t.value); break;
      case "pnotes": S.setProjectNotes(r.arg, t.value); break;
      case "sname": S.setName(t.value); break;
      case "nsearch": noteFilter.q = t.value; $("#nlist").innerHTML = notesListHTML(); break;
      case "ntitle": case "nbody": {
        if (!editingNote) break;
        const sv = $("#nsaved");
        S.updateNote(editingNote, t.id === "ntitle" ? { title: t.value } : { body: t.value });
        if (sv) { sv.textContent = "Saved"; sv.className = "saved ok"; }
        break;
      }
    }
  });

  document.addEventListener("change", (e) => {
    const t = e.target;
    if (t.id === "ncat" && editingNote) S.updateNote(editingNote, { cat: t.value });
    if (t.id === "rtime" && /^\d{2}:\d{2}$/.test(t.value)) { S.setReminder({ time: t.value, lastShown: "" }); checkReminder(); }
  });

  /* Hide the bottom bar while the keyboard is open. */
  const isField = (el) => el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName);
  document.addEventListener("focusin", (e) => { if (isField(e.target) && e.target.type !== "file") document.body.classList.add("kb"); });
  document.addEventListener("focusout", () => setTimeout(() => { if (!isField(document.activeElement)) document.body.classList.remove("kb"); }, 60));

  /* Save before the app is backgrounded or closed. */
  document.addEventListener("visibilitychange", () => { if (document.hidden) S.flush(); else checkReminder(); });
  window.addEventListener("pagehide", () => S.flush());

  window.addEventListener("online", () => toast("Back online"));
  window.addEventListener("offline", () => toast("You are offline. Everything still works."));

  S.subscribe((kind) => {
    if (kind === "import" || kind === "reset") {
      applyTheme();
      calState.month = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
      if (location.hash !== "#/home" && location.hash !== "") location.hash = "#/home"; else render(false);
    }
  });

  /* ---------- service worker ---------- */
  if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1")) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("sw.js").catch((err) => console.warn("CYBERPATH: service worker not registered", err));
    });
  }

  window.App = { toast, toastBadges, render };

  /* ---------- boot ---------- */
  applyTheme();
  render(false);
  checkReminder();
  setInterval(checkReminder, 60000);
})();
