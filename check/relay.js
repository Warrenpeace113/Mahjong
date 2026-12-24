// How the real relays behave: node check/relay.js. Uses the app's own code for them (game/src/app.js), one relay at a time.
const fs = require('fs'), path = require('path'), src = fs.readFileSync(path.join(__dirname, '../game/src/app.js'), 'utf8'), all = process.env.RELAY ? [[process.env.RELAY]] : new Function('return ' + /const RELAYS = (\[.*\]);/.exec(src)[1])(), wait = ms => new Promise(r => setTimeout(r, ms));
const Real = globalThis.WebSocket, t00 = Date.now(), log = []; // what happens to each connection
globalThis.WebSocket = class extends Real { constructor(u, p) { super(u, p); const at = Date.now(), say = (k, x = '') => log.push(`${((Date.now() - t00) / 1000).toFixed(1)}s ${k} after ${Date.now() - at} ms ${x}`); let n = 0; this.addEventListener('open', () => say('open')); this.addEventListener('close', e => say('closed', e.code + ' ' + e.reason)); this.addEventListener('error', e => say('error', e.message || '')); this.addEventListener('message', e => { if (n++ < 2) say('answer', Buffer.from(e.data).subarray(0, 6).toString('hex')); }); } };
function game(url) { // the app's connection part, without the page around it
  const store = {}, code = src.replace(/const RELAYS = .*/, `const RELAYS = ${JSON.stringify([url])};`).replace('const App =', 'return ');
  return new Function('window', 'Store', 'document', 'addEventListener', 'navigator', code)({ crypto }, { get: k => store[k] || null, set: (k, v) => { store[k] = v; } }, { hidden: false, addEventListener() {} }, () => {}, { onLine: true });
}
(async () => {
  for (const url of all) {
    log.length = 0; const t0 = Date.now(), a = game(url), b = game(url), got = new Map(); let upA = 0, upB = 0; const ra = await a.use('room'), rb = await b.use('room'); b.add(a.code()); let first = 0;
    rb.onPeers(({ peers }) => { for (const p of peers) { const c = p.presence.mj; if (c.no !== undefined && !got.has(c.no)) got.set(c.no, Date.now() - c.at); first = first || Date.now(); } }); ra.onPeers(() => {}); ra.onConnection(u => { if (u && !upA) upA = Date.now(); }); rb.onConnection(u => { if (u && !upB) upB = Date.now(); });
    const pad = 'x'.repeat(3200), card = no => ({ v: 1, d: 'a', z: 1, n: 'Ana', t: { id: 't', on: 0, s: [['Ana', 'a'], 0, 0, 0] }, no, at: Date.now(), pad }); await ra.presence({ mj: card(0) }); for (let i = 0; i < 80 && !first; i++) await wait(250);
    if (!first) { console.log(url[0], 'NOTHING ARRIVED in 20 s\n  ' + log.join('\n  ')); continue; } const found = first - t0; for (let i = 1; i <= 60; i++) { await ra.presence({ mj: card(i) }); await wait(300); } await wait(2500);
    const l = [...got].filter(([k]) => k > 0).map(x => x[1]).sort((x, y) => x - y); console.log(url[0], `found after ${found} ms;`, `${l.length} of 60 messages of ${pad.length + 200} bytes arrived;`, `half of them within ${l[l.length >> 1]} ms, the slowest took ${l[l.length - 1]} ms\n  ` + log.join('\n  '));
  }
  process.exit(0);
})();
