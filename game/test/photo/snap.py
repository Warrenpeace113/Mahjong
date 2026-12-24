# Turns a printed card into phone photos: a table underneath, tilt, uneven light, warm bulbs, soft focus, grain, JPEG.
# python3 snap.py CARD OUTDIR   (CARD is the path print.js wrote, without .png)
import cv2, numpy as np, sys, os
from PIL import Image
card, out = sys.argv[1], sys.argv[2]; os.makedirs(out, exist_ok=True); rng = np.random.default_rng(5)

def wood(w, h, base=(58, 92, 140)):
    y = cv2.resize(rng.random((max(2, h // 26), 5)).astype(np.float32), (w, h), interpolation=cv2.INTER_CUBIC)
    fine = cv2.resize(rng.random((h // 3, 9)).astype(np.float32), (w, h), interpolation=cv2.INTER_LINEAR)
    k = .72 + .34 * y + .16 * fine
    return np.clip(np.dstack([k * b for b in base]), 0, 255).astype(np.uint8)
def cloth(w, h, a=(236, 232, 226), b=(168, 120, 96), s=150):
    im = np.zeros((h, w, 3), np.uint8); im[:] = a; yy, xx = np.mgrid[0:h, 0:w]
    v = ((xx // s) % 2).astype(np.uint8); u = ((yy // s) % 2).astype(np.uint8)
    im = np.where((v + u)[..., None] == 2, np.array(b, np.uint8), np.where((v + u)[..., None] == 1, ((np.array(a, int) + b) // 2).astype(np.uint8), im)); return im.astype(np.uint8)
plain = lambda w, h, c=(214, 216, 220): np.full((h, w, 3), c, np.uint8)

def place(src, size, quad, table):
    w, h = size; H, W = src.shape[:2]; q = np.float32([[x * w, y * h] for x, y in quad])
    m = cv2.getPerspectiveTransform(np.float32([[0, 0], [W, 0], [W, H], [0, H]]), q)
    # shrink first when the card is drawn much smaller, so the warp doesn't skip pixels
    k = min(1, 1.15 * np.linalg.norm(q[1] - q[0]) / W)
    if k < .95: src = cv2.resize(src, None, fx=k, fy=k, interpolation=cv2.INTER_AREA); m = cv2.getPerspectiveTransform(np.float32([[0, 0], [src.shape[1], 0], [src.shape[1], src.shape[0]], [0, src.shape[0]]]), q)
    card = cv2.warpPerspective(src, m, (w, h), flags=cv2.INTER_CUBIC); mask = cv2.warpPerspective(np.full(src.shape[:2], 255, np.uint8), m, (w, h))
    sh = cv2.GaussianBlur(cv2.warpAffine(mask, np.float32([[1, 0, 18], [0, 1, 26]]), (w, h)), (0, 0), 22)
    bg = (table.astype(np.float32) * (1 - .45 * sh[..., None] / 255)); a = mask[..., None].astype(np.float32) / 255
    return bg * (1 - a) + card.astype(np.float32) * a

def light(im, ang=.6, fall=.35, tint=(1, 1, 1), gain=1.0, blur=1.0, grain=4, glare=None):
    h, w = im.shape[:2]; yy, xx = np.mgrid[0:h, 0:w].astype(np.float32); t = (xx / w * np.cos(ang) + yy / h * np.sin(ang)); t = (t - t.min()) / (t.max() - t.min())
    im = im * (gain * (1 - fall * t))[..., None] * np.float32(tint)
    if glare: gx, gy, gr = glare; im = im + (np.exp(-(((xx / w - gx) ** 2 + (yy / h - gy) ** 2 * (h / w) ** 2)) / gr ** 2) * 190)[..., None]
    if blur: im = cv2.GaussianBlur(im, (0, 0), blur)
    n = cv2.resize(rng.normal(0, 1, (h // 2, w // 2, 3)).astype(np.float32), (w, h), interpolation=cv2.INTER_LINEAR)
    return np.clip(im + n * grain, 0, 255).astype(np.uint8)
def save(name, im, q=88, exif=None):
    p = Image.fromarray(im[..., ::-1]); kw = {}
    if exif: e = Image.Exif(); e[274] = exif; kw['exif'] = e
    p.save(f'{out}/{name}.jpg', quality=q, **kw)
def fold(src): # creases between the panels
    s = src.astype(np.float32); H, W = s.shape[:2]; x = np.arange(W, dtype=np.float32)
    k = np.ones(W, np.float32)
    for c in (W / 3, 2 * W / 3): k *= 1 - .22 * np.exp(-((x - c) / (W * .004)) ** 2) - .08 * np.exp(-((x - c - W * .02) / (W * .025)) ** 2)
    return (s * k[None, :, None]).astype(np.uint8)

whole = fold(cv2.imread(card + '.png')); one = [cv2.imread(f'{card}-{i}.png') for i in (1, 2, 3)]
P, L = (3000, 4000), (4000, 3000)
save('panel', light(place(one[1], P, [(.09, .06), (.93, .045), (.96, .93), (.06, .95)], wood(*P)), tint=(.93, 1, 1.03)))
save('open', light(place(whole, L, [(.05, .13), (.95, .09), (.965, .87), (.045, .90)], wood(*L)), ang=.2, fall=.45, tint=(.72, .92, 1.0), gain=.92, blur=1.2, grain=6))
save('upright', light(place(whole, P, [(.03, .30), (.97, .325), (.965, .755), (.04, .735)], cloth(*P)), ang=2.2, fall=.3, tint=(.86, .97, 1.02), blur=1.1))
save('white', light(place(whole, L, [(.12, .22), (.86, .18), (.87, .78), (.11, .80)], plain(*L)), ang=1.2, fall=.25, blur=1.0))
a = light(place(one[0], P, [(.10, .08), (.90, .07), (.91, .92), (.08, .93)], wood(*P, base=(40, 40, 44))), ang=1.9, tint=(.95, 1, 1))
save('exif', cv2.rotate(a, cv2.ROTATE_90_COUNTERCLOCKWISE), exif=6)          # stored sideways, marked as such
save('sideways', cv2.rotate(a, cv2.ROTATE_90_COUNTERCLOCKWISE))               # stored sideways, not marked
save('poor', cv2.resize(light(place(one[2], P, [(.16, .14), (.88, .10), (.92, .90), (.12, .92)], wood(*P)), fall=.6, gain=.6, tint=(.7, .9, 1), blur=5.5, grain=11, glare=(.62, .3, .12)), None, fx=.45, fy=.45, interpolation=cv2.INTER_AREA), q=70)
save('small', cv2.resize(light(place(one[2], P, [(.06, .05), (.95, .04), (.96, .95), (.05, .96)], wood(*P)), blur=.8), None, fx=.36, fy=.36, interpolation=cv2.INTER_AREA), q=80)  # sent through a chat app
for f in sorted(os.listdir(out)): print(f, Image.open(f'{out}/{f}').size, os.path.getsize(f'{out}/{f}') // 1024, 'KB')
