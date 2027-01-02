/* ---------- Where profiles are kept ----------
   How somebody signs in, and where the records of their devices are (sync.js says what is in them). Everything here either works
   or fails with a reason in e.why: off (no connection), taken (there is an account with that email), login (email and password
   don't belong together), mail (that's no email address), weak (the password is too short), often (too many tries), gone (the
   account isn't there any more, or wants a new sign-in), and other.                                                         */
const Cloud = (() => {
  const KEY = 'american-mahjong-session', SHORT = 8, ROOM = /*[claude]*/240000/*[/claude]*//*[app]*/900000/*[/app]*/, fail = why => Object.assign(new Error(why), { why }); // SHORT: a password has that many characters at least. ROOM: as large may one record be
  let who = null; try { const w = JSON.parse(Store.get(KEY)); if (w && typeof w.uid === 'string' && w.uid) who = w; } catch { /* nobody is signed in */ }
  const keep = w => { who = w; Store.set(KEY, w ? JSON.stringify(w) : ''); return w; };
  const tidy = m => { const t = String(m || '').trim().toLowerCase(); if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(t)) throw fail('mail'); return t; }, strong = p => { if (String(p || '').length < SHORT) throw fail('weak'); return String(p); };
/*[claude]*/  /* The test version keeps them in the artifact's database, which only its owner can read. Neither the email nor the password is
     in there: where a profile lies is worked out from both, slowly, so without the password nobody finds it. */
  const enc = t => new TextEncoder().encode(t), slow = async (text, salt) => { const s = crypto.subtle, k = await s.importKey('raw', enc(text), 'PBKDF2', false, ['deriveBits']); return Array.from(new Uint8Array(await s.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc(salt), iterations: 150000 }, k, 160)), x => x.toString(16).padStart(2, '0')).join(''); };
  const soon = (p, ms = 12000) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(fail('off')), ms))]).catch(e => { throw e && e.why ? e : fail(e && e.code === 'invalid_argument' ? 'other' : 'off'); });
  const sure = async p => { const s = await soon(p); if (s.metadata && s.metadata.fromCache) throw fail('off'); return s; }; // without a connection it may answer from memory, and then something missing isn't really missing
  let db = null; const base = async () => { if (!db) db = await soon(window.claude.use('db')); if (!db) throw fail('off'); return db; };
  const mailAt = async m => 'accounts/' + await slow(m, 'american-mahjong-email'), placeOf = (m, p) => slow(p, 'american-mahjong ' + m), here = (d, uid) => d.doc('profiles/' + uid), rows = (d, uid) => d.collection(`profiles/${uid}/devices`);
  async function join(mail, pass) {
    const m = tidy(mail), p = strong(pass), d = await base(), at = d.doc(await mailAt(m)), uid = await placeOf(m, p); if ((await sure(at.get())).exists) throw fail('taken');
    await soon(here(d, uid).set({ at: Date.now() })); await soon(at.set({ at: Date.now() })); return keep({ uid, mail: m });
  }
  async function enter(mail, pass) { const m = tidy(mail), d = await base(), uid = await placeOf(m, String(pass || '')); if (!(await sure(here(d, uid).get())).exists) throw fail('login'); return keep({ uid, mail: m }); }
  async function read() { const d = await base(), uid = who.uid, [a, l] = await Promise.all([sure(here(d, uid).get()), sure(rows(d, uid).get())]); if (!a.exists) throw fail('gone'); return l.docs.map(x => ({ id: x.id, data: JSON.parse(JSON.stringify(x.data() || {})) })); }
  const write = async (dev, data) => { const d = await base(); await soon(rows(d, who.uid).doc(dev).set(data)); };
  /* The account and all its records, for good */
  async function end(pass) { const d = await base(), { uid, mail } = who; if (await placeOf(mail, String(pass || '')) !== uid) throw fail('login'); for (const x of (await sure(rows(d, uid).get())).docs) await soon(rows(d, uid).doc(x.id).delete()); await soon(here(d, uid).delete()); await soon(d.doc(await mailAt(mail)).delete()); keep(null); }
  const forgot = async mail => { tidy(mail); throw fail('test'); }, can = () => !!(window.claude && window.claude.use && window.crypto && crypto.subtle);
