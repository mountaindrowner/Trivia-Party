/* Jingle Mingle's music: a music box playing Christmas carols, made on the spot (no audio files). All the carols are
   old enough to be free for anyone to play.

   The sound: each note is a few bell-like partials that ring and fade (like a music box comb), doubled softly an
   octave down, through a little room reverb. Moods: "calm" (Silent Night, O Come All Ye Faithful: slow, for waiting
   and the end) and "merry" (Jingle Bells, Deck the Halls, We Wish You a Merry Christmas, Joy to the World: brighter,
   with sleigh bells, for the games). The host's voice ducks it.

   JM_MUSIC(getContext) -> { start(), stop(), duck(on), mood(name), sfx(name) } */
window.JM_MUSIC = (getContext) => {
  "use strict";
  let c = null, master = null, input = null, bellsOut = null, timer = 0, on = false, ducked = false;
  const VOL = 0.55, DUCK = 0.18;

  /* The carols: "note:beats" (a beat is a quarter note), R for a rest. */
  const SONGS = {
    silent: { bpm: 66, bells: false, tune: "G4:1.5 A4:.5 G4:1 E4:3 G4:1.5 A4:.5 G4:1 E4:3 D5:2 D5:1 B4:3 C5:2 C5:1 G4:3 A4:2 A4:1 C5:1.5 B4:.5 A4:1 G4:1.5 A4:.5 G4:1 E4:3 A4:2 A4:1 C5:1.5 B4:.5 A4:1 G4:1.5 A4:.5 G4:1 E4:3 D5:2 D5:1 F5:1.5 D5:.5 B4:1 C5:3 E5:3 C5:1.5 G4:.5 E4:1 G4:1.5 F4:.5 D4:1 C4:6 R:3" },
    ocome: { bpm: 76, bells: false, tune: "G4:1 G4:2 D4:1 G4:1 A4:2 D4:2 B4:1 A4:1 B4:1 C5:1 B4:2 A4:1 G4:1 G4:2 F#4:1 E4:1 F#4:1 G4:1 A4:1 B4:1 F#4:2 E4:1.5 D4:.5 D4:4 R:2" },
    jingle: { bpm: 112, bells: true, tune: "B4:1 B4:1 B4:2 B4:1 B4:1 B4:2 B4:1 D5:1 G4:1.5 A4:.5 B4:4 C5:1 C5:1 C5:1.5 C5:.5 C5:1 B4:1 B4:1 B4:.5 B4:.5 B4:1 A4:1 A4:1 B4:1 A4:2 D5:2 B4:1 B4:1 B4:2 B4:1 B4:1 B4:2 B4:1 D5:1 G4:1.5 A4:.5 B4:4 C5:1 C5:1 C5:1.5 C5:.5 C5:1 B4:1 B4:1 B4:.5 B4:.5 D5:1 D5:1 C5:1 A4:1 G4:4 R:2" },
    deck: { bpm: 108, bells: true, tune: "D5:1.5 C5:.5 B4:1 A4:1 G4:1 A4:1 B4:1 G4:1 A4:.5 B4:.5 C5:.5 A4:.5 B4:1.5 A4:.5 G4:1 F#4:1 G4:2 R:2 D5:1.5 C5:.5 B4:1 A4:1 G4:1 A4:1 B4:1 G4:1 A4:.5 B4:.5 C5:.5 A4:.5 B4:1.5 A4:.5 G4:1 F#4:1 G4:2 R:2 A4:1.5 B4:.5 C5:1 A4:1 B4:1.5 C5:.5 D5:1 A4:1 B4:.5 C#5:.5 D5:1 E5:.5 F#5:.5 G5:1 F#5:1 E5:1 D5:2 R:2 D5:1.5 C5:.5 B4:1 A4:1 G4:1 A4:1 B4:1 G4:1 E5:.5 E5:.5 E5:.5 E5:.5 D5:1.5 C5:.5 B4:1 A4:1 G4:2 R:2" },
    wish: { bpm: 112, bells: true, tune: "D4:1 G4:1 G4:.5 A4:.5 G4:.5 F#4:.5 E4:1 E4:1 E4:1 A4:1 A4:.5 B4:.5 A4:.5 G4:.5 F#4:1 D4:1 D4:1 B4:1 B4:.5 C5:.5 B4:.5 A4:.5 G4:1 E4:1 D4:.5 D4:.5 E4:1 A4:1 F#4:1 G4:2 R:2" },
    joy: { bpm: 96, bells: true, tune: "D5:2 C#5:1.5 B4:.5 A4:3 G4:1 F#4:2 E4:2 D4:3 A4:1 B4:3 B4:1 C#5:3 C#5:1 D5:6 D5:1 D5:1 C#5:1 B4:1 A4:1 A4:1.5 G4:.5 F#4:1 D5:1 D5:1 C#5:1 B4:1 A4:1 A4:1.5 G4:.5 F#4:1 F#4:1 F#4:1 F#4:1 F#4:.5 G4:.5 A4:3 G4:.5 F#4:.5 E4:1 E4:1 E4:1 E4:.5 F#4:.5 G4:3 F#4:.5 E4:.5 D4:1 D5:2 B4:1 A4:1.5 G4:.5 F#4:1 G4:1 F#4:2 E4:2 D4:4 R:2" },
  };
  const MOODS = { calm: ["silent", "ocome"], merry: ["jingle", "deck", "wish", "joy"] };
  const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const midi = (n) => { const m = /^([A-G])(#|b)?(\d)$/.exec(n); return 12 * (Number(m[3]) + 1) + NOTE[m[1]] + (m[2] === "#" ? 1 : m[2] === "b" ? -1 : 0); };
  const parse = (tune) => tune.split(/\s+/).map((x) => { const [n, b] = x.split(":"); return { m: n === "R" ? null : midi(n), b: Number(b) }; });
  for (const s of Object.values(SONGS)) s.notes = parse(s.tune);

  function build() {
    master = c.createGain(); master.gain.value = 0;
    const dry = c.createGain(), wet = c.createGain(), verb = c.createConvolver();
    // A small room: decaying noise as the reverb's echo.
    const len = Math.floor(c.sampleRate * 2.2), ir = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3); }
    verb.buffer = ir; dry.gain.value = 0.8; wet.gain.value = 0.35;
    input = c.createGain();
    input.connect(dry).connect(master); input.connect(verb).connect(wet).connect(master);
    bellsOut = c.createGain(); bellsOut.gain.value = 0.5; bellsOut.connect(master);
    master.connect(c.destination);
  }
  const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
  /** One music box note: bright partials that ring and fade, and a soft octave below. */
  function note(m, when, vel = 0.5, dur = 1.2) {
    const parts = [[1, 1, 1.6], [2.0, 0.32, 0.7], [3.01, 0.12, 0.35], [0.5, 0.28, 1.8]];
    for (const [ratio, g0, decay] of parts) {
      const o = c.createOscillator(), g = c.createGain();
      o.type = ratio === 0.5 ? "triangle" : "sine";
      o.frequency.value = hz(m) * ratio;
      const peak = vel * g0 * 0.22, end = when + Math.max(0.4, Math.min(dur, 2.5)) * decay + 0.3;
      g.gain.setValueAtTime(0.0001, when); g.gain.exponentialRampToValueAtTime(peak, when + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, end);
      o.connect(g).connect(input); o.start(when); o.stop(end + 0.05);
    }
  }
  /** Sleigh bells: a shake of bright little jingles. */
  let shake = null;
  function bells(when, vel = 0.5) {
    if (!shake) { const n = Math.floor(c.sampleRate * 0.25); shake = c.createBuffer(1, n, c.sampleRate); const d = shake.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2) * (0.6 + 0.4 * Math.sin(i / 90)); }
    const s = c.createBufferSource(), hp = c.createBiquadFilter(), bp = c.createBiquadFilter(), g = c.createGain();
    s.buffer = shake; hp.type = "highpass"; hp.frequency.value = 5000; bp.type = "peaking"; bp.frequency.value = 9000; bp.gain.value = 8; g.gain.value = 0.18 * vel;
    s.connect(hp).connect(bp).connect(g).connect(bellsOut); s.start(when);
  }

  /* The scheduler: a moment ahead, one note at a time. Songs in a mood follow each other at random. */
  let mood = "calm", want = "calm", song = null, i = 0, next = 0, beat = 0;
  function pickSong() {
    const list = MOODS[mood], prev = song;
    do song = SONGS[list[Math.floor(Math.random() * list.length)]]; while (list.length > 1 && song === prev);
    i = 0; beat = 0;
  }
  function schedule() {
    if (!on || !c) return;
    while (next < c.currentTime + 0.4) {
      if (!song || i >= song.notes.length) { if (want !== mood) mood = want; pickSong(); }
      const n = song.notes[i++], spb = 60 / song.bpm, swing = (Math.random() - 0.5) * 0.012;
      if (n.m != null) note(n.m, next + swing, 0.45 + Math.random() * 0.15, n.b * spb);
      // Sleigh bells on the beat in the merry songs.
      if (song.bells) for (let b = Math.ceil(beat); b < beat + n.b; b++) bells(next + (b - beat) * spb, b % 2 ? 0.5 : 0.8);
      beat += n.b;
      next += n.b * spb;
    }
  }
  function level() { if (master) master.gain.setTargetAtTime(on ? (ducked ? DUCK : VOL) : 0, c.currentTime, ducked ? 0.12 : 0.8); }

  return {
    start() {
      c = c || getContext();
      if (!c || on) return;
      if (!input) build();
      on = true; next = c.currentTime + 0.15; song = null;
      level();
      clearInterval(timer); timer = setInterval(schedule, 100); schedule();
    },
    stop() { on = false; level(); clearInterval(timer); },
    duck(d) { ducked = d; level(); },
    /** "calm" or "merry": the next song is picked from it. */
    mood(name) { if (MOODS[name]) want = name; },
    /** Little music box sounds for the game's moments. */
    sfx(name) {
      c = c || getContext();
      if (!c) return;
      if (!input) build();
      if (!on) master.gain.setTargetAtTime(VOL, c.currentTime, 0.05);
      const t = c.currentTime + 0.01;
      const run = (ms, gap = 0.08) => ms.forEach((m, k) => note(m, t + k * gap, 0.6, 0.8));
      if (name === "join") run([79, 84], 0.09);
      else if (name === "tick") note(91, t, 0.3, 0.3);
      else if (name === "found") { run([72, 76, 79, 84], 0.07); bells(t, 0.9); }
      else if (name === "wrong") run([67, 66], 0.16);
      else if (name === "reveal") run([67, 74, 79]);
      else if (name === "big") { run([72, 76, 79, 84, 88], 0.07); bells(t, 1); bells(t + 0.3, 0.8); }
      else if (name === "go") { bells(t, 1); run([79, 83, 86], 0.1); }
      else if (name === "ornament") { note(96, t, 0.35, 0.6); note(91, t + 0.06, 0.25, 0.6); }
    },
  };
};
