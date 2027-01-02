// Stand-ins for the room and the database, so that several separate browsers can meet: each "phone" is its own
// browser context with its own storage, and everything between them goes through here, with some delay.
const { chromium } = require('playwright-core'), fs = require('fs'), path = require('path');
const exe = () => { const root = '/opt/pw-browsers'; if (process.platform === 'darwin') return '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'; if (!fs.existsSync(root)) return '/usr/bin/google-chrome'; const dir = fs.readdirSync(root).find(d => /^chromium-\d+$/.test(d)); return ['chrome-linux/chrome', 'chrome-linux64/chrome'].map(x => path.join(root, dir, x)).find(fs.existsSync) || '/usr/bin/google-chrome'; };
/* The app may make a sound before the first touch, and so may the browser that stands in for it. A page opened from a file may load its sounds.
   The machines that check have no graphics chip, and making believe they had one is slow: only test/tumble.js asks for it (chip) */
const launch = chromium.launch.bind(chromium); chromium.launch = ({ chip, ...o } = {}) => launch({ ...o, args: ['--autoplay-policy=no-user-gesture-required', '--allow-file-access-from-files', ...(chip ? [] : ['--disable-3d-apis']), ...(o.args || [])] });
const INIT = o => {
  if (o.rush) { const t = window.setTimeout; window.setTimeout = (f, ms, ...a) => t(f, ms > 90 ? ms * o.rush : ms, ...a); } // the game's pauses, shortened
  if (o.none) return;
  const S = { peer: '', peers: [], up: false, on: [], conn: [], subs: new Map(), docs: new Map(), pend: null, mine: {}, dead: false }; window.__S = S; window.__sent = 0; window.__big = 0;
  const change = () => { const p = Object.freeze(S.peers.map(x => Object.freeze({ peer: x.peer, by: null, isMe: x.peer === S.peer, sameTab: x.peer === S.peer, kind: 'viewer', guest: false, presence: x.presence, updatedAt: 0 }))); for (const f of S.on) f({ peers: p, joined: [], left: [], updated: [] }); };
  window.__recv = m => {
    if (m.t === 'peers') { S.peers = m.peers; change(); } if (m.t === 'up') { S.up = m.up; for (const f of S.conn) f(m.up); }
    if (m.t === 'docs') for (const s of S.subs.get(m.path) || []) s({ docs: m.docs.map(d => ({ id: d.id, data: () => d.data })), docChanges: () => [], metadata: { fromCache: false, hasPendingWrites: false } });
  };
  const send = m => window.__bus(m);
  const room = Object.freeze({
    presence: async patch => { for (const k in patch) if (patch[k] === null) delete S.mine[k]; else S.mine[k] = patch[k]; const text = JSON.stringify(S.mine), n = new TextEncoder().encode(text).length; window.__big = Math.max(window.__big, n); if (n > 4096) { window.__over = true; const e = new Error('over 4 KiB'); e.code = 'invalid_argument'; throw e; } if (!S.pend) S.pend = setTimeout(() => { S.pend = null; window.__sent++; send({ t: 'presence', text: JSON.stringify(S.mine) }); }, 33); },
    onPeers: f => { S.on.push(f); setTimeout(change, 0); return () => {}; }, onConnection: f => { S.conn.push(f); setTimeout(() => f(S.up), 0); return () => {}; }, peers: () => S.peers, connected: () => S.up,
  });
  const ask = async m => { const r = await send(m); if (r && r.away) throw Object.assign(new Error('no connection'), { code: 'unavailable' }); return r; }, snap = (id, d) => ({ id, exists: !!d, data: () => d || undefined, metadata: { fromCache: false, hasPendingWrites: false } });
  const one = (path, id) => ({ id, path: path + '/' + id, get: async () => snap(id, (await ask({ t: 'get', path, id })).doc), set: async data => { if (o.db !== 'write') throw Object.assign(new Error('no'), { code: 'not_permitted' }); await ask({ t: 'set', path, id, data: JSON.parse(JSON.stringify(data)) }); }, delete: async () => { if (o.db !== 'write') throw Object.assign(new Error('no'), { code: 'not_permitted' }); await ask({ t: 'del', path, id }); } });
  const db = Object.freeze({ doc: path => { const s = path.split('/'); if (s.length % 2) throw new TypeError('not a document: ' + path); const id = s.pop(); return one(s.join('/'), id); }, collection: path => ({ get: async () => { if (!(path.split('/').length % 2)) throw new TypeError('not a collection: ' + path); const l = (await ask({ t: 'get', path })).docs.map(d => snap(d.id, d.data)); return { docs: l, size: l.length, empty: !l.length, metadata: { fromCache: false, hasPendingWrites: false } }; }, onSnapshot: (f, bad) => { if (o.db === 'off') { setTimeout(() => bad && bad({ code: 'not_granted' }), 5); return () => {}; } S.subs.set(path, [...(S.subs.get(path) || []), f]); send({ t: 'sub', path }); return () => {}; }, doc: id => one(path, id) }) });
  const user = Object.freeze({ id: async () => o.uid, isOwner: async () => !!o.owner });
  window.claude = Object.freeze({ use: async name => { await new Promise(r => setTimeout(r, 40)); return name === 'room' ? o.room === false ? null : room : name === 'db' ? o.db ? db : null : name === 'user' ? user : null; } });
  if (o.room !== false) send({ t: 'hello' });
};
class Bus {
  constructor(lag = 60) { this.lag = lag; this.phones = []; this.docs = new Map(); this.n = 0; this.log = []; this.errs = []; }
  async open() { this.browser = await chromium.launch({ executablePath: exe() }); }
  async phone(name, o = {}) {
    const c = await this.browser.newContext({ viewport: { width: o.W || 393, height: o.H || 760 }, hasTouch: true, isMobile: (o.W || 393) < 700, deviceScaleFactor: 1.5 }), p = await c.newPage(), me = { name, page: p, o, peer: '', presence: {}, up: false, cut: false, chain: Promise.resolve() }; this.phones.push(me);
    p.on('pageerror', e => this.errs.push(name + ': ' + e.message + (e.stack || '').split('\n')[1])); p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') this.errs.push(name + ' console: ' + m.text()); });
    await p.exposeFunction('__bus', m => this.hear(me, m)); await p.addInitScript(INIT, { room: o.room, db: o.db === undefined ? 'write' : o.db, uid: 'u' + name, owner: !!o.owner, none: o.none, rush: o.rush === undefined ? +process.env.RUSH || .3 : o.rush });
    if (o.seed) await p.addInitScript(s => { let r = s; Math.random = () => (r = (r * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff; }, o.seed);
    p.url0 = 'file://' + path.resolve('dist/index.html'); await p.goto(p.url0); if (o.state) { await p.evaluate(s => localStorage.setItem('american-mahjong-1', s), JSON.stringify(o.state)); if (o.cards) await p.evaluate(s => localStorage.setItem('american-mahjong-cards', s), JSON.stringify(o.cards)); await p.reload(); } await p.waitForTimeout(250);
    p.me = me; helpers(p); return p;
  }
  tell(me, m) { me.chain = me.chain.then(() => new Promise(r => setTimeout(r, this.lag * (.6 + Math.random() * .8)))).then(() => me.page.evaluate(m => { if (window.__recv) window.__recv(m); }, m)).catch(() => {}); }
  peers() { return this.phones.filter(x => x.peer && x.up).map(x => ({ peer: x.peer, presence: x.presence })); }
  all() { clearTimeout(this.t); this.t = null; const list = this.peers(); for (const x of this.phones) if (x.peer && x.up) this.tell(x, { t: 'peers', peers: list }); }
  hear(me, m) {
    if (me.cut && !me.roomOnly && m.t !== 'hello') return /^(profiles|accounts)/.test(m.path) ? { away: true } : {};
    if (m.t === 'hello') { me.peer = 'p' + ++this.n; me.presence = {}; me.up = !me.cut; if (me.up) this.tell(me, { t: 'up', up: true }); this.all(); }
    if (m.t === 'presence') { me.presence = JSON.parse(m.text); this.log.push({ from: me.name, text: m.text }); if (me.up) this.all(); }
    const docs = p => { if (!this.docs.has(p)) this.docs.set(p, new Map()); return this.docs.get(p); }, tell = path => { for (const x of this.phones) if (x.subs && x.subs.has(path) && (!x.cut || x.roomOnly)) this.tell(x, { t: 'docs', path, docs: [...docs(path)].map(([id, data]) => ({ id, data })) }); };
    if (m.t === 'sub') { (me.subs = me.subs || new Set()).add(m.path); this.tell(me, { t: 'docs', path: m.path, docs: [...docs(m.path)].map(([id, data]) => ({ id, data })) }); }
    if (m.t === 'get') { this.gets = (this.gets || 0) + 1; return new Promise(r => setTimeout(r, this.lag)).then(() => m.id ? { doc: docs(m.path).get(m.id) || null } : { docs: [...docs(m.path)].map(([id, data]) => ({ id, data })) }); }
    if (m.t === 'set') { docs(m.path).set(m.id, m.data); this.log.push({ from: me.name, text: JSON.stringify(m.data), db: true }); tell(m.path); } if (m.t === 'del') { docs(m.path).delete(m.id); tell(m.path); }
  }
  /* The phone loses its connection, or finds it again */
  cut(p, roomOnly) { const me = p.me; me.cut = true; me.roomOnly = !!roomOnly; me.up = false; me.page.evaluate(() => window.__recv({ t: 'up', up: false })); this.all(); }
  mend(p) { const me = p.me; me.cut = false; me.up = true; this.tell(me, { t: 'up', up: true }); this.all(); }
  async close() { await this.browser.close(); }
}
function helpers(p) {
  p.press = s => p.evaluate(s => { const e = [...document.querySelectorAll(s)].find(x => !x.disabled); if (e) e.click(); return !!e; }, s).catch(() => false);
  p.look = () => p.evaluate(() => { const s = JSON.parse(localStorage['american-mahjong-1'] || '{}'), q = x => document.querySelector(x), shown = e => !!e && getComputedStyle(e).display !== 'none'; return { g: s.g, kind: s.kind, me: s.me, folk: s.folk, table: s.table, parked: s.parked, stats: s.stats, prefs: s.prefs, acts: [...document.querySelectorAll('#acts .btn')].map(b => (b.disabled ? '-' : '') + (b.getAttribute('aria-label') || b.textContent)), wait: (q('#acts .wait') || {}).textContent || '', msg: q('#msg').textContent, sign: shown(q('#sign')) ? q('#sign').textContent : '', call: shown(q('#call')) ? q('#call').className : 'none', left: +q('#left b').textContent, end: q('#dEnd').open, next: q('#bNext').textContent, home: !q('#home').hidden, sheet: !q('#home').hidden && !q('#p-multi').hidden && q('#flip').hidden, at: (q('.page:not([hidden])') || {}).id, who: q('#who') ? q('#p-multi').textContent : '', knock: !q('#knock') || q('#knock').hidden ? '' : q('#knock').textContent, toast: ['#toast', '#toast2'].map(q).filter(t => t.classList.contains('on')).map(t => t.textContent).join(''), bub: q('#bub').classList.contains('on') ? q('#bub').textContent : '', slip: q('#slip').textContent, seats: ['s3', 's2', 's1'].filter(i => shown(q('#' + i))).map(i => q('#' + i).textContent), mine: [...document.querySelectorAll('.t.mine')].map(e => +e.dataset.id).sort((a, b) => a - b), big: q('.t.big') ? +q('.t.big').dataset.id : -1, wide: document.documentElement.scrollWidth > innerWidth }; });
  p.until = async (f, ms = 8000, what = f) => { const t = Date.now(); let s; for (;;) { s = await p.look(); if (f(s)) return s; if (Date.now() - t > ms) { await p.screenshot({ path: '/tmp/s/until.png' }); throw new Error(`${p.me.name} waited too long for ${what}: ${JSON.stringify([s.acts, s.msg, s.sign, s.who.slice(0, 200), s.knock])}`); } await p.waitForTimeout(25); } };
}
module.exports = { Bus, helpers, exe };