/*[/claude]*//*[app]*/  /* The apps keep them in the studio's own Firebase project: cloud.json says which one that is, and as long as it's empty nobody can
     sign in and nothing asks them to. Google looks after the emails and passwords there. Each player has a place of their own,
     players/<who>, with one entry for each device, and only they can read or write it (cloud/firestore.rules). */
  const F = %%CLOUD_JSON%%, AUTH = F.auth || 'https://identitytoolkit.googleapis.com', PASS = F.pass || 'https://securetoken.googleapis.com', KEPT = F.kept || 'https://firestore.googleapis.com', can = () => !!(F.key && F.project);
  const MEANS = { EMAIL_EXISTS: 'taken', INVALID_LOGIN_CREDENTIALS: 'login', INVALID_PASSWORD: 'login', EMAIL_NOT_FOUND: 'login', INVALID_EMAIL: 'mail', MISSING_EMAIL: 'mail', WEAK_PASSWORD: 'weak', TOO_MANY_ATTEMPTS_TRY_LATER: 'often', RESET_PASSWORD_EXCEED_LIMIT: 'often', QUOTA_EXCEEDED: 'often', USER_DISABLED: 'gone', USER_NOT_FOUND: 'gone', TOKEN_EXPIRED: 'gone', INVALID_REFRESH_TOKEN: 'gone', INVALID_ID_TOKEN: 'gone' };
  async function call(url, o) {
    const stop = new AbortController(), t = setTimeout(() => stop.abort(), 12000); let r, x = {}; try { r = await fetch(url, { ...o, signal: stop.signal }); x = JSON.parse(await r.text() || '{}'); } catch { if (!r || r.ok) throw fail('off'); } finally { clearTimeout(t); }
    if (r.ok) return x; const e = (Array.isArray(x) ? x[0] || {} : x).error, m = String(e && (e.message || e) || '').split(/[ :]/)[0]; throw fail(MEANS[m] || ({ 401: 'gone', 403: 'gone', 404: 'none', 429: 'often' })[r.status] || (r.status >= 500 ? 'off' : 'other'));
  }
  const JSONS = { 'content-type': 'application/json' }, ask = (what, x) => call(`${AUTH}/v1/accounts:${what}?key=${F.key}`, { method: 'POST', headers: JSONS, body: JSON.stringify(x) });
  let pass = '', till = 0; const good = (p, s) => { pass = p; till = Date.now() + (+s || 3600) * 1000 - 120000; return p; }; // pass: what opens the database, for an hour. Then there is a new one for the key that the session has
  async function open() { if (pass && Date.now() < till) return pass; const x = await call(`${PASS}/v1/token?key=${F.key}`, { method: 'POST', body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: who.more }) }); if (x.refresh_token && x.refresh_token !== who.more) keep({ ...who, more: x.refresh_token }); return good(x.id_token, x.expires_in); }
  const at = (uid, more = '') => `${KEPT}/v1/projects/${F.project}/databases/(default)/documents/players/${uid}${more}`, base = async (url, method = 'GET', fields) => call(url, { method, headers: { ...JSONS, authorization: 'Bearer ' + await open() }, body: fields && JSON.stringify({ fields }) });
  const time = () => ({ integerValue: String(Date.now()) }), list = async uid => (await base(at(uid, '/devices?pageSize=300'))).documents || [], idOf = d => d.name.split('/').pop();
  async function come(what, mail, p) { const m = tidy(mail), x = await ask(what, { email: m, password: p, returnSecureToken: true }); good(x.idToken, x.expiresIn); await base(at(x.localId), 'PATCH', { at: time() }); return keep({ uid: x.localId, mail: m, more: x.refreshToken }); }
  const join = async (mail, p) => come('signUp', tidy(mail), strong(p)), enter = (mail, p) => come('signInWithPassword', mail, String(p || ' '));
  async function read() { const uid = who.uid, [l] = await Promise.all([list(uid), base(at(uid))]).catch(e => { throw e.why === 'none' ? fail('gone') : e; }); return l.map(d => { let data = {}; try { data = JSON.parse(d.fields.r.stringValue); } catch { /* not from one of us */ } return { id: idOf(d), data }; }); }
  const write = async (dev, data) => { await base(at(who.uid, '/devices/' + dev), 'PATCH', { r: { stringValue: JSON.stringify(data) }, at: time() }); };
  async function end(p) { // all entries, the place, and then the account itself
    const { uid, mail } = who, x = await ask('signInWithPassword', { email: mail, password: String(p || ' '), returnSecureToken: true }); if (x.localId !== uid) throw fail('login'); good(x.idToken, x.expiresIn);
    for (const d of await list(uid)) await base(at(uid, '/devices/' + idOf(d)), 'DELETE'); await base(at(uid), 'DELETE'); await ask('delete', { idToken: x.idToken }); pass = ''; keep(null);
  }
  const forgot = async mail => { await ask('sendOobCode', { requestType: 'PASSWORD_RESET', email: tidy(mail) }); };
/*[/app]*/  return { can, join, enter, read, write, end, forgot, leave: () => { /*[app]*/pass = ''; /*[/app]*/keep(null); }, who: () => who && { uid: who.uid, mail: who.mail || '' }, SHORT, ROOM };
})();
