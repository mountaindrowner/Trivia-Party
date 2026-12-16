/* Jingle Mingle on the phone: the mixer screens (a "mingle" screen, drawn by huddle/phone for the Bonfire site).
   The TV runs the games (bonfire/christmas/games.js) and sends each phone one of these; taps go back to the TV.

   stage  what it shows                                                        it sends
   find   your tag (or your match's name), your secret number, and a number   { type: "code", round, code: "47" }
          pad for theirs once you've found them
   crew   your crew's ornament, your one word, and the carols to pick from    { type: "line", round, pick }
   bingo  a 3x3 card of "find someone who..."; tap a square, then who it is   { type: "bingo", round, sq, who }
   talk   you found each other: who, what you have in common, and something
          to ask each other
   card   the end: who you met tonight, and Merry Christmas

   JM_VIEW.view(s, kit) -> a node. kit = { el, send(data) -> bool, buzz(ms|pattern) } */
window.JM_VIEW = (() => {
  "use strict";

  /** A two-digit number pad: tap their number in; it sends itself at the second digit. */
  function keypad(el, s, kit) {
    let code = "";
    const slots = el("div", { class: "jm-slots", "aria-live": "polite" }, el("span", {}, "_"), el("span", {}, "_"));
    const showCode = () => { [...slots.children].forEach((n, i) => { n.textContent = code[i] || "_"; n.classList.toggle("on", !!code[i]); }); };
    const press = (d) => {
      if (d === "⌫") { code = code.slice(0, -1); showCode(); return; }
      if (code.length >= 2) return;
      code += d; showCode(); kit.buzz(8);
      if (code.length === 2) {
        pad.classList.add("sent");
        if (!kit.send({ type: "code", round: s.round, code })) { pad.classList.remove("sent"); code = ""; showCode(); }
      }
    };
    const pad = el("div", { class: "jm-pad" }, ...["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "⌫"].map((d) =>
      d ? el("button", { type: "button", class: "jm-key" + (d === "⌫" ? " back" : ""), "aria-label": d === "⌫" ? "Delete" : d, onclick: () => press(d) }, d) : el("span")));
    return el("div", { class: "jm-entry" }, el("p", { class: "jm-small" }, "Their secret number:"), slots, pad);
  }

  function find(s, kit) {
    const { el } = kit;
    return el("div", { class: "jm jm-find" },
      el("p", { class: "jm-eyebrow" }, s.title),
      s.tag ? el("div", { class: "jm-tag" }, el("i", { class: "jm-string", "aria-hidden": "true" }), el("small", {}, "Your tag"), el("b", {}, s.tag.text), s.tag.sub ? el("span", {}, s.tag.sub) : null)
        : el("div", { class: "jm-tag jm-who" }, el("small", {}, "Find"), el("div", { class: "jm-face" }, s.target.face), el("b", {}, s.target.name), s.sub ? el("span", {}, s.sub) : null),
      el("p", { class: "jm-goal" }, s.prompt),
      s.note ? el("p", { class: "jm-note" + (s.bad ? " bad" : "") }, s.note) : null,
      el("div", { class: "jm-mine" }, el("small", {}, "Your secret number"), el("b", {}, s.number), el("span", {}, "Tell it to whoever finds you")),
      keypad(el, s, kit));
  }

  function crew(s, kit) {
    const { el, send } = kit, c = s.crew;
    return el("div", { class: "jm jm-crew", style: `--cc:${c.color}` },
      el("p", { class: "jm-eyebrow" }, s.title),
      el("div", { class: "jm-orn" }, el("div", { class: "jm-orn-icon" }, c.icon), el("b", {}, c.name)),
      el("p", { class: "jm-goal" }, `Find the other ${s.size - 1} ${c.name}! Each of you has one word of a carol.`),
      el("div", { class: "jm-word" }, el("small", {}, "Your word"), el("b", {}, s.word)),
      s.done ? el("p", { class: "jm-done" }, s.note || "✔ Got it! Now sing it together!") : el("div", { class: "jm-carols" },
        el("p", { class: "jm-small" }, "Put your words together. Which carol is it?"),
        s.note ? el("p", { class: "jm-note bad" }, s.note) : null,
        ...s.options.map((o, i) => el("button", { type: "button", class: "jm-carol", disabled: s.wait, onclick: (e) => { if (send({ type: "line", round: s.round, pick: i })) { kit.buzz(20); e.currentTarget.classList.add("picked"); } } }, `🎵 ${o}`))));
  }

  function bingo(s, kit) {
    const { el, send } = kit;
    const card = el("div", { class: "jm-card" }, ...s.squares.map((q, i) => el("button", {
      type: "button", class: "jm-sq" + (q.free ? " free" : "") + (q.who ? " got" : "") + (s.lines && s.lines.includes(i) ? " line" : ""),
      disabled: q.free || q.who, onclick: () => pick(i, q),
    }, el("span", {}, q.text), q.who ? el("b", {}, `✔ ${q.who}`) : null)));
    function pick(i, q) {
      // Who fits this square? A list of everyone playing, with a search box.
      const filter = el("input", { class: "jm-search", placeholder: "Search names", "aria-label": "Search names", autocomplete: "off" });
      const list = el("div", { class: "jm-people" });
      const fill = () => {
        const f = filter.value.trim().toLowerCase();
        list.replaceChildren(...s.people.filter((p) => !f || p.name.toLowerCase().includes(f)).map((p) =>
          el("button", { type: "button", class: "jm-person" + (p.used ? " used" : ""), disabled: p.used, onclick: () => {
            if (send({ type: "bingo", round: s.round, sq: i, who: p.id })) { kit.buzz(20); box.remove(); }
          } }, el("span", {}, p.face), p.name, p.used ? el("small", {}, " (already on your card)") : null)));
      };
      filter.addEventListener("input", fill);
      const box = el("div", { class: "jm-picker", role: "dialog", "aria-label": "Who is it?" },
        el("div", { class: "jm-picker-in" },
          el("p", { class: "jm-small" }, "Find someone who..."), el("b", { class: "jm-picker-q" }, q.text),
          el("p", { class: "jm-small" }, "Ask around! When you find them, tap their name:"),
          filter, list,
          el("button", { type: "button", class: "ghost", onclick: () => box.remove() }, "Back to my card")));
      fill();
      document.body.append(box);
    }
    return el("div", { class: "jm jm-bingo" },
      el("p", { class: "jm-eyebrow" }, s.title),
      el("p", { class: "jm-goal" }, "Find someone who fits each square. Ask them, then tap the square and their name. A line is BINGO!"),
      s.note ? el("p", { class: "jm-note" + (s.bad ? " bad" : " good") }, s.note) : null,
      card,
      el("p", { class: "jm-small" }, `${s.got} of 8 found${s.bingo ? " · 🎉 BINGO!" : ""} · one person per square`));
  }

  function talk(s, kit) {
    const { el } = kit;
    return el("div", { class: "jm jm-talk" },
      el("div", { class: "jm-burst", "aria-hidden": "true" }, "🎉"),
      el("h2", {}, s.title),
      s.with && s.with.length ? el("div", { class: "jm-with" }, ...s.with.map((p) => el("span", {}, el("i", {}, p.face), p.name))) : null,
      s.common && s.common.length ? el("div", { class: "jm-common" }, el("small", {}, "In common"), ...s.common.map((c) => el("p", {}, c))) : null,
      el("div", { class: "jm-ask" }, el("small", {}, "Ask each other"), el("b", {}, s.prompt)),
      s.text ? el("p", { class: "jm-small" }, s.text) : null);
  }

  function card(s, kit) {
    const { el } = kit;
    return el("div", { class: "jm jm-end" },
      el("div", { class: "jm-burst", "aria-hidden": "true" }, "🎄"),
      el("h2", {}, s.title),
      el("p", { class: "jm-goal" }, s.count ? `You met ${s.count} ${s.count === 1 ? "person" : "people"} tonight:` : "Thanks for jumping in!"),
      s.names && s.names.length ? el("div", { class: "jm-with" }, ...s.names.map((n) => el("span", {}, n))) : null,
      el("p", { class: "jm-small" }, s.text));
  }

  // Leaving the screen (or a new one arriving) closes a name picker that's still open.
  const closePicker = () => document.querySelectorAll(".jm-picker").forEach((n) => n.remove());

  function view(s, kit) {
    closePicker();
    if (s.stage === "find") return find(s, kit);
    if (s.stage === "crew") return crew(s, kit);
    if (s.stage === "bingo") return bingo(s, kit);
    if (s.stage === "talk") return talk(s, kit);
    if (s.stage === "card") return card(s, kit);
    return kit.el("div", { class: "jm" }, kit.el("h2", {}, s.title || "🎄"));
  }
  return { view };
})();
