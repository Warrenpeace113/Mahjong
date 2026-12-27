// What the app reads to find new versions of itself (Depot.java).
//   node app/offer.js note Mahjong.apk <its versionCode> <its version>     prints the note that lies next to the app in a release
//   node app/offer.js Mahjong.apk <its versionCode> <its version>          puts the app into this repository's package on GitHub
// Packages are kept the way container images are, so this is a very small image: one file, and a few words about it. What's new
// comes from the file NEWS, if its first line names the same version. TOKEN is the key GitHub gives to a workflow that may
// write packages. Nobody but the owner sees the package until it is made public, once, in its settings.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const args = process.argv.slice(2), only = args[0] === 'note' && args.shift(), [apk, build, version] = args, repo = process.env.GITHUB_REPOSITORY || 'Warrenpeace113/Mahjong', name = repo.toLowerCase(), home = process.env.REGISTRY || 'https://ghcr.io', key = process.env.TOKEN || '';
const sum = b => 'sha256:' + crypto.createHash('sha256').update(b).digest('hex'), fail = t => { console.error(t); process.exit(1); };
if (!/^\d+$/.test(build || '') || !version) fail('usage: node app/offer.js [note] Mahjong.apk <versionCode> <version>');
const [first, ...lines] = fs.readFileSync(process.env.NEWS || path.join(__dirname, '../NEWS'), 'utf8').trim().split('\n'), news = first.trim() === version ? lines.join('\n') : '';
if (only) { const b = fs.readFileSync(apk); console.log(JSON.stringify({ version, build: +build, news, digest: sum(b), size: b.length }, null, 2)); process.exit(0); }
(async () => {
  const ask = async (what, url, o = {}, good = [200, 201, 202]) => { for (let i = 0; ; i++) { let r, why; try { r = await fetch(new URL(url, home), { signal: AbortSignal.timeout(60000), ...o }); why = r.status; } catch (e) { why = e.message; } if (r && good.includes(r.status)) return r; if (i > 2 || r && r.status < 500 && r.status !== 429) fail(`${what}: ${why} ${r ? (await r.text()).slice(0, 300) : ''}`); await new Promise(x => setTimeout(x, 3000 * (i + 1))); } };
  const pass = (await (await ask('a pass', `/token?service=${new URL(home).host}&scope=repository:${name}:pull,push`, { headers: { authorization: 'Basic ' + Buffer.from(`${process.env.GITHUB_ACTOR || 'x'}:${key}`).toString('base64') } })).json()).token, auth = { authorization: 'Bearer ' + pass };
  const put = async (b, what) => { // a file, unless it's there already
    const digest = sum(b), there = await ask(what, `/v2/${name}/blobs/${digest}`, { method: 'HEAD', headers: auth }, [200, 404]); if (there.status === 404) { const at = new URL((await ask(what, `/v2/${name}/blobs/uploads/`, { method: 'POST', headers: auth })).headers.get('location'), home); at.searchParams.set('digest', digest); await ask(what, at, { method: 'PUT', headers: { ...auth, 'content-type': 'application/octet-stream' }, body: b }); } return { digest, size: b.length };
  };
  const file = await put(fs.readFileSync(apk), 'the app'), none = await put(Buffer.from('{}'), 'the empty part');
  const list = JSON.stringify({ schemaVersion: 2, mediaType: 'application/vnd.oci.image.manifest.v1+json', artifactType: 'application/vnd.android.package-archive', config: { mediaType: 'application/vnd.oci.empty.v1+json', ...none }, layers: [{ mediaType: 'application/vnd.android.package-archive', ...file, annotations: { 'org.opencontainers.image.title': 'Mahjong.apk' } }],
    annotations: { 'org.opencontainers.image.source': 'https://github.com/' + repo, 'org.opencontainers.image.title': 'Mahjong', 'org.opencontainers.image.description': 'The Mahjong app for Android. The app on your phone updates itself from here.', 'org.opencontainers.image.version': version, version, build, news } });
  for (const tag of [version, 'latest']) await ask('the list', `/v2/${name}/manifests/${tag}`, { method: 'PUT', headers: { ...auth, 'content-type': 'application/vnd.oci.image.manifest.v1+json' }, body: list });
  console.log(`${home}/${name}: version ${version} (${build}), ${file.size} bytes, ${file.digest}${news ? '' : ', without news'}`);
})();
