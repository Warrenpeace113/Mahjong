/* ---------- Your cards ----------
   A small private database: the National card you fill in yourself (its id is "card") and any
   number of custom cards. One record each, {id, name, text, at}: text is the format described in
   cards.js, at is when it last changed.                                                       */
/*[claude]*//* In the test version, a change is kept on this device first, then sent to the artifact's database
   under this person's own private path, so cards follow them between devices.
   sent = the version (at) the database is known to have, 0 if it never had one. Whoever is signed in to a
   profile has them there instead (see profile.js).                                            *//*[/claude]*/
const Library = (() => {
  const KEY = 'american-mahjong-cards', OLD = 'american-mahjong-card', NATIONAL = 'card';
  const cards = new Map(), read = new Map();
  let gone = {};                       // id -> when it was deleted here, until the database has heard
  let dead = {}, rev = 0;              // dead: id -> when it was deleted, for the other devices of the same profile. rev: goes up with every change
  let coll = null, asked = false, working = false, queued = false, off = () => {}, tell = () => {};
  const named = (id, name) => Cards.clean(String(name || '')) || (id === NATIONAL ? 'National' : 'My card');

  const dump = () => ({ cards: [...cards.values()], gone, dead });
  const keep = () => Store.set(KEY, JSON.stringify(dump()));
  function load(from) {
    let s = from, old = null;
    if (!s) try { s = JSON.parse(Store.get(KEY)); } catch { /* nothing kept here */ }
    for (const c of s && Array.isArray(s.cards) ? s.cards : []) if (c && c.id && typeof c.text === 'string') cards.set(String(c.id), { id: String(c.id), name: named(c.id, c.name), text: c.text, at: +c.at || 1, sent: +c.sent || 0 });
    gone = s && s.gone || {}; dead = s && s.dead || {};
    if (!s) try { old = JSON.parse(Store.get(OLD)); } catch { /* no card from the first version */ }
    if (old && typeof old.text === 'string' && old.text.trim()) { cards.set(NATIONAL, { id: NATIONAL, name: 'National', text: old.text, at: +old.at || 1, sent: 0 }); keep(); }
  }

  const get = id => cards.get(id) || null;
  const custom = () => [...cards.values()].filter(c => c.id !== NATIONAL).sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
  function lines(id) { const c = cards.get(id); if (!c) return []; let r = read.get(id); if (!r || r.text !== c.text) read.set(id, r = { text: c.text, lines: Cards.read(c.text).lines }); return r.lines; }

  function save(id, change) {
    const c = cards.get(id) || { id, name: named(id), text: '', at: 0, sent: 0 };
    if ('name' in change) c.name = named(id, change.name);
    if ('lines' in change) c.text = Cards.write(change.lines);
    c.at = Math.max(Date.now(), c.at + 1);
    cards.set(id, c); delete gone[id]; delete dead[id]; rev++; keep(); send(); tell();
    return id;
  }
  const add = (name, list) => save('c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), { name, lines: list || [] });
  function remove(id) { const c = cards.get(id); if (!c) return; cards.delete(id); gone[id] = Date.now(); dead[id] = Math.max(Date.now(), c.at + 1); rev++; keep(); send(); tell(); }

  /* ---------- The cards of a profile (see sync.js) ---------- */
  const all = () => [...cards.values()].map(({ id, name, text, at }) => ({ id, name, text, at }));
  /* What the profile has: newer cards replace older ones, and deleted ones go. true: something changed */
  function take(list, deadThere) {
    let news = false;
    for (const x of list) { const c = cards.get(x.id); if (!c || x.at > c.at) { cards.set(x.id, { id: x.id, name: named(x.id, x.name), text: x.text, at: x.at, sent: 0 }); delete dead[x.id]; news = true; } }
    for (const [id, at] of Object.entries(deadThere)) { const c = cards.get(id); if (c && c.at <= at) { cards.delete(id); news = true; } if (!cards.has(id)) dead[id] = Math.max(dead[id] || 0, at); }
    const old = Object.keys(dead).sort((a, b) => dead[b] - dead[a]).slice(300); for (const id of old) delete dead[id];
    if (news) { keep(); tell(); } return news;
  }
  /* Nobody's cards are here any more */
  function clear() { off(); off = () => {}; coll = null; asked = false; cards.clear(); gone = {}; dead = {}; rev++; keep(); tell(); }

  /* ---------- The database ---------- */
  async function send() { // one write at a time
    if (!coll) return;
    if (working) { queued = true; return; }
    working = true;
    try {
      for (const id of Object.keys(gone)) { const at = gone[id]; await coll.doc(id).delete(); if (gone[id] === at) delete gone[id]; keep(); }
      for (const c of [...cards.values()]) if (c.sent !== c.at && cards.get(c.id) === c) { const at = c.at; await coll.doc(c.id).set({ name: c.name, text: c.text, at }); c.sent = at; keep(); }
    } catch { coll = null; tell(); }   // not allowed or not reachable: this device still has everything
    working = false; if (queued) { queued = false; send(); }
  }
  function merge(snap, first) {
    const there = new Set();
    for (const d of snap.docs) {
      const v = d.data(), at = v && +v.at || 1; if (!v || typeof v.text !== 'string') continue;
      there.add(d.id);
      if (gone[d.id]) { if (gone[d.id] >= at) continue; delete gone[d.id]; } // changed somewhere else after it was deleted here: it stays
      const c = cards.get(d.id);
      if (!c || at > c.at) cards.set(d.id, { id: d.id, name: named(d.id, v.name), text: v.text, at, sent: at }); else c.sent = at;
    }
    // Missing there but known to have been sent: deleted on another device, unless it changed here since
    const missing = first ? [...cards.values()].filter(c => c.sent && !there.has(c.id)).map(c => c.id) : snap.docChanges().filter(x => x.type === 'removed').map(x => x.doc.id);
    for (const id of missing) { const c = cards.get(id); if (!c || there.has(id)) continue; if (c.at > c.sent) c.sent = 0; else cards.delete(id); }
    for (const id of Object.keys(gone)) if (!there.has(id)) delete gone[id];
  }
/*[app]*/  const connect = () => {}, part = () => {};
/*[/app]*//*[claude]*/  let mine = false;                    // the cards belong to a profile
  async function connect() { // asked for only once a card of your own is wanted
    if (asked || mine || !window.claude || !window.claude.use) return;
    asked = true;
    try {
      const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]), me = db && user && await user.id();
      if (!me || mine) return;
      const c = db.collection('data/users/' + me);
      let first = true;
      const stop = c.onSnapshot(s => {
        if (mine || s.metadata.fromCache || s.metadata.hasPendingWrites) return; // wait for a sure answer
        merge(s, first); keep();
        if (first) { first = false; coll = c; setTimeout(send, 0); }
        tell();
      }, () => { coll = null; tell(); }); off = typeof stop === 'function' ? stop : off;
    } catch { asked = false; }
  }
  function part(yes) { mine = yes; if (yes) { off(); off = () => {}; coll = null; asked = false; } } // from now on they come from a profile, or no longer
/*[/claude]*/  return { NATIONAL, load, dump, get, custom, lines, save, add, remove, all, dead: () => ({ ...dead }), take, clear, part, rev: () => rev, connect, any: () => cards.size > 0, online: () => !!coll, listen: f => { tell = f; } };
})();
