/* Jingle Mingle on the TV: the core. The Christmas pre-service mixer on the Bonfire site (/christmas).

   It's on before service, for about 15 minutes, and people come and go: anyone can scan in at any moment, answer a
   few quick Christmas questions on their phone, and they're in the next game. The TV runs on its own: a countdown to
   service at the top, the QR code always showing, and a loop of short games that are mostly about getting up and
   finding people (your other half, your Christmas twin, your carol crew, bingo). Every time two people connect, an
   ornament goes on the big tree; light the star together before service. A minute before service it wraps up:
   everyone's phone shows who they met, and the TV says Merry Christmas.

   The TV runs everything. Phones draw the screens it sends (huddle/phone, with bonfire/christmas/mingle.js for the
   mixers) and send back taps. Messages are in huddle/PROTOCOL.md. Nothing is kept after the room ends. */
window.JM = (() => {
  "use strict";
  const HOME = "https://bonfire.thecrossroads.workers.dev";
  const BASE = /bonfire|localhost|127\.0\.0\.1/.test(location.host) && location.protocol.startsWith("http") ? location.origin : HOME;
  const JOIN_TEXT = BASE.replace(/^https?:\/\//, "");
  const D = window.JM_DATA, Q = D.QUESTIONS, CATS = D.CATS;
  const ICONS = { tree: "🎄", snowman: "⛄", gift: "🎁", reindeer: "🦌", bell: "🔔", star: "⭐", candle: "🕯️", cookie: "🍪", coffee: "☕", sock: "🧦",
    snowflake: "❄️", santa: "🎅", angel: "👼", sleigh: "🛷", mitten: "🧤", candy: "🍬", ribbon: "🎀", penguin: "🐧", sheep: "🐑", camel: "🐫", dove: "🕊️",
    owl: "🦉", notes: "🎶", glowstar: "🌟" };
  const READY = 3;        // questions answered before you're in the games
  const MIN_PLAYERS = 4;  // the games start once this many are ready
  const FINALE_MS = 60e3; // the wrap-up starts a minute before service
  const PREFS = "jm-prefs", SAVE = "jm-tv", KEEP = "jm-room";
  const prefs = (() => { const d = { minutes: 15, voice: true, music: true, muted: false }; try { return Object.assign(d, JSON.parse(localStorage.getItem(PREFS) || "{}")); } catch (e) { return d; } })();
  const savePrefs = () => { try { localStorage.setItem(PREFS, JSON.stringify(prefs)); } catch (e) {} };

  /* ---------- Small helpers ---------- */
  const box = document.querySelector(".stagebox"), stage = document.getElementById("stage");
  const el = (tag, attrs, ...kids) => {
    const n = document.createElement(tag);
    for (const k in attrs || {}) {
      const v = attrs[k];
      if (v == null || v === false) continue;
      if (k === "class") n.className = v;
      else if (k.startsWith("on")) n.addEventListener(k.slice(2), v);
      else n.setAttribute(k, v === true ? "" : v);
    }
    for (const kid of kids.flat()) if (kid != null && kid !== false) n.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
    return n;
  };
  /** Put a screen in the main panel: the old one fades away behind the new one. */
  const show = (node) => {
    for (const old of [...stage.children]) { if (old.classList.contains("leaving")) { old.remove(); continue; } old.classList.add("leaving"); setTimeout(() => old.remove(), 550); }
    stage.prepend(node); node.classList.add("enter");
    return node;
  };
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pickOne = (a) => a[Math.floor(Math.random() * a.length)];
  const mmss = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
  const face = (p) => ICONS[p && p.avatar] || "🎄";
  const names = (ids) => { const n = ids.map((id) => (byId(id) || {}).name).filter(Boolean); return n.length < 2 ? n.join("") : n.length > 4 ? `${n.slice(0, 3).join(", ")} and ${n.length - 3} more` : `${n.slice(0, -1).join(", ")} and ${n.at(-1)}`; };
  const pairKey = (a, b) => (a < b ? `${a}|${b}` : `${b}|${a}`);

  function fit() { box.style.transform = `translate(-50%, -50%) scale(${Math.min(innerWidth / 1280, innerHeight / 720)})`; }
  addEventListener("resize", fit);
  fit();

  /* ---------- Sound: the music box carols (music.js) and the host's voice ---------- */
  let actx = null;
  const ctx = () => { try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} return actx; };
  const music = JM_MUSIC(ctx);
  const S = (name) => { if (!prefs.muted) try { music.sfx(name); } catch (e) {} };
  let voiceWoken = false;
  const wake = () => {
    try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch (e) {}
    try { const c = ctx(); if (c && c.state !== "running") c.resume(); } catch (e) {}
    if (!voiceWoken && "speechSynthesis" in window) { voiceWoken = true; try { speechSynthesis.speak(new SpeechSynthesisUtterance("")); } catch (e) {} }
    keepAwake();
  };
  addEventListener("pointerdown", wake, true);
  addEventListener("keydown", wake, true);
  let wakeLock = null;
  async function keepAwake() { try { if (!wakeLock && navigator.wakeLock && document.visibilityState === "visible") { wakeLock = await navigator.wakeLock.request("screen"); wakeLock.addEventListener("release", () => { wakeLock = null; }); } } catch (e) {} }
  // The music follows the scene: calm while gathering and at the end, merry for the games.
  new MutationObserver(() => { try { music.mood(["gather", "finale", "after", "title"].includes(box.dataset.scene) ? "calm" : "merry"); } catch (e) {} }).observe(box, { attributes: true, attributeFilter: ["data-scene"] });

  /** The host: the device's own speech, a sentence at a time, with a caption. Lines queue; { now } cuts in. */
  const host = (() => {
    const cap = box.querySelector(".caption"), capText = cap.querySelector(".text");
    let voice = null, gen = 0, chain = Promise.resolve(), hide = 0;
    const LIKE = ["Ava Online (Natural)", "Andrew Online (Natural)", "Emma Online (Natural)", "Jenny Online (Natural)", "Ava (Premium)", "Zoe (Premium)", "Ava (Enhanced)", "Samantha (Enhanced)", "Google US English", "Samantha", "Daniel"];
    const pick = () => { try { const all = speechSynthesis.getVoices().filter((v) => /^en(-|_|$)/i.test(v.lang)); voice = LIKE.map((n) => all.find((v) => v.name.includes(n))).find(Boolean) || all.find((v) => /en-US/i.test(v.lang)) || all[0] || null; } catch (e) {} };
    if ("speechSynthesis" in window) { pick(); speechSynthesis.addEventListener("voiceschanged", pick); }
    const sentences = (t) => (t.match(/[^.!?]+[.!?]*["”]?\s*/g) || [t]).map((x) => x.trim()).filter(Boolean);
    const one = (text) => new Promise((resolve) => {
      const quiet = Math.min(5000, 900 + text.length * 55);
      if (!prefs.voice || prefs.muted || !("speechSynthesis" in window)) return setTimeout(resolve, quiet);
      try {
        const u = new SpeechSynthesisUtterance(text.replace(/\p{Extended_Pictographic}\uFE0F?/gu, ""));
        if (voice) { u.voice = voice; u.lang = voice.lang; }
        u.rate = voice && /natural|premium|enhanced/i.test(voice.name) ? 0.96 : 0.9;
        const guard = setTimeout(resolve, 3000 + text.length * 110);
        u.onend = u.onerror = () => { clearTimeout(guard); resolve(); };
        speechSynthesis.speak(u);
      } catch (e) { setTimeout(resolve, quiet); }
    });
    return {
      say(text, o = {}) {
        if (Array.isArray(text)) text = pickOne(text);
        if (o.now) { gen++; chain = Promise.resolve(); try { speechSynthesis.cancel(); } catch (e) {} }
        const mine = gen;
        chain = chain.then(async () => {
          if (mine !== gen) return;
          const parts = sentences(text);
          clearTimeout(hide);
          capText.replaceChildren(...parts.map((p) => el("span", {}, p)));
          cap.hidden = false;
          music.duck(true);
          for (let k = 0; k < parts.length; k++) {
            if (mine !== gen) return;
            [...capText.children].forEach((s, j) => s.classList.toggle("on", j === k));
            await one(parts[k]);
            if (k < parts.length - 1) await new Promise((r) => setTimeout(r, 320));
          }
          if (mine === gen) { music.duck(false); hide = setTimeout(() => { cap.hidden = true; }, 900); }
        });
        return chain;
      },
      quiet() { gen++; chain = Promise.resolve(); try { speechSynthesis.cancel(); } catch (e) {} cap.hidden = true; music.duck(false); },
    };
  })();

  /* ---------- Snow falling, and sparkles for the good moments ---------- */
  const fx = (() => {
    const cv = box.querySelector(".snow"), g = cv.getContext("2d"), flakes = [], bits = [];
    const rnd = (a, b) => a + Math.random() * (b - a);
    for (let i = 0; i < 140; i++) flakes.push({ x: rnd(0, 1280), y: rnd(0, 720), r: rnd(0.8, 3.2), s: rnd(0.3, 1.1), w: rnd(0, 6) });
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    function loop() {
      g.clearRect(0, 0, 1280, 720);
      g.fillStyle = "rgba(255,255,255,0.85)";
      for (const f of flakes) {
        if (!reduced) { f.y += f.s; f.w += 0.01; f.x += Math.sin(f.w) * 0.35; }
        if (f.y > 730) { f.y = -6; f.x = rnd(0, 1280); }
        g.globalAlpha = 0.35 + f.r / 6; g.beginPath(); g.arc(f.x, f.y, f.r, 0, 7); g.fill();
      }
      for (let i = bits.length - 1; i >= 0; i--) {
        const b = bits[i];
        b.vy += b.gr; b.x += b.vx; b.y += b.vy; b.life--;
        if (b.life <= 0) { bits.splice(i, 1); continue; }
        g.globalAlpha = Math.min(1, b.life / 30); g.fillStyle = b.c;
        g.save(); g.translate(b.x, b.y); g.rotate(b.life / 10); g.fillRect(-b.s / 2, -b.s / 6, b.s, b.s / 3); g.fillRect(-b.s / 6, -b.s / 2, b.s / 3, b.s); g.restore();
      }
      g.globalAlpha = 1;
      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
    const COLORS = ["#f2c14e", "#e0303c", "#2fae5a", "#ffffff", "#7fd1ff"];
    return {
      burst(x, y, n = 30) { if (reduced) return; for (let i = 0; i < n; i++) { const a = rnd(0, 6.3), v = rnd(2, 7); bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 2, gr: 0.12, s: rnd(6, 12), c: pickOne(COLORS), life: rnd(40, 70) }); } },
      burstAt(node, n) { if (!node) return; const r = node.getBoundingClientRect(), s = box.getBoundingClientRect(), k = 1280 / s.width; this.burst((r.left + r.width / 2 - s.left) * k, (r.top + r.height / 2 - s.top) * k, n); },
      confetti(n = 160) { if (reduced) return; for (let i = 0; i < n; i++) bits.push({ x: rnd(0, 1280), y: rnd(-80, -10), vx: rnd(-1, 1), vy: rnd(1, 3.5), gr: 0.03, s: rnd(8, 14), c: pickOne(COLORS), life: 300 }); },
    };
  })();

  /* ---------- The room ---------- */
  let ws = null, room = null, players = [], retry = 0, ending = false;
  let phase = "title", token = 0, gen = 0, round = 0, serviceAt = 0, cur = null;
  const timers = new Set();
  const shown = {};       // each phone's last screen, sent again when it comes back
  const busy = new Set(); // phones in the game that's on (they don't get questions meanwhile)
  const sendTo = (to, data) => { try { ws.send(JSON.stringify({ t: "to", to, data })); } catch (e) {} };
  const hostSend = (m) => { try { ws.send(JSON.stringify(m)); } catch (e) {} };
  const byId = (id) => players.find((p) => p.id === id);
  const cast = () => players.filter((p) => !p.audience);
  /* A new step (the next game, a skip, the wrap-up) cancels the last one's timers and ends whatever it was waiting
     for ("everyone found each other, or time's up"), so a skipped game always stops. */
  const gates = new Set();
  function step() {
    for (const t of timers) { clearTimeout(t); clearInterval(t); }
    timers.clear();
    for (const end of gates) end();
    gates.clear();
    return ++token;
  }
  const live = (t) => t === token;
  const wait = (ms, t = token) => new Promise((r) => { const h = setTimeout(() => { timers.delete(h); r(live(t)); }, ms); timers.add(h); });
  const every = (ms, fn) => { const h = setInterval(fn, ms); timers.add(h); return h; };
  const later = (ms, fn) => { const h = setTimeout(() => { timers.delete(h); fn(); }, ms); timers.add(h); return h; };
  /** Send a phone a screen (kept, to send again when it comes back). The same screen twice isn't sent again. */
  function put(to, screen) {
    const j = JSON.stringify(screen);
    for (const id of [].concat(to)) {
      if (shown[id] && shown[id].__j === j) continue;
      shown[id] = Object.assign({}, screen); Object.defineProperty(shown[id], "__j", { value: j });
      const p = byId(id); if (p && p.connected) sendTo([id], screen);
    }
  }
  const saved = () => { try { return JSON.parse(sessionStorage.getItem(SAVE) || "null"); } catch (e) { return null; } };
  const save = (v) => { try { v ? sessionStorage.setItem(SAVE, JSON.stringify(v)) : sessionStorage.removeItem(SAVE); } catch (e) {} };

  /* ---------- Questions while you drop in ---------- */
  const prof = {}; // id -> { queue, at, round, answers: { qi: answer } }
  let coreQs = [];
  function chooseCore() {
    const pool = shuffle(Q.map((q, i) => i).filter((i) => Q[i].core && Q[i].t !== "text"));
    coreQs = pool.slice(0, 4);
  }
  function makeQueue() {
    const texts = shuffle(Q.map((q, i) => i).filter((i) => Q[i].t === "text")).slice(0, 2);
    const rest = shuffle(Q.map((q, i) => i).filter((i) => Q[i].t !== "text" && !coreQs.includes(i))).slice(0, 8);
    // The room's shared questions first, then one to type (for "Whose Is It?"), then the rest.
    return [...coreQs, texts[0], ...rest.slice(0, 4), texts[1], ...rest.slice(4)];
  }
  const answered = (id) => (prof[id] ? Object.keys(prof[id].answers).length : 0);
  const isReady = (id) => answered(id) >= READY;
  function startKindling(id) {
    if (!prof[id]) prof[id] = { queue: makeQueue(), at: 0, round: -1, answers: {} };
    askNext(id);
  }
  function askNext(id) {
    const p = prof[id];
    if (!p || busy.has(id) || !byId(id) || phase === "finale" || phase === "after") return;
    if (p.at >= p.queue.length) return put(id, idleScreen(id));
    const qi = p.queue[p.at], q = Q[qi], first = p.at < READY;
    const header = first ? `🎄 Question ${p.at + 1} of ${READY}, then you're in!` : `${CATS[q.c]} · bonus question`;
    p.round = ++round;
    if (q.t === "text") put(id, { screen: "write", round: p.round, prompt: q.q, placeholder: q.hint, max: 30, button: "Send", auto: "Skip this one", header,
      hint: "Answers can show up on the big screen with your name.", locked: "Got it!" });
    else put(id, { screen: "choices", round: p.round, prompt: q.q, options: q.t === "yes" ? ["Yes", "No"] : q.a, look: q.t === "pick" ? null : "two", skip: "Skip", header, hint: "", locked: "Got it!" });
  }
  /** Between games: you're in, here's what's next (and a bonus question or two meanwhile). */
  function idleScreen(id) {
    const next = upcoming();
    return { screen: "wait", title: isReady(id) ? "You're in! 🎄" : "Almost in! 🎄", text: cur ? `A game is on. You'll jump into the next one${next ? `: ${next.icon} ${next.name}` : ""}.` : next ? `Next up: ${next.icon} ${next.name}. Look at the big screen!` : "Look at the big screen!" };
  }
  function kindle(id, d) {
    const p = prof[id];
    if (!p || busy.has(id) || d.round !== p.round) return;
    const qi = p.queue[p.at], q = Q[qi];
    if (d.type === "pick" && q.t !== "text") {
      const k = d.pick | 0;
      if (k < 0 || k >= (q.t === "yes" ? 2 : q.a.length)) return;
      p.answers[qi] = q.t === "yes" ? k === 0 : k;
    } else if (d.type === "write" && q.t === "text") {
      const t = d.auto ? "" : String(d.text || "").trim().slice(0, 40);
      if (t) p.answers[qi] = t;
    } else if (d.type !== "skip") return;
    const before = isReady(id);
    p.at++; p.round = -1;
    if (!before && isReady(id)) { S("join"); drawSide(); }
    keep();
    setTimeout(() => askNext(id), 250);
  }
  function answersOf(id, text) {
    const p = prof[id];
    if (!p) return [];
    return Object.keys(p.answers).map(Number).filter((qi) => (Q[qi].t === "text") === !!text).map((qi) => ({ qi, q: Q[qi], v: p.answers[qi] }));
  }
  /** How an answer reads in a sentence ("has a real tree"), or null. */
  const finds = (qi, v) => { const q = Q[qi]; if (q.t === "yes") return v ? q.find : null; if (q.t === "text") return null; return (q.finds || [])[v] || null; };
  const said = (qi, v) => { const q = Q[qi]; return q.t === "yes" ? (v ? "Yes" : "No") : q.t === "text" ? v : q.a[v]; };
  function split(qi, ids) {
    const q = Q[qi], opts = q.t === "yes" ? ["Yes", "No"] : q.a, who = opts.map(() => []);
    for (const id of ids || cast().map((p) => p.id)) { const a = prof[id] && prof[id].answers[qi]; if (a === undefined) continue; who[q.t === "yes" ? (a ? 0 : 1) : a].push(id); }
    return { opts, who, total: who.reduce((n, w) => n + w.length, 0) };
  }
  /** What two people have in common, in words: "Both: has a real tree". */
  function common(x, y) {
    const a = prof[x], b = prof[y];
    if (!a || !b) return [];
    return shuffle(Object.keys(a.answers).filter((qi) => qi in b.answers && a.answers[qi] === b.answers[qi] && Q[qi].t !== "text").map(Number))
      .map((qi) => { const f = finds(qi, a.answers[qi]); return f ? `${CATS[Q[qi].c].split(" ")[0]} ${f.replace(/^(has|is|does|picks|loves|likes|wants|goes|stays|builds|makes|knows|reads|bakes|drives|puts|opens|saves|decorates|waits|shops|wraps|uses|would|can|stayed|still|starts|plays|actually|wears|sleeps)\b/, (w) => ({ has: "both have", is: "both are", does: "both do", picks: "both pick", loves: "both love", likes: "both like", wants: "both want", goes: "both go", stays: "both stay", builds: "both build", makes: "both make", knows: "both know", reads: "both read", bakes: "both bake", drives: "both drive", puts: "both put", opens: "both open", saves: "both save", decorates: "both decorate", waits: "both wait", shops: "both shop", wraps: "both wrap", uses: "both use", would: "both would", can: "both can", stayed: "both stayed", still: "both still", starts: "both start", plays: "both play", actually: "both actually", wears: "both wear", sleeps: "both sleep" })[w] || w)}` : null; })
      .filter(Boolean).map((t) => t.replace(/ both /, " Both ")).slice(0, 3);
  }

  /* ---------- Connections, and the tree they light ---------- */
  const met = new Set();
  const metBy = {}; // id -> Set of ids they've met tonight
  const ornaments = []; // { a, b, color, x, y }
  const SLOTS = (() => {
    // Places for ornaments inside the tree's triangle, spread out (a jittered grid, top to bottom).
    const out = [];
    for (let row = 0; row < 11; row++) {
      const y = 70 + row * 26, half = 12 + row * 13.5, n = Math.max(1, Math.round(half / 18));
      for (let k = 0; k < n; k++) out.push({ x: 150 + (n === 1 ? 0 : -half + 10 + (k * (2 * half - 20)) / (n - 1)) + (row % 2 ? 6 : -6), y: y + (k % 2 ? 6 : 0) });
    }
    return out;
  })();
  const ORN = ["#e0303c", "#f2c14e", "#2fae5a", "#7fd1ff", "#ff5a7a", "#b48cff", "#ffffff"];
  const goal = () => Math.max(12, Math.min(SLOTS.length, Math.round(cast().filter((p) => isReady(p.id)).length * 1.5)));
  let starLit = false;
  function meet(a, b) {
    if (!a || !b || a === b) return false;
    const k = pairKey(a, b);
    if (met.has(k)) return false;
    met.add(k);
    (metBy[a] = metBy[a] || new Set()).add(b);
    (metBy[b] = metBy[b] || new Set()).add(a);
    const slot = SLOTS[ornaments.length % SLOTS.length];
    ornaments.push({ a, b, color: pickOne(ORN), x: slot.x, y: slot.y });
    drawTree(true);
    S("ornament");
    if (!starLit && met.size >= goal()) {
      starLit = true;
      setTimeout(() => { S("big"); fx.confetti(200); host.say(["The star is lit! Look at that tree! That's what happens when we get to know each other.", "We lit the star! Merry Christmas, everybody!"]); });
      drawTree();
    }
    keep();
    return true;
  }
  const hasMet = (a, b) => met.has(pairKey(a, b));

  /* Kept in this tab, so reloading the TV keeps everyone's answers and the tree. */
  function keep() {
    try { if (room) sessionStorage.setItem(KEEP, JSON.stringify({ code: room.code, serviceAt, coreQs, prof, met: [...met], ornaments, starLit })); } catch (e) {}
  }
  function restore(code) {
    try {
      const k = JSON.parse(sessionStorage.getItem(KEEP) || "null");
      if (!k || k.code !== code) return false;
      coreQs = k.coreQs; serviceAt = k.serviceAt || serviceAt; starLit = !!k.starLit;
      for (const [id, p] of Object.entries(k.prof)) prof[id] = Object.assign(p, { round: -1 });
      for (const key of k.met) { met.add(key); const [a, b] = key.split("|"); (metBy[a] = metBy[a] || new Set()).add(b); (metBy[b] = metBy[b] || new Set()).add(a); }
      ornaments.push(...k.ornaments);
      return true;
    } catch (e) { return false; }
  }

  /* ---------- The frame around everything: the countdown, the tree, how to join ---------- */
  function qrSvg(text) {
    try {
      const qr = qrcode(0, "M");
      qr.addData(text); qr.make();
      const n = qr.getModuleCount(), cells = [];
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (qr.isDark(y, x)) cells.push(`M${x + 2} ${y + 2}h1v1h-1z`);
      const svg = new DOMParser().parseFromString(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n + 4} ${n + 4}" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><path d="${cells.join("")}" fill="#0b1a2e"/></svg>`, "image/svg+xml").documentElement;
      svg.setAttribute("role", "img"); svg.setAttribute("aria-label", "QR code to join");
      return svg;
    } catch (e) { return el("div", {}, "Scan not available"); }
  }
  function frame() {
    const top = box.querySelector(".topbar"), side = box.querySelector(".side");
    top.hidden = false; side.hidden = false;
    top.replaceChildren(
      el("div", { class: "brand" }, "🎄 ", el("span", {}, "Jingle Mingle")),
      el("div", { class: "count" }, el("span", { class: "label" }, serviceAt ? "Service starts in" : "Merry Christmas!"), serviceAt ? el("b", { class: "clock" }, "–") : null),
      el("div", { class: "joinline" }, "Join at ", el("b", {}, JOIN_TEXT), " · code ", el("b", { class: "code" }, room.code)));
    side.replaceChildren(
      el("div", { class: "treebox" }, el("div", { class: "tree" }, el("i", { class: "t1" }), el("i", { class: "t2" }), el("i", { class: "t3" }), el("i", { class: "trunk" }),
        el("div", { class: "lights" }), el("div", { class: "orns" }), el("div", { class: "star" + (starLit ? " lit" : "") }, "★"))),
      el("p", { class: "conns" }, el("b", {}, "0"), " connections"),
      el("div", { class: "goalbar" }, el("i")),
      el("p", { class: "goaltext" }),
      el("div", { class: "qrbox" }, el("div", { class: "qr" }, qrSvg(`${BASE}/?room=${room.code}`)), el("p", {}, "Scan to jump in!", el("small", {}, el("span", { class: "here" }, "0"), " here"))));
    drawTree();
    drawSide();
  }
  function drawTree(fresh) {
    const o = box.querySelector(".side .orns");
    if (!o) return;
    const have = o.children.length;
    for (let i = have; i < ornaments.length; i++) {
      const x = ornaments[i], a = byId(x.a), b = byId(x.b);
      const n = el("i", { class: "orn" + (fresh ? " new" : ""), style: `left:${x.x}px;top:${x.y}px;--oc:${x.color}`, title: a && b ? `${a.name} & ${b.name}` : "" });
      o.append(n);
      if (fresh) setTimeout(() => n.classList.remove("new"), 1600);
    }
    const star = box.querySelector(".side .star");
    if (star) star.classList.toggle("lit", starLit);
    const c = box.querySelector(".side .conns b");
    if (c) c.textContent = met.size;
    const g = goal(), bar = box.querySelector(".side .goalbar i"), gt = box.querySelector(".side .goaltext");
    if (bar) bar.style.width = `${Math.min(100, (100 * met.size) / g)}%`;
    if (gt) gt.textContent = starLit ? "✨ The star is lit! Keep going!" : `Light the star: ${met.size} of ${g}`;
  }
  function drawSide() {
    const h = box.querySelector(".side .here");
    if (h) h.textContent = cast().filter((p) => p.connected).length;
    drawTree();
  }
  /* The countdown, and the wrap-up when service is near. */
  setInterval(() => {
    const c = box.querySelector(".topbar .clock");
    if (c && serviceAt) { const left = serviceAt - Date.now(); c.textContent = left > 0 ? mmss(left) : "Now!"; c.classList.toggle("soon", left < 3 * 60e3); }
    if (phase === "loop" && serviceAt && serviceAt - Date.now() <= FINALE_MS) finale();
    if (phase === "finale" && serviceAt && Date.now() >= serviceAt) after();
  }, 500);

  /* ---------- Title: when does service start? ---------- */
  function titleScreen(note) {
    phase = "title";
    box.dataset.scene = "title";
    box.querySelector(".topbar").hidden = true;
    box.querySelector(".side").hidden = true;
    box.querySelector(".controls").hidden = true;
    const t = new Date(Date.now() + prefs.minutes * 60e3);
    const at = el("input", { type: "time", class: "at", value: `${String(t.getHours()).padStart(2, "0")}:${String(Math.ceil(t.getMinutes() / 5) * 5 % 60).padStart(2, "0")}`, "aria-label": "Service starts at" });
    let mode = "in";
    const chips = el("div", { class: "chips" }, ...[10, 15, 20, 30].map((m) => el("button", { class: "chip" + (m === prefs.minutes ? " on" : ""), onclick: (e) => {
      mode = "in"; prefs.minutes = m; savePrefs(); chips.querySelectorAll(".chip").forEach((b) => b.classList.toggle("on", b === e.currentTarget));
    } }, `${m} min`)));
    at.addEventListener("input", () => { mode = "at"; chips.querySelectorAll(".chip").forEach((b) => b.classList.remove("on")); });
    show(el("section", { class: "title" },
      el("div", { class: "bigtree", "aria-hidden": "true" }, "🎄"),
      el("h1", { class: "logo" }, "Jingle Mingle"),
      el("p", { class: "tag" }, "The Christmas mixer before service. Jump in any time, meet someone new, and light the tree together."),
      note ? el("p", { class: "warn" }, note) : null,
      el("div", { class: "when" }, el("p", {}, "Service starts in"), chips, el("p", { class: "or" }, "or at"), at),
      el("div", { class: "row" },
        el("button", { class: "btn go", onclick: () => {
          let ms = prefs.minutes * 60e3;
          if (mode === "at" && at.value) { const [h, m] = at.value.split(":").map(Number), d = new Date(); d.setHours(h, m, 0, 0); if (d < Date.now()) d.setDate(d.getDate() + 1); ms = d - Date.now(); }
          openRoom(Date.now() + ms);
        } }, "🎄 Start the mingle"),
        el("button", { class: "btn ghost", onclick: () => { try { const d = document.documentElement; document.fullscreenElement ? document.exitFullscreen() : (d.requestFullscreen || d.webkitRequestFullscreen).call(d); } catch (e) {} } }, "⛶ Full screen")),
      el("p", { class: "fine" }, `Put this on the screen people see as they come in. Phones join at ${JOIN_TEXT}.`)));
  }
  async function openRoom(at) {
    keepAwake();
    if (!prefs.muted && prefs.music) music.start();
    serviceAt = at || 0;
    let r = saved();
    if (r) { const still = await fetch(`${BASE}/api/rooms/${r.code}`).then((x) => x.ok).catch(() => false); if (!still) r = null; }
    if (!r) r = await fetch(`${BASE}/api/rooms`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ game: "jingle-mingle" }) }).then((x) => (x.ok ? x.json() : null)).catch(() => null);
    if (!r || !r.code) return titleScreen("Can't reach the server. Check the internet and try again.");
    save({ code: r.code, hostKey: r.hostKey, serviceAt });
    room = { code: r.code, hostKey: r.hostKey };
    players = []; ending = false;
    if (!restore(r.code)) chooseCore();
    connect();
    frame();
    controls();
    host.say("Merry Christmas! Grab your phone, scan the code, and jump in. We're going to meet some new people before service.", { now: true });
    runLoop();
  }
  function connect() {
    const line = new WebSocket(`${BASE.replace(/^http/, "ws")}/ws/${room.code}?role=host&key=${encodeURIComponent(room.hostKey)}`);
    ws = line;
    line.onmessage = (e) => { let m; try { m = JSON.parse(e.data); } catch (err) { return; } onMessage(m); };
    line.onclose = () => { if (ws !== line || ending) return; retry++; setTimeout(() => { if (!ending && ws === line) connect(); }, Math.min(8000, 500 * 2 ** Math.min(retry, 4))); };
  }
  let greet = [], greetTimer = 0;
  function onMessage(m) {
    if (m.t === "room") {
      retry = 0;
      players = m.room.players;
      const ev = m.event || {}, p = byId(ev.id);
      if (ev.kind === "join" && p) {
        S("join");
        // Greet people by name, a few at a time.
        greet.push(p.name);
        clearTimeout(greetTimer);
        greetTimer = setTimeout(() => { if (phase === "loop") host.say(greet.length > 2 ? `Welcome, ${greet.length} more of you! Merry Christmas!` : `Welcome, ${greet.join(" and ")}!`); greet = []; }, 2500);
        if (phase === "finale" || phase === "after") put(p.id, finaleCard(p.id)); else startKindling(p.id);
      }
      if (ev.kind === "back" && p) { if (shown[p.id]) sendTo([p.id], shown[p.id]); else startKindling(p.id); }
      if (ev.kind === "host-connected") for (const x of players) { if (!x.connected) continue; if (shown[x.id]) sendTo([x.id], shown[x.id]); else startKindling(x.id); }
      drawSide();
      return;
    }
    if (m.t === "input") {
      const d = m.data || {}, id = m.id;
      if (!byId(id)) return;
      if (busy.has(id) && cur && cur.input) return cur.input(id, d, m.at);
      return kindle(id, d);
    }
    if (m.t === "replaced") { ending = true; save(null); step(); titleScreen("This mingle was opened on another screen."); }
  }

  /* ---------- The host's little buttons (bottom corner) ---------- */
  function controls() {
    const c = box.querySelector(".controls");
    c.hidden = false;
    c.replaceChildren(
      el("button", { title: "Skip to the next game", onclick: () => { if (phase === "loop" && cur) { cur.skip = true; step(); } } }, "⏭"),
      el("button", { title: "5 more minutes before service", onclick: () => { serviceAt = (serviceAt || Date.now()) + 5 * 60e3; keep(); frame(); if (phase === "finale" || phase === "after") { phase = "loop"; runLoop(); } } }, "+5"),
      el("button", { class: prefs.voice ? "" : "off", title: "The host's voice", onclick: (e) => { prefs.voice = !prefs.voice; savePrefs(); e.currentTarget.classList.toggle("off", !prefs.voice); if (!prefs.voice) host.quiet(); } }, "🗣"),
      el("button", { class: prefs.music ? "" : "off", title: "Music", onclick: (e) => { prefs.music = !prefs.music; savePrefs(); e.currentTarget.classList.toggle("off", !prefs.music); if (prefs.music && !prefs.muted) music.start(); else music.stop(); } }, "🎵"),
      el("button", { title: "End (wrap up now)", onclick: () => { if (phase === "loop") finale(true); else if (confirm("End the mingle for everyone?")) endRoom(); } }, "✕"));
  }
  function endRoom() {
    ending = true; step(); gen++;
    host.quiet(); music.stop();
    if (ws) { hostSend({ t: "end" }); setTimeout(() => { try { ws.close(); } catch (e) {} }, 300); }
    save(null);
    try { sessionStorage.removeItem(KEEP); } catch (e) {}
    room = null; players = []; cur = null; serviceAt = 0; starLit = false;
    met.clear(); ornaments.length = 0;
    for (const k in prof) delete prof[k];
    for (const k in metBy) delete metBy[k];
    for (const k in shown) delete shown[k];
    titleScreen();
  }

  /* ---------- The loop: game after game until it's nearly time for service ---------- */
  const GAMES = [];
  /** A game registers itself: { key, name, icon, color, tagline, steps, intro, secs, min, can(ids, { answersOf }), run(api) }. */
  function game(def) { GAMES.push(def); }
  let nextAt = 0;
  const timeLeft = () => (serviceAt ? serviceAt - Date.now() - FINALE_MS : Infinity);
  const readyIds = () => cast().filter((p) => p.connected && isReady(p.id)).map((p) => p.id);
  /** The next game that can run now, with the people here and the time left. */
  function upcoming(peek = true) {
    const ids = readyIds();
    for (let k = 0; k < GAMES.length; k++) {
      const g = GAMES[(nextAt + k) % GAMES.length];
      if (ids.length < g.min || (g.can && !g.can(ids, { answersOf })) || g.secs * 1000 + 15000 > timeLeft()) continue;
      if (!peek) nextAt = (nextAt + k + 1) % GAMES.length;
      return g;
    }
    return null;
  }
  async function runLoop() {
    const mine = ++gen;
    phase = "loop";
    while (mine === gen && phase === "loop") {
      const g = upcoming(false);
      if (!g) { await gathering(mine); continue; }
      await play(g, mine);
    }
  }
  /** Not enough people yet (or not enough time for a game): the welcome screen, checked every few seconds. */
  async function gathering(mine) {
    const t = step();
    box.dataset.scene = "gather";
    const n = readyIds().length;
    const short = serviceAt && timeLeft() < 90e3;
    if (!stage.querySelector(".gather:not(.leaving)")) show(el("section", { class: "gather" },
      el("h1", { class: "logo" }, "Merry Christmas!"),
      el("p", { class: "big" }, short ? "Service starts soon. Say hi to someone near you!" : "Scan the code and jump in!"),
      el("p", { class: "status" }),
      el("div", { class: "how" }, ...[["📱", "Scan the code with your phone"], ["❓", "Answer 3 quick Christmas questions"], ["🤝", "Get up and find people: your other half, your Christmas twin, your carol crew"], ["⭐", "Every connection hangs an ornament. Light the star before service!"]]
        .map(([i, t2], k) => el("div", { style: `--i:${k}` }, el("span", {}, i), el("p", {}, t2))))));
    const st = stage.querySelector(".gather:not(.leaving) .status");
    if (st) st.textContent = short ? "" : n >= MIN_PLAYERS ? "Starting a game..." : `${n} ready · games start with ${MIN_PLAYERS}`;
    for (const id of cast().map((p) => p.id)) if (!busy.has(id) && prof[id] && prof[id].at >= prof[id].queue.length) put(id, idleScreen(id));
    await wait(3000, t);
    void mine;
  }
  /** One game: its card, then the game, with everyone who's ready. */
  async function play(g, mine) {
    let t = step();
    box.dataset.scene = "card";
    show(el("section", { class: "card", style: `--c:${g.color}` },
      el("p", { class: "eyebrow" }, "Up next"),
      el("div", { class: "big-icon" }, g.icon),
      el("h1", {}, g.name),
      el("p", { class: "tagline" }, g.tagline),
      el("ol", { class: "steps" }, ...g.steps.map((x, i) => el("li", { style: `--i:${i}` }, x)))));
    const roster = readyIds();
    for (const id of roster) { busy.add(id); put(id, { screen: "wait", title: `${g.icon} ${g.name}`, text: g.steps.join(" → ") }); }
    S("go");
    await Promise.all([host.say(g.intro, { now: true }), wait(5000, t)]);
    if (!live(t) || mine !== gen) return release(roster);
    cur = { def: g, input: null, skip: false };
    t = step();
    box.dataset.scene = "game";
    try { await g.run(api(t, roster.filter((id) => byId(id)))); } catch (e) { console.error(e); }
    cur = null;
    release(roster);
    if (mine === gen && phase === "loop") await wait(1500, step());
  }
  /** After a game: back to questions (if there are any left) or "you're in" for the next one. */
  function release(ids) {
    // (Plain timers: the next game's step mustn't cancel them.)
    for (const id of ids) { busy.delete(id); if (prof[id]) prof[id].round = -1; setTimeout(() => { if (!busy.has(id)) askNext(id); }, 4000); }
  }

  /* ---------- The wrap-up: a minute before service ---------- */
  function finaleCard(id) {
    const ids = [...(metBy[id] || [])].filter((x) => byId(x));
    return { screen: "mingle", stage: "card", title: "Merry Christmas! 🎄", count: ids.length, names: ids.map((x) => `${face(byId(x))} ${byId(x).name}`).slice(0, 12),
      text: "Service is about to start. Put your phone away, find a seat, and save a seat for someone you met." };
  }
  async function finale(now) {
    if (phase !== "loop") return;
    phase = "finale"; gen++;
    const t = step(); cur = null;
    busy.clear();
    box.dataset.scene = "finale";
    const top = Object.entries(metBy).map(([id, s]) => [id, s.size]).filter(([id]) => byId(id)).sort((a, b) => b[1] - a[1]).slice(0, 3);
    show(el("section", { class: "finale" },
      el("h1", { class: "logo" }, "Merry Christmas!"),
      el("p", { class: "big" }, el("b", {}, met.size), ` connection${met.size === 1 ? "" : "s"} made before service`),
      top.length && top[0][1] > 1 ? el("p", { class: "mvp" }, `Most connected: ${top.map(([id, n]) => `${face(byId(id))} ${byId(id).name} (${n})`).join(" · ")}`) : null,
      el("p", { class: "find" }, "Find a seat... and save one for someone you met. 🎄")));
    S("big"); fx.confetti(220);
    for (const p of cast()) put(p.id, finaleCard(p.id));
    await host.say(`That's time, everybody! Together you made ${met.size} connection${met.size === 1 ? "" : "s"} before service. Merry Christmas! Find a seat, and save one for someone you just met.`, { now: true });
    if (now && live(t)) { await wait(20000, t); if (live(t)) after(); }
  }
  function after() {
    if (phase === "after") return;
    phase = "after"; step();
    box.dataset.scene = "after";
    const cnt = box.querySelector(".topbar .count");
    if (cnt) cnt.replaceChildren(el("span", { class: "label" }, "⛪ Service is starting"));
    show(el("section", { class: "after" }, el("div", { class: "bigtree", "aria-hidden": "true" }, "🎄"), el("h1", { class: "logo" }, "Welcome. Merry Christmas."), el("p", { class: "big" }, "Service is starting.")));
    host.quiet();
  }

  /** Everything a game can use. `t` is its step: when it's skipped or the wrap-up begins, live() turns false. */
  function api(t, roster) {
    const usedNums = new Set();
    return {
      el, show, shuffle, pickOne, face, names, Q, CATS, D, S, fx, put, byId, said, finds, split, answersOf, common, meet, hasMet,
      roster, metBy,
      say: (text, o) => host.say(text, o),
      wait: (ms) => wait(ms, t), every, later, live: () => live(t),
      round: () => ++round,
      on(h) { if (cur) cur.input = h.input; },
      state(s) { if (cur) cur.state = s; },
      /** A game's length, cut short if service is near (never below 40 seconds). */
      secs: (want) => Math.max(40, Math.min(want, Math.floor((timeLeft() - 5000) / 1000))),
      /** Two-digit secret numbers, all different. */
      number() { let n; do n = 10 + Math.floor(Math.random() * 90); while (usedNums.has(n)); usedNums.add(n); return n; },
      talk: () => pickOne(D.TALK),
      /** The bar that runs down under a game's title; calls onEnd at zero. */
      bar(node, secs, onEnd) {
        const end = Date.now() + secs * 1000, fill = node.querySelector("i"), label = node.querySelector("b");
        const tick = () => { const left = end - Date.now(); if (fill) fill.style.transform = `scaleX(${Math.max(0, left / (secs * 1000))})`; if (label) label.textContent = mmss(left); if (left <= 0) { clearInterval(h); onEnd(); } };
        const h = every(250, tick); tick();
        return h;
      },
      /** A promise that a game can end early (everyone found each other). */
      gate() {
        let end;
        const promise = new Promise((r) => { end = r; });
        if (live(t)) gates.add(end); else end();
        return { promise, end: () => { gates.delete(end); end(); } };
      },
    };
  }

  function boot() {
    window.JINGLE_TV = { get phase() { return cur && cur.state ? `${cur.def.key}:${cur.state}` : phase; }, get prof() { return prof; }, get met() { return met.size; }, get game() { return cur && cur.def.key; }, base: BASE,
      start: (ms) => openRoom(Date.now() + ms), skip: () => { if (cur) { cur.skip = true; step(); } }, finale: () => finale(true) };
    const s = saved();
    if (s && s.code) { serviceAt = s.serviceAt || 0; return openRoom(serviceAt); }
    titleScreen();
  }
  return { game, boot };
})();
