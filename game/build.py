# Puts the pieces in src/ into one page: dist/app.html is the game in the phone app, dist/index.html the test version, which runs on claude.ai.
import base64, datetime, glob, hashlib, json, os, re, shutil
os.chdir(os.path.dirname(os.path.abspath(__file__)))
r = lambda f: open(f, encoding='utf8').read()
b = lambda f: base64.b64encode(open(f, 'rb').read()).decode()
strip = lambda s: '\n'.join(l for l in s.split('\n') if not l.startswith("if (typeof module !=="))
parts = {'CAPRA': b('fonts/capra.woff2'), 'JOST': b('fonts/jost.woff2'), 'LOGO': b('studio/logo.webp'), 'STUDIO': r('src/studio.js'), 'CARD': r('src/card.js'), 'ENGINE': strip(r('src/engine.js')), 'CARDS': strip(r('src/cards.js')), 'TABLE': strip(r('src/table.js')), 'STORE': r('src/store.js'), 'LIBRARY': r('src/library.js'), 'SYNC': strip(r('src/sync.js')), 'CLOUD': r('src/cloud.js'), 'SHOP': r('src/shop.js'), 'NET': r('src/net.js'), 'PHOTO': r('src/photo.js'), 'FACES': r('src/faces.js'), 'ART': '\n'.join(r(f) for f in ['src/kit.js', *sorted(glob.glob('src/sets/*.js')), 'src/art.js']), 'TUMBLE': r('src/tumble.js'), 'SOUND': r('src/sound.js'), 'UI': r('src/ui.js'), 'MENUS': r('src/menus.js'), 'PROFILE': r('src/profile.js'), 'MENUCSS': r('src/menus.css'), 'DAY': datetime.date.today().strftime('%-d %B %Y')}
# Where the apps keep the players' accounts, and how phones in different places reach each other: {"key": ..., "project": ..., "base": ..., "mail": ...}. The first three are
# from the studio's Firebase project: the web API key, the project ID and the address of its Realtime Database. mail is where players can write to. Nothing of it is a
# secret. As long as there is no key, the apps have no accounts, and nothing in them speaks of any. (CLOUD_JSON: something else for a test)
cloud = json.loads(os.environ.get('CLOUD_JSON') or r('cloud.json')); assert not cloud.get('key') or cloud.get('mail'), 'No accounts without a word on privacy, and that needs an address to write to'
parts['CLOUD'] = parts['CLOUD'].replace('%%CLOUD_JSON%%', json.dumps({k: v for k, v in cloud.items() if k not in ('mail', 'base')}))
privacy = r('studio/privacy.html').replace('{{mail}}', cloud['mail']) if cloud.get('mail') else ''; parts['PRIVACY'] = privacy if cloud.get('key') else '' # what it says is about an app with accounts
relay = cloud.get('base', ''); assert re.fullmatch(r"|https://[\w-]+(\.firebaseio\.com|\.[\w-]+\.firebasedatabase\.app)/?|http://127\.0\.0\.1:\d+/\?ns=[\w-]+", relay), 'Not the address of a Realtime Database: ' + relay
# The app runs only this one script, and talks only to the relays, to Firebase and to itself: that's where the sounds are ('self', which an iPhone calls mahjong:)
rules = "default-src 'none'; script-src 'sha256-%s'; style-src 'unsafe-inline'; font-src data:; img-src data: blob:; connect-src 'self' mahjong: https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://firestore.googleapis.com %s; base-uri 'none'; form-action 'none'"
# The studio's name and its logo belong to the game. No page is made without them, and a page that loses them doesn't run: what it needs for its
# tiles and sounds is locked with them (SHA-256 in counter mode, opened by src/studio.js)
NAME, LOGO = ['OATHWARD', 'GAMES', 'Independent Game Development Studio'], '476f9b7a1c7b56005cf0f2d9f16dd76a339269b1cc693733840b2d512ebe213f'
def seal(h):
    made, sha = re.search(r'<template id="maker"><img alt="[^"]+" src="([^"]+)"><b>([^<]+)</b><i>([^<]+)</i><small>([^<]+)</small></template>', h), lambda x: hashlib.sha256(x).digest()
    assert made and list(made.groups()[1:]) == NAME and hashlib.sha256(base64.b64decode(made[1].split(',')[1])).hexdigest() == LOGO, 'The name or the logo of Oathward Games is missing, or has been changed. The game is not made without them.'
    text, key = ('{"GLYPHS":%s,"LETTERS":%s,"SOUNDS":%s}' % (r('glyphs.json'), r('letters.json'), r('src/sounds.json'))).encode(), sha('|'.join([*made.groups()[1:], made[1]]).encode())
    return h.replace('%%SEALED%%', base64.b64encode(sha(text) + bytes(a ^ b for a, b in zip(text, b''.join(sha(key + i.to_bytes(4, 'big')) for i in range(len(text) // 32 + 1))))).decode())
def page(kind, more):
    h, other = r('src/page.html'), {'claude': 'app', 'app': 'claude'}[kind]
    for k, v in {**parts, **more}.items(): h = h.replace('%%' + k + '%%', v.strip('\n') if k in ('MENUS', 'PROFILE') else v.strip())
    left = re.search(r'%%[A-Z]+%%', h.replace('%%CSP%%', '').replace('%%SEALED%%', '')); assert not left, left
    for a, b in (('<!--', '-->'), ('/*', '*/')): # what is only for one of the two: <!--[app]-->...<!--[/app]--> in the page, /*[app]*/.../*[/app]*/ in the script
        q = lambda w: re.escape(a + '[' + w + ']' + b); h = re.sub(q(other) + '.*?' + q('/' + other), '', h, flags=re.S); h = re.sub(q(kind) + '|' + q('/' + kind), '', h)
    h = seal(h.replace('Wi-Fi', 'Wi-\u2060Fi')) # Wi-Fi: never at the end of one line and the start of the next
    if '%%CSP%%' in h:
        script = re.search(r'<script>(.*?)</script>', h, re.S).group(1)
        h = h.replace('%%CSP%%', '<meta http-equiv="Content-Security-Policy" content="' + rules % (base64.b64encode(hashlib.sha256(script.encode()).digest()).decode(), ' '.join(re.findall(r"wss://[\w.:]+", more['APP']) if not relay else ['ws://' + relay.split('/')[2]] if relay[:5] == 'http:' else ['wss://*.' + re.search(r'firebaseio\.com|firebasedatabase\.app', relay)[0]])) + '">')
    return h
# A gradient of four colors or more makes Android's emulators crash while they draw it (a pixel shader reads past its list of colors), so
# there are none. A drawn picture does the same: Kit.back in src/kit.js
for m in re.finditer(r'gradient\((?:[^()]|\([^()]*\))*\)', ''.join(r(f) for f in sorted(glob.glob('src/**/*.*', recursive=True)))):
    assert len(re.findall(r'#[0-9a-f]{3,8}\b|var\(', m[0])) < 4, 'too many colors: ' + m[0]
os.makedirs('dist', exist_ok=True)
for name, h in {'index.html': page('claude', {'APP': 'const App = null; // only the phone app has one'}), 'app.html': page('app', {'APP': r('src/line.js') + r('src/app.js').replace('%%BASE%%', relay)})}.items():
    open('dist/' + name, 'w', encoding='utf8').write(h); print(name, len(h) // 1024, 'KB')
shutil.rmtree('dist/site', ignore_errors=True)
if privacy: # the same words as a page on the web, which the stores ask for
    os.makedirs('dist/site'); open('dist/site/index.html', 'w', encoding='utf8').write(re.sub(r'%%([A-Z]+)%%', lambda m: {**parts, 'PRIVACY': privacy}[m[1]], r('studio/site.html')))
shutil.rmtree('dist/sound', ignore_errors=True); shutil.copytree('sound', 'dist/sound') # the sounds lie next to the page
app = '../app/src/main/assets' # in the repository: what both apps carry with them
if os.path.isdir(app): shutil.copy('dist/app.html', app + '/index.html'); shutil.rmtree(app + '/sound', ignore_errors=True); shutil.copytree('sound', app + '/sound')
