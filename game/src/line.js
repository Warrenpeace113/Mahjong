/* ---------- A line to the studio's database ----------
   The Realtime Database of a Firebase project, spoken to the way Firebase's own library does it (version 5): JSON in pieces, requests with a
   number, and word of everything that changes where we look. address is what the Firebase console shows, like https://name-default-rtdb.firebaseio.com.
   f.up() is called when the line stands, f.down(failed) when it's gone, f.news(path, what now stands there) for every change.              */
function Line(address, f) {
  const at = new URL(address), home = at.host, name = at.searchParams.get('ns') || home.split('.')[0], asked = new Map();
  let host = home, ws = null, up = false, parts = null, whole = 0, nth = 0, heard = 0, due = 0; // due: when an answer has to be here
  const put = o => { const t = JSON.stringify(o), n = Math.ceil(t.length / 16384); if (n > 1) ws.send(String(n)); for (let i = 0; i < n; i++) ws.send(t.slice(i * 16384, (i + 1) * 16384)); };
  const ask = (a, b) => new Promise(r => { if (!up) return r('gone'); asked.set(++nth, r); put({ t: 'd', d: { r: nth, a, b } }); }); // the answer is 'ok', or what's wrong
  function start() {
    const w = ws = new WebSocket(`${at.protocol === 'http:' ? 'ws' : 'wss'}://${host}/.ws?v=5&ns=${name}`); parts = null; heard = Date.now(); due = heard + 15000;
    w.onmessage = e => { if (w !== ws || typeof e.data !== 'string') return; heard = Date.now(); if (up) due = 0; take(e.data); }; w.onclose = w.onerror = () => { if (w === ws) stop(true); };
  }
  function stop(failed) { const w = ws, was = up; if (!w) return; ws = null; up = false; due = 0; for (const r of asked.values()) r('gone'); asked.clear(); if (failed) host = home; w.close(); f.down(!!failed, was); }
  function take(t) { // a long one comes in pieces, and how many there are comes first
    if (parts) { parts.push(t); if (parts.length < whole) return; t = parts.join(''); parts = null; } else if (t.length < 7 && !isNaN(t)) { whole = +t; parts = whole > 0 ? [] : null; return; }
    let m; try { m = JSON.parse(t); } catch { return stop(true); } const d = m && m.d || {}, b = d.b || {};
    if (m.t === 'c') {
      if (d.t === 'h') { up = true; due = 0; f.up((d.d && +d.d.ts || Date.now()) - Date.now()); } // by how much their clock is ahead of ours
      else if (d.t === 'r') { const w = ws; ws = null; up = false; w.close(); host = d.d; start(); } // somebody else looks after this database
      else if (d.t === 'p') put({ t: 'c', d: { t: 'o', d: {} } }); else if (d.t === 's' || d.t === 'e') stop(true); return;
    }
    if (d.r) { const r = asked.get(d.r); asked.delete(d.r); if (r) r(b.s || 'ok'); return; }
    if (d.a === 'd') f.news(clean(b.p), b.d); if (d.a === 'm') for (const [k, v] of Object.entries(b.d || {})) f.news(clean(b.p) + '/' + clean(k), v);
  }
  const clean = p => String(p).replace(/^\/+|\/+$/g, '');
  return {
    start, stop, on: () => up, busy: () => !!ws, look: p => ask('q', { p: '/' + p, h: '' }), leave: p => ask('n', { p: '/' + p }), // leave: don't look there any more
    write: (p, d) => ask('p', { p: '/' + p, d }), after: p => ask('o', { p: '/' + p, d: null }), stay: p => ask('oc', { p: '/' + p, d: null }), // after: what goes once this phone has hung up
    quiet: () => Date.now() - heard, ping(ms) { if (up && !due) { due = Date.now() + ms; put({ t: 'c', d: { t: 'p', d: {} } }); } }, late: () => !!due && Date.now() > due,
  };
}
