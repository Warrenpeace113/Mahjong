// Which public relays answer, and how fast: node check/probe.js [times]
const WebSocket = require('../game/node_modules/ws'), wait = ms => new Promise(r => setTimeout(r, ms));
const LIST = [['wss://broker.emqx.io:8084/mqtt'], ['wss://broker.hivemq.com:8884/mqtt'], ['wss://test.mosquitto.org:8081/mqtt'], ['wss://test.mosquitto.org:8081/'], ['wss://mqtt.eclipseprojects.io:443/mqtt'], ['wss://public.cloud.shiftr.io:443/', 'public', 'public'], ['wss://mqtt-dashboard.com:8884/mqtt']];
const str = t => { const b = Buffer.from(t); return Buffer.concat([Buffer.from([b.length >> 8, b.length & 255]), b]); }, pack = (h, ...p) => { const b = Buffer.concat(p.map(x => Buffer.from(x))), n = []; let l = b.length; do { n.push(l % 128 + (l > 127 ? 128 : 0)); l = Math.floor(l / 128); } while (l); return Buffer.concat([Buffer.from([h, ...n]), b]); };
function once(url, user, pass) {
  return new Promise(done => {
    const t0 = Date.now(), log = {}, at = k => { log[k] = Date.now() - t0; }, ws = new WebSocket(url, 'mqtt', { handshakeTimeout: 15000, perMessageDeflate: false }); const end = why => { if (why) log.end = why; clearTimeout(t); try { ws.terminate(); } catch { /* */ } done(log); }, t = setTimeout(() => end('timeout'), 18000), topic = 'amjong/probe' + Math.random().toString(16).slice(2, 12); let buf = Buffer.alloc(0), got = 0;
    ws.on('open', () => { at('open'); ws.send(pack(0x10, str('MQTT'), [4, user ? 0xC2 : 2, 0, 50], str('amj' + Math.random().toString(16).slice(2, 14)), ...(user ? [str(user), str(pass)] : []))); }); ws.on('error', e => end('error ' + e.message)); ws.on('close', (c, r) => end(`closed ${c} ${r}`)); ws.on('unexpected-response', (q, r) => end('http ' + r.statusCode));
    ws.on('message', d => { buf = Buffer.concat([buf, d]); for (;;) { if (buf.length < 2) return; let i = 1, l = 0, m = 1, c; do { c = buf[i++]; l += (c & 127) * m; m *= 128; } while (c & 128); if (buf.length < i + l) return; const type = buf[0] >> 4, b = buf.subarray(i, i + l); buf = buf.subarray(i + l);
      if (type === 2) { at('welcome'); log.code = b[1]; if (b[1]) return end('refused'); ws.send(pack(0x82, [0, 1], str(topic), [0])); } if (type === 9) { at('listening'); log.granted = b[2]; ws.send(pack(0x30, str(topic), Buffer.alloc(3000, 7))); } if (type === 3) { at('echo'); if (++got === 1) end(); } } });
  });
}
(async () => { for (const [url, ...who] of LIST) for (let i = 0; i < (+process.argv[2] || 4); i++) { console.log(url, JSON.stringify(await once(url, ...who))); await wait(700); } process.exit(0); })();
