# Trivia Holy Party

A single-player Bible trivia gauntlet for kids. Answer questions to keep your lamp lit, survive the
Trial Room minigames, and race Grumbles the Goat to the Narrow Gate. Your host is Barnabas the Donkey.

It plays on phones (touch) and TVs/desktops (arrow keys + Enter, or 1–4 to answer).

**Three games live in this repo, on the same bones:**

| | Trivia Holy Party (this game) | Spark Wars (`spark/`) | Bonfire Ice Breaker (`bonfire/`) |
| --- | --- | --- | --- |
| For | Kids and families | The middle school youth group | Young adults getting to know each other |
| Players | 1–4 on one device, or up to 8 phones in **Holy Huddle** | Up to 30 phones, in teams | Up to 40 phones; or **Lights Out** (wolves, 3–12) or **Signal Divide** (two rooms, 6–20), run from one phone; or **Jingle Mingle**, the Christmas pre-service mixer (drop in, up to 80) |
| Where | `index.html`, itch.io, `holyhuddle.thecrossroads.workers.dev/tv` | `sparkwars.thecrossroads.workers.dev/tv` | `bonfire.thecrossroads.workers.dev/tv`; `/night` (Lights Out), `/divide` (Signal Divide), `/christmas` (Jingle Mingle) |

The shared bones are in `huddle/`: the room server (one code, deployed once per game), the phone page (one code,
each game with its own look) and the Bible questions in `js/data.js` and `js/more/`. See `spark/README.md` and
`bonfire/README.md`.

## Play

There's no build step. Open `index.html` in a browser, or serve the folder:

```sh
python3 -m http.server 8000
# then visit http://localhost:8000
```

## What's in the sketch

- 3 levels, listed easiest to hardest: **Little Lambs** (ages 5–8), **Mighty Warriors** (ages 9–12) and **Legends** (13+).
  Each mode's border gets grittier as the difficulty rises (`css/grit.css`).
