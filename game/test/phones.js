// The phone app without a phone. Each "phone" is a browser of its own with the app's page in it. Its Wi-Fi is the real
// Lan.java, running in a Java process, and the three internet relays are small MQTT brokers on this machine, reached
// under their real names. Stands in for bus.js: same way to open phones, cut them off and look at their screens.
const { chromium } = require('playwright-core'), fs = require('fs'), path = require('path'), https = require('https'), crypto = require('crypto'), { spawn, execFileSync } = require('child_process'), { WebSocketServer, createWebSocketStream } = require('ws'), { Aedes } = require('aedes');
const { helpers, exe } = require('./bus.js'), REAL = !!process.env.REAL; // REAL=1: the relays on the internet instead of the ones here
const NAMES = ['broker.emqx.io:8084', 'public.cloud.shiftr.io:443', 'broker.hivemq.com:8884'], SITE = 'https://appassets.androidplatform.net/', TMP = '/tmp/phones', APP = ['../../app', '../../mahjong/app'].map(d => path.join(__dirname, d, 'src/main/java/com/warrenpeace113/mahjong')).find(fs.existsSync);
const once = f => { let r; return () => r || (r = f()); };
const cert = once(() => { fs.mkdirSync(TMP, { recursive: true }); const k = TMP + '/k.pem', c = TMP + '/c.pem'; if (!fs.existsSync(c)) execFileSync('openssl', ['req', '-x509', '-newkey', 'ec', '-pkeyopt', 'ec_paramgen_curve:prime256v1', '-nodes', '-keyout', k, '-out', c, '-days', '30', '-subj', '/CN=test', '-addext', 'subjectAltName=' + NAMES.map(n => 'DNS:' + n.split(':')[0]).join()], { stdio: 'ignore' }); const pem = fs.readFileSync(c); return { key: fs.readFileSync(k), cert: pem, pin: crypto.createHash('sha256').update(crypto.createPublicKey(pem).export({ type: 'spki', format: 'der' })).digest('base64') }; });
const java = once(() => { const to = TMP + '/java', src = [...fs.readdirSync(APP).filter(f => /^(Lan|Keep)\.java$/.test(f)).map(f => path.join(APP, f)), path.join(__dirname, 'java/com/warrenpeace113/mahjong/LanMain.java')]; fs.rmSync(to, { recursive: true, force: true }); fs.mkdirSync(to, { recursive: true }); execFileSync('javac', ['--release', '8', '-Xlint:-options', '-d', to, ...src], { stdio: ['ignore', 'ignore', 'inherit'], env: quiet() }); return to; });
const quiet = () => { const e = { ...process.env }; delete e.JAVA_TOOL_OPTIONS; delete e._JAVA_OPTIONS; return e; };
const INIT = o => {
  if (o.rush) { const t = window.setTimeout; window.setTimeout = (f, ms, ...a) => t(f, ms > 90 ? ms * o.rush : ms, ...a); } // the game's pauses, shortened
  window.__big = 0; window.__did = {}; const did = (k, v) => { (window.__did[k] = window.__did[k] || []).push(v); };
  window.Phone = {
    read: k => localStorage.getItem(k) || '', write: (k, v) => localStorage.setItem(k, v), join: id => { window.__bus('join', id); }, say: t => { window.__big = Math.max(window.__big, t.length); window.__bus('say', t); },
    copy: t => { window.__clip = t; }, paste: () => window.__clip || '', share: t => did('share', t), picture: snap => did('picture', snap), send: () => did('send', 1), look: (a, b) => did('look', [a, b]), guard: (a, b) => did('guard', [a, b]), awake: on => did('awake', on), version: () => '1.0 (test)', online: () => localStorage.online !== '0',
  };
};
class Phones {
  constructor(lag = 0) { this.lag = lag; this.phones = []; this.log = []; this.errs = []; this.wire = []; this.down = new Set(); this.mute = new Set(); } // relays that are down, and relays that take messages but pass nothing on
  async open() {
    const { key, cert: c, pin } = REAL ? {} : cert(); this.brokers = await Promise.all(REAL ? [] : NAMES.map(() => Aedes.createBroker())); this.servers = [];
    const ports = await Promise.all(this.brokers.map((b, i) => new Promise(done => {
      const s = https.createServer({ key, cert: c }), w = new WebSocketServer({ server: s, handleProtocols: set => set.has('mqtt') ? 'mqtt' : false }); this.servers.push(s); b.authenticate = (c, name, pass, ok) => ok(null, i !== 1 || name === 'public' && String(pass) === 'public'); b.authorizeForward = (c, p) => this.mute.has(i) ? null : p; b.on('publish', p => { if (/^amjong/.test(p.topic)) this.wire.push({ relay: i, topic: p.topic, size: p.payload.length, data: p.payload }); });
      s.on('upgrade', () => {}); w.on('connection', (k, req) => { const me = this.phones.find(x => (req.headers['user-agent'] || '').endsWith('/' + x.name)); if (!me || !me.net || this.down.has(i) || k.protocol !== 'mqtt') return k.terminate(); me.socks.add(k); k.relay = i; k.on('close', () => me.socks.delete(k)); const st = createWebSocketStream(k); st.on('error', () => {}); b.handle(st, req); });
      s.listen(0, '127.0.0.1', () => done(s.address().port));
    })));
    this.browser = await chromium.launch({ executablePath: exe(), args: REAL ? [] : ['--no-proxy-server', '--disable-features=LocalNetworkAccessChecks,LocalNetworkAccessChecksWebSockets,LocalNetworkAccessChecksWebRTC', '--host-resolver-rules=' + NAMES.map((n, i) => `MAP ${n} 127.0.0.1:${ports[i]}`).join(), '--ignore-certificate-errors-spki-list=' + pin] });
    this.java = spawn('java', ['-Xmx64m', '-cp', java(), 'com.warrenpeace113.mahjong.LanMain'], { stdio: ['pipe', 'pipe', 'pipe'], env: quiet() }); this.java.stderr.on('data', d => this.errs.push('java: ' + d)); let rest = '';
    this.java.stdout.setEncoding('utf8').on('data', d => { const l = (rest + d).split('\n'); rest = l.pop(); for (const x of l) { const [n, what, ...t] = x.split(' '), me = this.phones[n], text = t.join(' '); if (what === 'door') { if (me && this.onDoor) this.onDoor(me, +text); continue; } if (!me || !me.wifi) continue; const go = () => me.page.evaluate(([w, t]) => { if (typeof App !== 'undefined') w === 'heard' ? App.fromWifi(t) : App.onWifi(t === 'true'); }, [what, text]).catch(() => {}); if (this.lag) setTimeout(go, this.lag); else go(); } });
  }
  async phone(name, o = {}) {
    const c = await this.browser.newContext({ viewport: { width: o.W || 393, height: o.H || 760 }, hasTouch: true, isMobile: (o.W || 393) < 700, deviceScaleFactor: 1.5, userAgent: 'Mozilla/5.0 (Linux; Android 15) Chrome/140 Phone/' + name }), p = await c.newPage(), me = { name, page: p, o, socks: new Set(), wifi: o.wifi === undefined ? !/net/.test(process.env.APP || '') : o.wifi, net: o.net === undefined ? !/wifi/.test(process.env.APP || '') : o.net, id: '' }; this.phones.push(me); me.n = this.phones.length - 1;
    p.on('pageerror', e => this.errs.push(name + ': ' + e.message + (e.stack || '').split('\n')[1])); p.on('console', m => { if ((m.type() === 'error' || m.type() === 'warning') && !/WebSocket connection to/.test(m.text())) this.errs.push(name + ' console: ' + m.text()); });
    await p.route(SITE + '**', r => new URL(r.request().url()).pathname === '/' ? r.fulfill({ path: path.resolve(__dirname, '../dist/app.html'), contentType: 'text/html' }) : r.fulfill({ status: 404, body: '' }));
    await p.exposeFunction('__bus', (what, text) => { if (what === 'join') me.id = text; else { const e = JSON.parse(text); this.log.push({ from: name, text: JSON.stringify({ mj: e.c }), code: e.f }); me.said = text; } if (me.wifi) this.java.stdin.write(`${me.n} ${what} ${text}\n`); });
    if (!me.net) await c.addInitScript(() => { if (!localStorage.online) localStorage.online = '0'; }); await p.addInitScript(INIT, { rush: o.rush === undefined ? +process.env.RUSH || .3 : o.rush }); if (o.seed) await p.addInitScript(s => { let r = s; Math.random = () => (r = (r * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff; }, o.seed);
    const people = o.people || (/net/.test(process.env.APP || '') && this.phones[0] !== me && !o.people ? [{ code: await this.phones[0].page.evaluate(() => App.code()), name: '', at: 1 }] : null);
    if (o.state || o.cards || people) { await c.addInitScript(([s, k, l]) => { if (localStorage.seeded) return; localStorage.seeded = 1; if (s) localStorage.setItem('american-mahjong-1', s); if (k) localStorage.setItem('american-mahjong-cards', k); if (l) localStorage.setItem('american-mahjong-people', l); }, [o.state ? JSON.stringify(o.state) : '', o.cards ? JSON.stringify(o.cards) : '', people ? JSON.stringify({ code: '', people }) : '']); }
    p.url0 = SITE; await p.goto(SITE); await p.waitForTimeout(250); p.me = me; helpers(p); return p;
  }
  wifi(p, on) { const me = p.me; if (me.wifi === on) return; me.wifi = on; if (on) { this.java.stdin.write(`${me.n} join ${me.id}\n`); if (me.said) this.java.stdin.write(`${me.n} say ${me.said}\n`); } else { this.java.stdin.write(`${me.n} stop\n`); p.evaluate(() => App.onWifi(false)); } }
  net(p, on) { p.me.net = on; p.evaluate(on => { localStorage.online = on ? '1' : '0'; }, on); if (!on) for (const k of p.me.socks) k.terminate(); }
  relay(i, on) { if (on) this.down.delete(i); else { this.down.add(i); for (const x of this.phones) for (const k of x.socks) if (k.relay === i) k.terminate(); } }
  cut(p) { p.me.had = [p.me.wifi, p.me.net]; this.wifi(p, false); this.net(p, false); }
  mend(p) { const [w, n] = p.me.had; this.wifi(p, w); this.net(p, n); }
  async close() { await this.browser.close(); this.java.stdin.end(); this.java.kill(); for (const s of this.servers) { s.closeAllConnections(); s.close(); } await Promise.all(this.brokers.map(b => new Promise(r => b.close(r)))); }
}
module.exports = { Bus: Phones, java, quiet, SITE };
