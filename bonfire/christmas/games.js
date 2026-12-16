/* Jingle Mingle's games, in the order they loop. Mostly mixers: get up, find people, and talk. Between them, two
   quick ones you can play from your seat, so people can catch their breath (and newcomers can catch up).
   Each registers with JM.game({ key, name, icon, color, tagline, steps, intro, secs, min, can(ids, { answersOf }), run(api) }).
   Whoever is ready when a game starts plays it (a.roster); anyone who drops in meanwhile gets the next one. */
(() => {
  "use strict";
  /** A tile on the TV's grid (a pair, a crew). */
  const tile = (a, cls, ...kids) => a.el("div", { class: "tile " + (cls || "") }, ...kids);
  /** Pair people up, strangers first: everyone gets someone they haven't met tonight, if there's anyone left. */
  function strangers(a, ids) {
    const free = a.shuffle(ids), out = [];
    while (free.length >= 2) {
      const x = free.shift();
      let k = free.findIndex((y) => !a.hasMet(x, y));
      if (k < 0) k = 0;
      out.push([x, free.splice(k, 1)[0]]);
    }
    if (free.length && out.length) out[out.length - 1].push(free[0]); // an odd one out makes a trio
    return out;
  }
  /** The find-each-other part shared by Gift Tags and Christmas Twins: secret numbers, a number pad, a talk card. */
  async function findGame(a, { groups, title, secs, screen, tileOf, onFound }) {
    const num = {}, rnd = {}, foundAt = {}, group = {};
    groups.forEach((g, gi) => g.forEach((id) => { num[id] = a.number(); group[id] = gi; }));
    const status = a.el("span", { class: "status" }), timer = a.el("div", { class: "timebar" }, a.el("i"), a.el("b"));
    const tiles = groups.map((g, gi) => tileOf(g, gi));
    a.state("find");
    a.show(a.el("section", { class: "play" },
      a.el("header", {}, a.el("h2", {}, title), status), timer,
      a.el("div", { class: "grid" + (groups.length > 12 ? " many" : "") }, ...tiles)));
    let found = 0;
    const draw = () => { status.textContent = `${found} of ${groups.length} found each other`; };
    draw();
    const ask = (id, note, bad) => { rnd[id] = a.round(); a.put(id, { screen: "mingle", stage: "find", round: rnd[id], number: num[id], note, bad, ...screen(id) }); };
    const g = a.gate();
    a.on({ input: (id, d) => {
      if (d.type !== "code" || d.round !== rnd[id] || group[id] == null || foundAt[group[id]]) return;
      const gi = group[id], code = Number(d.code), other = groups[gi].find((x) => x !== id && num[x] === code);
      if (!other) { a.S("wrong"); return ask(id, `${d.code} isn't the right number. Ask again!`, true); }
      // Found! (One of you typing it in is enough.)
      foundAt[gi] = Date.now();
      found++;
      const gr = groups[gi];
      for (let i = 0; i < gr.length; i++) for (let j = i + 1; j < gr.length; j++) a.meet(gr[i], gr[j]);
      a.S("found");
      tiles[gi].classList.add("done");
      onFound(gi, tiles[gi]);
      a.fx.burstAt(tiles[gi], 30);
      for (const x of gr) {
        const others = gr.filter((y) => y !== x).map((y) => a.byId(y)).filter(Boolean);
        a.put(x, { screen: "mingle", stage: "talk", title: `You found ${others.map((p) => p.name).join(" and ")}!`, with: others.map((p) => ({ name: p.name, face: a.face(p) })),
          common: others.length === 1 ? a.common(x, others[0].id) : [], prompt: a.talk(), text: "Keep talking while everyone else finds each other." });
      }
      if (found === 1) a.say(`${a.names(gr)} found each other first!`);
      draw();
      if (found === groups.length) g.end();
    } });
    for (const gr of groups) for (const id of gr) ask(id);
    const tick = a.bar(timer, secs, g.end);
    await g.promise;
    clearInterval(tick);
    a.on({ input: () => {} });
    if (!a.live()) return found;
    a.state("done");
    a.S(found === groups.length ? "big" : "reveal");
    for (const gr of groups) for (const id of gr) if (!foundAt[group[id]]) {
      const others = gr.filter((y) => y !== id).map((y) => a.byId(y)).filter(Boolean);
      a.put(id, { screen: "mingle", stage: "talk", title: "Time!", with: others.map((p) => ({ name: p.name, face: a.face(p) })), prompt: a.talk(), text: `Go find ${others.map((p) => p.name).join(" and ") || "someone new"} and say hi anyway!` });
    }
    await a.say(found === groups.length ? "Everybody found each other! Keep talking for a few more seconds." : `Time! ${found} of ${groups.length} found each other. If you didn't, go say hi anyway!`, { now: true });
    await a.wait(found === groups.length ? 12000 : 6000);
    return found;
  }

  /* ---------- 🎁 Gift Tags: find the person with the other half of your tag ---------- */
  JM.game({
    key: "tags", name: "Gift Tags", icon: "🎁", color: "#e0303c", secs: 120, min: 4,
    tagline: "Somebody in this room has the other half of your tag.",
    steps: ["🎁 Your phone shows half a tag", "🔎 Find who has the other half", "📱 Tap in their secret number"],
    intro: "Gift Tags! Your phone shows half of a Christmas tag, like Jingle... and somebody here has the other half: Bells! Go find them, ask for their secret number, and tap it in. Then talk!",
    async run(a) {
      const pairs = strangers(a, a.roster);
      const tags = a.shuffle(a.D.TAGS);
      const tag = {};
      pairs.forEach((gr, gi) => {
        const t = gr.length === 3 ? a.D.TRIO : tags[gi % tags.length];
        gr.forEach((id, k) => { tag[id] = { text: t[k], all: t }; });
      });
      await findGame(a, {
        groups: pairs, title: "🎁 Find your other half!", secs: a.secs(this.secs),
        screen: (id) => ({ title: "🎁 Gift Tags", tag: { text: tag[id].text, sub: tag[id].all.length === 3 ? "One of three gifts. Find the other two!" : "Who has the other half?" },
          prompt: tag[id].all.length === 3 ? "Find the other two gifts of the wise men! Ask for one of their numbers." : "Find who has the other half. Ask for their secret number." }),
        tileOf: (gr) => tile(a, "", a.el("div", { class: "giftag" }, ...tag[gr[0]].all.flatMap((w, k) => (k ? [a.el("i", {}, "+"), a.el("span", {}, w)] : [a.el("span", {}, w)]))), a.el("span", { class: "who" }, "")),
        onFound: (gi, node) => { node.querySelector(".who").textContent = pairs[gi].map((id) => `${a.face(a.byId(id))} ${(a.byId(id) || {}).name || ""}`).join("  "); },
      });
    },
  });

  /* ---------- 🔮 Room Check: guess how the room answered (from your seat) ---------- */
  JM.game({
    key: "room", name: "Room Check", icon: "🔮", color: "#6f7cff", secs: 60, min: 4,
    tagline: "How well do you know this room?",
    steps: ["❓ A question everyone answered", "📱 Guess what percent said yes", "🎯 Closest guess wins"],
    intro: "Room Check! A question you all answered. Guess what percent of the room said it. Slide your guess on your phone.",
    async run(a) {
      const pool = a.shuffle(a.Q.map((q, i) => i).filter((qi) => a.Q[qi].core && a.Q[qi].t !== "text")).map((qi) => ({ qi, s: a.split(qi, a.roster) })).filter((x) => x.s.total >= 4);
      for (const { qi, s } of pool.slice(0, 2)) {
        if (!a.live()) return;
        const k = Math.floor(Math.random() * s.opts.length), opt = s.opts[k], actual = Math.round((100 * s.who[k].length) / s.total);
        const q = a.Q[qi], ask = q.t === "yes" ? `${q.q.replace(/\?$/, "")}: what percent said yes?` : `${q.q} What percent said ${opt}?`;
        const r = a.round(), guess = {};
        const meter = a.el("div", { class: "meter" }, a.el("i"), a.el("b", {}, "?"));
        const timer = a.el("div", { class: "timebar" }, a.el("i"), a.el("b"));
        const guesses = a.el("div", { class: "guesses" });
        a.show(a.el("section", { class: "play" }, a.el("header", {}, a.el("h2", {}, "🔮 Room Check"), a.el("span", { class: "status" }, `${s.total} answered`)), timer,
          a.el("div", { class: "panel", style: "display:grid;gap:18px;align-content:center" }, a.el("p", { class: "question" }, ask), meter, guesses)));
        a.put(a.roster, { screen: "slider", round: r, prompt: ask, min: 0, max: 100, unit: "%", start: 50, header: "🔮 Room Check", hint: "Slide to your guess, then lock it in.", locked: "Locked in! Look at the big screen." });
        a.say(ask, { now: true });
        const g = a.gate();
        a.on({ input: (id, d) => { if (d.type === "slider" && d.round === r && !(id in guess)) { guess[id] = Math.max(0, Math.min(100, Number(d.value) || 0)); if (Object.keys(guess).length === a.roster.length) g.end(); } } });
        const tick = a.bar(timer, 20, g.end);
        await g.promise; clearInterval(tick);
        if (!a.live()) return;
        a.on({ input: () => {} });
        meter.querySelector("i").style.width = `${actual}%`;
        meter.querySelector("b").textContent = `${actual}%`;
        const best = Object.entries(guess).sort((x, y) => Math.abs(x[1] - actual) - Math.abs(y[1] - actual))[0];
        guesses.replaceChildren(...Object.entries(guess).sort((x, y) => Math.abs(x[1] - actual) - Math.abs(y[1] - actual)).slice(0, 10)
          .map(([id, v], i) => a.el("span", { class: i === 0 ? "best" : "" }, `${a.face(a.byId(id))} ${(a.byId(id) || {}).name} ${v}%`)));
        a.S("reveal");
        for (const id of a.roster) a.put(id, { screen: "result", good: best && best[0] === id, title: best && best[0] === id ? "Closest guess! 🎯" : `It was ${actual}%`, text: id in guess ? `You guessed ${guess[id]}%.` : "", after: "" });
        const wave = s.who[k].length && s.who[k].length < s.total ? ` If you said ${opt}, wave at someone who didn't!` : "";
        await a.say(`It's ${actual} percent!${best ? ` ${(a.byId(best[0]) || {}).name} was closest.` : ""}${wave}`, { now: true });
        await a.wait(5000);
      }
    },
  });

  /* ---------- 🎶 Carol Crews: find your ornament crew, put your words together, sing it ---------- */
  JM.game({
    key: "crews", name: "Carol Crews", icon: "🎶", color: "#2fae5a", secs: 150, min: 6,
    tagline: "Find your crew. Put your words together. Sing it!",
    steps: ["🔴 Your phone shows your crew's ornament", "🧩 Each of you has one word of a carol", "🎶 Name the carol, then sing it together!"],
    intro: "Carol Crews! Your phone shows an ornament. Find everyone with the same one: that's your crew. Each of you has one word of a Christmas carol. Put your words together, pick the carol on your phone, then sing it together!",
    async run(a) {
      const ids = a.shuffle(a.roster), n = ids.length;
      // Crews of about four (three to six), with people who haven't met mixed in.
      const k = Math.max(1, Math.round(n / 4)), sizes = Array.from({ length: k }, (_, i) => Math.floor(n / k) + (i < n % k ? 1 : 0));
      const crews = [];
      let at = 0;
      const used = new Set();
      sizes.forEach((size, ci) => {
        const members = ids.slice(at, at + size); at += size;
        const fits = a.shuffle(a.D.CAROLS.filter((c) => c.length === size && !used.has(c.join(" "))));
        const carol = fits[0] || a.shuffle(a.D.CAROLS.filter((c) => c.length === Math.min(6, Math.max(3, size))))[0];
        used.add(carol.join(" "));
        const [icon, name, color] = a.D.CREWS[ci % a.D.CREWS.length];
        crews.push({ members, carol, title: carol.join(" "), icon, name, color, solved: new Set(), done: false });
      });
      const titles = [...new Set(a.D.CAROLS.map((c) => c.join(" ")))];
      const crewOf = {}, word = {}, opts = {}, rnd = {};
      crews.forEach((c, ci) => c.members.forEach((id, i) => {
        crewOf[id] = ci;
        word[id] = c.carol[i % c.carol.length];
        opts[id] = a.shuffle([c.title, ...a.shuffle(titles.filter((t) => t !== c.title)).slice(0, 5)]);
      }));
      const tiles = crews.map((c) => a.el("div", { class: "tile crew", style: `--cc:${c.color}` },
        a.el("div", { class: "head" }, a.el("span", {}, c.icon), a.el("b", {}, c.name)),
        a.el("div", { class: "members" }, c.members.map((id) => `${a.face(a.byId(id))} ${(a.byId(id) || {}).name}`).join(" · ")),
        a.el("div", { class: "song" }, "")));
      const status = a.el("span", { class: "status" }), timer = a.el("div", { class: "timebar" }, a.el("i"), a.el("b"));
      a.state("find");
      a.show(a.el("section", { class: "play" }, a.el("header", {}, a.el("h2", {}, "🎶 Find your crew!"), status), timer,
        a.el("div", { class: "grid" + (crews.length > 9 ? " many" : "") }, ...tiles)));
      let done = 0;
      const draw = () => { status.textContent = `${done} of ${crews.length} crews sang it`; };
      draw();
      const send = (id, note, wait) => {
        const c = crews[crewOf[id]];
        rnd[id] = a.round();
        a.put(id, { screen: "mingle", stage: "crew", round: rnd[id], title: "🎶 Carol Crews", crew: { icon: c.icon, name: c.name, color: c.color }, size: c.members.length, word: word[id],
          options: opts[id], note, wait, done: c.solved.has(id), });
      };
      const g = a.gate();
      a.on({ input: (id, d) => {
        if (d.type !== "line" || d.round !== rnd[id] || crewOf[id] == null) return;
        const c = crews[crewOf[id]];
        if (c.solved.has(id)) return;
        if (opts[id][d.pick | 0] !== c.title) { a.S("wrong"); return send(id, "Not that one! Check with your crew."); }
        c.solved.add(id);
        a.S("found");
        if (c.solved.size < c.members.filter((x) => a.byId(x)).length) {
          const waiting = c.members.filter((x) => !c.solved.has(x) && a.byId(x)).map((x) => a.byId(x).name);
          return a.put(id, { screen: "mingle", stage: "crew", round: rnd[id], title: "🎶 Carol Crews", crew: { icon: c.icon, name: c.name, color: c.color }, size: c.members.length, word: word[id], options: [], done: true,
            note: `✔ That's it! Help ${waiting.join(" and ")} get it too.` });
        }
        // The whole crew has it: it lights up, and they sing.
        c.done = true; done++;
        for (let i = 0; i < c.members.length; i++) for (let j = i + 1; j < c.members.length; j++) a.meet(c.members[i], c.members[j]);
        const node = tiles[crewOf[id]];
        node.classList.add("done");
        node.querySelector(".song").textContent = `🎵 ${c.title}`;
        a.fx.burstAt(node, 40);
        a.S("big");
        if (done === 1) a.say(`The ${c.name} got it first! ${c.title}! Sing it!`);
        for (const x of c.members) a.put(x, { screen: "mingle", stage: "talk", title: `${c.icon} ${c.title}!`, with: c.members.filter((y) => y !== x).map((y) => a.byId(y)).filter(Boolean).map((p) => ({ name: p.name, face: a.face(p) })),
          prompt: "Now sing it together! 🎶 (Then ask each other: what's your favorite carol?)", text: "Keep it going while the other crews finish." });
        draw();
        if (done === crews.length) g.end();
      } });
      for (const id of a.roster) send(id);
      const tick = a.bar(timer, a.secs(this.secs), g.end);
      await g.promise;
      clearInterval(tick);
      a.on({ input: () => {} });
      if (!a.live()) return;
      a.state("done");
      tiles.forEach((node, ci) => { if (!crews[ci].done) node.querySelector(".song").textContent = `🎵 ${crews[ci].title}`; });
      for (const c of crews) if (!c.done) for (const x of c.members) a.put(x, { screen: "mingle", stage: "talk", title: `It was ${c.title}!`, with: c.members.filter((y) => y !== x).map((y) => a.byId(y)).filter(Boolean).map((p) => ({ name: p.name, face: a.face(p) })), prompt: "Sing it together anyway! 🎶", text: "" });
      a.S("big");
      await a.say(done === crews.length ? "Every crew got their carol! Merry Christmas, carolers!" : `Time! ${done} of ${crews.length} crews got it. Everyone else: your carol's on the screen. Sing it anyway!`, { now: true });
      await a.wait(8000);
    },
  });

  /* ---------- 🗣️ Whose Is It?: a typed answer on the screen, guess who wrote it (from your seat) ---------- */
  JM.game({
    key: "whose", name: "Whose Is It?", icon: "🗣️", color: "#f2c14e", secs: 75, min: 4,
    tagline: "Somebody here wrote it. Who?",
    steps: ["👀 A Christmas answer goes up", "📱 Guess who wrote it", "👋 Then they wave!"],
    intro: "Whose Is It? I'll show you something one of you typed. Guess who wrote it on your phone. Then they'll stand up and wave!",
    // Needs typed answers from at least three people.
    can: (ids, h) => ids.filter((id) => h.answersOf(id, true).length).length >= 3,
    async run(a) {
      const pool = a.shuffle(a.roster.flatMap((id) => a.answersOf(id, true).map((x) => ({ id, qi: x.qi, text: x.v }))));
      const seen = new Set(), rounds = [];
      for (const x of pool) if (!seen.has(x.id) && rounds.length < 3) { seen.add(x.id); rounds.push(x); }
      for (const x of rounds) {
        if (!a.live()) return;
        const author = a.byId(x.id);
        if (!author) continue;
        const r = a.round(), picks = {};
        const others = a.shuffle(a.roster.filter((id) => id !== x.id && a.byId(id)));
        const choices = {};
        for (const id of a.roster) {
          if (id === x.id) { a.put(id, { screen: "wait", title: "That's yours! 🤫", text: "Keep a straight face..." }); continue; }
          const opts = a.shuffle([x.id, ...others.filter((o) => o !== id).slice(0, 3)]);
          choices[id] = opts;
          a.put(id, { screen: "choices", round: r, prompt: `Who wrote "${x.text}"?`, options: opts.map((o) => `${a.face(a.byId(o))} ${a.byId(o).name}`), header: "🗣️ Whose Is It?", hint: "Tap who you think wrote it.", locked: "Locked in! Look at the big screen." });
        }
        const timer = a.el("div", { class: "timebar" }, a.el("i"), a.el("b"));
        const stage = a.el("div", { class: "panel", style: "display:grid;gap:20px;align-content:center" }, a.el("div", { class: "bubble" }, a.el("small", {}, a.Q[x.qi].q), `"${x.text}"`));
        a.show(a.el("section", { class: "play" }, a.el("header", {}, a.el("h2", {}, "🗣️ Whose Is It?"), a.el("span", { class: "status" }, "Guess on your phone")), timer, stage));
        a.say(`${a.Q[x.qi].q} Someone said: ${x.text}. Who was it?`, { now: true });
        const g = a.gate();
        a.on({ input: (id, d) => { if (d.type === "pick" && d.round === r && choices[id] && !(id in picks)) { picks[id] = choices[id][d.pick | 0]; if (Object.keys(picks).length >= Object.keys(choices).length) g.end(); } } });
        const tick = a.bar(timer, 18, g.end);
        await g.promise; clearInterval(tick);
        if (!a.live()) return;
        a.on({ input: () => {} });
        const right = Object.entries(picks).filter(([, p]) => p === x.id).map(([id]) => id);
        stage.append(a.el("p", { class: "reveal" }, `${a.face(author)} ${author.name}!`));
        a.S("reveal");
        for (const id of Object.keys(choices)) a.put(id, { screen: "result", good: picks[id] === x.id, title: picks[id] === x.id ? "You got it! 🎄" : `It was ${author.name}!`, text: `Find ${author.name} later and ask about it!`, after: "" });
        a.put(x.id, { screen: "result", good: true, title: "Stand up and wave! 👋", text: `${right.length} of ${Object.keys(choices).length} guessed it was you.`, after: "" });
        await a.say(`It was ${author.name}! ${author.name}, stand up and give everyone a wave!`, { now: true });
        await a.wait(4000);
      }
    },
  });

  /* ---------- 🎄 Mingle Bingo: find someone who... ---------- */
  JM.game({
    key: "bingo", name: "Mingle Bingo", icon: "🎄", color: "#1f8f4a", secs: 180, min: 5,
    tagline: "Find someone who... has a real tree?",
    steps: ["🎄 Your phone shows a bingo card", "🙋 Ask people if they fit a square", "✔ Tap their name. A line is BINGO!"],
    intro: "Mingle Bingo! Your phone has a bingo card: find someone who has a real tree, someone who's been caroling, and so on. Ask around! When you find someone, tap the square and their name. Different person for every square. Get a line for bingo!",
    async run(a) {
      const ids = a.roster;
      // Every square someone could fill: an answer that reads well ("has a real tree"), and who said it.
      const facts = [];
      for (let qi = 0; qi < a.Q.length; qi++) {
        const q = a.Q[qi];
        if (q.t === "text") continue;
        const values = q.t === "yes" ? [true] : q.a.map((_, k) => k);
        for (const v of values) {
          const text = a.finds(qi, v);
          if (!text) continue;
          const who = ids.filter((id) => (a.answersOf(id).find((x) => x.qi === qi) || {}).v === v);
          if (who.length) facts.push({ qi, v, text, who });
        }
      }
      const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
      const cards = {}, rnd = {}, feed = [], winners = [];
      for (const id of ids) {
        const mine = a.shuffle(facts.filter((f) => f.who.some((x) => x !== id)));
        const pick = [], qs = new Set();
        for (const f of mine) if (!qs.has(f.qi) && pick.length < 8) { qs.add(f.qi); pick.push(f); }
        // Not enough facts yet (a small room): "someone you haven't met tonight" fills the rest.
        while (pick.length < 8) pick.push({ stranger: true, text: "you haven't met tonight", who: null });
        const squares = a.shuffle(pick).map((f) => ({ ...f, by: null }));
        squares.splice(4, 0, { free: true, text: "🎄 FREE: Merry Christmas!", by: id });
        cards[id] = { squares, used: new Set(), bingo: false, all: false };
      }
      const people = (id) => ids.filter((x) => x !== id && a.byId(x)).map((x) => ({ id: x, name: a.byId(x).name, face: a.face(a.byId(x)), used: cards[id].used.has(x) }))
        .sort((p, q) => p.name.localeCompare(q.name));
      const lineDone = (c) => LINES.filter((l) => l.every((k) => c.squares[k].by));
      const send = (id, note, bad) => {
        const c = cards[id];
        rnd[id] = a.round();
        const lines = lineDone(c).flat();
        a.put(id, { screen: "mingle", stage: "bingo", round: rnd[id], title: "🎄 Mingle Bingo", note, bad,
          squares: c.squares.map((q) => ({ text: q.free ? q.text : `Find someone who ${q.text}`, who: q.free ? null : q.by ? (a.byId(q.by) || {}).name || "✔" : null, free: !!q.free })),
          lines, got: c.squares.filter((q) => q.by && !q.free).length, bingo: c.bingo, people: people(id) });
      };
      const list = a.el("ul", { class: "feed" }), win = a.el("ol", {}), status = a.el("span", { class: "status" });
      const timer = a.el("div", { class: "timebar" }, a.el("i"), a.el("b"));
      a.state("play");
      a.show(a.el("section", { class: "play" }, a.el("header", {}, a.el("h2", {}, "🎄 Mingle Bingo"), status), timer,
        a.el("div", { class: "two" }, list, a.el("div", { class: "panel winners" }, a.el("h3", {}, "BINGO! 🎉"), win, a.el("p", { class: "hint" }, "Get a line, then keep going for the whole card!")))));
      let squaresFound = 0;
      const draw = () => { status.textContent = `${squaresFound} squares found`; };
      draw();
      const post = (text, cls) => { feed.unshift({ text, cls }); list.replaceChildren(...feed.slice(0, 7).map((f) => a.el("li", { class: f.cls || "" }, f.text))); };
      const g = a.gate();
      a.on({ input: (id, d) => {
        if (d.type !== "bingo" || d.round !== rnd[id] || !cards[id]) return;
        const c = cards[id], sq = c.squares[d.sq | 0], them = a.byId(d.who);
        if (!sq || sq.free || sq.by || !them || d.who === id || c.used.has(d.who)) return send(id, "Pick someone else for that one.", true);
        const fits = sq.stranger ? !a.hasMet(id, d.who) : sq.who.includes(d.who);
        if (!fits) { a.S("wrong"); return send(id, sq.stranger ? `You've already met ${them.name} tonight! Find someone new.` : `${them.name} didn't say that one. Keep asking!`, true); }
        sq.by = d.who; c.used.add(d.who); squaresFound++;
        a.meet(id, d.who);
        a.S("found");
        const p = a.byId(id);
        post(`${a.face(p)} ${p.name} found someone who ${sq.text}: ${a.face(them)} ${them.name}`);
        let note = `✔ ${them.name} ${sq.text}!`;
        if (!c.bingo && lineDone(c).length) {
          c.bingo = true; winners.push(id);
          win.append(a.el("li", {}, `${a.face(p)} ${p.name}`));
          post(`🎉 ${p.name} got BINGO!`, "bingo");
          a.S("big"); a.fx.confetti(80);
          if (winners.length <= 3) a.say(`${p.name} got bingo!`);
          note = "🎉 BINGO! Keep going for the whole card!";
        }
        if (!c.all && c.squares.every((q) => q.by)) { c.all = true; post(`⭐ ${p.name} filled the WHOLE card!`, "bingo"); note = "⭐ You filled the whole card! Amazing!"; a.say(`${p.name} filled the whole card!`); }
        send(id, note);
        draw();
        if (ids.every((x) => !a.byId(x) || cards[x].all)) g.end();
      } });
      for (const id of ids) send(id);
      const tick = a.bar(timer, a.secs(this.secs), g.end);
      await g.promise;
      clearInterval(tick);
      a.on({ input: () => {} });
      if (!a.live()) return;
      a.state("done");
      a.S("big");
      for (const id of ids) a.put(id, { screen: "result", good: cards[id].bingo, title: cards[id].all ? "Whole card! ⭐" : cards[id].bingo ? "BINGO! 🎉" : "Time!", text: `You found ${cards[id].squares.filter((q) => q.by && !q.free).length} of 8 squares.`, after: "Look at the big screen." });
      await a.say(winners.length ? `Time! ${winners.length} bingo${winners.length === 1 ? "" : "s"}, and ${squaresFound} squares found. You've been busy!` : `Time! ${squaresFound} squares found. Nice mingling!`, { now: true });
      await a.wait(6000);
    },
  });

  /* ---------- 🤝 Christmas Twins: find the person whose answers are most like yours ---------- */
  JM.game({
    key: "twins", name: "Christmas Twins", icon: "🤝", color: "#7fd1ff", secs: 120, min: 4,
    tagline: "Somebody here does Christmas exactly like you.",
    steps: ["🤝 You're matched with your most-alike person", "🔎 Find them and ask for their secret number", "📱 Tap it in, then compare notes"],
    intro: "Christmas Twins! I've matched each of you with the person whose answers are most like yours. Your phone shows their name. Go find them, ask for their secret number, and tap it in!",
    async run(a) {
      const ids = a.shuffle(a.roster);
      const ans = Object.fromEntries(ids.map((id) => [id, Object.fromEntries(a.answersOf(id).map((x) => [x.qi, x.v]))]));
      const alike = (x, y) => { let same = 0, of = 0; for (const qi in ans[x]) if (qi in ans[y]) { of++; if (ans[x][qi] === ans[y][qi]) same++; } return { same, of }; };
      // Most alike first, among people who haven't met yet; then whoever's left.
      const all = [];
      for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) { const m = alike(ids[i], ids[j]); all.push({ x: ids[i], y: ids[j], ...m, fresh: !a.hasMet(ids[i], ids[j]) }); }
      all.sort((p, q) => q.fresh - p.fresh || q.same - p.same || (q.of ? q.same / q.of : 0) - (p.of ? p.same / p.of : 0));
      const free = new Set(ids), groups = [];
      for (const p of all) if (free.has(p.x) && free.has(p.y)) { groups.push([p.x, p.y]); free.delete(p.x); free.delete(p.y); }
      if (free.size && groups.length) groups[groups.length - 1].push([...free][0]);
      const best = all.filter((p) => p.of >= 3).sort((p, q) => q.same / q.of - p.same / p.of)[0];
      await findGame(a, {
        groups, title: "🤝 Find your Christmas twin!", secs: a.secs(this.secs),
        screen: (id) => {
          const gr = groups.find((g) => g.includes(id)), them = gr.filter((x) => x !== id).map((x) => a.byId(x)).filter(Boolean), m = them[0] ? alike(id, them[0].id) : { same: 0, of: 0 };
          return { title: "🤝 Christmas Twins", target: { name: them.map((p) => p.name).join(" & "), face: them.map((p) => a.face(p)).join(" ") }, sub: m.of ? `You answered ${m.same} of ${m.of} the same!` : "",
            prompt: `Find ${them.map((p) => p.name).join(" and ")}! Ask for their secret number.` };
        },
        tileOf: (gr) => { const m = alike(gr[0], gr[1]); return tile(a, "", a.el("b", {}, gr.map((id) => `${a.face(a.byId(id))} ${(a.byId(id) || {}).name}`).join(" & ")), a.el("small", {}, gr.length > 2 ? "A trio!" : m.of ? `${m.same} of ${m.of} alike` : "")); },
        onFound: () => {},
      });
      if (best && a.live() && a.byId(best.x) && a.byId(best.y)) await a.say(`Most alike tonight: ${a.byId(best.x).name} and ${a.byId(best.y).name}, ${best.same} of ${best.of} the same!`, { now: true });
    },
  });
})();
