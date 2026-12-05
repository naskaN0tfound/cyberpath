/* CYBERPATH practice lab: sandbox terminal, visual tools and quizzes.
   Everything here is simulated or runs locally in the page. Nothing touches the device
   or the network. */
(function () {
  "use strict";

  const S = window.Store;
  const C = window.CURRICULUM;
  const $ = (sel, root) => (root || document).querySelector(sel);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const app = () => window.App || {};
  const toast = (m, e) => app().toast && app().toast(m, e);
  const toastBadges = (b) => app().toastBadges && app().toastBadges(b);
  const back = (href, label) => '<a class="back" href="' + href + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>' + esc(label) + "</a>";

  const TOOLS = [
    { id: "cidr", name: "Subnet calculator", desc: "See how an IP and prefix like /24 split into network and host bits.", week: "Week 1" },
    { id: "tcp", name: "TCP vs UDP", desc: "Step through the TCP handshake and compare it with UDP.", week: "Week 1" },
    { id: "ports", name: "Port cheat sheet", desc: "Searchable list of common ports, with defender notes.", week: "Weeks 1 and 8" },
    { id: "chmod", name: "Permission calculator", desc: "Tick boxes to build chmod numbers and rwx strings.", week: "Week 2" },
    { id: "password", name: "Password strength", desc: "Estimate entropy and offline crack time. Runs only on your device.", week: "Weeks 3 and 4" },
    { id: "encode", name: "Encode and hash", desc: "Base64, hex, binary, ROT13, Caesar brute force and SHA-256.", week: "Weeks 4 and 10" },
  ];

  /* =====================================================================
     HUB
     ===================================================================== */
  function hubHTML() {
    const passed = C.WEEKS.filter((w) => (S.state.quiz[w.n] || {}).best >= 4).length;
    const doneM = Object.keys(S.state.missions).length;
    return (
      '<div class="top"><div class="grow"><div class="label">Practice</div><h1 class="title" style="margin-top:10px">Lab</h1></div></div>' +
      '<div class="stack">' +
      '<a class="card gamecta" href="#/game"><span class="glitch xs" data-t="BLACKOUT">BLACKOUT</span><span class="gc-t"><b>Operation Blackout</b><span class="muted sm">A hacking game. 7 missions, one trace meter.</span></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></a>' +
      '<a class="card proj" href="#/terminal"><div class="row wrap"><span class="pill green">Sandbox</span><span class="pill">' + doneM + " / " + MISSIONS.length + ' missions</span></div><h3>Practice terminal</h3><p>A safe pretend Linux shell. Learn ls, cd, cat, chmod and grep with guided missions. Nothing leaves the page.</p></a>' +
      '<a class="card proj" href="#/quizzes"><div class="row wrap"><span class="pill blue">12 quizzes</span><span class="pill">' + passed + ' / 12 passed</span></div><h3>Weekly quizzes</h3><p>Five questions for each week of the roadmap, with an explanation after every answer.</p></a></div>' +
      '<h2 class="sec">Visual tools</h2><div class="stack">' +
      TOOLS.map((t) => '<a class="card proj" href="#/tool/' + t.id + '"><div class="row wrap"><span class="pill blue">' + t.week + "</span></div><h3>" + esc(t.name) + "</h3><p>" + esc(t.desc) + "</p></a>").join("") + "</div>"
    );
  }

  /* =====================================================================
     TERMINAL
     ===================================================================== */
  const D = (c, m) => ({ t: "d", c, m: m || "755" });
  const F = (s, m) => ({ t: "f", s, m: m || "644" });
  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const HOME = ["home", "learner"];

  function newFS() {
    return D({
      home: D({
        learner: D({
          "readme.txt": F("Welcome to the CYBERPATH practice terminal.\nEverything here is a safe simulation.\nType help to see the commands, or missions to see your goals.\n"),
          "notes.txt": F("Linux tip: the command pwd tells you where you are.\nTry ls to see what is in a folder.\n"),
          ".hidden_note": F("Nice, you found a hidden file! Names that start with a dot are hidden from a plain ls.\n"),
          "secret.txt": F("The vault password is: correct-horse-battery-staple\nThis file is readable by everyone. That is not great.\n", "644"),
          docs: D({
            "ports.txt": F("22  SSH\n53  DNS\n80  HTTP\n443 HTTPS\n3389 RDP\n"),
            "todo.txt": F("1. Finish week 2\n2. Practise chmod\n3. Back up my notes\n"),
          }),
          projects: D({
            "password_checker.py": F("password = input('Password: ')\nprint('Length:', len(password))\n"),
            logs: D({
              "access.log": F("10.0.0.5 GET /index.html 200\n10.0.0.8 GET /login 200\n10.0.0.9 POST /login 401\n10.0.0.9 GET /admin 403\n"),
              "debug.log": F("DEBUG starting up\nDEBUG token check passed\nDEBUG FLAG{grep_finds_needles_in_haystacks}\nDEBUG shutting down\n"),
            }),
          }),
        }),
      }),
    });
  }

  const T = { fs: newFS(), cwd: HOME.slice(), hist: [], lines: [], hi: 0, busy: false, sink: null, saved: null };

  class ShErr extends Error {}

  const MISSIONS = [
    { id: "pwd", t: "Where am I?", d: "Print your current folder.", h: "Type pwd and press Go.", ck: (c) => /^pwd\b/.test(c.cmd) && c.ok },
    { id: "ls", t: "Look around", d: "List what is in this folder.", h: "Type ls.", ck: (c) => /^ls\b/.test(c.cmd) && c.ok },
    { id: "hidden", t: "Spot the hidden file", d: "Show hidden files too.", h: "Hidden names start with a dot. Try ls -a", ck: (c) => /^ls\s+(-\w*a\w*)/.test(c.cmd) && c.ok },
    { id: "cat", t: "Read a file", d: "Print the contents of readme.txt.", h: "cat readme.txt", ck: (c) => /^cat\s+(\.\/)?readme\.txt/.test(c.cmd) && c.ok },
    { id: "mkdir", t: "Make a folder", d: "Create a new folder called lab.", h: "mkdir lab", ck: (c) => /^mkdir\b/.test(c.cmd) && c.ok },
    { id: "chmod", t: "Lock a file down", d: "Make secret.txt readable and writable only by you.", h: "chmod 600 secret.txt  (6 = read + write, 0 = nothing)", ck: () => { const n = nodeAt(HOME.concat("secret.txt")); return !!n && n.m === "600"; } },
    { id: "grep", t: "Find the flag", d: "Search every file under your home folder for the text FLAG.", h: "grep -r FLAG .", ck: (c) => /^grep\b/.test(c.cmd) && c.out.indexOf("FLAG{") >= 0 },
    { id: "whoami", t: "Who am I?", d: "Ask the system which user you are.", h: "whoami", ck: (c) => /^(whoami|id)\b/.test(c.cmd) && c.ok },
  ];

  function resolve(p) {
    let parts = p.charAt(0) === "/" ? [] : T.cwd.slice();
    if (p === "~" || p.indexOf("~/") === 0) { parts = HOME.slice(); p = p.slice(1); }
    p.split("/").forEach((seg) => {
      if (!seg || seg === ".") return;
      if (seg === "..") parts.pop(); else parts.push(seg);
    });
    return parts;
  }
  function nodeAt(parts) {
    let n = T.fs;
    for (const s of parts) {
      if (!n || n.t !== "d" || !has(n.c, s)) return null;
      n = n.c[s];
    }
    return n;
  }
  const canRead = (n) => (Number(n.m.charAt(0)) & 4) !== 0;
  const canWrite = (n) => (Number(n.m.charAt(0)) & 2) !== 0;
  const canExec = (n) => (Number(n.m.charAt(0)) & 1) !== 0;
  const cwdStr = () => {
    const isHome = T.cwd.length >= 2 && T.cwd[0] === "home" && T.cwd[1] === "learner";
    return isHome ? "~" + (T.cwd.length > 2 ? "/" + T.cwd.slice(2).join("/") : "") : "/" + T.cwd.join("/");
  };
  const modeStr = (n) => {
    const m = n.m.split("").map(Number);
    return (n.t === "d" ? "d" : "-") + m.map((x) => (x & 4 ? "r" : "-") + (x & 2 ? "w" : "-") + (x & 1 ? "x" : "-")).join("");
  };
  const sizeOf = (n) => (n.t === "d" ? 4096 : n.s.length);

  function getFile(p, what) {
    const n = nodeAt(resolve(p));
    if (!n) throw new ShErr(what + ": " + p + ": No such file or directory");
    if (n.t === "d") throw new ShErr(what + ": " + p + ": Is a directory");
    if (!canRead(n)) throw new ShErr(what + ": " + p + ": Permission denied");
    return n;
  }
  function parentOf(p, what) {
    const parts = resolve(p);
    const name = parts.pop();
    const par = nodeAt(parts);
    if (!name || !par || par.t !== "d") throw new ShErr(what + ": cannot access '" + p + "': No such file or directory");
    if (!canWrite(par)) throw new ShErr(what + ": '" + p + "': Permission denied");
    return { par, name };
  }
  function writeFile(p, text, append) {
    const { par, name } = parentOf(p, "write");
    const ex = has(par.c, name) ? par.c[name] : null;
    if (ex && ex.t === "d") throw new ShErr("write: " + p + ": Is a directory");
    if (ex && !canWrite(ex)) throw new ShErr("write: " + p + ": Permission denied");
    if (ex) ex.s = append ? ex.s + text : text; else par.c[name] = F(text);
  }

  function flagsAndArgs(args) {
    const flags = {};
    const rest = [];
    args.forEach((a) => {
      if (/^-[a-zA-Z]+$/.test(a)) a.slice(1).split("").forEach((f) => (flags[f] = true));
      else rest.push(a);
    });
    return { flags, rest };
  }
  const lines = (s) => (s === "" ? [] : s.replace(/\n$/, "").split("\n"));

  function walk(node, path, fn) {
    fn(node, path);
    if (node.t === "d") Object.keys(node.c).sort().forEach((k) => walk(node.c[k], path + (path.endsWith("/") ? "" : "/") + k, fn));
  }

  const MAN = {
    ls: "ls [-a] [-l] [path]  list files. -a shows hidden files, -l shows permissions and sizes.",
    cd: "cd [path]  change folder. cd .. goes up, cd ~ goes home.",
    pwd: "pwd  print the folder you are in.",
    cat: "cat file  print a file's contents.",
    echo: "echo text  print text. echo hi > file writes it into a file, >> appends.",
    mkdir: "mkdir [-p] name  make a folder.",
    touch: "touch file  create an empty file.",
    rm: "rm [-r] path  delete a file. -r is needed for folders. There is no undo on a real system!",
    cp: "cp source dest  copy a file.",
    mv: "mv source dest  move or rename a file.",
    chmod: "chmod mode file  change permissions. chmod 600 f = owner read/write only. chmod +x f adds execute.",
    grep: "grep [-r] [-i] [-n] pattern [paths]  search for text. -r searches folders.",
    find: "find [path] -name pattern  find files by name, e.g. find . -name '*.txt'",
    head: "head [-n N] file  first lines of a file.",
    tail: "tail [-n N] file  last lines of a file.",
    wc: "wc [-l] file  count lines, words and characters.",
    sha256sum: "sha256sum file  print the SHA-256 hash of a file or of piped text.",
    base64: "base64 [-d] file  encode (or decode with -d) data. This is encoding, not encryption.",
    ping: "ping host  simulated here. On a real system it sends ICMP echo requests.",
    nslookup: "nslookup name  simulated here. A real one asks a DNS server for the IP address.",
    whoami: "whoami  print your username.",
    id: "id  print your user and group ids.",
  };

  const COMMANDS = {
    help: () =>
      "Commands:\n  pwd  ls  cd  cat  echo  mkdir  touch  rm  cp  mv\n  chmod  head  tail  wc  grep  find  sort\n  whoami  id  uname  date  history  clear\n  sha256sum  base64  ping  nslookup  ifconfig\n  man <cmd>  missions  hint  reset\n\nTips: pipes work (cat file | grep text) and so do > and >>.\nFolders are shown with a / after the name in this sandbox.",
    pwd: () => "/" + T.cwd.join("/"),
    whoami: () => "learner",
    id: () => "uid=1000(learner) gid=1000(learner) groups=1000(learner)",
    uname: (a) => (a.indexOf("-a") >= 0 ? "Linux cyberpath-lab 6.1.0-sandbox x86_64 GNU/Linux (simulated)" : "Linux"),
    date: () => new Date().toString(),
    history: () => T.hist.map((h, i) => String(i + 1).padStart(4) + "  " + h).join("\n"),
    clear: () => { T.lines = []; const o = $("#tout"); if (o) o.innerHTML = ""; return ""; },
    exit: () => "This is a sandbox, so there is nothing to exit. Just leave the page when you are done.",
    reset: () => { if (T.sink) throw new ShErr("reset is disabled during a mission.");  T.fs = newFS(); T.cwd = HOME.slice(); return "Sandbox reset. All files are back to how they started."; },
    missions: () => MISSIONS.map((m) => (S.state.missions[m.id] ? "[x] " : "[ ] ") + m.t + " - " + m.d).join("\n"),
    hint: () => { if (T.sink) return "Check the objectives panel above the terminal.";  const m = MISSIONS.find((x) => !S.state.missions[x.id]); return m ? "Next mission: " + m.t + "\n" + m.d + "\nHint: " + m.h : "All missions complete. Brilliant work!"; },
    man: (a) => { if (!a[0]) throw new ShErr("What manual page do you want? Try: man ls"); if (!has(MAN, a[0])) throw new ShErr("No manual entry for " + a[0]); return MAN[a[0]]; },
    ls: (a) => {
      const { flags, rest } = flagsAndArgs(a);
      const target = rest[0] || ".";
      const n = nodeAt(resolve(target));
      if (!n) throw new ShErr("ls: cannot access '" + target + "': No such file or directory");
      let entries;
      if (n.t === "f") entries = [[target, n]];
      else {
        if (!canRead(n)) throw new ShErr("ls: cannot open directory '" + target + "': Permission denied");
        entries = Object.keys(n.c).sort().filter((k) => flags.a || k.charAt(0) !== ".").map((k) => [k, n.c[k]]);
        if (flags.a) entries = [[".", n], ["..", n]].concat(entries);
      }
      if (!flags.l) return entries.map(([k, v]) => k + (v.t === "d" ? "/" : "")).join("  ");
      return "total " + entries.length + "\n" + entries.map(([k, v]) => modeStr(v) + " 1 learner learner " + String(sizeOf(v)).padStart(5) + " Dec  4 " + k + (v.t === "d" ? "/" : "")).join("\n");
    },
    cd: (a) => {
      const p = a[0] || "~";
      const parts = resolve(p);
      const n = nodeAt(parts);
      if (!n) throw new ShErr("cd: " + p + ": No such file or directory");
      if (n.t !== "d") throw new ShErr("cd: " + p + ": Not a directory");
      if (!canExec(n)) throw new ShErr("cd: " + p + ": Permission denied");
      T.cwd = parts;
      return "";
    },
    cat: (a, stdin) => {
      if (!a.length) return stdin === null ? "" : stdin;
      return a.map((p) => getFile(p, "cat").s).join("");
    },
    echo: (a) => a.join(" ") + "\n",
    mkdir: (a) => {
      const { flags, rest } = flagsAndArgs(a);
      if (!rest.length) throw new ShErr("mkdir: missing operand");
      rest.forEach((p) => {
        if (flags.p) {
          const parts = resolve(p);
          let n = T.fs;
          parts.forEach((s) => {
            if (!has(n.c, s)) n.c[s] = D({});
            n = n.c[s];
            if (n.t !== "d") throw new ShErr("mkdir: cannot create directory '" + p + "': Not a directory");
          });
          return;
        }
        const { par, name } = parentOf(p, "mkdir");
        if (has(par.c, name)) throw new ShErr("mkdir: cannot create directory '" + p + "': File exists");
        par.c[name] = D({});
      });
      return "";
    },
    touch: (a) => {
      if (!a.length) throw new ShErr("touch: missing file operand");
      a.forEach((p) => { const { par, name } = parentOf(p, "touch"); if (!has(par.c, name)) par.c[name] = F(""); });
      return "";
    },
    rm: (a) => {
      if (T.sink) throw new ShErr("rm: blocked by the rules of engagement. You never destroy client data.");
      const { flags, rest } = flagsAndArgs(a);
      if (!rest.length) throw new ShErr("rm: missing operand");
      rest.forEach((p) => {
        const parts = resolve(p);
        if (!parts.length) throw new ShErr("rm: it is dangerous to operate recursively on '/'. Refused.");
        if (parts.length <= 2 && parts[0] === "home") throw new ShErr("rm: refusing to remove '" + p + "'. Not in this sandbox!");
        const { par, name } = parentOf(p, "rm");
        const n = has(par.c, name) ? par.c[name] : null;
        if (!n) { if (flags.f) return; throw new ShErr("rm: cannot remove '" + p + "': No such file or directory"); }
        if (n.t === "d" && !flags.r) throw new ShErr("rm: cannot remove '" + p + "': Is a directory (use -r)");
        delete par.c[name];
        if (T.cwd.join("/").indexOf(parts.join("/")) === 0 && !nodeAt(T.cwd)) T.cwd = HOME.slice();
      });
      return "";
    },
    cp: (a) => {
      if (a.length !== 2) throw new ShErr("cp: usage: cp source dest");
      const src = getFile(a[0], "cp");
      const dn = nodeAt(resolve(a[1]));
      const target = dn && dn.t === "d" ? a[1].replace(/\/$/, "") + "/" + a[0].split("/").pop() : a[1];
      writeFile(target, src.s, false);
      return "";
    },
    mv: (a) => {
      if (a.length !== 2) throw new ShErr("mv: usage: mv source dest");
      const sp = resolve(a[0]);
      const sn = nodeAt(sp);
      if (!sn) throw new ShErr("mv: cannot stat '" + a[0] + "': No such file or directory");
      const dn = nodeAt(resolve(a[1]));
      const target = dn && dn.t === "d" ? a[1].replace(/\/$/, "") + "/" + a[0].split("/").pop() : a[1];
      const { par, name } = parentOf(target, "mv");
      par.c[name] = sn;
      const sname = sp.pop();
      const spar = nodeAt(sp);
      if (spar.c[sname] === sn && !(spar === par && sname === name)) delete spar.c[sname];
      return "";
    },
    chmod: (a) => {
      if (a.length < 2) throw new ShErr("chmod: usage: chmod mode file");
      const mode = a[0];
      a.slice(1).forEach((p) => {
        const n = nodeAt(resolve(p));
        if (!n) throw new ShErr("chmod: cannot access '" + p + "': No such file or directory");
        if (/^[0-7]{3}$/.test(mode)) { n.m = mode; return; }
        const m = mode.match(/^([ugoa]*)([+-])([rwx]+)$/);
        if (!m) throw new ShErr("chmod: invalid mode: '" + mode + "'");
        const who = m[1] || "a";
        const bits = m[3].split("").reduce((s, ch) => s | { r: 4, w: 2, x: 1 }[ch], 0);
        const d = n.m.split("").map(Number);
        ["u", "g", "o"].forEach((k, i) => {
          if (who.indexOf("a") >= 0 || who.indexOf(k) >= 0) d[i] = m[2] === "+" ? d[i] | bits : d[i] & ~bits;
        });
        n.m = d.join("");
      });
      return "";
    },
    head: (a, stdin) => sliceLines(a, stdin, "head"),
    tail: (a, stdin) => sliceLines(a, stdin, "tail"),
    wc: (a, stdin) => {
      const { flags, rest } = flagsAndArgs(a);
      const text = rest.length ? getFile(rest[0], "wc").s : stdin === null ? "" : stdin;
      const l = lines(text).length;
      if (flags.l) return String(l);
      const w = text.split(/\s+/).filter(Boolean).length;
      return l + " " + w + " " + text.length + (rest[0] ? " " + rest[0] : "");
    },
    sort: (a, stdin) => {
      const text = a.length ? getFile(a[0], "sort").s : stdin === null ? "" : stdin;
      return lines(text).sort().join("\n") + "\n";
    },
    grep: (a, stdin) => {
      const { flags, rest } = flagsAndArgs(a);
      if (!rest.length) throw new ShErr("grep: usage: grep [-r] [-i] [-n] pattern [paths]");
      const pat = rest[0];
      let re;
      try { re = new RegExp(pat, flags.i ? "i" : ""); } catch (e) { re = new RegExp(pat.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), flags.i ? "i" : ""); }
      const out = [];
      const scan = (text, prefix) => lines(text).forEach((ln, i) => { if (re.test(ln)) out.push(prefix + (flags.n ? i + 1 + ":" : "") + ln); });
      const paths = rest.slice(1);
      if (!paths.length) {
        if (flags.r) paths.push(".");
        else return (stdin === null ? "" : (scanTo(stdin), out.join("\n") + (out.length ? "\n" : "")));
      }
      function scanTo(t) { scan(t, ""); }
      const files = [];
      paths.forEach((p) => {
        const n = nodeAt(resolve(p));
        if (!n) throw new ShErr("grep: " + p + ": No such file or directory");
        if (n.t === "f") files.push([p, n]);
        else if (!flags.r) throw new ShErr("grep: " + p + ": Is a directory");
        else walk(n, p.replace(/\/$/, ""), (x, path) => { if (x.t === "f" && canRead(x)) files.push([path, x]); });
      });
      const multi = files.length > 1 || flags.r;
      files.forEach(([p, n]) => { if (!canRead(n)) throw new ShErr("grep: " + p + ": Permission denied"); scan(n.s, multi ? p + ":" : ""); });
      return out.join("\n") + (out.length ? "\n" : "");
    },
    find: (a) => {
      const i = a.indexOf("-name");
      const start = a[0] && a[0] !== "-name" ? a[0] : ".";
      const n = nodeAt(resolve(start));
      if (!n) throw new ShErr("find: '" + start + "': No such file or directory");
      const re = i >= 0 && a[i + 1] ? new RegExp("^" + a[i + 1].replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\?/g, ".") + "$") : null;
      const out = [];
      walk(n, start.replace(/\/$/, "") || "/", (x, path) => { if (!re || re.test(path.split("/").pop())) out.push(path); });
      return out.join("\n") + "\n";
    },
    sha256sum: async (a, stdin) => {
      const text = a.length ? getFile(a[0], "sha256sum").s : stdin === null ? "" : stdin;
      if (!(window.crypto && crypto.subtle)) throw new ShErr("sha256sum: needs a secure (https) page");
      const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
      return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("") + "  " + (a[0] || "-");
    },
    base64: (a, stdin) => {
      const { flags, rest } = flagsAndArgs(a);
      const text = rest.length ? getFile(rest[0], "base64").s : stdin === null ? "" : stdin;
      if (flags.d) { try { return b64dec(text.trim()) + "\n"; } catch (e) { throw new ShErr("base64: invalid input"); } }
      return b64enc(text) + "\n";
    },
    ping: (a) => {
      if (!a[0]) throw new ShErr("ping: usage: ping host");
      const ip = /^(localhost|127\.0\.0\.1)$/.test(a[0]) ? "127.0.0.1" : "192.0.2.10";
      return "PING " + a[0] + " (" + ip + ") 56 data bytes  [simulated, no packets sent]\n" +
        [1, 2, 3, 4].map((i) => "64 bytes from " + ip + ": icmp_seq=" + i + " ttl=57 time=" + (11 + i * 0.7).toFixed(1) + " ms").join("\n") +
        "\n--- " + a[0] + " ping statistics ---\n4 packets transmitted, 4 received, 0% packet loss";
    },
    nslookup: (a) => {
      if (!a[0]) throw new ShErr("nslookup: usage: nslookup name");
      return "[simulated]\nServer:   192.168.1.1\nAddress:  192.168.1.1#53\n\nName:     " + a[0] + "\nAddress:  192.0.2.10";
    },
    ifconfig: () => "eth0: flags=UP,BROADCAST,RUNNING\n  inet 192.168.1.23  netmask 255.255.255.0  broadcast 192.168.1.255\n  ether 02:00:5e:10:00:17\n[example values, simulated]",
  };
  COMMANDS.ipconfig = COMMANDS.ifconfig;

  function sliceLines(a, stdin, which) {
    let n = 10;
    const rest = [];
    for (let i = 0; i < a.length; i++) {
      if (a[i] === "-n" && a[i + 1]) { n = Math.max(0, parseInt(a[++i], 10) || 0); } else if (/^-\d+$/.test(a[i])) n = Number(a[i].slice(1)); else rest.push(a[i]);
    }
    const text = rest.length ? getFile(rest[0], which).s : stdin === null ? "" : stdin;
    const l = lines(text);
    return (which === "head" ? l.slice(0, n) : l.slice(Math.max(0, l.length - n))).join("\n") + "\n";
  }

  function b64enc(s) {
    const bytes = new TextEncoder().encode(s);
    let bin = "";
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
  }
  function b64dec(s) {
    const bin = atob(s);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  }

  function tokenize(str) {
    const out = [];
    const re = /"([^"]*)"|'([^']*)'|(>>|>|[^\s"'>]+)/g;
    let m;
    while ((m = re.exec(str))) out.push(m[1] !== undefined ? { v: m[1], q: true } : m[2] !== undefined ? { v: m[2], q: true } : { v: m[3], q: false });
    return out;
  }
  function splitPipes(line) {
    const parts = [];
    let cur = "";
    let q = null;
    for (const ch of line) {
      if (q) { if (ch === q) q = null; cur += ch; } else if (ch === '"' || ch === "'") { q = ch; cur += ch; } else if (ch === "|") { parts.push(cur); cur = ""; } else cur += ch;
    }
    parts.push(cur);
    return parts;
  }

  function print(text, cls) {
    if (T.sink) { T.sink(text, cls || ""); return; }
    T.lines.push({ s: text, c: cls || "" });
    if (T.lines.length > 400) T.lines.shift();
    const o = $("#tout");
    if (o) { o.appendChild(lineEl(T.lines[T.lines.length - 1])); o.scrollTop = o.scrollHeight; }
  }
  function lineEl(l) {
    const d = document.createElement("div");
    d.className = "tl " + l.c;
    d.textContent = l.s;
    return d;
  }

  async function exec(raw) {
    const line = raw.trim();
    if (!line || T.busy) return null;
    T.busy = true;
    T.hist.push(line);
    T.hi = T.hist.length;
    print(cwdStr() + " $ " + line, "cmd");
    let ok = true;
    let out = "";
    try {
      const stages = splitPipes(line);
      let input = null;
      for (let i = 0; i < stages.length; i++) {
        const toks = tokenize(stages[i]);
        let redir = null;
        const ri = toks.findIndex((t) => !t.q && (t.v === ">" || t.v === ">>"));
        if (ri >= 0) {
          if (!toks[ri + 1]) throw new ShErr("syntax error: missing file name after " + toks[ri].v);
          redir = { path: toks[ri + 1].v, append: toks[ri].v === ">>" };
          toks.splice(ri, 2);
        }
        const argv = toks.map((t) => t.v);
        if (!argv.length) throw new ShErr("syntax error: empty command");
        if (!has(COMMANDS, argv[0])) throw new ShErr(argv[0] + ": command not found. Type help to see what is available.");
        out = await COMMANDS[argv[0]](argv.slice(1), input);
        if (typeof out !== "string") out = "";
        if (redir && i === stages.length - 1) { writeFile(redir.path, out, redir.append); out = ""; }
        input = out;
      }
      if (out) print(out.replace(/\n$/, ""));
    } catch (e) {
      ok = false;
      print(e instanceof ShErr ? e.message : "error: " + e.message, "err");
    }
    T.busy = false;
    if (!T.sink) checkMissions({ cmd: line, out, ok });
    const ps = $("#tps");
    if (ps) ps.textContent = cwdStr() + " $";
    return { cmd: line, out, ok };
  }

  function checkMissions(ctx) {
    MISSIONS.forEach((m) => {
      if (S.state.missions[m.id]) return;
      let hit = false;
      try { hit = m.ck(ctx); } catch (e) {}
      if (hit) {
        const nb = S.completeMission(m.id);
        print("Mission complete: " + m.t, "ok");
        toastBadges(nb);
        const ml = $("#mlist");
        if (ml) ml.innerHTML = missionsHTML();
        const mc = $("#mcount");
        if (mc) mc.textContent = Object.keys(S.state.missions).length + " / " + MISSIONS.length;
      }
    });
  }

  function missionsHTML() {
    return MISSIONS.map((m) => {
      const done = !!S.state.missions[m.id];
      return '<div class="mission' + (done ? " done" : "") + '"><span class="mk" aria-hidden="true">' + (done ? "&#10003;" : "") + '</span><div><b>' + esc(m.t) + "</b><div class=\"muted sm\">" + esc(m.d) + "</div></div></div>";
    }).join("");
  }

  function terminalHTML() {
    const chips = [["ls", 1], ["ls -a", 1], ["ls -l", 1], ["pwd", 1], ["cd ..", 1], ["cd ", 0], ["cat ", 0], ["help", 1], ["hint", 1], ["clear", 1]];
    return (
      back("#/lab", "Lab") +
      '<div class="label">Sandbox · <b>safe</b></div><h1 class="title" style="margin:10px 0 8px">Practice terminal</h1>' +
      '<p class="muted sm" style="margin-bottom:14px">A pretend Linux shell inside this page. It cannot see or change anything on your phone or PC, and the network commands are simulated.</p>' +
      '<div class="term"><div class="termout" id="tout" role="log" aria-live="polite"></div>' +
      '<form class="termin" id="tform" autocomplete="off"><span class="ps" id="tps"></span><input id="tin" type="text" inputmode="text" enterkeyhint="go" autocapitalize="off" autocorrect="off" spellcheck="false" autocomplete="off" aria-label="Terminal command"><button class="go" type="submit">Go</button></form></div>' +
      '<div class="chips" style="margin-top:10px">' + chips.map((c) => '<button class="chip" data-lab="tchip" data-cmd="' + esc(c[0]) + '" data-run="' + c[1] + '">' + esc(c[0].trim()) + "</button>").join("") + "</div>" +
      '<h2 class="sec">Missions · <span id="mcount">' + Object.keys(S.state.missions).length + " / " + MISSIONS.length + '</span></h2><div class="card" id="mlist" style="padding:6px 14px">' + missionsHTML() + "</div>" +
      '<p style="margin-top:14px"><button class="btn small ghost" data-lab="treset">Reset sandbox files</button></p>'
    );
  }

  function mountTerminal() {
    const o = $("#tout");
    if (!o) return;
    if (!T.lines.length) {
      T.lines.push({ s: "CYBERPATH practice terminal (sandbox)\nEverything here is simulated. Nothing touches your device.\nType help to begin, or follow the missions below.\n", c: "dim" });
    }
    T.lines.forEach((l) => o.appendChild(lineEl(l)));
    o.scrollTop = o.scrollHeight;
    $("#tps").textContent = cwdStr() + " $";
  }

  /* =====================================================================
     TOOLS
     ===================================================================== */
  function toolShell(id, body) {
    const t = TOOLS.find((x) => x.id === id);
    return back("#/lab", "Lab") + '<div class="label">' + esc(t.week) + '</div><h1 class="title" style="margin:10px 0 8px">' + esc(t.name) + '</h1><p class="muted sm" style="margin-bottom:16px">' + esc(t.desc) + "</p>" + body;
  }

  /* ----- CIDR ----- */
  function cidrHTML() {
    const presets = ["192.168.1.0/24", "10.0.0.0/8", "172.16.5.9/20", "192.168.1.130/26"];
    return toolShell("cidr",
      '<label class="label" for="cidr-in">IP address / prefix</label><input class="field mono" id="cidr-in" style="margin:8px 0 10px" value="192.168.1.130/26" inputmode="decimal" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="IP address and prefix">' +
      '<div class="chips">' + presets.map((p) => '<button class="chip" data-lab="cidr-preset" data-v="' + p + '">' + p + "</button>").join("") + "</div>" +
      '<div id="cidr-out" style="margin-top:16px"></div>');
  }
  function cidrUpdate() {
    const out = $("#cidr-out");
    if (!out) return;
    const val = $("#cidr-in").value.trim();
    const m = val.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})(?:\/(\d{1,2}))?$/);
    const o = m ? m.slice(1, 5).map(Number) : null;
    if (!m || o.some((x) => x > 255) || (m[5] !== undefined && Number(m[5]) > 32)) {
      out.innerHTML = '<div class="banner warn"><div>Enter an IPv4 address with an optional prefix, like <code>192.168.1.10/24</code>. Each number must be 0 to 255 and the prefix 0 to 32.</div></div>';
      return;
    }
    const n = m[5] === undefined ? 24 : Number(m[5]);
    const ip = ((o[0] << 24) | (o[1] << 16) | (o[2] << 8) | o[3]) >>> 0;
    const mask = n === 0 ? 0 : (0xffffffff << (32 - n)) >>> 0;
    const net = (ip & mask) >>> 0;
    const bc = (net | (~mask >>> 0)) >>> 0;
    const toIP = (x) => [x >>> 24, (x >>> 16) & 255, (x >>> 8) & 255, x & 255].join(".");
    const hosts = n === 32 ? 1 : n === 31 ? 2 : Math.pow(2, 32 - n) - 2;
    const first = n >= 31 ? net : net + 1;
    const last = n >= 31 ? bc : bc - 1;
    let kind = "Public";
    if (o[0] === 10 || (o[0] === 172 && o[1] >= 16 && o[1] <= 31) || (o[0] === 192 && o[1] === 168)) kind = "Private";
    else if (o[0] === 127) kind = "Loopback";
    else if (o[0] === 169 && o[1] === 254) kind = "Link-local";
    const rows = [["Network", toIP(net)], ["Broadcast", toIP(bc)], ["Subnet mask", toIP(mask)], ["Wildcard", toIP(~mask >>> 0)], ["First host", toIP(first)], ["Last host", toIP(last)], ["Usable hosts", hosts.toLocaleString()], ["Type", kind]];
    let bits = "";
    for (let i = 0; i < 4; i++) {
      bits += '<div class="octet"><span class="od mono">' + o[i] + "</span>";
      for (let j = 0; j < 8; j++) {
        const k = i * 8 + j;
        const b = (ip >>> (31 - k)) & 1;
        bits += '<i class="bit ' + (k < n ? "net" : "host") + '">' + b + "</i>";
      }
      bits += "</div>";
    }
    out.innerHTML =
      (m[5] === undefined ? '<p class="muted sm" style="margin-bottom:10px">No prefix given, so /24 is assumed.</p>' : "") +
      '<div class="bits" aria-label="Binary view">' + bits + '</div><div class="legend" style="margin-bottom:14px"><span><i class="net"></i>Network bits (' + n + ')</span><span><i class="hostl"></i>Host bits (' + (32 - n) + ")</span></div>" +
      '<div class="card kv">' + rows.map((r) => "<div><span>" + r[0] + '</span><b class="mono">' + r[1] + "</b></div>").join("") + "</div>";
  }

  /* ----- TCP vs UDP ----- */
  const TCPS = { mode: "tcp", step: 0, timer: null };
  const FLOWS = {
    tcp: [
      { d: "r", p: "SYN", e: "The client says: I want to talk. It picks a starting sequence number." },
      { d: "l", p: "SYN-ACK", e: "The server says: I hear you, and I am ready too. It acknowledges the client and sends its own sequence number." },
      { d: "r", p: "ACK", e: "The client confirms. The three-way handshake is complete and the connection is open." },
      { d: "r", p: "DATA", e: "The client sends its request, for example GET / HTTP/1.1 on port 80 or 443." },
      { d: "l", p: "ACK + DATA", e: "The server acknowledges the data and replies. Lost packets would be re-sent automatically." },
      { d: "r", p: "FIN", e: "The client says it is finished." },
      { d: "l", p: "FIN-ACK", e: "The server closes its side too. The connection ends cleanly." },
    ],
    udp: [
      { d: "r", p: "DATAGRAM", e: "The client just sends a packet, for example a DNS question. There is no handshake." },
      { d: "l", p: "DATAGRAM", e: "The server answers in one packet. Fast and light." },
      { d: "r", p: "(lost?)", e: "If a packet vanishes, UDP does not notice or retry. The application must handle it. That is the trade for speed, used by DNS, voice calls and games." },
    ],
  };
  function tcpHTML() {
    return toolShell("tcp",
      '<div class="seg" role="group" aria-label="Protocol"><button data-lab="tcp-mode" data-v="tcp">TCP</button><button data-lab="tcp-mode" data-v="udp">UDP</button></div>' +
      '<div class="lanes" id="tcp-lanes"></div><div class="card" id="tcp-exp" style="margin-top:12px"></div>' +
      '<div class="pager"><button class="btn" data-lab="tcp-prev">Back</button><button class="btn primary" data-lab="tcp-next">Next step</button></div>' +
      '<div class="pager" style="margin-top:10px"><button class="btn ghost" data-lab="tcp-play">Play all</button><button class="btn ghost" data-lab="tcp-reset">Restart</button></div>');
  }
  function tcpUpdate() {
    const f = FLOWS[TCPS.mode];
    const lanes = $("#tcp-lanes");
    if (!lanes) return;
    document.querySelectorAll('[data-lab="tcp-mode"]').forEach((b) => b.classList.toggle("on", b.dataset.v === TCPS.mode));
    lanes.innerHTML = '<div class="lane-h"><span>CLIENT</span><span>SERVER</span></div>' +
      f.map((s, i) => (i <= TCPS.step ? '<div class="msg ' + s.d + (i === TCPS.step ? " cur" : "") + '"><span class="pk">' + esc(s.p) + "</span></div>" : "")).join("");
    $("#tcp-exp").innerHTML = '<div class="label">Step ' + (TCPS.step + 1) + " of " + f.length + "</div><p style=\"margin-top:8px\">" + esc(f[TCPS.step].e) + "</p>";
  }
  function tcpStop() { clearInterval(TCPS.timer); TCPS.timer = null; }

  /* ----- Ports ----- */
  const PORTS = [
    [20, "TCP", "FTP data", "Unencrypted. Prefer SFTP."], [21, "TCP", "FTP control", "Sends passwords in clear text."], [22, "TCP", "SSH", "Encrypted remote login. Protect with keys."],
    [23, "TCP", "Telnet", "Clear text. Avoid, use SSH."], [25, "TCP", "SMTP", "Mail between servers."], [53, "TCP/UDP", "DNS", "Names to IPs. Watch for odd queries."],
    [67, "UDP", "DHCP server", "Hands out IP addresses (client uses 68)."], [80, "TCP", "HTTP", "Unencrypted web."], [110, "TCP", "POP3", "Old mail retrieval, use POP3S 995."],
    [123, "UDP", "NTP", "Time sync."], [143, "TCP", "IMAP", "Mail retrieval, use IMAPS 993."], [161, "UDP", "SNMP", "Device monitoring. Change default community strings."],
    [389, "TCP", "LDAP", "Directory lookups (Active Directory)."], [443, "TCP", "HTTPS", "Encrypted web with TLS."], [445, "TCP", "SMB", "Windows file sharing. Never expose to the internet."],
    [587, "TCP", "SMTP submission", "Sending mail from clients, with encryption."], [993, "TCP", "IMAPS", "Encrypted IMAP."], [995, "TCP", "POP3S", "Encrypted POP3."],
    [1433, "TCP", "MS SQL Server", "Keep databases off the public internet."], [3306, "TCP", "MySQL", "Keep databases off the public internet."], [3389, "TCP", "RDP", "Windows remote desktop. Protect with a VPN and strong auth."],
    [5432, "TCP", "PostgreSQL", "Keep databases off the public internet."], [5900, "TCP", "VNC", "Remote desktop. Often weakly protected."], [8080, "TCP", "HTTP alternate", "Common for dev servers and proxies."],
  ];
  function portsHTML() {
    return toolShell("ports", '<div class="search">' + '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 19a8 8 0 1 1 0-16 8 8 0 0 1 0 16zM21 21l-4.3-4.3"/></svg>' + '<input class="field" id="ports-q" type="search" placeholder="Search port or service" autocomplete="off" aria-label="Search ports"></div><div id="ports-list"></div>');
  }
  function portsUpdate() {
    const q = ($("#ports-q").value || "").trim().toLowerCase();
    const list = PORTS.filter((p) => !q || (p[0] + " " + p[1] + " " + p[2] + " " + p[3]).toLowerCase().indexOf(q) >= 0);
    $("#ports-list").innerHTML = list.length
      ? '<div class="stack">' + list.map((p) => '<div class="card portrow"><div class="pn mono">' + p[0] + '</div><div><b>' + esc(p[2]) + ' <span class="pill">' + p[1] + "</span></b><div class=\"muted sm\">" + esc(p[3]) + "</div></div></div>").join("") + "</div>"
      : '<div class="empty"><h3>No match</h3><p>Try a number like 443 or a name like SSH.</p></div>';
  }

  /* ----- chmod ----- */
  function chmodHTML() {
    const who = ["Owner", "Group", "Others"];
    const perms = [["r", "Read"], ["w", "Write"], ["x", "Execute"]];
    let grid = '<div class="pgrid"><span></span>' + perms.map((p) => '<b class="label">' + p[1] + "</b>").join("");
    who.forEach((w, i) => {
      grid += '<b class="label">' + w + "</b>" + perms.map((p, j) => '<label class="pcell"><input type="checkbox" data-lab-chmod="' + i + "" + j + '" ' + (i === 0 && j < 2 ? "checked" : "") + ' aria-label="' + w + " " + p[1] + '"><span></span></label>').join("");
    });
    grid += "</div>";
    return toolShell("chmod",
      '<div class="card">' + grid + "</div>" +
      '<div class="card kv" style="margin-top:10px"><div><span>Number</span><b class="mono" id="ch-oct">640</b></div><div><span>Symbolic</span><b class="mono" id="ch-sym">-rw-r-----</b></div><div><span>Command</span><b class="mono" id="ch-cmd">chmod 640 file</b></div></div>' +
      '<p class="muted sm" id="ch-exp" style="margin-top:10px"></p>' +
      '<label class="label" for="ch-in" style="display:block;margin-top:16px">Or type a number</label><input class="field mono" id="ch-in" style="margin-top:8px" maxlength="3" inputmode="numeric" placeholder="e.g. 755" aria-label="Octal permission">' +
      '<div class="chips" style="margin-top:10px">' + ["600", "644", "700", "755", "777"].map((v) => '<button class="chip" data-lab="ch-preset" data-v="' + v + '">' + v + "</button>").join("") + "</div>");
  }
  function chmodUpdate() {
    const boxes = document.querySelectorAll("[data-lab-chmod]");
    const d = [0, 0, 0];
    boxes.forEach((b) => { if (b.checked) d[Number(b.dataset.labChmod.charAt(0))] += [4, 2, 1][Number(b.dataset.labChmod.charAt(1))]; });
    const oct = d.join("");
    const sym = "-" + d.map((x) => (x & 4 ? "r" : "-") + (x & 2 ? "w" : "-") + (x & 1 ? "x" : "-")).join("");
    $("#ch-oct").textContent = oct;
    $("#ch-sym").textContent = sym;
    $("#ch-cmd").textContent = "chmod " + oct + " file";
    const say = (x) => (x === 0 ? "nothing" : [x & 4 ? "read" : "", x & 2 ? "write" : "", x & 1 ? "execute" : ""].filter(Boolean).join(", "));
    let note = "Owner can " + say(d[0]) + ". Group can " + say(d[1]) + ". Others can " + say(d[2]) + ".";
    if (d[2] & 2) note += " Warning: anyone on the system can change this file.";
    $("#ch-exp").textContent = note;
  }
  function chmodSet(oct) {
    if (!/^[0-7]{3}$/.test(oct)) return;
    document.querySelectorAll("[data-lab-chmod]").forEach((b) => {
      b.checked = (Number(oct.charAt(Number(b.dataset.labChmod.charAt(0)))) & [4, 2, 1][Number(b.dataset.labChmod.charAt(1))]) !== 0;
    });
    chmodUpdate();
  }

  /* ----- password strength ----- */
  const COMMON = ["password", "123456", "12345678", "qwerty", "abc123", "letmein", "111111", "iloveyou", "admin", "welcome", "monkey", "dragon", "football", "login", "passw0rd", "p@ssw0rd", "123456789", "1234567890", "qwerty123", "000000", "sunshine", "princess", "trustno1", "master", "hello", "freedom", "whatever", "shadow", "superman", "michael"];
  function pwHTML() {
    return toolShell("password",
      '<label class="label" for="pw-in">Try a password (never sent anywhere)</label>' +
      '<div class="row" style="margin:8px 0 14px"><input class="field mono" id="pw-in" type="password" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="Password to test" placeholder="Type to test"><button class="btn small" data-lab="pw-toggle" style="flex:none">Show</button></div>' +
      '<div id="pw-out"></div>');
  }
  function pwUpdate() {
    const pw = $("#pw-in").value;
    const out = $("#pw-out");
    if (!pw) { out.innerHTML = '<p class="muted sm">Start typing. Length matters more than tricks, and a long random passphrase wins.</p>'; return; }
    const lower = pw.toLowerCase();
    const has = { lo: /[a-z]/.test(pw), up: /[A-Z]/.test(pw), di: /\d/.test(pw), sy: /[^A-Za-z0-9]/.test(pw) };
    const pool = (has.lo ? 26 : 0) + (has.up ? 26 : 0) + (has.di ? 10 : 0) + (has.sy ? 33 : 0);
    const common = COMMON.some((c) => lower === c) || COMMON.some((c) => c.length >= 6 && lower.indexOf(c) >= 0);
    const rep = /(.)\1{2,}/.test(pw);
    const seq = /(abc|bcd|cde|def|123|234|345|456|567|678|789|qwe|wer|ert|asd|sdf)/i.test(pw);
    let eff = pw.length - (rep ? 2 : 0) - (seq ? 2 : 0);
    let entropy = Math.max(0, eff) * Math.log2(Math.max(2, pool));
    const segs = pw.split(/[-_ .]+/).filter(Boolean);
    const words = segs.filter((x) => /^[a-zA-Z]{3,}$/.test(x)).length;
    const looksPhrase = words >= 3;
    if (looksPhrase) {
      const extras = pw.replace(/[a-zA-Z\-_ .]/g, "").length;
      entropy = Math.min(entropy, words * 11 + extras * 5);
    }
    if (common) entropy = Math.min(entropy, 12);
    const secs = Math.pow(2, entropy) / 2 / 1e10;
    const label = entropy < 28 ? "Very weak" : entropy < 40 ? "Weak" : entropy < 60 ? "Okay" : entropy < 80 ? "Strong" : "Very strong";
    const cls = entropy < 40 ? "danger" : entropy < 60 ? "warn" : "ok";
    const checks = [[pw.length >= 12, "At least 12 characters"], [has.lo && has.up, "Upper and lower case"], [has.di, "Contains a number"], [has.sy, "Contains a symbol"], [!common, "Not a common password"], [!rep && !seq, "No repeats or simple sequences"]];
    out.innerHTML =
      '<div class="card"><div class="row between"><b class="pwl ' + cls + '">' + label + '</b><span class="mono muted sm">~' + Math.round(entropy) + ' bits</span></div><div class="bar" style="margin-top:10px"><i class="pwbar ' + cls + '" style="width:' + Math.min(100, Math.round(entropy)) + '%"></i></div>' +
      '<p class="muted sm" style="margin-top:12px">Time to crack by a fast offline attack (10 billion guesses per second): <b style="color:var(--text)">' + humanTime(secs) + "</b></p></div>" +
      '<div class="card" style="margin-top:10px;padding:6px 14px">' + checks.map((c) => '<div class="mission' + (c[0] ? " done" : "") + '"><span class="mk" aria-hidden="true">' + (c[0] ? "&#10003;" : "") + "</span><span>" + c[1] + "</span></div>").join("") + "</div>" +
      (looksPhrase ? '<p class="muted sm" style="margin-top:12px">Looks like a passphrase of ' + words + ' words, scored at about 11 bits per word because attackers guess real words. Add more random words to raise it.</p>' : "") + '<p class="muted sm" style="margin-top:12px">This is a rough estimate. Real attackers also use leaked-password lists, so never reuse a password even if it scores well.</p>';
  }
  function humanTime(s) {
    if (s < 1) return "instantly";
    const units = [["second", 60], ["minute", 60], ["hour", 24], ["day", 365], ["year", 1000]];
    let v = s;
    for (const [name, div] of units) {
      if (v < div) return Math.round(v) + " " + name + (Math.round(v) === 1 ? "" : "s");
      v /= div;
    }
    if (v < 1000) return Math.round(v) + " thousand years";
    if (v < 1e6) return Math.round(v / 1000) + " million years";
    return "longer than the age of the universe";
  }

  /* ----- encode / hash ----- */
  const ENC_MODES = [
    ["b64e", "Base64 encode"], ["b64d", "Base64 decode"], ["hexe", "Hex encode"], ["hexd", "Hex decode"], ["bine", "Binary encode"], ["bind", "Binary decode"],
    ["rot13", "ROT13"], ["caesar", "Caesar shift"], ["brute", "Caesar brute force (all 25)"], ["sha", "SHA-256 hash"], ["urle", "URL encode"], ["urld", "URL decode"],
  ];
  function encodeHTML() {
    return toolShell("encode",
      '<label class="label" for="enc-in">Input</label><textarea id="enc-in" style="margin:8px 0 12px;min-height:90px" maxlength="5000" placeholder="Type or paste text" spellcheck="false" autocapitalize="off" autocorrect="off"></textarea>' +
      '<label class="label" for="enc-mode">Operation</label><select id="enc-mode" style="margin:8px 0 12px">' + ENC_MODES.map((m) => '<option value="' + m[0] + '">' + m[1] + "</option>").join("") + "</select>" +
      '<div id="enc-shift-wrap" hidden style="margin-bottom:12px"><label class="label" for="enc-shift">Shift: <b id="enc-shift-v">3</b></label><input id="enc-shift" type="range" min="1" max="25" value="3" style="width:100%;margin-top:8px"></div>' +
      '<div class="row between"><span class="label">Output</span><button class="btn small ghost" data-lab="enc-copy">Copy</button></div><pre class="outbox" id="enc-out" aria-live="polite"></pre>' +
      '<p class="muted sm" style="margin-top:10px">Base64, hex and ROT13 are encodings, not encryption. Everything here runs on your device.</p>');
  }
  let encToken = 0;
  async function encodeUpdate() {
    const mode = $("#enc-mode").value;
    const text = $("#enc-in").value;
    const shift = Number($("#enc-shift").value);
    $("#enc-shift-wrap").hidden = mode !== "caesar";
    $("#enc-shift-v").textContent = shift;
    const token = ++encToken;
    const caesar = (s, k) => s.replace(/[a-z]/gi, (ch) => { const b = ch <= "Z" ? 65 : 97; return String.fromCharCode(((ch.charCodeAt(0) - b + k) % 26 + 26) % 26 + b); });
    const bytes = () => Array.from(new TextEncoder().encode(text));
    let res;
    try {
      switch (mode) {
        case "b64e": res = b64enc(text); break;
        case "b64d": res = text.trim() ? b64dec(text.trim()) : ""; break;
        case "hexe": res = bytes().map((b) => b.toString(16).padStart(2, "0")).join(" "); break;
        case "hexd": {
          const h = text.replace(/\s+/g, "");
          if (h && (!/^[0-9a-fA-F]+$/.test(h) || h.length % 2)) throw new Error("bad");
          res = h ? new TextDecoder("utf-8", { fatal: true }).decode(new Uint8Array(h.match(/../g).map((x) => parseInt(x, 16)))) : "";
          break;
        }
        case "bine": res = bytes().map((b) => b.toString(2).padStart(8, "0")).join(" "); break;
        case "bind": {
          const parts = text.trim().split(/\s+/).filter(Boolean);
          if (parts.some((p) => !/^[01]{8}$/.test(p))) throw new Error("bad");
          res = parts.length ? new TextDecoder("utf-8", { fatal: true }).decode(new Uint8Array(parts.map((p) => parseInt(p, 2)))) : "";
          break;
        }
        case "rot13": res = caesar(text, 13); break;
        case "caesar": res = caesar(text, shift); break;
        case "brute": res = text ? Array.from({ length: 25 }, (_, i) => "shift " + String(i + 1).padStart(2) + ": " + caesar(text, i + 1)).join("\n") : ""; break;
        case "urle": res = encodeURIComponent(text); break;
        case "urld": res = decodeURIComponent(text); break;
        case "sha": {
          if (!(window.crypto && crypto.subtle)) throw new Error("secure");
          const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
          res = Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
          break;
        }
      }
    } catch (e) {
      res = e.message === "secure" ? "SHA-256 needs a secure (https) page." : "That input is not valid for this operation.";
    }
    if (token === encToken) $("#enc-out").textContent = res;
  }

  /* =====================================================================
     QUIZZES
     ===================================================================== */
  const Q = { week: 0, items: [], i: 0, score: 0, answered: -1, done: false };

  function quizListHTML() {
    const passed = C.WEEKS.filter((w) => (S.state.quiz[w.n] || {}).best >= 4).length;
    return '<div class="top"><div class="grow"><div class="label">' + passed + ' of 12 passed (4/5 or better)</div><h1 class="title" style="margin-top:10px">Quizzes</h1></div></div><div class="stack">' +
      C.WEEKS.map((w) => {
        const r = S.state.quiz[w.n];
        return '<a class="card wk" href="#/quiz/' + w.n + '"><div class="n">W' + w.n + "</div><div><h3>" + esc(w.title) + '</h3><p style="margin-bottom:0">' + (r ? "Best " + r.best + " / " + r.total + " · " + r.attempts + (r.attempts === 1 ? " try" : " tries") : "5 questions · not taken yet") + '</p></div><span class="pill ' + (r && r.best >= 4 ? "green" : "") + '">' + (r ? (r.best >= 4 ? "Passed" : "Retry") : "Start") + "</span></a>";
      }).join("") + "</div>";
  }

  function startQuiz(week) {
    const src = window.QUIZZES[week] || [];
    const shuffle = (a) => { const x = a.slice(); for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x; };
    Q.week = week;
    Q.items = shuffle(src).map((q) => ({ q: q[0], o: shuffle(q[1].map((t, i) => ({ t, ok: i === q[2] }))), e: q[3] }));
    Q.i = 0; Q.score = 0; Q.answered = -1; Q.done = false;
  }

  function quizHTML(week) {
    if (!Number.isInteger(week) || week < 1 || week > 12) return null;
    if (Q.week !== week || !Q.items.length) startQuiz(week);
    const w = C.WEEKS[week - 1];
    return back("#/quizzes", "Quizzes") + '<div class="label">Week <b>' + week + "</b> · " + esc(w.title) + '</div><div id="quizbox" style="margin-top:14px">' + quizBoxHTML() + "</div>";
  }

  function quizBoxHTML() {
    const w = C.WEEKS[Q.week - 1];
    if (Q.done) {
      const pass = Q.score >= 4;
      const nextW = Q.week < 12 ? Q.week + 1 : null;
      return '<div class="done-banner" style="margin-top:0"><h3>' + Q.score + " / " + Q.items.length + "</h3><p class=\"muted\">" + (Q.score === Q.items.length ? "Perfect score!" : pass ? "Passed. Nice work." : "Not quite. Read the explanations and try again.") + "</p></div>" +
        '<div class="pager"><button class="btn" data-lab="quiz-retry">Try again</button>' + (nextW ? '<a class="btn primary" href="#/quiz/' + nextW + '">Week ' + nextW + " quiz</a>" : '<a class="btn primary" href="#/quizzes">All quizzes</a>') + "</div>" +
        '<p style="text-align:center;margin-top:14px"><a class="muted sm" href="#/week/' + Q.week + '">Review week ' + Q.week + " lessons</a></p>";
    }
    const it = Q.items[Q.i];
    const opts = it.o.map((o, i) => {
      let cls = "opt";
      if (Q.answered >= 0) { if (o.ok) cls += " right"; else if (i === Q.answered) cls += " wrong"; }
      return '<button class="' + cls + '" data-lab="quiz-opt" data-i="' + i + '"' + (Q.answered >= 0 ? " disabled" : "") + ">" + esc(o.t) + "</button>";
    }).join("");
    return '<div class="row between" style="margin-bottom:10px"><span class="label">Question ' + (Q.i + 1) + " / " + Q.items.length + '</span><span class="mono sm muted">Score ' + Q.score + '</span></div><div class="segs" style="margin-bottom:14px">' + Q.items.map((_, i) => "<i" + (i < Q.i || (i === Q.i && Q.answered >= 0) ? ' class="on"' : "") + "></i>").join("") + "</div>" +
      '<h2 class="qtext">' + esc(it.q) + '</h2><div class="stack">' + opts + "</div>" +
      (Q.answered >= 0 ? '<div class="card expl ' + (it.o[Q.answered].ok ? "good" : "bad") + '"><b>' + (it.o[Q.answered].ok ? "Correct." : "Not quite.") + "</b> " + esc(it.e) + '</div><button class="btn primary block" style="margin-top:12px" data-lab="quiz-next">' + (Q.i === Q.items.length - 1 ? "See result" : "Next question") + "</button>" : "");
  }

  /* =====================================================================
     PUBLIC API + EVENTS
     ===================================================================== */
  function html(name, arg) {
    switch (name) {
      case "lab": return hubHTML();
      case "terminal": return terminalHTML();
      case "tool": {
        const map = { cidr: cidrHTML, tcp: tcpHTML, ports: portsHTML, chmod: chmodHTML, password: pwHTML, encode: encodeHTML };
        return has(map, arg) ? map[arg]() : null;
      }
      case "quizzes": return quizListHTML();
      case "quiz": return quizHTML(Number(arg));
    }
    return null;
  }

  function mount(name, arg) {
    tcpStop();
    if (name === "terminal") { mountTerminal(); }
    if (name === "tool") {
      if (arg === "cidr") cidrUpdate();
      if (arg === "tcp") { TCPS.step = 0; tcpUpdate(); }
      if (arg === "ports") portsUpdate();
      if (arg === "chmod") chmodUpdate();
      if (arg === "password") pwUpdate();
      if (arg === "encode") encodeUpdate();
    }
  }

  document.addEventListener("click", (e) => {
    const el = e.target.closest("[data-lab]");
    if (!el) return;
    const a = el.dataset.lab;
    switch (a) {
      case "tchip": {
        const inp = $("#tin");
        if (!inp) break;
        if (el.dataset.run === "1") { exec(el.dataset.cmd); } else { inp.value = el.dataset.cmd; inp.focus(); }
        break;
      }
      case "treset": T.fs = newFS(); T.cwd = HOME.slice(); print("Sandbox files reset.", "dim"); $("#tps").textContent = cwdStr() + " $"; break;
      case "cidr-preset": $("#cidr-in").value = el.dataset.v; cidrUpdate(); break;
      case "tcp-mode": tcpStop(); TCPS.mode = el.dataset.v; TCPS.step = 0; tcpUpdate(); break;
      case "tcp-next": tcpStop(); TCPS.step = Math.min(FLOWS[TCPS.mode].length - 1, TCPS.step + 1); tcpUpdate(); break;
      case "tcp-prev": tcpStop(); TCPS.step = Math.max(0, TCPS.step - 1); tcpUpdate(); break;
      case "tcp-reset": tcpStop(); TCPS.step = 0; tcpUpdate(); break;
      case "tcp-play":
        tcpStop(); TCPS.step = 0; tcpUpdate();
        TCPS.timer = setInterval(() => {
          if (TCPS.step >= FLOWS[TCPS.mode].length - 1) { tcpStop(); return; }
          TCPS.step++; tcpUpdate();
        }, 1400);
        break;
      case "ch-preset": $("#ch-in").value = el.dataset.v; chmodSet(el.dataset.v); break;
      case "pw-toggle": { const p = $("#pw-in"); const show = p.type === "password"; p.type = show ? "text" : "password"; el.textContent = show ? "Hide" : "Show"; break; }
      case "enc-copy": {
        const t = $("#enc-out").textContent;
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(() => toast("Copied"), () => toast("Could not copy", true));
        else toast("Select the text and copy it manually", true);
        break;
      }
      case "quiz-opt": {
        if (Q.answered >= 0) break;
        Q.answered = Number(el.dataset.i);
        if (Q.items[Q.i].o[Q.answered].ok) Q.score++;
        $("#quizbox").innerHTML = quizBoxHTML();
        break;
      }
      case "quiz-next": {
        if (Q.i >= Q.items.length - 1) {
          Q.done = true;
          const nb = S.recordQuiz(Q.week, Q.score, Q.items.length);
          toastBadges(nb);
        } else { Q.i++; Q.answered = -1; }
        $("#quizbox").innerHTML = quizBoxHTML();
        window.scrollTo(0, 0);
        break;
      }
      case "quiz-retry": startQuiz(Q.week); $("#quizbox").innerHTML = quizBoxHTML(); window.scrollTo(0, 0); break;
    }
  });

  document.addEventListener("submit", (e) => {
    if (e.target.id !== "tform") return;
    e.preventDefault();
    const inp = $("#tin");
    const v = inp.value;
    inp.value = "";
    exec(v);
  });

  document.addEventListener("keydown", (e) => {
    if (e.target.id !== "tin") return;
    const inp = e.target;
    if (e.key === "ArrowUp") { e.preventDefault(); if (T.hi > 0) inp.value = T.hist[--T.hi] || ""; } else if (e.key === "ArrowDown") { e.preventDefault(); T.hi = Math.min(T.hist.length, T.hi + 1); inp.value = T.hist[T.hi] || ""; } else if (e.key === "Tab") {
      e.preventDefault();
      const m = inp.value.match(/^(.*?)(\S*)$/);
      const word = m[2];
      const slash = word.lastIndexOf("/");
      const dir = nodeAt(resolve(slash >= 0 ? word.slice(0, slash + 1) || "/" : "."));
      if (!dir || dir.t !== "d") return;
      const base = word.slice(slash + 1);
      const hits = Object.keys(dir.c).filter((k) => k.indexOf(base) === 0);
      if (hits.length === 1) inp.value = m[1] + word.slice(0, slash + 1) + hits[0] + (dir.c[hits[0]].t === "d" ? "/" : " ");
      else if (hits.length > 1) print(hits.join("  "), "dim");
    } else if (e.key === "l" && e.ctrlKey) { e.preventDefault(); COMMANDS.clear(); }
  });

  document.addEventListener("input", (e) => {
    switch (e.target.id) {
      case "cidr-in": cidrUpdate(); break;
      case "ports-q": portsUpdate(); break;
      case "pw-in": pwUpdate(); break;
      case "enc-in": case "enc-shift": encodeUpdate(); break;
      case "ch-in": chmodSet(e.target.value.trim()); break;
    }
  });
  document.addEventListener("change", (e) => {
    if (e.target.id === "enc-mode") encodeUpdate();
    if (e.target.hasAttribute && e.target.hasAttribute("data-lab-chmod")) { $("#ch-in").value = ""; chmodUpdate(); }
  });

  /* Small API so game missions can run the same shell on their own filesystem. */
  const game = {
    D, F,
    begin(fs, start, sink) { T.saved = { fs: T.fs, cwd: T.cwd, hist: T.hist, busy: T.busy }; T.fs = fs; T.cwd = start.slice(); T.hist = []; T.hi = 0; T.busy = false; T.sink = sink; },
    end() { if (T.saved) { T.fs = T.saved.fs; T.cwd = T.saved.cwd; T.hist = T.saved.hist; T.saved = null; } T.sink = null; T.busy = false; },
    exec,
    node: (p) => nodeAt(p.split("/").filter(Boolean)),
    cwd: cwdStr,
    history: () => T.hist,
  };
  window.Lab = { html, mount, TOOLS, MISSIONS, game };
})();
