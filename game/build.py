# Puts the pieces in src/ into one page: dist/app.html is the game in the phone app, dist/index.html the test version, which runs on claude.ai.
import base64, datetime, glob, hashlib, os, re, shutil
os.chdir(os.path.dirname(os.path.abspath(__file__)))
r = lambda f: open(f, encoding='utf8').read()
b = lambda f: base64.b64encode(open(f, 'rb').read()).decode()
strip = lambda s: '\n'.join(l for l in s.split('\n') if not l.startswith("if (typeof module !=="))
parts = {'CAPRA': b('fonts/capra.woff2'), 'JOST': b('fonts/jost.woff2'), 'GLYPHS': r('glyphs.json'), 'LETTERS': r('letters.json'), 'CARD': r('src/card.js'), 'ENGINE': strip(r('src/engine.js')), 'CARDS': strip(r('src/cards.js')), 'TABLE': strip(r('src/table.js')), 'STORE': r('src/store.js'), 'LIBRARY': r('src/library.js'), 'NET': r('src/net.js'), 'PHOTO': r('src/photo.js'), 'FACES': r('src/faces.js'), 'ART': '\n'.join(r(f) for f in ['src/kit.js', *sorted(glob.glob('src/sets/*.js')), 'src/art.js']), 'TUMBLE': r('src/tumble.js'), 'SOUNDS': r('src/sounds.json'), 'SOUND': r('src/sound.js'), 'UI': r('src/ui.js'), 'MENUS': r('src/menus.js'), 'MENUCSS': r('src/menus.css'), 'DAY': datetime.date.today().strftime('%-d %B %Y')}
# The app runs only this one script, and talks only to the relays and to itself: that's where the sounds are ('self', which an iPhone calls mahjong:)
rules = "default-src 'none'; script-src 'sha256-%s'; style-src 'unsafe-inline'; font-src data:; img-src data: blob:; connect-src 'self' mahjong: %s; base-uri 'none'; form-action 'none'"
def page(kind, more):
    h, other = r('src/page.html'), {'claude': 'app', 'app': 'claude'}[kind]
    for k, v in {**parts, **more}.items(): h = h.replace('%%' + k + '%%', v.strip('\n') if k == 'MENUS' else v.strip())
    for a, b in (('<!--', '-->'), ('/*', '*/')): # what is only for one of the two: <!--[app]-->...<!--[/app]--> in the page, /*[app]*/.../*[/app]*/ in the script
        q = lambda w: re.escape(a + '[' + w + ']' + b); h = re.sub(q(other) + '.*?' + q('/' + other), '', h, flags=re.S); h = re.sub(q(kind) + '|' + q('/' + kind), '', h)
    h = h.replace('Wi-Fi', 'Wi-\u2060Fi') # never at the end of one line and the start of the next
    if '%%CSP%%' in h:
        script = re.search(r'<script>(.*?)</script>', h, re.S).group(1)
        h = h.replace('%%CSP%%', '<meta http-equiv="Content-Security-Policy" content="' + rules % (base64.b64encode(hashlib.sha256(script.encode()).digest()).decode(), ' '.join(re.findall(r"wss://[\w.:]+", more['APP']))) + '">')
    return h
# A gradient of four colors or more makes Android's emulators crash while they draw it (a pixel shader reads past its list of colors), so
# there are none. A drawn picture does the same: Kit.back in src/kit.js
for m in re.finditer(r'gradient\((?:[^()]|\([^()]*\))*\)', ''.join(r(f) for f in sorted(glob.glob('src/**/*.*', recursive=True)))):
    assert len(re.findall(r'#[0-9a-f]{3,8}\b|var\(', m[0])) < 4, 'too many colors: ' + m[0]
os.makedirs('dist', exist_ok=True)
for name, h in {'index.html': page('claude', {'APP': 'const App = null; // only the phone app has one'}), 'app.html': page('app', {'APP': r('src/app.js')})}.items():
    open('dist/' + name, 'w', encoding='utf8').write(h); print(name, len(h) // 1024, 'KB')
shutil.rmtree('dist/sound', ignore_errors=True); shutil.copytree('sound', 'dist/sound') # the sounds lie next to the page
app = '../app/src/main/assets' # in the repository: what both apps carry with them
if os.path.isdir(app): shutil.copy('dist/app.html', app + '/index.html'); shutil.rmtree(app + '/sound', ignore_errors=True); shutil.copytree('sound', app + '/sound')
