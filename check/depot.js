// A stand-in for GitHub's releases and packages, for the tests: takes what app/offer.js sends and gives it to anyone who asks the way
// the app does. Files come from another address, which wants no pass, as they do at GitHub. node check/depot.js [port], or require it.
const http = require('http'), crypto = require('crypto');
module.exports = (port = 8099) => new Promise(done => {
  const files = new Map(), lists = new Map(), heard = [], state = { hidden: false, private: false, release: null, spoil: false, slow: 0 }; // hidden: like a package that isn't public. private: like a repository that isn't. release: the newest one, { name: file }. spoil: files come damaged
  const srv = http.createServer((q, r) => {
    const u = new URL(q.url, 'http://x'), parts = []; heard.push(`${q.method} ${u.pathname}${q.headers.authorization ? ' with ' + q.headers.authorization.split(' ')[0] : ''}`); q.on('data', d => parts.push(d)); q.on('end', () => {
      const body = Buffer.concat(parts), say = (c, b = '', h = {}) => { r.writeHead(c, h); r.end(q.method === 'HEAD' ? undefined : b); }, writer = q.headers.authorization === 'Bearer write', reader = q.headers.authorization === 'Bearer read' && !state.hidden; let m;
      if (u.pathname === '/stand-in') { for (const [k, v] of u.searchParams) if (k === 'file') (state.release = state.release || {})[v] = body; else state[k] = !!v; return say(200); } // from DepotTest.java: how things are, or a file for the newest release
      if (u.pathname === '/token') return state.hidden && !q.headers.authorization ? say(403, '{"errors":[{"code":"DENIED"}]}') : say(200, JSON.stringify({ token: q.headers.authorization ? 'write' : 'read' }));
      if ((m = /^\/far\/(sha256:\w+)$/.exec(u.pathname))) { if (q.headers.authorization) return say(400, 'no pass here'); const b = Buffer.from(files.get(m[1])); if (state.spoil && b.length > 5000) b[b.length >> 1] ^= 255; r.writeHead(200, { 'content-length': b.length }); if (!state.slow) return r.end(b); const n = Math.ceil(b.length / 20); let i = 0; const go = () => { r.write(b.subarray(i, i += n)); if (i < b.length) setTimeout(go, state.slow / 20); else r.end(); }; return go(); }
      if ((m = /^\/[\w.-]+\/[\w.-]+\/releases\/(latest\/download|download\/v1)\/([\w.-]+)$/.exec(u.pathname))) { // first to the newest one, then to the file
        const b = !state.private && state.release && state.release[m[2]]; if (!b) return say(404, 'Not Found'); if (/^latest/.test(m[1])) return say(302, '', { location: u.pathname.replace('latest/download', 'download/v1') }); const d = 'sha256:' + crypto.createHash('sha256').update(b).digest('hex'); files.set(d, b); return say(302, '', { location: '/far/' + d });
      }
      if (!writer && !reader) return say(401, '{"errors":[{"code":"UNAUTHORIZED"}]}');
      if (/\/blobs\/uploads\/$/.test(u.pathname) && q.method === 'POST' && writer) return say(202, '', { location: u.pathname + 'one?state=x' });
      if (/\/blobs\/uploads\/one$/.test(u.pathname) && q.method === 'PUT' && writer) { const d = 'sha256:' + crypto.createHash('sha256').update(body).digest('hex'); if (d !== u.searchParams.get('digest')) return say(400, 'digest'); files.set(d, body); return say(201); }
      if ((m = /\/blobs\/(sha256:\w+)$/.exec(u.pathname))) return !files.has(m[1]) ? say(404) : q.method === 'HEAD' ? say(200, '', { 'content-length': files.get(m[1]).length }) : say(307, '', { location: '/far/' + m[1] });
      if ((m = /\/manifests\/([\w.-]+)$/.exec(u.pathname))) { if (q.method === 'PUT' && writer) { lists.set(m[1], body); return say(201); } return lists.has(m[1]) && /oci\.image\.manifest/.test(q.headers.accept) ? say(200, lists.get(m[1]), { 'content-type': 'application/vnd.oci.image.manifest.v1+json' }) : say(404); }
      say(404);
    });
  }).listen(port, '127.0.0.1', () => done({ state, heard, lists, files, port: srv.address().port, close: () => srv.close() }));
});
/* The real one, with the owner's key at the door, to read a package that isn't public yet: node check/depot.js 8098 through */
const through = port => http.createServer(async (q, r) => {
  const h = { accept: q.headers.accept }; if (q.headers.authorization) h.authorization = q.headers.authorization; else if (/^\/token/.test(q.url)) h.authorization = 'Basic ' + Buffer.from('x:' + process.env.TOKEN).toString('base64');
  const a = await fetch('https://ghcr.io' + q.url.replace(/service=[^&]*/, 'service=ghcr.io'), { headers: h, redirect: 'manual' }), to = a.headers.get('location'); console.log(`${q.url.split('?')[0]}: ${a.status} ${a.headers.get('content-type') || ''} ${to ? 'to ' + new URL(to, 'https://ghcr.io').host : ''}`); r.writeHead(a.status, to ? { location: to } : {}); r.end(Buffer.from(await a.arrayBuffer()));
}).listen(port, '127.0.0.1');
if (require.main === module) { if (process.argv[3] === 'through') through(+process.argv[2]); else module.exports(+process.argv[2] || 8099).then(d => console.log('listening on ' + d.port)); }