- 8 questions per game from a bank of 1,150 (about 130–190 per mode), each with a scripture reference and a lesson; 180 final-race prompts
- **Challenge Modes** with harder kinds of questions: Parable Pros (what Jesus' teachings mean, 64), Prophecy Hunters
  (promise → fulfillment, 60), Scholars (languages, places, history, 60), plus the secret **Holy of Holies** (61),
  unlocked by winning all six other modes
- Teaching built in: a lesson after every answer, an answer review after every game, and a "learned" count per mode
- 24 Trial Room minigames: Loaves & Fishes, Noah's Pairs, Walls of Jericho, David's Sling,
  Gideon's Fleece, Scroll Scramble, Find the Lost Sheep, Manna Catch, Red Sea Run, Build the Ark,
  Lions' Den Tiptoe, Fishers of People, Verse Builder, Joseph's Dreams, Soak the Altar, Jacob's Ladder,
  Scroll Sorter, Abraham's Stars, The Lost Coin, Hide the Spies, Paul's Shipwreck, Naaman's Seven Dips,
  In Order!, Don't Look Back
- **Versus mode**: pass-and-play for 2–4 players. Same challenge each round, different questions and a
  freshly shuffled minigame for every player, scoreboard after each round, double points in the final
- The Lost Sheep mechanic: lose all your oil and the Good Shepherd can still find you
- Final race, **The Narrow Gate**: "tap every one that fits" against Grumbles the Goat (50 prompts)
- Streak multiplier (x1.5, then x2 "ON FIRE"), slam-in stamps, cracked-glass hits
- Three skins, cycled on the title screen: **Victory Lobby** video-game lobby (`css/loot.css`, default, rarity colors and a
  kid-gamer host), **Neon City** cyberpunk (`css/cyber.css`) and **Holy Fire** esports (`css/edge.css`)
- XP, levels and ranks (Bronze → Champion) that build up across solo games
- Five synthesized jazz-funk tracks: Manna Groove, Jericho Jump, Red Sea Shuffle, Narrow Gate Breakdown and Hallelujah
  Strut. Each part of the game has its own, and the Jukebox on the title screen plays any of them. 🎵 toggles music,
  and 🔊 mutes everything.
- **Meet Barnabas**: a short intro the first time you open the game, where the logo slams in and Barnabas drops in
  to say hi, explain the game and ask your name.
- **Story Scenes**: animated Bible cartoon rewards, each in its own art style. Scene 1, *Giant Problem* (David and
  Goliath, 1 Samuel 17), unlocks on your first win. Then come Jonah in paper cut-out (Level 6), Daniel in 8-bit pixel
  art (Level 10), Noah in clay (Level 14), Elijah in crayon (Level 18) and the Empty Tomb in stained glass (Level 22). Watch from the
  results screen or 🎬 Story Scenes on the title.
- **🌅 Daily Challenge**: 5 questions and 1 minigame, the same for everyone each day, with a 🔥 day streak and bonus XP
- **🎉 Holiday Rush**: six minigames back to back with three lives. Thanksgiving Rush (November) and Christmas Rush
  (Dec 1 – Jan 6) come with four new holiday minigames and double XP. They only appear in season, with a "starts in
  N days" notice on the title for the two weeks before.
- Synthesized sound effects, responsive phone and TV layouts, best score saved on the device

All player-facing text has been through a content review and a two-pass fact check against the Bible text. See
[CONTENT-SAFETY.md](CONTENT-SAFETY.md) for the decisions, every fix, and notes for churches.

See [DESIGN.md](DESIGN.md) for the full game design, the mapping from *Trivia Murder Party*, the art direction, and the roadmap.

## Adding questions

Edit `js/data.js` (age levels) or `js/data-modes.js` (Challenge Modes). The first answer in `a` is the correct one (answers are shuffled when shown):

```js
{ lvl: 1, cat: "Noah's Ark", q: "Who built the ark?", a: ["Noah", "Abraham", "Adam", "Elijah"], ref: "Genesis 6:13–14", fact: "God told Noah exactly how big to build it." }
```

## Working on the code

| Folder | What's in it |
| --- | --- |
| `index.html`, `js/`, `css/` | Trivia Holy Party (plain browser scripts sharing `THP`; `js/data.js`, `js/more/` are the questions) |
| `spark/` | Spark Wars, the TV side (see `spark/README.md`) |
| `bonfire/` | Bonfire Ice Breaker, the TV side and its questions; `bonfire/night/` is Lights Out, `bonfire/divide/` Signal Divide, `bonfire/christmas/` Jingle Mingle (see `bonfire/README.md`) |
| `huddle/phone/` | The phone page both games use |
| `huddle/server/` | The room server (a Cloudflare Worker) and its tests, `huddle/build.py` builds its pages |
| `itch/` | The itch.io build of Trivia Holy Party |
| `tools/` | `build.py` (one-file build), `check-content.mjs`, `run-tests.mjs` |
| `tests/e2e/` | Whole games in a real browser (Playwright); `tests/lights-out-rules.cjs` and `tests/signal-divide-engine.mjs` check the rules |
| `docs/signal-divide/` | The Signal Divide design package (rules, screens, engineering, host guide, tests) |

Install once: `npm install` here and in `huddle/server/`. Then:

```sh
npm run lint            # ESLint (JavaScript) and Stylelint (CSS); `ruff check .` for the Python tools
npm run check:content   # every question, fact, timeline set, lesson and Barnabas line
npm run build           # the pages the server hands out (huddle/build.py)
npm run test:relay      # the room server, against local copies of both sites
npm run test:e2e        # whole games in a browser (about 15 minutes)
npm run check           # lint + content + build + relay tests (what GitHub runs on every push)
```

How the online games keep kids safe (names, typed answers, rooms, limits) is in
[CONTENT-SAFETY.md](CONTENT-SAFETY.md#the-online-games-holy-huddle-and-spark-wars).
