// How the real relays behave: node check/relay.js. Uses the app's own code for them (game/src/app.js), one relay at a time.
const fs = require('fs'), path = require('path'), src = fs.readFileSync(path.join(__dirname, '../game/src/app.js'), 'utf8'), all = process.env.RELAY ? [process.env.RELAY] : [...src.matchAll(/'(wss:[^']+)'/g)].map(m => m[1]), wait = ms => new Promise(r => setTimeout(r, ms));
function game(url) { // the app's connection part, without the page around it
  const store = {}, code = src.replace(/const RELAYS = \[[^\]]*\], LINKS|const RELAYS = \[[^\]]*\];/, `const RELAYS = ['${url}'];`).replace('const App =', 'return ');
  return new Function('window', 'Store', 'document', 'addEventListener', 'navigator', code)({ crypto }, { get: k => store[k] || null, set: (k, v) => { store[k] = v; } }, { hidden: false, addEventListener() {} }, () => {}, { onLine: true });
}
(async () => {
  for (const url of all) {
    const t0 = Date.now(), a = game(url), b = game(url), got = new Map(); let upA = 0, upB = 0; const ra = await a.use('room'), rb = await b.use('room'); b.add(a.code()); let first = 0;
    rb.onPeers(({ peers }) => { for (const p of peers) { const c = p.presence.mj; if (c.no !== undefined && !got.has(c.no)) got.set(c.no, Date.now() - c.at); first = first || Date.now(); } }); ra.onPeers(() => {}); ra.onConnection(u => { if (u && !upA) upA = Date.now(); }); rb.onConnection(u => { if (u && !upB) upB = Date.now(); });
    const pad = 'x'.repeat(3200), card = no => ({ v: 1, d: 'a', z: 1, n: 'Ana', t: { id: 't', on: 0, s: [['Ana', 'a'], 0, 0, 0] }, no, at: Date.now(), pad }); await ra.presence({ mj: card(0) }); for (let i = 0; i < 80 && !first; i++) await wait(250);
    if (!first) { console.log(url, 'NOTHING ARRIVED in 20 s'); continue; } const found = first - t0; for (let i = 1; i <= 60; i++) { await ra.presence({ mj: card(i) }); await wait(300); } await wait(2500);
    const l = [...got].filter(([k]) => k > 0).map(x => x[1]).sort((x, y) => x - y); console.log(url, `found after ${found} ms;`, `${l.length} of 60 messages of ${pad.length + 200} bytes arrived;`, `half of them within ${l[l.length >> 1]} ms, the slowest took ${l[l.length - 1]} ms`);
  }
  process.exit(0);
})();
