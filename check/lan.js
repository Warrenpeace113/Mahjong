// Lan.swift on a Mac: iPhones among themselves, with Android phones (the real Lan.java), and among strangers.
// node check/lan.js <folder for the program>
const { java, quiet } = require('../game/test/phones.js'), { spawn, execFileSync } = require('child_process'), net = require('net'), dgram = require('dgram'), assert = require('assert'), path = require('path');
const wait = ms => new Promise(r => setTimeout(r, ms)), dir = process.argv[2] || '/tmp', bin = path.join(dir, 'lan'), signs = {};
const start = (cmd, args, o = {}) => { // a process with several phones in it
  const p = spawn(cmd, args, o), me = all[all.length] = { got: [], err: '', tell: t => p.stdin.write(t + '\n'), said: (who, what) => me.got.filter(x => x.startsWith(`${who} heard `) && x.includes(what)).length, stop: () => p.kill() }; let rest = '';
  p.stderr.on('data', d => { me.err += d; }); p.stdout.setEncoding('utf8').on('data', d => { const l = (rest + d).split('\n'); rest = l.pop(); me.got.push(...l); for (const x of l) if (me.on) me.on(x); }); return me;
};
let all = []; const until = async (what, f, ms = 15000) => { const t = Date.now(); while (!f()) { if (Date.now() - t > ms) throw new Error('waited in vain: ' + what + '\n' + all.map(p => p.got.slice(-8).map(x => x.slice(0, 160)).join('\n')).join('\n--\n')); await wait(50); } console.log(`ok  ${what}, after ${((Date.now() - t) / 1000).toFixed(1)} s`); };
(async () => {
  execFileSync('swiftc', ['-O', '-o', bin, path.join(__dirname, 'lan/main.swift'), path.join(__dirname, '../ios/Mahjong/Lan.swift')], { stdio: 'inherit' });
  const a = start(bin, []); let door = 0; const calls = new Map(), ear = dgram.createSocket({ type: 'udp4', reuseAddr: true }); ear.on('message', m => { const [k, id, port] = m.toString().split(' '); if (k === 'MJ1') calls.set(id, +port); }); await new Promise(r => ear.bind(21987, '127.0.0.1', r));
  a.tell('i1 join aaaa1111'); a.tell('i1 say {"from":"one"}'); await until('an iPhone says there is a network', () => a.got.includes('i1 wifi true')); await until('and calls whoever runs it', () => calls.get('aaaa1111') > 0); door = calls.get('aaaa1111');
  // strangers
  const dial = async (...say) => { const s = net.connect(door, '127.0.0.1'), all = []; s.on('data', d => all.push(d)); s.on('error', () => {}); let open = true; s.on('close', () => { open = false; }); await new Promise((r, no) => { s.on('connect', r); s.on('error', no); }); for (const x of say) s.write(x); return { s, text: () => Buffer.concat(all).toString(), open: () => open }; };
  for (const bad of ['GET / HTTP/1.1\r\n\r\n', 'MJ1 \n', 'MJ1 aaaa1111\n', 'MJ1 ../../x\n', '\n\n\n', 'x'.repeat(30000)]) { const c = await dial(bad); await wait(300); assert(!c.open(), 'shown the door: ' + bad.slice(0, 20)); assert(!/from/.test(c.text()), 'and told nothing'); }
  const mute = await dial(); await wait(4500); assert(!mute.open(), 'nobody stays without a name');
  const c = await dial('MJ1 bbbb2222\n', '{"hello":1}\n'); await wait(400); assert(c.open()); assert(/^MJ1 aaaa1111\n/.test(c.text()) && /"from":"one"/.test(c.text()), 'a phone is told how things stand'); assert.strictEqual(a.said('i1', '"hello":1'), 1); a.tell('i1 say {"from":"two"}'); await wait(200); assert(/"from":"two"/.test(c.text()));
  c.s.write(Array.from({ length: 400 }, (_, i) => `{"flood":${i}}\n`).join('')); await wait(500); assert(a.said('i1', '"flood":399') === 1 && a.said('i1', 'flood') < 100, 'of a flood, the last word counts: ' + a.said('i1', 'flood')); c.s.write('{"half":'); await wait(200); c.s.write('"grüße 🀄"}\n'); await wait(200); assert.strictEqual(a.said('i1', '{"half":"grüße 🀄"}'), 1, 'any letters, in any pieces'); const n = c.text().length; await wait(4500); assert(/\n\n$/.test(c.text()) && c.text().length > n, 'a sign of life'); await wait(10500); assert(!c.open(), 'and silence is an end'); console.log('ok  among strangers');
  ear.close();
  // iPhones
  const b = start(bin, []); b.tell('i2 join bbbb3333'); b.tell('i2 say {"from":"zwei"}'); await until('two iPhones find each other', () => a.said('i1', 'zwei') && b.said('i2', '"two"'));
  a.tell('i1 say {"from":"three"}'); await until('and talk', () => b.said('i2', 'three'), 6000); const big = 'x'.repeat(18000); b.tell(`i2 say {"big":"${big}"}`); await until('even at length', () => a.said('i1', big), 6000);
  b.tell('i2 stop'); await wait(700); a.tell('i1 say {"from":"four"}'); await wait(500); assert.strictEqual(b.said('i2', 'four'), 0); b.tell('i2 join bbbb3333'); await until('one that comes back is told the latest', () => b.said('i2', 'four')); b.tell('i2 stop'); await wait(300); b.tell('i3 join 0000cccc'); b.tell('i3 say {"from":"trois"}'); await until('the other way round, too', () => a.said('i1', 'trois') && b.said('i3', 'four'));
  // Android phones with a sign, which MainActivity puts up there
  const j = start('java', ['-Xmx64m', '-cp', java(), 'com.warrenpeace113.mahjong.LanMain'], { env: quiet() }), ids = { a1: 'mmmm5555', a2: 'zzzz6666', a3: '1111dddd' }; let show = true;
  j.on = x => { const [who, what, port] = x.split(' '); if (what !== 'door') return; if (signs[who]) signs[who].kill(); signs[who] = null; if (+port && show) signs[who] = spawn('dns-sd', ['-R', ids[who] + '-a', '_amjong._tcp', 'local', port], { stdio: 'ignore' }); };
  j.tell('a1 join mmmm5555'); j.tell('a1 say {"from":"android"}'); await until('an Android phone and two iPhones', () => a.said('i1', 'android') && b.said('i3', 'android') && j.said('a1', 'four') && j.said('a1', 'trois')); j.tell('a1 say {"from":"droid"}'); await until('one says something', () => a.said('i1', 'droid') && b.said('i3', 'droid'), 6000); a.tell('i1 say {"from":"five"}'); await until('and so does the other', () => j.said('a1', 'five') && b.said('i3', 'five'), 6000);
  j.tell('a1 stop'); await wait(800); j.tell('a1 join mmmm5555'); await until('back after a break', () => j.got.filter(x => /^a1 heard .*five/.test(x)).length > 1);
  // one whose sign nobody sees, such as a phone that runs the hotspot: it hears our call
  show = false; j.tell('a1 stop'); await wait(500); j.tell('a3 join 1111dddd'); j.tell('a3 say {"from":"hotspot"}'); await until('without a sign, the call does it', () => a.said('i1', 'hotspot') && j.said('a3', 'five'), 20000);
  assert(a.got.includes('i1 barred false')); assert.deepStrictEqual([a.err, b.err, j.err], ['', '', '']); console.log('ok  Lan.swift');
  for (const s of Object.values(signs)) if (s) s.kill(); a.stop(); b.stop(); j.stop(); process.exit(0);
})().catch(e => { console.log('FAILED ' + e.stack); for (const s of Object.values(signs)) if (s) s.kill(); process.exit(1); });
