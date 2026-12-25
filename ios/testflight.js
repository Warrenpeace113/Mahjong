// Once a new build has reached Apple, everyone who joined through the public link gets it: node ios/testflight.js <build>
// (Whoever is invited as an internal tester gets every build anyway.) Uses the same keys as build.sh.
const crypto = require('crypto'), { APPLE_KEY, APPLE_KEY_ID, APPLE_ISSUER_ID, APPLE_API = 'https://api.appstoreconnect.apple.com' } = process.env, ID = 'com.warrenpeace113.mahjong', PAUSE = +process.env.PAUSE || 30000;
const part = o => Buffer.from(JSON.stringify(o)).toString('base64url'), wait = ms => new Promise(r => setTimeout(r, ms));
const token = () => { const now = Math.floor(Date.now() / 1000), t = `${part({ alg: 'ES256', kid: APPLE_KEY_ID, typ: 'JWT' })}.${part({ iss: APPLE_ISSUER_ID, iat: now, exp: now + 600, aud: 'appstoreconnect-v1' })}`; return `${t}.${crypto.sign('sha256', Buffer.from(t), { key: APPLE_KEY, dsaEncoding: 'ieee-p1363' }).toString('base64url')}`; };
async function ask(method, where, data) {
  const r = await fetch(APPLE_API + where, { method, headers: { authorization: 'Bearer ' + token(), 'content-type': 'application/json' }, body: data && JSON.stringify({ data }) }), text = await r.text();
  if (!r.ok) throw new Error(`Apple said ${r.status} to ${method} ${where}: ${text.slice(0, 600)}`); return text ? JSON.parse(text).data : null;
}
(async () => {
  const [app] = await ask('GET', `/v1/apps?filter[bundleId]=${ID}`); if (!app) throw new Error('App Store Connect has no app called ' + ID);
  let build = null; for (let i = 0; i < 90; i++) { // it takes Apple some minutes to look through a build
    [build] = await ask('GET', `/v1/builds?filter[app]=${app.id}&filter[version]=${process.argv[2]}`); const state = build ? build.attributes.processingState : 'not there yet'; console.log(state); if (state === 'VALID') break; if (/INVALID|FAILED/.test(state)) throw new Error('Apple can’t use this build. The mail they sent says why.'); build = null; await wait(PAUSE);
  } if (!build) throw new Error('Apple is still looking through the build. In App Store Connect it can be added to the group by hand later.');
  const groups = (await ask('GET', `/v1/betaGroups?filter[app]=${app.id}`)).filter(g => !g.attributes.isInternalGroup); if (!groups.length) return console.log('No group for friends yet. Internal testers have the build.');
  const more = await ask('GET', `/v1/builds/${build.id}/buildBetaDetail`); await ask('PATCH', `/v1/buildBetaDetails/${more.id}`, { type: 'buildBetaDetails', id: more.id, attributes: { autoNotifyEnabled: true } });
  for (const g of groups) { await ask('POST', `/v1/betaGroups/${g.id}/relationships/builds`, [{ type: 'builds', id: build.id }]); console.log('added to ' + g.attributes.name); }
  try { await ask('POST', '/v1/betaAppReviewSubmissions', { type: 'betaAppReviewSubmissions', relationships: { build: { data: { type: 'builds', id: build.id } } } }); console.log('sent for review. Friends get it once Apple has said yes.'); } catch (e) { if (!/ 4(09|22) /.test(e.message)) throw e; console.log('no new review: ' + e.message); }
})().catch(e => { console.log(e.message); process.exit(1); });
