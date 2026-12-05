/* OPERATION BLACKOUT: a story game on top of the practice-terminal engine.
   You play GHOST, an authorised tester hired by a FICTIONAL power company. Every host, scan, password and
   "attack" is simulated inside this page. Nothing touches a real network or device. */
(function () {
  "use strict";

  const S = window.Store;
  const LG = () => window.Lab.game;
  const $ = (sel, root) => (root || document).querySelector(sel);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const sleep = (ms) => new Promise((r) => setTimeout(r, reduced() ? 0 : ms));
  const app = () => window.App || {};

  /* ---------------------------------------------------------------------
     Story content
     --------------------------------------------------------------------- */
  const CONTRACT =
    "CONTRACT #0447  --  VOLTARA GRID CO. (fictional)\n" +
    "Authorised penetration test. Signed: N. Vasquez, CISO.\n\n" +
    "SCOPE (the ONLY systems you may touch):\n" +
    "  10.13.37.5   web01      customer portal + ops server\n" +
    "  10.13.37.9   grid-ctl   grid control gateway\n\n" +
    "RULES: no real data leaves the range. Never destroy anything.\n" +
    "       Stop and report if anything is out of scope.\n";

  const WORDS = ["123456", "password", "qwerty", "letmein", "welcome1", "iloveyou", "admin123", "sunshine", "princess", "football", "monkey", "shadow", "master", "superman", "batman", "trustno1", "hello123", "freedom", "whatever", "passw0rd", "starwars", "dragon", "dragon123", "summer2024", "abc12345", "mustang", "baseball", "michael", "access", "flower"];
  const DRAGON_HASH = "c20cf9879666a76500bb136af3d0cf4d15683064b3ef5bdad5ced4ca083926ba";

  function authLog() {
    const L = [];
    L.push("Dec  3 18:02:11 web01 sshd[611]: Accepted publickey for admin from 10.13.37.2 port 50122 ssh2");
    const users = ["root", "admin", "oracle", "postgres", "admin", "root", "test", "admin", "ubuntu", "admin", "root", "admin"];
    users.forEach((u, i) => L.push("Dec  4 02:11:" + String(3 + i * 2).padStart(2, "0") + " web01 sshd[8" + (11 + i) + "]: Failed password for " + u + " from 203.0.113.77 port " + (40122 + i * 7) + " ssh2"));
    L.push("Dec  4 02:14:09 web01 sshd[844]: Accepted password for admin from 203.0.113.77 port 40199 ssh2");
    L.push("Dec  4 02:14:31 web01 sshd[844]: pam_unix(sshd:session): session opened for user admin");
    L.push("Dec  4 09:30:41 web01 sshd[902]: Accepted publickey for admin from 10.13.37.2 port 50188 ssh2");
    return L.join("\n") + "\n";
  }

  function localFS(extra) {
    const D = LG().D, F = LG().F;
    const home = Object.assign({ "contract.txt": F(CONTRACT), "notes.txt": F("GHOST field notes\n- always check scope first\n- write everything down\n") }, extra || {});
    return D({ home: D({ learner: D(home) }) });
  }
  function serverFS(o) {
    const D = LG().D, F = LG().F;
    const home = { "notes.txt": F("TODO: rotate the admin password.\nTODO: stop reusing it on other systems.\n") };
    if (o.flag) home["flag.txt"] = F("FLAG{weak_passwords_fall_fast}\nA guessable password is a front door left open.\n");
    if (o.key) home["backup.key"] = F("FLAG{chmod_is_the_key_to_the_kingdom}\n-----BEGIN PRETEND KEY-----\nnot a real key\n-----END PRETEND KEY-----\n", "000");
    return D({
      home: D({ learner: D(home) }),
      var: D({ log: D({ "auth.log": F(authLog()), syslog: F("Dec  4 02:00:01 web01 CRON[501]: (root) CMD (backup.sh)\nDec  4 03:00:01 web01 CRON[612]: (root) CMD (logrotate)\n") }) }),
      etc: D({ hostname: F("web01\n") }),
    });
  }

  const sh = (re) => (c) => c.ok && re.test(c.cmd);
  const submitOk = (c) => /^submit\b/.test(c.cmd) && c.out.indexOf("ACCEPTED") >= 0;
  const INJ = /'\s*(or\s|--|;)/i;

  const LEVELS = [
    {
      id: 1, code: "BOOT SEQUENCE", concept: "Linux navigation and contracts", week: 2,
      cmds: [], chips: ["ls -a", "cat contract.txt", "cat .oracle"],
      brief: [
        "ORACLE> Ghost. Good, you're awake.",
        "ORACLE> Voltara Grid Co. powers the whole city. A criminal crew called BLACKOUT is probing them right now.",
        "ORACLE> Voltara hired us to break in first, legally, and find the holes before BLACKOUT does.",
        "ORACLE> Step one is boring but vital: read your contract. It says exactly what you may touch.",
      ],
      build: () => ({ fs: localFS({ ".oracle": LG().F("ORACLE: Welcome aboard, Ghost.\nCodeword confirmed: GHOSTLIGHT.\nNext we map the network. Stay inside the scope.\n"), tools: LG().D({ "readme.txt": LG().F("Your toolkit grows as the operation does.\n") }) }) }),
      steps: [
        { t: "List ALL files in your folder, hidden ones too: ls -a", h: "Names starting with a dot are hidden. The flag -a means 'all'. Type: ls -a", ck: sh(/^ls\s+-\w*a/), o: "Nice. Dotfiles hide from a plain ls." },
        { t: "Read the contract: cat contract.txt", h: "cat prints a file. Type: cat contract.txt", ck: sh(/^cat\s+(\.\/|~\/)?contract\.txt\b/), o: "Two targets in scope. Anything else is off limits. Always." },
        { t: "Read the hidden file: cat .oracle", h: "Same command, hidden file name. Type: cat .oracle", ck: sh(/^cat\s+(\.\/|~\/)?\.oracle\b/), o: "Link confirmed. Let's go to work." },
      ],
      debrief: ["ls -a reveals hidden dotfiles.", "cat prints a file.", "A signed contract and scope make hacking legal. Without them it is a crime."],
    },
    {
      id: 2, code: "SCOPE CHECK", concept: "Networking and scope", week: 1,
      cmds: ["scan", "submit"], chips: ["scan 10.13.37.0/24", "scan 10.13.37.5", "cat contract.txt", "submit "],
      brief: [
        "ORACLE> Time to map the range. A scan shows which hosts are alive and which doors, called ports, are open.",
        "ORACLE> Voltara's training network is 10.13.37.0/24. It is all simulated, but treat it like it's real.",
        "ORACLE> Scope first, always. Scanning something you don't have permission for is illegal, even if it's 'just a scan'.",
      ],
      build: () => ({ fs: localFS() }),
      steps: [
        { t: "Scan the whole range: scan 10.13.37.0/24", h: "/24 means 256 addresses. Type: scan 10.13.37.0/24", ck: (c) => c.ok && /^scan\s+10\.13\.37\.0\/24/.test(c.cmd), o: "Three hosts answered. Now, which ones are ours?" },
        { t: "Scan the web server: scan 10.13.37.5", h: "Type: scan 10.13.37.5", ck: (c) => c.ok && /^scan\s+10\.13\.37\.5\b/.test(c.cmd), o: "SSH and HTTP open. Classic web server." },
        { t: "One host in that range is NOT in your contract. Submit its IP: submit <ip>", answer: "10.13.37.66", h: "Run cat contract.txt. Only two IPs are in scope. Which scanned host is missing from it?", ck: submitOk, o: "Correct. That printer belongs to Hartley Print Co. Touching it would be a crime, not a test." },
      ],
      debrief: ["A scan lists live hosts and open ports.", "Scope is the list of systems you are allowed to test. Stay inside it.", "A /24 network has 256 addresses (254 usable hosts)."],
    },
    {
      id: 3, code: "WEAK LOCK", concept: "Passwords and hashing", week: 4,
      cmds: ["crack", "connect"], chips: ["cat loot/hash.txt", "crack ", "connect admin@10.13.37.5 ", "cat flag.txt"],
      brief: [
        "ORACLE> We lifted a password hash for the admin account on web01. A hash is a one-way fingerprint of a password.",
        "ORACLE> You can't reverse it. But if the password is weak, you can guess it and compare fingerprints.",
        "ORACLE> That's exactly how real criminals break in. Let's show Voltara how fast it happens.",
      ],
      build: () => ({ fs: localFS({ loot: LG().D({ "hash.txt": LG().F("account: admin@10.13.37.5\nsha256:  " + DRAGON_HASH + "\n") }), "wordlist.txt": LG().F(WORDS.join("\n") + "\n") }) }),
      steps: [
        { t: "Read the stolen hash: cat loot/hash.txt", h: "Type: cat loot/hash.txt", ck: sh(/^cat\s+.*hash\.txt/), o: "A 64-character SHA-256 fingerprint. Now let's guess." },
        { t: "Crack it with the wordlist: crack <hash>", h: "Copy the long sha256 value from hash.txt, then type: crack c20cf98...", ck: (c) => c.ok && /^crack\b/.test(c.cmd) && c.out.indexOf("CRACKED") >= 0, o: "Seconds. A strong passphrase would have held for centuries." },
        { t: "Log in: connect admin@10.13.37.5 <password>", h: "Use the cracked password: connect admin@10.13.37.5 dragon123", ck: (c) => c.ok && /^connect\b/.test(c.cmd) && c.out.indexOf("ACCESS GRANTED") >= 0, o: "You're in. Look around." },
        { t: "Read the flag on the server: cat flag.txt", h: "Type: cat flag.txt", ck: (c) => c.ok && /^cat\b.*flag\.txt/.test(c.cmd) && c.out.indexOf("FLAG{") >= 0, o: "Flag captured. The admin password fell in seconds." },
      ],
      debrief: ["Weak passwords are guessed from wordlists in seconds.", "Use long random passphrases and a password manager, plus 2FA.", "Servers should store slow, salted hashes (bcrypt or Argon2), not plain SHA-256."],
    },
    {
      id: 4, code: "LOCKED DOWN", concept: "Linux file permissions", week: 2,
      cmds: [], chips: ["ls -l", "cat backup.key", "chmod 600 backup.key"], start: "server",
      brief: [
        "ORACLE> You're on web01 as admin, thanks to that weak password.",
        "ORACLE> There's a backup key in your home folder, but somebody locked it down hard.",
        "ORACLE> Permissions decide who can read, write and run what. You own this file, so you can change them.",
      ],
      build: () => ({ fs: serverFS({ key: true }), user: "admin", host: "web01" }),
      steps: [
        { t: "List files with permissions: ls -l", h: "Type: ls -l  (look at the first column of backup.key)", ck: sh(/^ls\s+-\w*l/), o: "Mode ---------- means nobody can do anything. Not even the owner." },
        { t: "Try to read the key: cat backup.key", h: "Type: cat backup.key. It will fail, and that is the point.", ck: (c) => !c.ok && /^cat\b.*backup\.key/.test(c.cmd), o: "Denied. As expected." },
        { t: "You own it, so fix it: chmod 600 backup.key", h: "600 = owner can read and write, nobody else gets anything. Type: chmod 600 backup.key", ck: (c) => { const n = LG().node("/home/learner/backup.key"); return c.ok && /^chmod\b/.test(c.cmd) && !!n && (Number(n.m.charAt(0)) & 4) !== 0; }, o: "Permissions fixed. Try the read again." },
        { t: "Read it again: cat backup.key", h: "Type: cat backup.key", ck: (c) => c.ok && /^cat\b.*backup\.key/.test(c.cmd) && c.out.indexOf("FLAG{") >= 0, o: "Key recovered. Voltara needs to lock this down properly." },
      ],
      debrief: ["ls -l shows the owner, group and others permissions.", "chmod 600 means owner read/write only. It is the right mode for private keys.", "Least privilege: give each user and file only the access that is needed."],
    },
    {
      id: 5, code: "LOG HUNTER", concept: "Logs and detection", week: 8,
      cmds: ["submit"], chips: ["grep Failed /var/log/auth.log", "grep Accepted /var/log/auth.log", "submit "], start: "server",
      brief: [
        "ORACLE> Wait. This server's been getting hammered. Somebody else has been knocking on the door.",
        "ORACLE> Defenders live in the logs. Every login attempt leaves a line behind.",
        "ORACLE> Find who is attacking web01 and whether they got in.",
      ],
      build: () => ({ fs: serverFS({}), user: "admin", host: "web01" }),
      steps: [
        { t: "Search the auth log for failed logins: grep Failed /var/log/auth.log", h: "grep searches for text. Type: grep Failed /var/log/auth.log", ck: (c) => c.ok && /^grep\b.*Failed/.test(c.cmd) && c.out.indexOf("Failed") >= 0, o: "A dozen failures from one address in under half a minute. That's a brute-force attack." },
        { t: "Now see who actually got in: grep Accepted /var/log/auth.log", h: "Type: grep Accepted /var/log/auth.log", ck: (c) => c.ok && /^grep\b.*Accepted/.test(c.cmd) && c.out.indexOf("Accepted") >= 0, o: "The same address got in with a password right after the failures. Not good." },
        { t: "Submit the attacker's IP address: submit <ip>", answer: "203.0.113.77", h: "Look for the address that appears in both the Failed lines and an Accepted password line.", ck: submitOk, o: "That's our intruder. Voltara needs to block that address and change that password." },
      ],
      debrief: ["Many failed logins then a success is the classic brute-force pattern.", "Defences: rate limiting, fail2ban, strong passwords and multi-factor auth.", "grep and log files are a defender's best friends."],
    },
    {
      id: 6, code: "INPUT TRUST", concept: "SQL injection (concept)", week: 6,
      cmds: ["portal", "patch"], chips: ["portal admin wrongpass", "portal admin \"' OR '1'='1\"", "patch"],
      brief: [
        "ORACLE> Voltara's customer portal pastes whatever you type straight into a database query. That's a classic mistake.",
        "ORACLE> If your input contains database code, the database may run it. That is SQL injection, and it is still a top web flaw.",
        "ORACLE> Here's a training copy of the portal. Break it, then fix it. Defenders do both.",
      ],
      build: () => ({ fs: localFS() }),
      steps: [
        { t: "Try a normal wrong login: portal admin wrongpass", h: "Type: portal admin wrongpass", ck: (c) => /^portal\b/.test(c.cmd) && c.out.indexOf("LOGIN FAILED") >= 0, o: "Rejected, as it should be. Look at the SQL query it built." },
        { t: "Inject code as the password: portal admin \"' OR '1'='1\"", h: "The double quotes protect the single quotes. Type: portal admin \"' OR '1'='1\"", ck: (c) => /^portal\b/.test(c.cmd) && c.out.indexOf("LOGIN SUCCESS") >= 0, o: "In. The database saw OR '1'='1', which is always true, so the password check vanished." },
        { t: "Now play defender and fix it: patch", h: "Type: patch  (switches the portal to parameterised queries)", ck: (c) => /^patch\b/.test(c.cmd) && c.out.indexOf("PATCHED") >= 0, o: "Patched. User input is now data, never code." },
        { t: "Replay the same attack and watch it fail: portal admin \"' OR '1'='1\"", h: "Same command as before.", ck: (c) => /^portal\b/.test(c.cmd) && G.patched && c.out.indexOf("LOGIN FAILED") >= 0 && INJ.test(c.cmd), o: "Blocked. That is what a good fix looks like." },
      ],
      debrief: ["SQL injection happens when user input is mixed into database code.", "The fix: parameterised queries (prepared statements).", "Also validate input on the server and give the database account the least privilege."],
    },
    {
      id: 7, code: "THE GRID", concept: "Network traffic, TLS and reporting", week: 7,
      cmds: ["scan", "capture", "unlock", "report"], chips: ["scan 10.13.37.9", "capture", "grep -i pass capture.txt", "unlock ", "report"],
      brief: [
        "ORACLE> This is it. grid-ctl at 10.13.37.9 controls the breakers for 40,000 homes. In this lab, all simulated.",
        "ORACLE> We have a mirror port on the Voltara LAN, with permission. Packet captures show what really crosses the wire.",
        "ORACLE> Some systems still send secrets in clear text. Find one, open the control gateway, then do the most important part: write the report.",
      ],
      build: () => ({ fs: localFS() }),
      steps: [
        { t: "Scan the control gateway: scan 10.13.37.9", h: "Type: scan 10.13.37.9", ck: (c) => c.ok && /^scan\s+10\.13\.37\.9\b/.test(c.cmd), o: "A control protocol and a web management port. Let's see who talks to it." },
        { t: "Capture network traffic: capture", h: "Type: capture  (it also saves the packets to capture.txt)", ck: sh(/^capture\b/), o: "Packets saved to capture.txt. Search them." },
        { t: "Search the capture for passwords: grep -i pass capture.txt", h: "Type: grep -i pass capture.txt", ck: (c) => c.ok && /^grep\b.*capture\.txt/.test(c.cmd) && c.out.indexOf("pass=") >= 0, o: "A password sent over plain HTTP. Anyone on the network could read it." },
        { t: "Use it to open the gateway: unlock <password>", h: "The password is in the HTTP line after pass= . Type: unlock <password>", ck: (c) => /^unlock\b/.test(c.cmd) && c.out.indexOf("UNLOCKED") >= 0, o: "Access to the breakers, in a simulation. You won't pull the switch. You'll write it up." },
        { t: "Write your findings: report", h: "Type: report", ck: (c) => /^report\b/.test(c.cmd) && c.out.indexOf("REPORT COMPLETE") >= 0, o: "Findings documented, fixes recommended, scope respected. That is a professional job." },
      ],
      debrief: ["HTTP sends data in clear text. HTTPS (TLS) encrypts it. Enforce HTTPS everywhere.", "Wireshark-style captures and filters (like grep here) reveal what really crosses the network.", "A test is only valuable with a report: finding, severity, impact and fix."],
    },
  ];

  const RANKS = [[0, "ROOKIE"], [3, "OPERATOR"], [8, "SPECTER"], [14, "PHANTOM"], [19, "GHOST"]];

  /* ---------------------------------------------------------------------
     Game state
     --------------------------------------------------------------------- */
  const G = {
    seen: false, screen: "menu", level: 0, phase: "", step: 0, trace: 0, lines: [], user: "learner", host: "kali", fs: null, local: null,
    over: null, result: null, patched: false, busy: false, paused: false, mounted: false, tick: 0, typers: [], rain: null, cwdParts: null, briefLines: null,
  };
  const LV = () => LEVELS[G.level - 1];
  const tokenize = (s) => { const out = []; const re = /"([^"]*)"|'([^']*)'|(\S+)/g; let m; while ((m = re.exec(s))) out.push(m[1] !== undefined ? m[1] : m[2] !== undefined ? m[2] : m[3]); return out; };
  const totalStars = () => Object.values(S.state.game.levels).reduce((a, l) => a + l.stars, 0);
  function rank() {
    const st = totalStars();
    let cur = RANKS[0], next = null;
    RANKS.forEach((r, i) => { if (st >= r[0]) { cur = r; next = RANKS[i + 1] || null; } });
    return { name: cur[1], next };
  }

  /* ---------------------------------------------------------------------
     Visual effects
     --------------------------------------------------------------------- */
  function stopRain() { if (G.rain) { clearInterval(G.rain.t); window.removeEventListener("resize", G.rain.rs); G.rain = null; } }
  function startRain() {
    stopRain();
    const cv = $("#rain");
    if (!cv) return;
    const ctx = cv.getContext("2d");
    const fs = 16;
    const chars = "ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉ0123456789ABCDEF<>/\\|".split("");
    let w, h, cols, drops;
    const size = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      w = window.innerWidth; h = window.innerHeight;
      cv.width = w * dpr; cv.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cols = Math.ceil(w / fs);
      drops = Array.from({ length: cols }, () => Math.floor(Math.random() * -30));
      ctx.fillStyle = "#000"; ctx.fillRect(0, 0, w, h);
    };
    const frame = () => {
      ctx.fillStyle = "rgba(0,0,0,0.09)";
      ctx.fillRect(0, 0, w, h);
      ctx.font = fs + "px monospace";
      for (let i = 0; i < cols; i++) {
        const y = drops[i] * fs;
        if (y > 0) {
          ctx.fillStyle = "#c8ffe4";
          ctx.fillText(chars[(Math.random() * chars.length) | 0], i * fs, y);
          ctx.fillStyle = "#00ff88";
          ctx.fillText(chars[(Math.random() * chars.length) | 0], i * fs, y - fs);
        }
        if (y > h && Math.random() > 0.975) drops[i] = 0;
        drops[i]++;
      }
    };
    size();
    const rs = () => size();
    window.addEventListener("resize", rs);
    if (reduced()) { for (let i = 0; i < 40; i++) frame(); G.rain = { t: 0, rs }; return; }
    G.rain = { t: setInterval(frame, 60), rs };
  }

  function stopTypers() { G.typers.forEach((t) => { clearInterval(t); clearTimeout(t); }); G.typers = []; }
  function typeSeq(el, lines) {
    stopTypers();
    el.innerHTML = "";
    if (reduced()) { lines.forEach((l) => { const p = document.createElement("p"); p.className = "bl orc"; p.textContent = l; el.appendChild(p); }); return; }
    let li = 0;
    const next = () => {
      if (li >= lines.length) return;
      const text = lines[li++];
      const p = document.createElement("p");
      p.className = "bl orc";
      el.appendChild(p);
      let i = 0;
      const t = setInterval(() => {
        i += 2;
        p.textContent = text.slice(0, i);
        if (i >= text.length) { clearInterval(t); G.typers.push(setTimeout(next, 280)); }
      }, 16);
      G.typers.push(t);
    };
    next();
  }
  function skipTyping() {
    stopTypers();
    const el = $("#brief");
    if (el && G.briefLines) el.innerHTML = G.briefLines.map((l) => '<p class="bl orc">' + esc(l) + "</p>").join("");
  }

  function shake() {
    const g = $(".game");
    if (!g || reduced()) return;
    g.classList.remove("shake");
    void g.offsetWidth;
    g.classList.add("shake");
    if (navigator.vibrate) { try { navigator.vibrate(40); } catch (e) {} }
  }

  /* ---------------------------------------------------------------------
     Terminal output
     --------------------------------------------------------------------- */
  function lineEl(l) { const d = document.createElement("div"); d.className = "tl " + l.c; d.textContent = l.s; return d; }
  function addLine(text, cls, type) {
    G.lines.push({ s: text, c: cls || "" });
    if (G.lines.length > 300) G.lines.shift();
    const o = $("#gout");
    if (!o) return;
    const el = lineEl(G.lines[G.lines.length - 1]);
    o.appendChild(el);
    o.scrollTop = o.scrollHeight;
    if (type && !reduced()) {
      el.textContent = "";
      let i = 0;
      const step = Math.max(1, Math.ceil(text.length / 80));
      const t = setInterval(() => { i += step; el.textContent = text.slice(0, i); o.scrollTop = o.scrollHeight; if (i >= text.length) clearInterval(t); }, 20);
      G.typers.push(t);
    }
  }
  function sink(text, cls) {
    if (G.user !== "learner") text = text.replace(/\/home\/learner/g, "/home/" + G.user);
    addLine(text, cls);
  }
  const promptStr = () => G.user + "@" + G.host + ":" + LG().cwd() + " $";
  function refreshPrompt() { const p = $("#gps"); if (p) p.textContent = promptStr(); }
  async function stream(lines, delay) { for (const l of lines) { addLine(l, "dim"); await sleep(delay || 160); } }

  /* ---------------------------------------------------------------------
     Game commands (simulated)
     --------------------------------------------------------------------- */
  function penalty(n, msg) { addTrace(n); if (msg) addLine(msg, "warn"); }
  const SCOPE = { "10.13.37.5": "web01", "10.13.37.9": "grid-ctl" };

  const SCANS = {
    "10.13.37.5": "PORT      STATE   SERVICE\n22/tcp    open    ssh\n80/tcp    open    http\n443/tcp   closed  https",
    "10.13.37.9": "PORT      STATE     SERVICE\n22/tcp    filtered  ssh\n502/tcp   open      modbus (grid control protocol)\n8443/tcp  open      https-mgmt (HTTP login page)",
  };

  const GC = {
    help: () =>
      "Shell: ls cd cat pwd grep find chmod head tail wc echo mkdir touch cp mv sha256sum base64\n" +
      "Game:  objectives  hint  " + (LV().cmds.length ? LV().cmds.join("  ") : "(no special tools this mission)") + "\n" +
      "Hints cost trace. Mistakes cost trace. Stay quiet and stay fast.",
    objectives: () => LV().steps.map((s, i) => (i < G.step ? "[x] " : i === G.step ? "[>] " : "[ ] ") + s.t).join("\n"),
    hint: () => { const st = LV().steps[G.step]; if (!st) return "Nothing left to hint at."; penalty(8); return "HINT (+8 trace)\n" + st.h; },
    whoami: () => G.user,
    id: () => "uid=1000(" + G.user + ") gid=1000(" + G.user + ") groups=1000(" + G.user + ")",
    clear: () => { G.lines = []; const o = $("#gout"); if (o) o.innerHTML = ""; return ""; },
    exit: () => {
      if (!G.local) return "You are already on your own machine. To quit the mission use the ABORT button.";
      LG().end();
      G.fs = G.local.fs; G.user = "learner"; G.host = "kali"; G.local = null;
      LG().begin(G.fs, ["home", "learner"], sink);
      return "Connection closed.";
    },
    scan: async (a) => {
      const target = a[0];
      if (!target) throw new Error("usage: scan <ip or range>   (training range is 10.13.37.0/24)");
      addLine("[SIMULATED SCAN, training range only]", "dim");
      if (target === "10.13.37.0/24") {
        await stream(["Starting scan of 10.13.37.0/24 ...", "Probing 256 addresses ...", "Resolving hostnames ..."], 220);
        return "10.13.37.5    up   web01\n10.13.37.9    up   grid-ctl\n10.13.37.66   up   printer-hq\n3 hosts up.";
      }
      if (has(SCANS, target)) {
        await stream(["Scanning " + target + " (" + SCOPE[target] + ") ...", "Checking common ports ..."], 240);
        return "Scan report for " + target + " (" + SCOPE[target] + ")\n" + SCANS[target];
      }
      if (target === "10.13.37.66") {
        penalty(35, "!! OUT OF SCOPE !!");
        throw new Error("10.13.37.66 is NOT in contract #0447. It belongs to Hartley Print Co. A real tester stops here and reports it.");
      }
      if (/^\d{1,3}(\.\d{1,3}){3}$/.test(target)) return "Host " + target + " seems down.";
      throw new Error("scan: invalid target '" + target + "'");
    },
    connect: async (a) => {
      if (G.local) throw new Error("connect: you are already connected. Type exit first.");
      const m = (a[0] || "").match(/^(\w+)@(\d{1,3}(?:\.\d{1,3}){3})$/);
      if (!m || !a[1]) throw new Error("usage: connect user@host password   e.g. connect admin@10.13.37.5 secret");
      if (m[2] === "10.13.37.66") { penalty(35, "!! OUT OF SCOPE !!"); throw new Error("That host is not in your contract. Disconnecting."); }
      if (m[2] !== "10.13.37.5") throw new Error("connect: no route to host " + m[2]);
      await stream(["Negotiating encrypted channel ...", "Authenticating " + m[1] + " ..."], 260);
      if (m[1] !== "admin" || a[1] !== "dragon123") { penalty(10); throw new Error("ACCESS DENIED. Wrong password. (+10 trace)"); }
      LG().end();
      G.local = { fs: G.fs };
      G.fs = serverFS({ flag: true });
      G.user = "admin"; G.host = "web01";
      LG().begin(G.fs, ["home", "learner"], sink);
      return "ACCESS GRANTED. Welcome to web01.";
    },
    crack: async (a) => {
      const hash = (a[0] || "").toLowerCase();
      if (!/^[0-9a-f]{64}$/.test(hash)) throw new Error("usage: crack <64-character sha256 hash>   (copy it from hash.txt)");
      const wl = LG().node("/home/learner/wordlist.txt");
      if (!wl) throw new Error("crack: wordlist.txt not found");
      if (!(window.crypto && crypto.subtle)) throw new Error("crack: needs a secure (https) page");
      const words = wl.s.split("\n").filter(Boolean);
      addLine("Loaded " + words.length + " words from wordlist.txt", "dim");
      let found = null, n = 0;
      for (const w of words) {
        n++;
        const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(w));
        const hex = Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
        if (n % 8 === 0 || hex === hash) { addLine("[" + "#".repeat(Math.round(n / words.length * 10)).padEnd(10, "-") + "] trying: " + w, "dim"); await sleep(140); }
        if (hex === hash) { found = w; break; }
      }
      if (!found) { penalty(5); return "No match in this wordlist."; }
      return "CRACKED in " + n + " guesses.\nPassword: " + found;
    },
    submit: (a) => {
      const st = LV().steps[G.step];
      if (!st || st.answer === undefined) return "Nothing to submit right now.";
      if ((a.join(" ") || "").trim().toLowerCase() === String(st.answer).toLowerCase()) return "ACCEPTED";
      penalty(10);
      return "REJECTED (+10 trace). Check your evidence and try again.";
    },
    portal: (a) => {
      if (a.length < 2) throw new Error("usage: portal <user> <password>   (quote anything with spaces or quotes)");
      const u = a[0], p = a.slice(1).join(" ");
      const lines = ["VOLTARA PORTAL (training copy)"];
      const inj = INJ.test(u) || INJ.test(p);
      if (G.patched) {
        lines.push("SQL> SELECT * FROM users WHERE user = ? AND pass = ?", "     params: ['" + u + "', '" + p + "']", "LOGIN FAILED. Your input was treated as plain text, not as code.");
      } else {
        lines.push("SQL> SELECT * FROM users WHERE user='" + u + "' AND pass='" + p + "'");
        lines.push(inj ? "LOGIN SUCCESS as admin  (the condition was always true!)\nFLAG{never_trust_user_input}" : "LOGIN FAILED");
      }
      return lines.join("\n");
    },
    patch: () => { if (G.patched) return "Already patched."; G.patched = true; return "PATCHED: the portal now uses parameterised queries (prepared statements)."; },
    capture: async () => {
      await stream(["Listening on mirror port (authorised) ...", "Capturing 12 packets ..."], 220);
      const pk = [
        "#   SRC          DST          PROTO  INFO",
        "1   10.13.37.2   10.13.37.5   TLS    Application Data [encrypted]",
        "2   10.13.37.7   10.13.37.9   DNS    query grid-ctl.voltara.example",
        "3   10.13.37.7   10.13.37.9   TCP    SYN",
        "4   10.13.37.9   10.13.37.7   TCP    SYN-ACK",
        "5   10.13.37.7   10.13.37.9   TCP    ACK",
        "6   10.13.37.7   10.13.37.9   HTTP   POST /ops/login user=operator7&pass=Gr1d-0pen!",
        "7   10.13.37.9   10.13.37.7   HTTP   200 OK  Set-Cookie: session=7f3a91",
        "8   10.13.37.2   10.13.37.5   TLS    Application Data [encrypted]",
        "9   10.13.37.7   10.13.37.9   HTTP   GET /ops/status",
        "10  10.13.37.9   10.13.37.7   HTTP   200 OK  breakers online: 14",
        "11  10.13.37.2   10.13.37.5   TLS    Application Data [encrypted]",
        "12  10.13.37.7   10.13.37.9   TCP    FIN",
      ].join("\n");
      const home = G.fs.c.home.c.learner;
      home.c["capture.txt"] = LG().F(pk + "\n");
      return pk + "\n\n[saved to capture.txt]";
    },
    unlock: async (a) => {
      if (!a[0]) throw new Error("usage: unlock <password>");
      await stream(["Authenticating operator7 ...", "Checking credentials ..."], 260);
      if (a.join(" ") !== "Gr1d-0pen!") { penalty(10); return "AUTH FAILED (+10 trace)"; }
      return ">> AUTH OK as operator7\n>> GRID CONTROL GATEWAY: 14 simulated breakers online\n>> In a real attack, this is where the lights would go out.\n>> You are NOT an attacker. Document it. Fix it.\n\nBREAKER CONTROL UNLOCKED\nFLAG{ghost_in_the_grid}";
    },
    report: () =>
      "=== PENETRATION TEST REPORT: CONTRACT #0447 ===\nClient: Voltara Grid Co. (fictional)     Tester: GHOST\n\n" +
      "1. SQL injection in customer portal       CRITICAL   Fix: parameterised queries\n" +
      "2. Operator password sent over HTTP       HIGH       Fix: enforce HTTPS/TLS and HSTS\n" +
      "3. Weak admin password (cracked fast)     HIGH       Fix: passphrases + multi-factor auth\n" +
      "4. SSH brute force succeeded              HIGH       Fix: rate limiting, fail2ban, MFA\n" +
      "5. Backup key with unsafe permissions     MEDIUM     Fix: chmod 600, least privilege\n\n" +
      "Scope respected: YES. Out-of-scope host 10.13.37.66 was left untouched.\n\nREPORT COMPLETE",
  };
  const ALWAYS = ["help", "objectives", "hint", "whoami", "id", "clear", "exit"];

  async function run(raw) {
    const line = raw.trim();
    if (!line || G.over || G.busy || G.phase !== "play") return;
    const toks = tokenize(line);
    const first = toks[0];
    G.busy = true;
    try {
      const plain = line.replace(/"[^"]*"|'[^']*'/g, "");
      if (has(GC, first) && !/[|>]/.test(plain)) {
        addLine(LG().cwd() + " $ " + line, "cmd");
        LG().history().push(line);
        let out = "", ok = true;
        try {
          if (ALWAYS.indexOf(first) < 0 && LV().cmds.indexOf(first) < 0) throw new Error(first + ": not available in this mission.");
          out = (await GC[first](toks.slice(1))) || "";
          if (out) addLine(out.replace(/\n$/, ""), /^(CRACKED|ACCESS GRANTED|ACCEPTED|LOGIN SUCCESS|PATCHED|REPORT|>> AUTH OK|FLAG)/.test(out) ? "ok" : /^(REJECTED|AUTH FAILED|HINT)/.test(out) ? "warn" : "");
        } catch (e) { ok = false; addLine(e.message, "err"); }
        refreshPrompt();
        onCmd({ cmd: line, out, ok });
      } else {
        const ctx = await LG().exec(line);
        refreshPrompt();
        if (ctx) onCmd(ctx);
      }
    } finally { G.busy = false; }
  }

  /* ---------------------------------------------------------------------
     Mission flow
     --------------------------------------------------------------------- */
  function addTrace(n) {
    if (G.over) return;
    G.trace = Math.min(100, G.trace + n);
    updateHud();
    if (n >= 8) shake();
    if (G.trace >= 100) fail();
  }
  function onCmd(ctx) {
    if (G.over || G.phase !== "play") return;
    const st = LV().steps[G.step];
    let hit = false;
    try { hit = !!(st && st.ck(ctx)); } catch (e) {}
    if (hit) { advance(); return; }
    if (!ctx.ok) addTrace(3);
  }
  function advance() {
    const lv = LV();
    const st = lv.steps[G.step];
    G.step++;
    addLine("[ OBJECTIVE COMPLETE ]", "ok");
    addLine("ORACLE> " + st.o, "orc", true);
    updateHud();
    if (G.step >= lv.steps.length) { G.busy = true; G.typers.push(setTimeout(() => { G.busy = false; win(); }, 1500)); }
  }

  function startLevel(id) {
    if (G.phase === "play") LG().end();
    const lv = LEVELS[id - 1];
    const b = lv.build();
    G.level = id; G.phase = "play"; G.step = 0; G.trace = 0; G.tick = 0; G.over = null; G.result = null; G.patched = false; G.busy = false; G.paused = false; G.local = null; G.lines = [];
    G.fs = b.fs; G.user = b.user || "learner"; G.host = b.host || "kali"; G.cwdParts = null;
    LG().begin(G.fs, ["home", "learner"], sink);
    G.lines.push({ s: "BLACKOUT // MISSION " + String(id).padStart(2, "0") + " // " + lv.code, c: "ok" });
    G.lines.push({ s: "Type help for commands, objectives for your goals, hint if you are stuck (+8 trace).", c: "dim" });
  }

  function stars() { return G.trace <= 40 ? 3 : G.trace <= 70 ? 2 : 1; }

  function win() {
    if (G.over) return;
    G.over = "win";
    const lv = LV();
    const s = stars();
    const score = Math.min(5000, 1000 + (100 - Math.round(G.trace)) * 20 + lv.steps.length * 100);
    const nb = S.recordLevel(lv.id, score, s);
    G.result = { stars: s, score, trace: Math.round(G.trace), animated: false };
    showOverlay(true);
    if (app().toastBadges) app().toastBadges(nb);
  }
  function fail() {
    if (G.over) return;
    G.over = "fail";
    shake();
    showOverlay(true);
  }

  const hexLine = () => "0x" + ((Math.random() * 65535) | 0).toString(16).padStart(4, "0") + "  " + Array.from({ length: 8 }, () => ((Math.random() * 255) | 0).toString(16).padStart(2, "0")).join(" ");
  const FEED = ["[+] handshake complete", "[+] bypassing perimeter", "[+] enumerating services", "[+] token accepted", "[+] elevating session", "[+] decrypting channel", "[+] mapping 10.13.37.0/24", "[+] pivot established", "[+] covering tracks? NO. logging everything"];

  function debriefHTML() {
    const lv = LV();
    const r = G.result;
    const nextOk = lv.id < LEVELS.length;
    return '<div class="inner"><div class="label">MISSION ' + String(lv.id).padStart(2, "0") + ' COMPLETE</div><div class="glitch sm" data-t="ACCESS GRANTED">ACCESS GRANTED</div>' +
      '<div class="stars" aria-label="' + r.stars + ' stars">' + "&#9733;".repeat(r.stars) + '<span class="off">' + "&#9733;".repeat(3 - r.stars) + "</span></div>" +
      '<div class="kv card" style="text-align:left"><div><span>Trace</span><b class="mono">' + r.trace + '%</b></div><div><span>Score</span><b class="mono">' + r.score + '</b></div><div><span>Rank</span><b class="mono">' + rank().name + "</b></div></div>" +
      '<div class="card" style="text-align:left;margin-top:12px"><div class="label">WHAT YOU LEARNED</div><ul class="topics" style="margin-top:8px">' + lv.debrief.map((d) => "<li>" + esc(d) + "</li>").join("") + '</ul><a class="mono sm" style="color:var(--blue)" href="#/week/' + lv.week + '">Review Week ' + lv.week + " lessons →</a></div>" +
      '<div class="stack" style="margin-top:16px">' + (nextOk ? '<button class="btn primary block" data-game="next">Next mission</button>' : '<button class="btn primary block" data-game="menu">Mission complete: back to menu</button>') +
      '<button class="btn block" data-game="retry">Replay for more stars</button>' + (nextOk ? '<button class="btn ghost block" data-game="menu">Mission list</button>' : "") + "</div></div>";
  }
  function failHTML() {
    return '<div class="inner failbox"><div class="glitch red" data-t="TRACE COMPLETE">TRACE COMPLETE</div><p class="muted" style="margin:16px 0 24px">They found you. Connection burned. Real testers plan carefully: fewer mistakes, fewer hints, faster work.</p><div class="stack"><button class="btn primary block" data-game="retry">Try again</button><button class="btn ghost block" data-game="menu">Mission list</button></div></div>';
  }
  function showOverlay(animate) {
    const host = $("#gover");
    if (!host) return;
    host.hidden = false;
    host.className = "gover " + (G.over === "fail" ? "fail" : "win");
    if (G.over === "fail") { host.innerHTML = failHTML(); return; }
    if (!animate || reduced() || G.result.animated) { G.result.animated = true; host.innerHTML = debriefHTML(); return; }
    host.innerHTML = '<div class="inner breach"><div class="hexfeed" id="hexfeed" aria-hidden="true"></div><div class="bpbar"><i id="bpfill"></i></div><div class="bptext mono" id="bptext">BREACHING ...</div></div>';
    const feed = $("#hexfeed"), fill = $("#bpfill");
    let n = 0;
    const t = setInterval(() => {
      n++;
      const d = document.createElement("div");
      d.textContent = n % 3 === 0 ? FEED[(n / 3 - 1) % FEED.length | 0] : hexLine();
      if (n % 3 === 0) d.className = "hl";
      feed.appendChild(d);
      while (feed.childNodes.length > 16) feed.removeChild(feed.firstChild);
      fill.style.width = Math.min(100, n * 4.2) + "%";
      if (n >= 24) {
        clearInterval(t);
        $("#bptext").textContent = "ACCESS GRANTED";
        $("#bptext").classList.add("granted");
        G.typers.push(setTimeout(() => { G.result.animated = true; if (G.over === "win") host.innerHTML = debriefHTML(); }, 900));
      }
    }, 70);
    G.typers.push(t);
  }

  /* HUD */
  function updateHud() {
    const lv = G.level ? LV() : null;
    if (!lv) return;
    const bar = $("#tracefill"), val = $("#traceval");
    if (bar) { bar.style.width = G.trace + "%"; bar.className = G.trace >= 70 ? "hi" : G.trace >= 40 ? "mid" : ""; }
    if (val) val.textContent = Math.round(G.trace) + "%";
    const hud = $(".hud");
    if (hud) hud.classList.toggle("danger", G.trace >= 70);
    const ob = $("#objtext"), sg = $("#objsegs"), cnt = $("#objcount");
    if (ob) ob.textContent = G.step < lv.steps.length ? lv.steps[G.step].t : "All objectives complete. Extracting ...";
    if (sg) sg.innerHTML = lv.steps.map((_, i) => "<i" + (i < G.step ? ' class="on"' : "") + "></i>").join("");
    if (cnt) cnt.textContent = Math.min(G.step + 1, lv.steps.length) + " / " + lv.steps.length;
  }

  /* ---------------------------------------------------------------------
     Screens
     --------------------------------------------------------------------- */
  const CANVAS = '<canvas id="rain" class="rain" aria-hidden="true"></canvas>';

  function introHTML() {
    return CANVAS + '<div class="game intro"><div class="mono dimtag">// VOLTARA GRID CO. · CONTRACT #0447</div><div class="optag mono">OPERATION</div><h1 class="glitch" data-t="BLACKOUT">BLACKOUT</h1>' +
      '<p class="tagline">Break in. Learn why. Keep the lights on.</p>' +
      '<p class="muted story">A criminal crew is probing the power grid of a fictional city. You are GHOST, an authorised tester hired to find the holes first. Seven missions. One trace meter. Every mistake gets you closer to being caught.</p>' +
      '<button class="btn primary block enter" data-game="enter">ENTER THE NETWORK</button>' +
      '<p class="muted sm" style="margin-top:16px;text-align:center">Everything here is a simulation. All hosts are fictional.<br>Real hacking without permission is illegal.</p>' +
      '<p style="text-align:center;margin-top:10px"><a class="mono sm" href="#/lab" style="color:var(--muted)">← Back to app</a></p></div>';
  }

  function menuHTML() {
    const g = S.state.game;
    const r = rank();
    const st = totalStars();
    const cards = LEVELS.map((lv) => {
      const done = g.levels[lv.id];
      const open = lv.id <= g.unlocked;
      const starsHtml = done ? '<span class="stars sm">' + "&#9733;".repeat(done.stars) + '<span class="off">' + "&#9733;".repeat(3 - done.stars) + "</span></span>" : "";
      return open
        ? '<button class="lvl" data-game="pick" data-id="' + lv.id + '"><span class="ln mono">' + String(lv.id).padStart(2, "0") + '</span><span class="lt"><b>' + esc(lv.code) + '</b><span class="muted sm">' + esc(lv.concept) + "</span></span>" + starsHtml + (done ? "" : '<span class="pill green">NEW</span>') + "</button>"
        : '<div class="lvl locked" aria-disabled="true"><span class="ln mono">' + String(lv.id).padStart(2, "0") + '</span><span class="lt"><b>' + esc(lv.code) + '</b><span class="muted sm">Locked. Clear mission ' + (lv.id - 1) + ".</span></span><span class=\"lock\" aria-hidden=\"true\">&#128274;</span></div>";
    }).join("");
    return CANVAS + '<div class="game menu"><a class="back" href="#/lab"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>Lab</a>' +
      '<div class="optag mono">OPERATION</div><h1 class="glitch md" data-t="BLACKOUT">BLACKOUT</h1>' +
      '<div class="card rankcard"><div class="row between"><div><div class="label">RANK</div><div class="rank mono">' + r.name + '</div></div><div style="text-align:right"><div class="label">STARS</div><div class="rank mono">' + st + " / " + LEVELS.length * 3 + "</div></div></div>" +
      (r.next ? '<div class="bar" style="margin-top:12px"><i style="width:' + Math.min(100, Math.round(st / r.next[0] * 100)) + '%"></i></div><p class="muted sm" style="margin-top:8px">' + (r.next[0] - st) + " more star" + (r.next[0] - st === 1 ? "" : "s") + " to reach " + r.next[1] + "</p>" : '<p class="muted sm" style="margin-top:10px">Maximum rank reached.</p>') + "</div>" +
      '<h2 class="sec">Missions</h2><div class="stack">' + cards + "</div></div>";
  }

  function briefHTML(n) {
    const lv = LEVELS[n - 1];
    G.briefLines = lv.brief;
    return CANVAS + '<div class="game brief"><a class="back" href="#/game"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>Missions</a>' +
      '<div class="label">MISSION <b>' + String(n).padStart(2, "0") + '</b> / ' + String(LEVELS.length).padStart(2, "0") + '</div><h1 class="glitch md" data-t="' + esc(lv.code) + '">' + esc(lv.code) + "</h1>" +
      '<div class="concept mono">// teaches: ' + esc(lv.concept) + '</div><div class="card briefbox" id="brief" data-game="skip" role="log" aria-live="polite"></div>' +
      '<p class="muted sm" style="margin:8px 0 18px">Tap the message to skip the typing.</p>' +
      '<button class="btn primary block enter" data-game="jack" data-id="' + n + '">JACK IN</button></div>';
  }

  function playHTML() {
    const lv = LV();
    return '<div class="game play"><div class="hud"><div class="row between"><span class="mono hudt">MISSION ' + String(lv.id).padStart(2, "0") + " · " + esc(lv.code) + '</span><button class="btn small ghost" data-game="abort">Abort</button></div>' +
      '<div class="tracerow"><span class="mono tl2">TRACE</span><div class="trace"><i id="tracefill"></i></div><span class="mono tv" id="traceval">0%</span></div></div>' +
      '<div class="card obj"><div class="row between"><span class="label">OBJECTIVE <b id="objcount"></b></span><button class="btn small" data-game="hint">Hint (+8)</button></div><div class="objsegs segs" id="objsegs"></div><p class="objtext" id="objtext"></p></div>' +
      '<div class="term crt"><div class="termout" id="gout" role="log" aria-live="polite"></div><form class="termin" id="gform" autocomplete="off"><span class="ps" id="gps"></span><input id="gin" type="text" enterkeyhint="go" autocapitalize="off" autocorrect="off" spellcheck="false" autocomplete="off" aria-label="Terminal command"><button class="go" type="submit">Go</button></form></div>' +
      '<div class="chips" style="margin-top:10px">' + lv.chips.concat(["hint", "objectives", "help"]).map((c) => '<button class="chip" data-game="chip" data-cmd="' + esc(c) + '">' + esc(c.trim()) + "</button>").join("") + "</div>" +
      '<div id="gover" class="gover" hidden></div></div>';
  }

  /* ---------------------------------------------------------------------
     Public API for app.js
     --------------------------------------------------------------------- */
  function html(arg) {
    if (arg === undefined || arg === "") {
      G.screen = G.seen || Object.keys(S.state.game.levels).length ? "menu" : "intro";
      return G.screen === "intro" ? introHTML() : menuHTML();
    }
    const n = Number(arg);
    if (!Number.isInteger(n) || n < 1 || n > LEVELS.length) return null;
    if (n > S.state.game.unlocked) { G.screen = "menu"; return menuHTML(); }
    if (G.level === n && G.phase === "play") { G.screen = "play"; return playHTML(); }
    G.screen = "brief";
    G.briefLevel = n;
    return briefHTML(n);
  }

  function mount() {
    G.mounted = true;
    if (G.screen === "play") {
      stopRain();
      if (G.paused) {
        G.paused = false;
        LG().begin(G.fs, G.cwdParts || ["home", "learner"], sink);
        G.busy = false;
      }
      const o = $("#gout");
      if (o) { o.innerHTML = ""; G.lines.forEach((l) => o.appendChild(lineEl(l))); o.scrollTop = o.scrollHeight; }
      refreshPrompt();
      updateHud();
      if (G.over) showOverlay(false);
      return;
    }
    startRain();
    if (G.screen === "brief") typeSeq($("#brief"), LEVELS[G.briefLevel - 1].brief);
  }

  function leave() {
    if (!G.mounted) return;
    G.mounted = false;
    stopRain();
    stopTypers();
    if (G.phase === "play" && !G.paused) {
      const c = LG().cwd();
      G.cwdParts = c.charAt(0) === "~" ? ["home", "learner"].concat(c.slice(2).split("/").filter(Boolean)) : c.split("/").filter(Boolean);
      LG().end();
      G.paused = true;
    }
  }

  setInterval(() => {
    if (!G.mounted || G.phase !== "play" || G.screen !== "play" || G.over || document.hidden) return;
    G.tick++;
    if (G.tick % 10 === 0) addTrace(1);
  }, 1000);

  /* ---------------------------------------------------------------------
     Events
     --------------------------------------------------------------------- */
  document.addEventListener("click", (e) => {
    const el = e.target.closest("[data-game]");
    if (!el) return;
    const a = el.dataset.game;
    switch (a) {
      case "enter": G.seen = true; app().render && app().render(false); break;
      case "pick": location.hash = "#/game/" + el.dataset.id; break;
      case "skip": skipTyping(); break;
      case "jack": startLevel(Number(el.dataset.id)); app().render && app().render(false); break;
      case "hint": run("hint"); break;
      case "chip": {
        const c = el.dataset.cmd;
        const inp = $("#gin");
        if (!inp) break;
        if (/\s$/.test(c)) { inp.value = c; inp.focus(); } else run(c);
        break;
      }
      case "abort":
        if (G.phase === "play" && !G.paused) LG().end();
        G.phase = ""; G.level = 0; G.over = null; G.paused = false;
        location.hash = "#/game";
        break;
      case "menu": if (G.phase === "play" && !G.paused) { LG().end(); } G.phase = ""; G.level = 0; G.over = null; G.paused = false; location.hash = "#/game"; break;
      case "next": { const n = G.level + 1; if (G.phase === "play" && !G.paused) LG().end(); G.phase = ""; G.level = 0; G.over = null; location.hash = "#/game/" + n; break; }
      case "retry": startLevel(G.level); app().render && app().render(false); break;
    }
  });

  document.addEventListener("submit", (e) => {
    if (e.target.id !== "gform") return;
    e.preventDefault();
    const inp = $("#gin");
    const v = inp.value;
    inp.value = "";
    run(v);
  });

  let hi = -1;
  document.addEventListener("keydown", (e) => {
    if (e.target.id !== "gin") return;
    const h = LG().history();
    if (e.key === "ArrowUp") { e.preventDefault(); if (hi < 0) hi = h.length; if (hi > 0) e.target.value = h[--hi] || ""; } else if (e.key === "ArrowDown") { e.preventDefault(); hi = Math.min(h.length, hi + 1); e.target.value = h[hi] || ""; }
  });

  window.Game = { html, mount, leave, LEVELS };
})();
