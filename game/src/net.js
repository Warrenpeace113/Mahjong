/* ---------- Phone to phone ----------
   Everyone who has this game open can leave a card where the others see it: who they are, the table they
   run or sit at, and what they just did. A card always says how things stand now, so a lost message never
   matters. Two ways to pass cards around: the room is quick and forgets everything; the database is the
   spare, for someone the room doesn't let in.                                                        */
const Net = (() => {
  const PLACE = 'tables', OLD = 30e3, BEAT = 12e3; // a card in the database counts for OLD, so it is written again every BEAT
  let id = '', mine = null, room = null, db = null, up = false, downAt = 0, heard = 0, state = 'off', noRoom = false, noBase = false, barred = false, tell = () => {};
  const inRoom = new Map(), inBase = new Map(), left = new Map(); // id -> { card }, id -> { card, text, at, seen }, and id -> when they left the room
  const card = x => x && typeof x === 'object' && x.v === 1 && typeof x.d === 'string' && x.d && x.d.length < 24 ? x : null;

  /* 'on': other phones can be reached, one way or the other. 'none': they can't. */
  function settle(late) { if (up) state = 'on'; else if (state === 'trying' || noRoom) { const base = db && !barred; if (base && (noRoom || late)) state = 'on'; else if (!base && noRoom && (noBase || barred) || late) state = 'none'; } write(); tell(); }
  async function start(me) {
    id = me; if (state !== 'off') return; state = 'trying';
    const use = /*[app]*/App.use/*[/app]*//*[claude]*/window.claude && window.claude.use/*[/claude]*/; if (!use) { state = 'none'; return tell(); }
    setTimeout(() => { slow = false; write(); }, 3000); setTimeout(() => { if (state === 'trying') settle(true); }, 7000);
    use('room').then(r => {
      const lost = () => { room = null; up = false; noRoom = true; inRoom.clear(); settle(); };
      if (!r) return lost(); room = r;
      r.onConnection(c => { if (up && !c) downAt = Date.now(); up = c; if (c) push(); settle(); }, lost);
      r.onPeers(({ peers }) => {
        const now = new Map(); // after a reload the old page can linger for a moment: the newer card counts
        for (const p of peers) { const c = !p.sameTab && card(p.presence && p.presence.mj); if (c && c.d !== id && (!now.has(c.d) || now.get(c.d).card.z < c.z)) now.set(c.d, { card: c }); }
        for (const k of inRoom.keys()) if (!now.has(k)) left.set(k, Date.now()); inRoom.clear(); for (const [k, v] of now) inRoom.set(k, v); write(); tell();
      }, lost);
    }).catch(() => { noRoom = true; settle(); });
    use('db').then(d => {
      if (!d) { noBase = true; return settle(); } db = d;
      d.collection(PLACE).onSnapshot(s => {
        const there = new Set(); heard = Date.now();
        for (const x of s.docs) {
          const v = x.data() || {}, at = +v.at || 0; if (x.id === id || typeof v.c !== 'string') continue;
          if (Date.now() - at > 864e5) { d.collection(PLACE).doc(x.id).delete().catch(() => {}); continue; } // left behind by someone, days ago
          if (Date.now() - at > OLD * 3) continue;
          there.add(x.id); const was = inBase.get(x.id); if (was && was.text === v.c && was.at === at) continue;
          let c = null; try { c = card(JSON.parse(v.c)); } catch { /* not one of ours */ } if (c && c.d === x.id) inBase.set(x.id, { card: c, text: v.c, at, seen: Date.now() });
        }
        for (const k of [...inBase.keys()]) if (!there.has(k)) inBase.delete(k);
        write(); tell();
      }, () => { db = null; noBase = true; inBase.clear(); settle(); });
      settle();
    }).catch(() => { noBase = true; settle(); });
    setInterval(() => { write(true); const n = inBase.size; for (const [k, v] of inBase) if (Date.now() - v.seen > OLD) inBase.delete(k); if (inBase.size !== n) tell(); }, BEAT);
  }

  function push() { if (room && up) room.presence({ mj: mine }).catch(() => {}); }
  /* The database carries cards only when the room won't do: for me, for someone who can't get in, or for
     a table that wants to be found. Whoever can't get in leaves a card that says no more than that. */
  let wrote = '', busy = false, again = false, slow = true; // slow: the room may need a moment, so a card that says nothing can wait
  const spare = () => !up || mine && mine.t && !mine.t.on || [...inBase.keys()].some(k => !inRoom.has(k));
  async function write(beat) {
    if (!db || !id || barred || !spare() || !mine && slow) return; const text = JSON.stringify(mine || { v: 1, d: id, z: 0 }); if (text === wrote && !beat) return;
    if (busy) { again = true; return; } busy = true;
    try { await db.collection(PLACE).doc(id).set({ c: text, at: Date.now() }); wrote = text; } catch (e) { if (e && e.code === 'not_permitted' && !barred) { barred = true; settle(); } } // may look but not write: the room has to do
    setTimeout(() => { busy = false; if (again) { again = false; write(); } }, 150); // a little apart, so that quick changes go together
  }
  function say(c) { mine = c; push(); write(); }
  function hush() { mine = null; if (room && up) room.presence({ mj: null }).catch(() => {}); if (wrote && db) { wrote = ''; db.collection(PLACE).doc(id).delete().catch(() => {}); } }
  const roomy = () => up || Date.now() - downAt < 4000; // the room drops out for a moment now and then
  const fresh = ([k, v]) => Date.now() - v.seen < OLD && v.seen > (left.get(k) || 0); // whoever has left the room since is gone, until they write again
  const cards = () => { const all = new Map([...inBase].filter(fresh)); if (roomy()) for (const [k, v] of inRoom) if (!all.has(k) || all.get(k).card.z <= v.card.z) all.set(k, v); return [...all.values()].map(v => v.card); };
  /* How long ago someone was surely there, in ms */
  const age = who => roomy() && inRoom.has(who) ? 0 : inBase.has(who) && fresh([who, inBase.get(who)]) ? Date.now() - inBase.get(who).seen : Infinity;
  /* No news from anywhere for a while: it's this phone */
  const cutOff = () => !up && Date.now() - Math.max(downAt, heard) > 5000;

  /* What only one person may see is locked with a key that just their phone and the one running the table can work out */
  const sub = window.crypto && crypto.subtle, keys = new Map(), b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))), raw = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)), EC = { name: 'ECDH', namedCurve: 'P-256' };
  let pair = null;
  async function pub() { if (!sub) return ''; if (!pair) pair = sub.generateKey(EC, false, ['deriveKey']); return b64(await sub.exportKey('raw', (await pair).publicKey)); }
  function shared(theirs) { if (!keys.has(theirs)) keys.set(theirs, (async () => { await pub(); return sub.deriveKey({ name: 'ECDH', public: await sub.importKey('raw', raw(theirs), EC, false, []) }, (await pair).privateKey, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']); })()); return keys.get(theirs); }
  async function lock(theirs, o) { if (!sub || !theirs) return null; const iv = crypto.getRandomValues(new Uint8Array(12)); return b64(iv) + '.' + b64(await sub.encrypt({ name: 'AES-GCM', iv }, await shared(theirs), new TextEncoder().encode(JSON.stringify(o)))); }
  async function unlock(theirs, x) { if (typeof x !== 'string') throw new Error('Nothing for this seat'); const [iv, d] = x.split('.'); return JSON.parse(new TextDecoder().decode(await sub.decrypt({ name: 'AES-GCM', iv: raw(iv) }, await shared(theirs), raw(d)))); }

  /* A card's hands, small enough to travel in a piece or two */
  const stream = async (bytes, s) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(s)).arrayBuffer());
  async function fold(o) { const t = new TextEncoder().encode(JSON.stringify(o)); try { return 'z' + b64(await stream(t, new CompressionStream('deflate-raw'))); } catch { return 'p' + b64(t); } }
  async function unfold(s) { const d = raw(s.slice(1)); return JSON.parse(new TextDecoder().decode(s[0] === 'z' ? await stream(d, new DecompressionStream('deflate-raw')) : d)); }

  return { start, say, hush, cards, age, cutOff, barred: () => barred && !up, pub, lock, unlock, fold, unfold, state: () => state, listen: f => { tell = f; } };
})();
