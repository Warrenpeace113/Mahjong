// Stands in for the Realtime Database of Firebase, as far as the game uses it (src/line.js): a line that is passed on to another host first, long texts in
// pieces, word of every change, places that are cleared when a phone hangs up, and the studio's rules (cloud/database.rules.json), which check/accounts tries for real.
const AT = 'demo-mahjong-default-rtdb.firebaseio.com', ELSE = 's-usc1c-nss-1.firebaseio.com', PIECE = 900; // real pieces are longer
class Realtime {
  constructor() { this.tree = {}; this.lines = new Set(); this.wrote = () => {}; this.denied = []; this.mute = false; this.move = true; }
  get(p) { return p.reduce((o, k) => o && typeof o === 'object' ? o[k] : undefined, this.tree); }
  set(p, d) { const up = [this.tree]; for (const k of p.slice(0, -1)) { const o = up[up.length - 1]; if (!o[k] || typeof o[k] !== 'object') o[k] = {}; up.push(o[k]); } const last = p[p.length - 1]; if (d === null) delete up[up.length - 1][last]; else up[up.length - 1][last] = d; for (let i = p.length - 2; i >= 0; i--) if (!Object.keys(up[i + 1]).length) delete up[i][p[i]]; } // nothing empty stays
  /* What the rules say. part: t alone, or a whole place */
  may(p, d, at) { const [top, room, side, who, part] = p; if (top !== 'rooms' || !/^[0-9a-f]{24}$/.test(room) || !/^[hg]$/.test(side) || !/^[0-9a-f]{16}$/.test(who || '') || p.length > 5) return false; if (d === null) return true; const now = part ? { ...this.get(p.slice(0, 4)), [part]: d } : d; return !!now && typeof now.m === 'string' && now.m.length < 12000 && (!at || now.t === at) && Object.keys(now).length === 2; }
  put(p, d) { const at = Date.now(), now = x => x && typeof x === 'object' ? '.sv' in x ? at : Object.fromEntries(Object.entries(x).map(([k, v]) => [k, now(v)])) : x; d = now(d); if (!this.may(p, d, at)) { this.denied.push(p.join('/')); return 'permission_denied'; } this.set(p, d); this.wrote(p.join('/'), d); if (!this.mute) for (const l of this.lines) for (const at of l.looks) if (p.join('/').startsWith(at + '/')) l.say({ a: 'd', b: { p: p.join('/'), d } }); return 'ok'; }
  take(ws, host) { // somebody calls
    const l = { looks: new Set(), after: new Set(), say: (d, t = 'd') => { const s = JSON.stringify({ t, d }), n = Math.ceil(s.length / PIECE); if (n > 1) ws.send(String(n)); for (let i = 0; i < n; i++) ws.send(s.slice(i * PIECE, (i + 1) * PIECE)); } }; let parts = null, whole = 0;
    if (this.move && host.startsWith(AT)) { l.say({ t: 'r', d: ELSE }, 'c'); return; } this.lines.add(l); l.say({ t: 'h', d: { ts: Date.now(), v: '5', h: ELSE, s: 'x' } }, 'c'); const way = p => p.split('/').filter(x => x);
    ws.on('message', m => {
      let t = String(m); if (parts) { parts.push(t); if (parts.length < whole) return; t = parts.join(''); parts = null; } else if (t.length < 7 && !isNaN(t)) { whole = +t; parts = whole ? [] : null; return; }
      const { t: kind, d } = JSON.parse(t); if (kind === 'c') { if (d.t === 'p') l.say({ t: 'o', d: {} }, 'c'); return; } const { r, a, b } = d, p = way(b.p), ok = s => l.say({ r, b: { s, d: s === 'ok' ? {} : 'Permission denied' } });
      if (a === 'q') { if (p.length !== 3 || !this.may([...p, '0'.repeat(16)], null)) { this.denied.push('look ' + b.p); return ok('permission_denied'); } l.looks.add(p.join('/')); l.say({ a: 'd', b: { p: p.join('/'), d: this.get(p) || null } }); return ok('ok'); }
      if (a === 'n') { l.looks.delete(p.join('/')); return ok('ok'); } if (a === 'p') return ok(this.put(p, b.d)); if (a === 'o') { l.after.add(p.join('/')); return ok('ok'); } if (a === 'oc') { l.after.delete(p.join('/')); return ok('ok'); } ok('unknown');
    });
    ws.on('close', () => { this.lines.delete(l); for (const p of l.after) this.put(way(p), null); });
  }
}
module.exports = { Realtime, AT, ELSE };
