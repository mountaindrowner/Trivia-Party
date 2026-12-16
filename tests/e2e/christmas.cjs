// Jingle Mingle: the Christmas pre-service mixer. The TV, 1 real phone and bots that drop in over time (some join
// mid-game), through every game in the loop, then the wrap-up before service. SMOKE=1 (for the live site): the first
// two games, then the wrap-up.
//   node tests/e2e/christmas.cjs <base> <screenshot dir> [bots at the start] [bots who drop in later]
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
if (process.env.HTTPS_PROXY && !(process.argv[2] || '').includes('127.0.0.1')) {
  const { EnvHttpProxyAgent, setGlobalDispatcher } = require(ROOT + '/huddle/server/node_modules/undici');
  setGlobalDispatcher(new EnvHttpProxyAgent());
}
globalThis.window = globalThis;
require(ROOT + '/bonfire/christmas/questions.js');
const D = globalThis.JM_DATA;

(async () => {
  const BASE = process.argv[2] || 'http://127.0.0.1:8789';
  const OUT = process.argv[3] || 'christmas-shots';
  const FIRST = Number(process.argv[4] || 9), LATER = Number(process.argv[5] || 4);
  fs.mkdirSync(OUT, { recursive: true });
  const live = !BASE.includes('127.0.0.1'), PX = process.env.HTTPS_PROXY;
  const b = await chromium.launch(PX && live ? { proxy: { server: PX } } : {});
  const errs = [];
  let ok = 0, bad = 0;
  const check = (c, what) => { c ? ok++ : bad++; console.log((c ? '  ok   ' : '  FAIL ') + what); };
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  // The content: every Gift Tag word once, carols that fit crews of 3 to 6, a find for every bingo-able answer.
  const words = D.TAGS.flat().concat(D.TRIO);
  check(new Set(words).size === words.length, `every Gift Tag word is used once (${words.length} words)`);
  check([3, 4, 5, 6].every((n) => D.CAROLS.filter((c) => c.length === n).length >= 2), 'carols for crews of 3, 4, 5 and 6');
  check(D.QUESTIONS.every((q) => q.t === 'text' || q.t === 'yes' ? (q.t === 'text' ? q.hint : q.find) : q.finds && q.finds.length === q.a.length), 'every question reads well in Mingle Bingo (or is a typed one with a hint)');

  // The TV (voice and music off: headless Chromium can't speak, and the show would wait for it).
  const tv = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage();
  tv.on('pageerror', (e) => errs.push('tv: ' + e.message));
  tv.on('console', (m) => { if (m.type() === 'error' || /Content Security Policy/.test(m.text())) errs.push('tv console: ' + m.text()); });
  await tv.addInitScript(() => localStorage.setItem('jm-prefs', JSON.stringify({ minutes: 15, voice: false, music: false, muted: true })));
  await tv.goto(BASE + '/christmas');
  await tv.screenshot({ path: `${OUT}/tv-00-title.png` });
  await tv.click('text=Start the mingle');
  await tv.waitForSelector('.topbar .code', { timeout: 10000 });
  const code = (await tv.textContent('.topbar .code')).trim();
  check(/^[A-Z]{4}$/.test(code) && !!(await tv.$('.qrbox svg')), `the TV shows the countdown, the QR code and the code (${code})`);

  // What the bots know (as if they asked around): everyone's secret number, tag and crew word.
  const reg = { num: {}, tag: {}, crew: {} };
  const st = { errors: [], screens: {}, cards: 0, talk: 0 };
  const bots = [];
  const NAMES = ['Ava', 'Ben', 'Cal', 'Dee', 'Ezra', 'Finn', 'Gabe', 'Hope', 'Ivy', 'Jude', 'Kai', 'Liam', 'Mia', 'Noah', 'Owen', 'Pip'];
  const AV = ['tree', 'snowman', 'gift', 'reindeer', 'bell', 'star', 'candle', 'cookie', 'coffee', 'sock', 'snowflake', 'santa', 'angel', 'sleigh', 'mitten', 'candy'];
  const ws0 = BASE.replace(/^http/, 'ws');
  function addBot(i) {
    return new Promise((resolve) => {
      const bot = { name: NAMES[i], did: new Set() }, ws = new WebSocket(`${ws0}/ws/${code}?role=player`);
      bot.ws = ws;
      const hb = setInterval(() => { try { ws.send('{"t":"hb"}'); } catch (e) {} }, 20000);
      ws.onclose = () => clearInterval(hb);
      const sendIn = (data) => { try { ws.send(JSON.stringify({ t: 'input', data })); } catch (e) {} };
      const once = (k, data, ms = 200) => { if (bot.did.has(k)) return; bot.did.add(k); setTimeout(() => sendIn(data), ms); };
      ws.onmessage = (e) => {
        const m = JSON.parse(e.data);
        if (m.t === 'hello') return ws.send(JSON.stringify({ t: 'join', name: NAMES[i], avatar: AV[i % AV.length] }));
        if (m.t === 'joined') { bot.id = m.id; resolve(bot); return; }
        if (m.t === 'error') return st.errors.push(NAMES[i] + ':' + m.code);
        if (m.t !== 'msg') return;
        const s = m.data; bot.s = s;
        const kind = s.screen === 'mingle' ? 'mingle:' + s.stage : s.screen;
        st.screens[kind] = (st.screens[kind] || 0) + 1;
        if (s.screen === 'choices') once('c' + s.round, Math.random() < 0.06 && s.skip ? { type: 'skip', round: s.round } : { type: 'pick', round: s.round, pick: Math.floor(Math.random() * s.options.length) }, 150 + Math.random() * 500);
        if (s.screen === 'write') once('w' + s.round, { type: 'write', round: s.round, text: ['Cocoa by the tree', 'Reading Luke 2', 'Tamales', 'A red bike', 'Silent Night', 'Snowball fights'][i % 6] }, 300);
        if (s.screen === 'slider') once('s' + s.round, { type: 'slider', round: s.round, value: Math.floor(Math.random() * 101) }, 400 + Math.random() * 2000);
        if (s.screen === 'mingle' && s.stage === 'find') { reg.num[NAMES[i]] = s.number; if (s.tag) reg.tag[s.tag.text] = s.number; }
        if (s.screen === 'mingle' && s.stage === 'crew' && !s.done) { const c = (reg.crew[s.crew.name] = reg.crew[s.crew.name] || { words: {}, size: s.size }); c.words[NAMES[i]] = s.word; }
        if (s.screen === 'mingle' && s.stage === 'talk') st.talk++;
        if (s.screen === 'mingle' && s.stage === 'card') st.cards++;
      };
      // Walking around the room: look for the people you need, every so often.
      bot.walk = setInterval(() => {
        const s = bot.s;
        if (!s || s.screen !== 'mingle') return;
        if (s.stage === 'find') {
          let theirs = null;
          if (s.tag) { const pair = D.TAGS.find((p) => p.includes(s.tag.text)) || (D.TRIO.includes(s.tag.text) ? D.TRIO : []); theirs = pair.filter((w) => w !== s.tag.text).map((w) => reg.tag[w]).find(Boolean); }
          else if (s.target) theirs = s.target.name.split(' & ').map((n) => reg.num[n]).find(Boolean);
          if (theirs && Math.random() < 0.5) once('f' + s.round, { type: 'code', round: s.round, code: String(theirs) }, 0);
        }
        if (s.stage === 'crew' && !s.done && s.options.length) {
          const c = reg.crew[s.crew.name];
          if (c && Object.keys(c.words).length >= c.size) {
            const have = Object.values(c.words).sort().join('|');
            const k = s.options.findIndex((o) => o.split(' ').sort().join('|') === have);
            if (k >= 0) once('l' + s.round, { type: 'line', round: s.round, pick: k }, 0);
          }
        }
        if (s.stage === 'bingo') {
          const open = s.squares.map((q, k) => (!q.who && !q.free ? k : -1)).filter((k) => k >= 0), ppl = s.people.filter((p) => !p.used);
          if (open.length && ppl.length && Math.random() < 0.6) once('b' + s.round, { type: 'bingo', round: s.round, sq: open[Math.floor(Math.random() * open.length)], who: ppl[Math.floor(Math.random() * ppl.length)].id }, 0);
        }
      }, 700);
      bots.push(bot);
    });
  }

  // The real phone, from the QR link: the Christmas look, three quick questions, then the games.
  const phone = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })).newPage();
  phone.on('pageerror', (e) => errs.push('phone: ' + e.message));
  phone.on('console', (m) => { if (/Content Security Policy/.test(m.text())) errs.push('phone blocked: ' + m.text()); });
  await phone.goto(`${BASE}/?room=${code}`);
  await phone.waitForFunction(() => document.documentElement.dataset.mode === 'christmas', null, { timeout: 8000 }).catch(() => {});
  check(await phone.evaluate(() => document.documentElement.dataset.mode === 'christmas'), 'a phone from the QR link gets the Christmas look');
  await phone.fill('#name', 'Joy');
  await phone.click('button[type=submit]');
  await phone.waitForSelector('.avatars');
  await phone.screenshot({ path: `${OUT}/phone-00-avatars.png` });
  await phone.click('.avatars button:nth-child(1)');
  await phone.click("text=I'm ready!");
  await phone.waitForSelector('.prompt', { timeout: 8000 });
  await phone.screenshot({ path: `${OUT}/phone-01-question.png` });
  check(/Question 1 of 3/.test((await phone.textContent('.header').catch(() => '')) || ''), 'a new phone gets its first quick question straight away ("Question 1 of 3, then you\'re in!")');
  for (let i = 0; i < FIRST; i++) await addBot(i);

  // The real phone: answers its questions, and in the mixers shows what's on it (so bots can find it).
  let phoneSaw = {};
  const phoneTurn = async () => {
    try {
      const mine = await phone.$('.jm-mine b');
      if (mine) {
        const n = Number(await mine.textContent()); reg.num.Joy = n;
        const tag = await phone.$('.jm-tag:not(.jm-who) b'); if (tag) reg.tag[(await tag.textContent()).trim()] = n;
        phoneSaw.find = true;
      }
      const word = await phone.$('.jm-word b');
      if (word && !(await phone.$('.jm-done'))) {
        const crew = (await phone.textContent('.jm-orn b')).trim(), size = Number(((await phone.textContent('.jm-goal')) || '').match(/other (\d+)/)?.[1] || 0) + 1;
        const c = (reg.crew[crew] = reg.crew[crew] || { words: {}, size }); c.words.Joy = (await word.textContent()).trim();
        if (Object.keys(c.words).length >= c.size) {
          const have = Object.values(c.words).sort().join('|');
          for (const btn of await phone.$$('.jm-carol')) if (((await btn.textContent()).replace('🎵 ', '').split(' ').sort().join('|')) === have) { await btn.click(); break; }
        }
        phoneSaw.crew = true;
      }
      if (await phone.$('.jm-card')) {
        phoneSaw.bingo = true;
        const sq = await phone.$('.jm-sq:not([disabled])');
        if (sq && Math.random() < 0.4) { await sq.click(); const p = await phone.$('.jm-person:not([disabled])'); if (p) await p.click(); else await phone.click('.jm-picker .ghost'); }
      }
      if (await phone.$('input.write:not([disabled])')) { await phone.fill('input.write', 'Caroling with my family'); await phone.click('text=Send'); return; }
      if (await phone.$('input.slider:not([disabled])')) { await phone.click('text=Lock it in!'); return; }
      const opts = await phone.$$('.choices:not(.done) button');
      if (opts.length) await opts[Math.floor(Math.random() * opts.length)].click();
    } catch (e) {}
  };
  const pump = setInterval(phoneTurn, 900);

  // Watch the loop: every game, screenshots, bots dropping in mid-game, the tree filling up.
  const seen = [], shots = new Set();
  let dropped = false, lastKey = '', t0 = Date.now(), sawTalk = 0;
  while (Date.now() - t0 < 600000) {
    const s = await tv.evaluate(() => ({ phase: JINGLE_TV.phase, game: JINGLE_TV.game, met: JINGLE_TV.met })).catch(() => ({}));
    if (s.game && !seen.includes(s.game)) seen.push(s.game);
    const key = `${s.game}:${s.phase}`;
    if (key !== lastKey) {
      lastKey = key;
      if (s.game && !shots.has(s.game) && /find|play/.test(s.phase || '')) {
        shots.add(s.game);
        await sleep(2500);
        await tv.screenshot({ path: `${OUT}/tv-${String(shots.size).padStart(2, '0')}-${s.game}.png` });
        await phone.screenshot({ path: `${OUT}/phone-${String(shots.size + 1).padStart(2, '0')}-${s.game}.png`, fullPage: true });
      }
    }
    // A few people drop in while the first game is on.
    if (!dropped && s.game) { dropped = true; for (let i = FIRST; i < FIRST + LATER; i++) await addBot(i); }
    // Bingo is long: let it go a while, then move on.
    if (s.game === 'bingo' && /play/.test(s.phase || '') && !s.skipAt) { await sleep(25000); await tv.evaluate(() => JINGLE_TV.skip()); }
    if (seen.length >= 6 && !s.game) break;
    // SMOKE=1 (the live site): the first game is enough; skip ahead to the wrap-up.
    if (process.env.SMOKE && seen.length >= 2) break;
    sawTalk = st.talk;
    await sleep(800);
  }
  clearInterval(pump);
  console.log(`       games played: ${seen.join(' → ')} · connections: ${await tv.evaluate(() => JINGLE_TV.met)} · ${Math.round((Date.now() - t0) / 1000)}s`);
  if (!process.env.SMOKE) check(['tags', 'room', 'crews', 'whose', 'bingo', 'twins'].every((g) => seen.includes(g)), 'all six games played: Gift Tags, Room Check, Carol Crews, Whose Is It?, Mingle Bingo, Christmas Twins');
  const few = process.env.SMOKE ? 2 : 10; // the live check plays just the first game, often with only a few ready yet
  check(sawTalk >= few, `people found each other and got something to talk about (${sawTalk} talk cards)`);
  const met = await tv.evaluate(() => JINGLE_TV.met), orns = await tv.$$eval('.side .orn', (o) => o.length);
  check(met >= (process.env.SMOKE ? 1 : FIRST) && orns === met, `every connection hung an ornament on the tree (${met} connections, ${orns} ornaments)`);
  const late = bots.slice(FIRST);
  check(late.every((x) => x.did.size >= 3), `people who dropped in mid-game answered their questions (${late.map((x) => x.did.size).join(',')})`);
  if (!process.env.SMOKE) check(late.some((x) => [...x.did].some((k) => /^[fblsl]/.test(k))), 'and then played in the games after that');
  if (!process.env.SMOKE) check(phoneSaw.find && phoneSaw.crew && phoneSaw.bingo, `the real phone showed the mixers: a tag or match with a number pad${phoneSaw.crew ? ', a crew word' : ''}${phoneSaw.bingo ? ', a bingo card' : ''}`);

  // The wrap-up: every phone says who you met; the TV says Merry Christmas.
  await tv.evaluate(() => JINGLE_TV.finale());
  await tv.waitForSelector('.finale', { timeout: 8000 }).catch(() => {});
  await sleep(1500);
  await tv.screenshot({ path: `${OUT}/tv-90-finale.png` });
  await phone.waitForSelector('.jm-end', { timeout: 8000 }).catch(() => {});
  await phone.screenshot({ path: `${OUT}/phone-90-card.png`, fullPage: true });
  check(st.cards >= bots.length && !!(await phone.$('.jm-end')), `at the end every phone shows who they met (${st.cards} cards)`);
  console.log(`       screens seen by bots: ${JSON.stringify(st.screens)}`);
  check(!st.errors.length, `no phone was refused (${st.errors.join(',') || 'none'})`);
  console.log(errs.length ? 'PAGE ERRORS:\n' + errs.join('\n') : 'no page errors');
  console.log(`\n${ok} ok, ${bad} failed`);
  for (const bot of bots) { clearInterval(bot.walk); try { bot.ws.close(); } catch (e) {} }
  await b.close();
  process.exit(bad || errs.length ? 1 : 0);
})();
