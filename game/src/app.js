/* ---------- The phone app ----------
   How the game reaches other phones, in two ways: phones on the same Wi-Fi talk to each other directly (Lan.java on
   Android, Lan.swift on an iPhone, and either with the other), and phones in different places go through a relay
   on the internet, with everything locked by a code that one player gave the other. That's the studio's own
   database (BASE, see line.js), or free public relays as long as there is none.
   Both do one simple thing: what one phone says, the others hear. A message always says how things stand now,
   so one that is lost, late or doubled never matters.                                                     */
const App = (() => {
  const phone = window.Phone || null;  // what the app around this page can do (MainActivity.java, or phone.js and Game.swift)
  const apple = phone && phone.kind || ''; // 'iPhone' or 'iPad', and nothing on Android
  const RELAYS = [['wss://broker.emqx.io:8084/mqtt'], ['wss://public.cloud.shiftr.io:443/', 'public', 'public'], ['wss://broker.hivemq.com:8884/mqtt']]; // free for anyone to use, some with a name and password everyone knows
  const LINKS = 2;                     // of these three, so that any two phones have one in common
  const BASE = '%%BASE%%';             // the address of the studio's Realtime Database, from cloud.json
  const BEAT = 4000, TWICE = 900, NEAR = 7000, GONE = 10000, KEY = 'american-mahjong-people';
  const sub = window.crypto && crypto.subtle, bytes = t => new TextEncoder().encode(t), words = b => new TextDecoder().decode(b), b64 = b => btoa(String.fromCharCode(...b)), raw = t => Uint8Array.from(atob(t), c => c.charCodeAt(0)), some = n => crypto.getRandomValues(new Uint8Array(n)), hex = b => Array.from(b, x => x.toString(16).padStart(2, '0')).join('');
  const me = hex(some(8));             // new every time the game is opened
  let changed = () => {}, pictured = () => {}, newer = () => {}, sold = () => {};
  const ask = (what, ...a) => { try { return phone ? phone[what](...a) : undefined; } catch { return undefined; } };
  const told = {}, tell = (what, ...a) => { if (told[what] !== a.join()) { told[what] = a.join(); ask(what, ...a); } }; // only when it's news

  /* ---------- Codes and people ----------
     Every phone has a code that stays the same. Whoever has it can find that phone's open tables from anywhere and
     sit down. Phones that sat at a table together keep each other's code, so next time they find each other. */
  const ABC = '23456789ABCDEFGHJKMNPQRSTUVWXYZ', LONG = 8; // nothing that looks like something else
  const clean = t => { const c = String(t || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); return c.length === LONG && [...c].every(x => ABC.includes(x)) ? c : ''; };
  const pretty = c => c.slice(0, 4) + '-' + c.slice(4), short = s => String(s || '').replace(/[\u0000-\u001f<>]/g, '').slice(0, 14).trim();
  const fresh = () => { let c = ''; while (c.length < LONG) for (const x of some(16)) if (x < 248 && c.length < LONG) c += ABC[x % 31]; return c; };
  let own = '', people = [];           // people: [{ code, name, at: when you last played }], the latest first
  try { const s = JSON.parse(Store.get(KEY)) || {}; own = clean(s.code); people = (Array.isArray(s.people) ? s.people : []).map(p => ({ code: clean(p && p.code), name: short(p && p.name), at: +(p && p.at) || 0 })).filter(p => p.code); } catch { /* the first time */ }
  const keep = () => Store.set(KEY, JSON.stringify({ code: own, people }));
  if (!own) { own = fresh(); keep(); }
  function know(code, name) {
    if (!code || code === own) return; const now = Date.now(); let p = people.find(p => p.code === code);
    if (p && (!name || p.name === name) && now - p.at < 36e5) return; if (!p) people.push(p = { code, name: '', at: 0 });
    if (name) p.name = name; p.at = now; people.sort((a, b) => b.at - a.at); people.length = Math.min(people.length, 20); keep(); tend(); changed();
  }
  function add(text) { const c = clean(text); if (!c) return 'bad'; if (c === own) return 'own'; know(c, ''); return 'ok'; }
  function forget(code) { people = people.filter(p => p.code !== code); keep(); tend(); changed(); }
  function renew() { own = fresh(); keep(); if (mine) send(true); tend(); changed(); }

  /* ---------- Who is out there ---------- */
  const peers = new Map();             // the other games we hear: id -> { s: number of the last message, c: their card, f: their code, wifi, net: when we last heard them there }
  let onPeers = null, onUp = null, wasUp = null, last = Date.now();
  let wifi = false, barred = false, online = true, seeking = 0, slow = false; // seeking: since when we've been looking for a relay without finding one. slow: that has been a while
  const near = d => [...peers.values()].some(p => p.c && p.c.d === d && Date.now() - p.wifi < NEAR);
  const show = () => { if (onPeers) onPeers({ peers: [...peers.values()].filter(p => p.c).map(p => ({ sameTab: false, presence: { mj: p.c } })) }); };
  /* Whether other phones can be reached at all. The relays are only tried once there is a reason to. resting: our own could be there in a moment, but nobody needs it */
  const resting = () => !!BASE && Date.now() - used > 30000; let rests = false;
  function settle() { const up = wifi || links.some(l => l.up) || online && (!rooms().length || resting()); if (onUp && up !== wasUp) onUp(wasUp = up); changed(); }

  /* ---------- What this phone says ---------- */
  let used = 0;                        // when this phone last had something to say, or somebody might have been looking for a table
  let mine = null, no = 0, echo = 0, sentAt = 0, soon = 0, more = 0, answered = 0, hosted = '', room = ''; // echo: the last message a relay sent back to us. room: the code whose room we talk in
  const tables = new Map();            // id of a table -> code of the phone that runs it
  const left = c => typeof c.x === 'string'; // the word that someone leaves or closes a table. In the card of a table in play, x is something else
  const sits = (c, d) => Array.isArray(c.t.s) && c.t.s.some(x => x && x[1] === d);
  const partners = () => mine.t ? mine.t.s.filter(x => x && x[1] !== mine.d).map(x => x[1]) : [...peers.values()].filter(p => p.c && p.c.t && p.c.t.id === mine.j).map(p => p.c.d); // a guest talks to whoever runs the table
  function say(c) {
    if (!c && !mine) return; mine = c; no++; if (c && c.t) hosted = c.t.id;
    learn(); if (!soon) soon = setTimeout(send, Math.max(0, sentAt + 110 - Date.now())); // quick changes go together
  }
  /* Over Wi-Fi everything goes out right away. Through the relay it does when someone needs it there. Otherwise a table
     only gives a sign of life there now and then, so that a friend far away can still find it. */
  function send(beat) {
    clearTimeout(soon); clearTimeout(more); soon = 0; sentAt = Date.now(); const c = mine, over = !c || left(c), text = JSON.stringify({ v: 1, i: me, s: no, c, f: over ? undefined : own });
    speak(text);
    if (c) room = c.t || c.x === hosted ? own : tables.get(c.j || c.x) || '';
    const needed = over || c.t && !c.t.on || !partners().every(near) || c.j && !partners().length; if (!room || !needed && !(c.t && beat === true)) return;
    if (BASE) return links[0].write(room, text, no); whisper(room, text); const at = no, to = room; if (needed) more = setTimeout(() => { if (echo < at) whisper(to, text); }, TWICE); // no relay has it yet: once more
  }
  function hear(text, way, code) { // code: the room it was said in
    let e; try { e = JSON.parse(text); } catch { return; }
    const now = Date.now(); if (!e || e.v !== 1 || typeof e.i !== 'string' || !e.i || e.i.length > 24) return; if (e.i === me) { echo = Math.max(echo, +e.s || 0); return; }
    if (e.hi) { if (mine && now - answered > 600) { answered = now; send(true); } return; } // someone has just started to listen
    const s = +e.s, was = peers.get(e.i), p = was || { s: -1, wifi: 0, net: 0 }; if (!(s >= p.s) || !was && peers.size > 40) return;
    const news = s > p.s; p.s = s; p[way] = now; peers.set(e.i, p); if (!news) return;
    const c = p.c = e.c && typeof e.c === 'object' ? e.c : null; p.f = clean(e.f) || c && c.t && code || ''; // a table is always run from its own room
    if (c && c.t && p.f) { const first = !tables.has(c.t.id); tables.set(c.t.id, p.f); if (first && mine && mine.j === c.t.id) setTimeout(send, 0); }
    learn(); show();
  }
  /* ---------- Over Wi-Fi ----------
     What goes from phone to phone is locked, too, so nobody who listens in on the Wi-Fi learns anything. Each phone speaks with a key of its own, its voice,
     and gives it to every phone it hears, locked with a secret that only these two can work out (an exchange on the curve P-256). A phone that has just come in
     says hello first, and what it can't open yet comes again with the key for it. */
  const EC = { name: 'ECDH', namedCurve: 'P-256' }, ears = new Map(); // ears: the phones we hear. id -> { k: their half of the secret, w: our voice, locked for them, from: theirs, locked for us, voice: theirs, open, turn }
  let self = null, older = 0, dated = false; // self: what this phone needs to speak. older: when we last heard an app from before all this. dated: whether the menu says so
  const ready = () => self = self || (async () => { const pair = await sub.generateKey(EC, false, ['deriveKey']), voice = some(32); return { pair, k: b64(new Uint8Array(await sub.exportKey('raw', pair.publicKey))), voice, key: await aes(voice) }; })();
  const aes = b => sub.importKey('raw', b, 'AES-GCM', false, ['encrypt', 'decrypt']), shut = async (key, b) => { const iv = some(12); return b64(Uint8Array.of(...iv, ...new Uint8Array(await sub.encrypt({ name: 'AES-GCM', iv }, key, b)))); };
  const open = async (key, t) => { const b = raw(t); return new Uint8Array(await sub.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, key, b.slice(12))); };
  let spoken = 0, last1 = '';          // spoken: how many times we've begun to speak. last1: what we said last
  async function speak(text) {
    if (!phone) return; last1 = text; if (!sub) return void phone.say(text); const n = ++spoken, s = await ready(), w = {}; for (const [id, x] of ears) if (x.w) w[id] = x.w;
    const o = { v: 2, i: me, k: s.k }; if (text && Object.keys(w).length) { o.w = w; o.b = await shut(s.key, bytes(text)); } if (n === spoken) phone.say(JSON.stringify(o)); // something newer may have come up meanwhile
  }
  function listen(text) {
    let e; try { e = JSON.parse(text); } catch { return; } if (!e || typeof e !== 'object') return; if (!sub) return hear(text, 'wifi');
    if (e.v === 1) { older = Date.now(); return; } if (e.v !== 2 || typeof e.i !== 'string' || !e.i || e.i.length > 24 || e.i === me || typeof e.k !== 'string') return;
    let x = ears.get(e.i); if (!x || x.k !== e.k) { if (ears.size > 40) ears.delete(ears.keys().next().value); ears.set(e.i, x = { k: e.k, w: '', from: '', voice: null, turn: Promise.resolve() }); } x.turn = x.turn.then(() => heed(e, x)).catch(() => {}); // one after the other
  }
  async function heed(e, x) {
    if (!x.w) { const s = await ready(), secret = await sub.deriveKey({ name: 'ECDH', public: await sub.importKey('raw', raw(x.k), EC, false, []) }, s.pair.privateKey, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']); x.lock = secret; x.w = await shut(secret, s.voice); speak(last1); }
    const w = e.w && e.w[me]; if (!w || !e.b) return; if (w !== x.from) { x.voice = await aes(await open(x.lock, w)); x.from = w; } hear(words(await open(x.voice, e.b)), 'wifi');
  }

  /* Whoever sits at the same table is remembered, on both phones */
  function learn() {
    if (!mine || left(mine)) return;
    for (const { c, f } of [...peers.values()]) if (c && f && (mine.t ? sits(mine, c.d) : c.t && c.t.id === mine.j && sits(c, mine.d))) know(f, short(c.n));
  }

  /* ---------- Rooms on the relay ----------
     Each code stands for a room. Its name and its key are worked out from the code, slowly, so that nobody can guess them. */
  const made = new Map(), codeOf = new Map();
  function enter(code) {
    if (!made.has(code)) made.set(code, (async () => {
      const k = await sub.importKey('raw', bytes(code), 'PBKDF2', false, ['deriveBits']), b = new Uint8Array(await sub.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: bytes('american-mahjong'), iterations: 200000 }, k, 256));
      const part = async w => new Uint8Array(await sub.digest('SHA-256', Uint8Array.of(...b, ...bytes(w)))), topic = 'amjong/' + hex((await part('name')).slice(0, 12)); codeOf.set(topic, code);
      return { topic, key: await sub.importKey('raw', await part('key'), 'AES-GCM', false, ['encrypt', 'decrypt']) };
    })()); return made.get(code);
  }
  async function whisper(code, text, only) {
    if (!sub || !links.some(l => l.up)) return; const r = await enter(code), iv = some(12), b = Uint8Array.of(...iv, ...new Uint8Array(await sub.encrypt({ name: 'AES-GCM', iv }, r.key, bytes(text))));
    for (const l of only ? [only] : links) l.publish(r.topic, b);
  }
  async function overhear(code, b) {
    if (!code || b.length < 29) return; const { key } = await enter(code);
    try { hear(words(await sub.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, key, b.slice(12))), 'net', code); } catch { /* not from one of us */ }
  }
  const HI = JSON.stringify({ v: 1, i: me, hi: 1 }), rooms = () => sub ? [...new Set([...people.map(p => p.code), ...(mine && mine.t ? [own] : []), ...(room ? [room] : [])])] : [];

  /* ---------- One relay ----------
     The little of MQTT 3.1.1 that this needs: connect, subscribe, publish without receipts, and a sign of life. */
  const packet = (head, ...parts) => { const body = parts.flatMap(p => [...p]), n = []; let l = body.length; do { n.push(l % 128 + (l > 127 ? 128 : 0)); l = Math.floor(l / 128); } while (l); return Uint8Array.from([head, ...n, ...body]); };
  const str = t => { const b = bytes(t); return [b.length >> 8, b.length & 255, ...b]; };
  function relay([url, name, pass]) {
    let ws = null, buf = new Uint8Array(0), heard = 0, began = 0, fails = 0, rest = 0, due = 0, spoke = 0, n = 0, topics = new Set(); // due: when an answer has to be here. spoke: since when we've been talking without hearing ourselves
    const put = b => { if (ws && ws.readyState === 1) ws.send(b); }, nth = () => { n = n % 65535 + 1; return [n >> 8, n & 255]; };
    const l = {
      up: false, busy: () => !!ws && !l.up && Date.now() - began < 5000, idle: () => !ws && Date.now() >= rest,
      start() {
        const w = ws = new WebSocket(url, 'mqtt'); w.binaryType = 'arraybuffer'; began = heard = Date.now(); buf = new Uint8Array(0); topics = new Set(); spoke = 0; due = began + 25000; // some take their time to let you in
        w.onopen = () => put(packet(0x10, str('MQTT'), [4, name ? 0xC2 : 2, 0, 50], str('amj' + hex(some(8))), name ? [...str(name), ...str(pass)] : []));
        w.onmessage = e => { if (w !== ws || !(e.data instanceof ArrayBuffer)) return; heard = Date.now(); if (l.up) due = 0; const b = new Uint8Array(buf.length + e.data.byteLength); b.set(buf); b.set(new Uint8Array(e.data), buf.length); buf = b; read(); };
        w.onclose = w.onerror = () => { if (w === ws) l.stop(true); };
      },
      stop(failed) {
        const w = ws, was = l.up; if (was && !failed) put(Uint8Array.of(0xE0, 0)); ws = null; l.up = false; due = 0; if (failed) { rest = Date.now() + Math.min(60000, 2000 * 2 ** fails++); setTimeout(tend, 50); }
        if (w) w.close(); if (was) settle();
      },
      ping(ms) { if (l.up && !due) { due = Date.now() + ms; put(Uint8Array.of(0xC0, 0)); } },
      check() { const now = Date.now(); if (due && now > due || spoke && now - spoke > 12000) return l.stop(true); if (now - heard > 20000) l.ping(8000); if (l.up && now - began > 20000) fails = 0; },
      rouse() { rest = 0; fails = 0; if (Date.now() - heard > 3000) l.ping(4000); for (const t of topics) whisper(codeOf.get(t), HI, l); },
      async join() { // the right rooms, and a word to whoever is there
        if (!l.up) return; let came = false; const w = ws, now = new Set((await Promise.all(rooms().map(enter))).map(r => r.topic)); if (w !== ws || !l.up) return;
        for (const t of topics) if (!now.has(t)) { topics.delete(t); put(packet(0xA2, nth(), str(t))); }
        for (const t of now) if (!topics.has(t)) { topics.add(t); put(packet(0x82, nth(), str(t), [0])); whisper(codeOf.get(t), HI, l); came = true; }
        if (came && mine) send(true);
      },
      publish(topic, b) { if (l.up && ws.bufferedAmount < 2e5) { put(packet(0x30, str(topic), b)); if (topics.has(topic)) spoke = spoke || Date.now(); } }, // a relay sends back what we say, too. One that doesn't isn't working
    };
    function read() {
      while (ws) {
        let at = 1, size = 0, m = 1, d; do { if (at > 4) return l.stop(true); if (at >= buf.length) return; d = buf[at++]; size += (d & 127) * m; m *= 128; } while (d & 128);
        if (size > 1e6) return l.stop(true); if (buf.length < at + size) return;
        const type = buf[0] >> 4, b = buf.slice(at, at + size); buf = buf.slice(at + size);
        if (type === 2) { if (b[1] !== 0) return l.stop(true); l.up = true; due = 0; l.join(); settle(); }
        if (type === 3) { spoke = 0; const k = b[0] * 256 + b[1]; overhear(codeOf.get(words(b.slice(2, 2 + k))), b.slice(2 + k)); }
      }
    }
    return l;
  }
  /* ---------- The studio's own relay ----------
     In its database a room has two sides: h for the phone that runs the table, g for its guests, and each looks at the other one. Every phone has one place
     there, and always leaves the newest word in it, with the time. As long as the word stays the same, only the time is new. When a phone hangs up or has
     nothing more to say, its place is cleared. So nothing is ever kept. */
  function base() {
    const NOW = { '.sv': 'timestamp' }, looks = new Map(), places = new Map(); let ahead = 0, began = 0, fails = 0, rest = 0; // looks: the sides we look at -> { code, said: id -> its word }. places: where our word is -> { no, at }
    const side = async (code, hers) => `rooms/${(await enter(code)).topic.slice(7)}/${hers ? 'h' : 'g'}`, line = Line(BASE, {
      up(a) { ahead = a; looks.clear(); places.clear(); l.up = true; l.join(); settle(); }, news,
      down(failed, was) { l.up = false; if (failed) { rest = Date.now() + Math.min(60000, 2000 * 2 ** fails++); setTimeout(tend, 50); } if (was) settle(); },
    });
    const l = {
      up: false, busy: () => line.busy() && !l.up && Date.now() - began < 5000, idle: () => !line.busy() && Date.now() >= rest, start() { began = Date.now(); line.start(); }, stop() { line.stop(); },
      check() {
        if (line.late()) return line.stop(true); if (!l.up) return; const now = Date.now(); if (line.quiet() > 20000) line.ping(8000); if (now - began > 20000) fails = 0;
        for (const [p, x] of places) if (now - x.at > 12000) { places.delete(p); line.write(p, null); line.stay(p); } // nobody needs it any more
      },
      rouse() { rest = 0; fails = 0; if (line.quiet() > 3000) line.ping(4000); },
      async join() { // look at the right sides, and say a word to whoever is there
        if (!l.up) return; const now = new Map(); for (const c of rooms()) now.set(await side(c, !(c === own && mine && mine.t)), c); if (!l.up) return; let came = false;
        for (const p of looks.keys()) if (!now.has(p)) { looks.delete(p); line.leave(p); } for (const [p, code] of now) if (!looks.has(p)) { looks.set(p, { code, said: new Map() }); line.look(p); came = true; } if (came && mine) send(true);
      },
      async write(code, text, n) {
        if (!sub || !l.up) return; const p = `${await side(code, code === own)}/${me}`, was = places.get(p); if (was && was.no >= n) { if (was.no === n) { was.at = Date.now(); if (await line.write(p + '/t', NOW) !== 'ok') places.delete(p); } return; }
        const iv = some(12), m = b64(Uint8Array.of(...iv, ...new Uint8Array(await sub.encrypt({ name: 'AES-GCM', iv }, (await enter(code)).key, bytes(text))))); if (!l.up || (places.get(p) || { no: 0 }).no > n) return;
        if (!places.has(p)) line.after(p); places.set(p, { no: n, at: Date.now() }); if (await line.write(p, { m, t: NOW }) !== 'ok') places.delete(p);
      },
    };
    function news(path, d) { // a whole side, what one phone left there, or only its time
      const [, room, s, who, part] = path.split('/'), look = looks.get(`rooms/${room}/${s}`); if (!look) return;
      for (const [id, x] of who ? [[who, part ? { [part]: d } : d]] : Object.entries(d || {})) {
        if (!x) { look.said.delete(id); continue; } if (typeof x.m === 'string') look.said.set(id, x.m); const m = look.said.get(id), now = Date.now(), at = Math.min(now, +x.t - ahead || now), p = peers.get(id); if (id === me || !m || now - at > GONE) continue; // left behind by someone who is gone
        if (typeof x.m !== 'string' && p && p.c) p.net = Math.max(p.net, at); else overhear(look.code, raw(m));
      }
    }
    return l;
  }
  const links = BASE ? [base()] : RELAYS.map(relay);
  const looking = () => !document.hidden && !document.querySelector('#home').hidden && !!document.querySelector('#p-main:not([hidden]),#p-multi:not([hidden])');
  function tend() { // as many relays as it takes, with the right rooms on each
    if (!onUp) return; if (mine || looking()) used = Date.now(); if (!rooms().length || resting()) { for (const l of links) l.stop(); seeking = 0; return; }
    for (const l of links) { l.check(); l.join(); } let k = links.filter(l => l.up || l.busy()).length; for (const l of links) if (k < LINKS && l.idle()) { l.start(); k++; }
    seeking = links.some(l => l.up) ? 0 : seeking || Date.now();
  }

  /* ---------- Every second, and whenever the phone wakes up ---------- */
  setInterval(() => {
    if (!onUp) return; const now = Date.now(), slept = now - last; last = now;
    if (slept > 5000) for (const p of peers.values()) { p.wifi += slept; p.net += slept; } // it was this phone that was gone, not the others
    let left = false; for (const [i, p] of peers) if (now - Math.max(p.wifi, p.net) > GONE) { peers.delete(i); left = true; } if (left) show();
    if (mine && now - sentAt > BEAT - 500) send(true); tend();
    const was = [online, slow].join(), off = !online; online = phone ? ask('online') !== false : navigator.onLine; slow = !!seeking && now - seeking > 8000; if (was !== [online, slow].join() || rests !== resting()) { rests = resting(); settle(); } if (dated !== now - older < 15000) { dated = !dated; changed(); } if (off && online) rouse(); // the internet is back: no need to wait for the next try
  }, 1000);
  const rouse = () => { if (document.hidden || !onUp) return; for (const l of links) l.rouse(); if (mine) send(true); tend(); };
  document.addEventListener('visibilitychange', rouse); addEventListener('online', rouse);

  /* What the rest of the game (net.js) asks for: a room where every phone can leave a word and hear the others. */
  const here = { presence: async ({ mj }) => say(mj || null), onPeers: f => { onPeers = f; show(); }, onConnection: f => { onUp = f; wasUp = false; f(false); online = phone ? ask('online') !== false : navigator.onLine; if (phone) phone.join(me); settle(); tend(); } };
  return {
    use: async what => what === 'room' ? here : null, listen: f => { changed = f; },
    code: () => pretty(own), people: () => people.map(p => ({ ...p, code: pretty(p.code) })), add, forget: t => forget(clean(t)), renew,
    ways: () => ({ wifi, barred, older: dated, net: links.some(l => l.up) || online && !slow }), version: () => ask('version') || '',
    near: () => ask('near'),           // time to look for phones on the same Wi-Fi: an iPhone asks its owner first whether it may
    kind: () => apple, settings: () => ask('settings'), buzzes: () => !apple || !!phone.buzz, buzz: apple ? ms => ask('buzz', ms) : ms => navigator.vibrate && navigator.vibrate(ms),
    copy: async t => phone ? phone.copy(t) : navigator.clipboard.writeText(t), paste: () => ask('paste') || '', share: t => phone ? phone.share(t) : navigator.share && navigator.share({ text: t }).catch(() => {}),
    look: (top, bottom) => tell('look', top, bottom), guard: (top, bottom) => tell('guard', top, bottom), awake: on => tell('awake', on),
    picture: snap => ask('picture', !!snap), pictures: f => { pictured = f; }, gotPicture: t => pictured(t), // a photo of yourself, from the camera or chosen. It comes as data:, or as a word on what went wrong
    /* A newer version of the app, from GitHub (Update.java). It says how things stand: lost, shut, same, new, loading, ready or bad. iPhones get theirs from TestFlight,
       and the app from Google Play gets them there */
    updates: !apple && !!(phone && phone.check) && ask('store') !== 'play', check: () => ask('check'), update: () => ask('update'), mayInstall: () => ask('mayInstall') !== false, onNew: f => { newer = f; }, fromStore: x => newer(x),
    shop: (what, x) => phone && phone.shop ? ask('shop', what, x === undefined ? '' : x) : undefined, onShop: f => { sold = f; }, fromShop: x => sold(x), // Google Play or the App Store, see shop.js
    send: () => ask('send'), link: () => ask('link') || '', // this app, for a friend: as a link to where it is, if there is one, or on Android as a file
    fromWifi: listen, onWifi: on => { wifi = !!on; settle(); }, onBarred: on => { barred = !!on; changed(); }, // barred: the iPhone's settings keep the game from finding others nearby
  };
})();
