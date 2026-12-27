/* ---------- Sound ----------
   Three kinds, each with a volume of its own: the tiles (clacks and chimes, made here), the music of the menus, and the
   room, which is what you hear around the table while you play. The files are in sound/, and sounds.json says what is in them.

   The music is one tune in two arrangements that run side by side, bar for bar. A lively one belongs to the title and the
   main menu, a calm one to the screens behind them, and going from one to the other only turns the first down and the second up.

   The room belongs to the set of tiles in use: a background or two that go round, and small sounds that come now and then,
   never the same way twice. */
const Sound = (prefs, tiles) => {
  const { loops: LOOPS, kinds: KINDS, rooms: ROOMS, tunes: TUNES } = SOUNDS;
  const SONGS = ['m-lively', 'm-calm'], TOP = { sound: 3.2, music: 1.1, room: 3.2 }; // TOP: how much each is turned up when its volume is all the way up
  const loud = k => prefs[k] ? (Math.max(0, Math.min(100, +prefs[k + 'At'] || 0)) / 100) ** 2 * TOP[k] : 0, rnd = (a, b) => a + Math.random() * (b - a);
  const SIDES = [.125, .875]; // where the lively and the calm arrangement lie. Not at 0: a browser may take that for silence
  let ac = null, out = {}, hiss = null, which = null, fade = null, parts = [];
  let where = 'back', taste = '', tasted = 0; // where: 'front' (title, main menu), 'back' (the screens behind) or 'table'. taste: what is let through for a moment, to try its volume

  /* A value that glides, and can turn round halfway */
  function lane(param, v) {
    let a = v, b = v, t0 = 0, t1 = 0; param.value = v;
    return { at: () => b, go(x, sec) { if (x === b) return; const t = ac.currentTime; a = t < t1 ? a + (b - a) * (t - t0) / (t1 - t0) : b; b = x; t0 = t; t1 = t + sec; param.cancelScheduledValues(t); param.setValueAtTime(a, t); param.linearRampToValueAtTime(b, t1); } };
  }
  /* The page may only sound once someone has touched it. The app may right away. */
  const any = () => prefs.sound || prefs.music || prefs.room;
  function wake() {
    if (document.hidden || !any()) return null;
    try {
      if (!ac) {
        ac = new (window.AudioContext || window.webkitAudioContext)();
        for (const k in TOP) { out[k] = ac.createGain(); out[k].gain.value = loud(k); out[k].connect(ac.destination); }
        const all = ac.createGain(), turn = ac.createConstantSource(); all.connect(out.music); fade = lane(all.gain, 0); which = lane(turn.offset, SIDES[0]);
        parts = [Math.cos, Math.sin].map(f => { const g = ac.createGain(), s = ac.createWaveShaper(); g.gain.value = 0; s.curve = Float32Array.from({ length: 257 }, (_, i) => f(Math.max(0, Math.min(1, (i / 128 - 1 - SIDES[0]) / (SIDES[1] - SIDES[0]))) * Math.PI / 2)); turn.connect(s).connect(g.gain); g.connect(all); return g; }); turn.start(); // as one goes down the other comes up, and together they stay as loud as before
        hiss = ac.createBuffer(1, 2400, ac.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / 260);
        ac.onstatechange = () => { if (ac.state === 'running') aim(); };
      }
      if (ac.state !== 'running') ac.resume().catch(() => {}); // an iPhone calls it 'interrupted' after a phone call
    } catch { ac = null; }
    return ac;
  }

  /* ---- The files ---- */
  const load = n => fetch('sound/' + n + '.mp3').then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); });
  const unpack = (bytes, rate) => new OfflineAudioContext(2, 1, rate).decodeAudioData(bytes);
  const kept = new Map(), bytes = n => { if (!kept.has(n)) kept.set(n, load(n).catch(e => { kept.delete(n); throw e; })); return kept.get(n); }; // the music, as it comes: it is unpacked again after every match
  const song = async n => unpack((await bytes(n)).slice(0), Math.min(48000, ac.sampleRate));
  function round(buffer, n, to, at, from) { // goes round for as long as it is needed
    const s = ac.createBufferSource(), [lead, len] = LOOPS[n]; s.buffer = buffer; s.loop = true; s.loopStart = lead; s.loopEnd = lead + len; s.connect(to); s.start(at, from); return s;
  }

  /* ---- The music ---- */
  let songs = null, coming = false, rest = 0;
  async function sing() {
    if (songs || coming) return; coming = true;
    try {
      const b = await Promise.all(SONGS.map(song)); if (!wanted().music) return;
      const t = ac.currentTime + .12; songs = b.map((x, i) => round(x, SONGS[i], parts[i], t, .2)); fade.go(1, .7);
    } catch { /* without the files the menus are quiet */ } finally { coming = false; }
  }
  function hush() { clearTimeout(rest); if (songs) for (const s of songs) try { s.stop(); } catch { /* it had stopped */ } songs = null; }

  /* ---- The room ---- */
  let room = null, watch = 0;
  function enter(name, soon) {
    if (room && room.name === name) return; depart(1.2);
    const [beds, now] = ROOMS[name] || ROOMS.classic, g = ac.createGain(), r = room = { name, g, on: [], got: new Map(), free: 0, level: lane(g.gain, 0) }, t = ac.currentTime; g.connect(out.room); r.level.go(1, soon ? .7 : 2.5);
    for (const [n, db] of beds) load('b-' + n).then(b => unpack(b, 32000)).then(b => { if (room !== r) return; const v = ac.createGain(); v.gain.value = 10 ** (db / 20); v.connect(g); r.on.push(round(b, 'b-' + n, v, ac.currentTime + .05, rnd(.2, LOOPS['b-' + n][1] - 1))); }).catch(() => {});
    r.now = now.map(([k, db, lo, hi, wide], i) => ({ k, db, lo, hi, wide, last: -1, at: t + (soon ? rnd(.3, 1.2) + i * 1.5 : rnd(.25, .9) * hi) }));
    if (!soon) r.now[0].at = t + rnd(2, 5); // the sound that says it best comes first
    clearInterval(watch); watch = setInterval(listen, 600); listen();
  }
  function listen() {
    const r = room; if (!r || ac.state !== 'running') return; const t = ac.currentTime;
    for (const e of r.now) {
      if (e.at > t + 6) continue; if (!r.got.has(e.k)) r.got.set(e.k, load(e.k).then(b => unpack(b, 32000)).then(b => { r.got.set(e.k, b); }).catch(() => { e.at = Infinity; })); // fetched just before it's needed
      if (e.at > t + .8) continue; const b = r.got.get(e.k), tune = TUNES.includes(e.k); if (!b.getChannelData) { e.at = t + 1; continue; } if (tune && r.free > t) { e.at = r.free + rnd(4, 12); continue; } // one tune at a time
      const l = KINDS[e.k]; let i = Math.floor(Math.random() * l.length); if (i === e.last) i = (i + 1) % l.length; e.last = i;
      const [from, len] = l[i], fast = tune ? 1 : rnd(.94, 1.06), at = Math.max(t + .02, e.at), s = ac.createBufferSource(), v = ac.createGain(), p = ac.createStereoPanner();
      s.buffer = b; s.playbackRate.value = fast; v.gain.value = 10 ** (e.db / 20) * rnd(.7, 1.1); p.pan.value = rnd(-e.wide, e.wide); s.connect(v).connect(p).connect(r.g); s.start(at, from, len); r.on.push(s); s.onended = () => r.on.splice(r.on.indexOf(s), 1);
      e.at = at + len / fast + rnd(e.lo, e.hi); if (tune) r.free = at + len + 3;
    }
  }
  function depart(sec) {
    const r = room; if (!r) return; room = null; clearInterval(watch); r.level.go(0, sec);
    setTimeout(() => { for (const s of r.on) try { s.onended = null; s.stop(); } catch { /* it had stopped */ } r.g.disconnect(); }, sec * 1000 + 150);
  }

  /* ---- What should sound here and now ---- */
  const wanted = () => ({ music: prefs.music && (taste ? taste === 'music' : where !== 'table'), room: prefs.room && (taste ? taste === 'room' : where === 'table') });
  function aim() {
    if (!ac || ac.state !== 'running') return; const w = wanted(), side = SIDES[where === 'front' ? 0 : 1]; clearTimeout(rest);
    if (!songs) which.go(side, .001); else which.go(side, 1.4);
    if (w.music) { if (songs) fade.go(1, .8); else sing(); } else { fade.go(0, where === 'table' ? 1.8 : .6); if (where === 'table') rest = setTimeout(() => { if (!wanted().music) hush(); }, 2400); } // a match can take long: the music is put away
    if (w.room) enter(tiles(), !!taste); else depart(taste || where !== 'table' ? .9 : .3);
  }
  for (const e of ['pointerdown', 'pointerup', 'keydown']) addEventListener(e, () => { if (!ac || ac.state !== 'running') wake(); }, { capture: true, passive: true }); // a touch may only count when the finger comes up
  document.addEventListener('visibilitychange', () => { if (!ac) return; if (document.hidden) ac.suspend().catch(() => {}); else wake(); });

  /* ---- The tiles ---- */
  const on = () => { if (!prefs.sound || !wake()) return null; return ac.state === 'running' || !navigator.userActivation || navigator.userActivation.isActive ? ac : null; }; // what can't be heard now isn't saved up for later
  function click(at, v, f) {
    const a = on(); if (!a) return;
    const t = a.currentTime + at, s = a.createBufferSource(), b = a.createBiquadFilter(), n = a.createGain(), o = a.createOscillator(), m = a.createGain();
    s.buffer = hiss; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = 1.4; n.gain.value = v; s.connect(b).connect(n).connect(out.sound); s.start(t);
    o.type = 'triangle'; o.frequency.setValueAtTime(f * .55, t); o.frequency.exponentialRampToValueAtTime(f * .28, t + .05);
    m.gain.setValueAtTime(v * .5, t); m.gain.exponentialRampToValueAtTime(.0001, t + .07); o.connect(m).connect(out.sound); o.start(t); o.stop(t + .08);
  }
  function tone(f, at, len, v = .13) {
    const a = on(); if (!a) return;
    const t = a.currentTime + at, o = a.createOscillator(), m = a.createGain();
    o.type = 'triangle'; o.frequency.value = f; m.gain.setValueAtTime(.0001, t); m.gain.exponentialRampToValueAtTime(v, t + .015); m.gain.exponentialRampToValueAtTime(.0001, t + len);
    o.connect(m).connect(out.sound); o.start(t); o.stop(t + len + .02);
  }
  return {
    clack: () => { click(0, .5, 2100); click(.022, .22, 2900); },
    soft: () => click(0, .16, 3100),
    nudge: () => { tone(740, 0, .16, .08); tone(988, .09, .2, .07); },
    shuffle: () => { for (let i = 0; i < 30; i++) click(i * .03 + Math.random() * .03, .08 + Math.random() * .2, 1800 + Math.random() * 1700); },
    slide: () => { for (let i = 0; i < 3; i++) click(i * .07, .22, 2500 - i * 200); },
    call: () => { click(0, .4, 2100); tone(587, .02, .16); tone(880, .11, .22); },
    joker: () => [659, 880, 1109, 1319].forEach((f, i) => tone(f, i * .055, .2, .1)),
    win: () => [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(f, i * .11, .34, .15)),
    lose: () => [440, 392, 330].forEach((f, i) => tone(f, i * .16, .3, .1)),

    wake, /* you are somewhere else now, or play with other tiles */
    at(place) { if (place !== where) { where = place; taste = ''; clearTimeout(tasted); } if (!ac && prefs.music && place !== 'table') for (const n of SONGS) bytes(n).catch(() => {}); aim(); }, // the music is there before the first touch lets it sound
    /* a volume or a switch has changed */
    mix() { if (any()) wake(); else if (ac) ac.suspend().catch(() => {}); if (ac) for (const k in TOP) out[k].gain.setTargetAtTime(loud(k), ac.currentTime, .04); aim(); },
    /* let me hear it: a few seconds of what doesn't belong here */
    try(what, sec = 6) {
      if (!prefs[what] || !wake()) return; if ((what === 'room') === (where === 'table')) return aim();
      taste = what; clearTimeout(tasted); tasted = setTimeout(() => { taste = ''; aim(); }, sec * 1000); aim();
    },
    state: () => ({ on: ac ? ac.state : 'none', time: ac ? ac.currentTime : 0, where, taste, music: !!songs, room: room && room.name }),
  };
};
