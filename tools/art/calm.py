"""Fishy Business in big quiet pixels. Takes the cut out pieces in fishy/art, throws the
painted grain away, keeps every face, and puts them on the same pixel grid as Stack Shack:
one pixel is 2.5 units wide, so an iPad shows 590 x 410 of them.
python3 tools/art/calm.py [cats common letters reliefs]   (no name: everything)
Every piece comes in the sizes the game really shows (fishy-sizes.json), never stretched."""
import json, os, sys
import numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage as nd
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from truepix import oklab
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
ART, OUT, FONT = ROOT + '/fishy/art/', ROOT + '/fishy/pix/', ROOT + '/tools/art/fonts/alfa-slab-one.ttf'
G, INK = 2.5, np.array([30, 17, 26], np.float32)

def palette(lab, k):
    """Rare colours count too: an eye is small, but it must not turn orange."""
    key = np.round(lab * [34, 52, 52]).astype(int); _, inv, n = np.unique(key, axis=0, return_inverse=True, return_counts=True); inv = inv.ravel()
    c = np.stack([np.bincount(inv, lab[:, i], len(n)) / n for i in range(3)], 1); keep = n >= (3 if len(lab) > 900 else 1); s, w = c[keep] * [1, 1.5, 1.5], n[keep] ** .42
    if not len(s): s, w = c * [1, 1.5, 1.5], n ** .42
    C = s[[w.argmax()]]
    for _ in range(min(k, len(s)) - 1): C = np.vstack([C, s[(((s[:, None] - C[None]) ** 2).sum(2).min(1) * w).argmax()]])
    for _ in range(25): q = ((s[:, None] - C[None]) ** 2).sum(2).argmin(1); C = np.array([np.average(s[q == j], axis=0, weights=w[q == j]) if (q == j).any() else C[j] for j in range(len(C))])
    return C
def flat(rgba, reach, sr):
    """Fur, grain and scratches melt into areas of one colour."""
    a = rgba[..., 3]; fill = nd.distance_transform_edt(a < 128, return_distances=False, return_indices=True); rgb = rgba[..., :3][tuple(fill)]
    return cv2.cvtColor(cv2.pyrMeanShiftFiltering(cv2.cvtColor(rgb.copy(order='C'), cv2.COLOR_RGB2BGR), reach, sr), cv2.COLOR_BGR2RGB)
def clean(rgba, f, k=26, sr=24, line=True, at=(0, 0), calm=3.5):
    """rgba: the painted piece, f: how many painted pixels become one, at: where it lies in the painting."""
    if f > 5.5:
        z = 3.6 / f; w, h = max(1, round(rgba.shape[1] * z)), max(1, round(rgba.shape[0] * z)); p = rgba.astype(np.float32); p[..., :3] *= p[..., 3:] / 255
        p = cv2.resize(p, (w, h), interpolation=cv2.INTER_AREA); p[..., :3] /= np.maximum(p[..., 3:], 1) / 255; rgba = p.clip(0, 255).astype(np.uint8); f = f * z
    a = rgba[..., 3]; rgb = flat(rgba, max(3, round(2.8 * f)), sr); h, w = a.shape; n = 5
    x0, y0 = np.floor(at[0] / f), np.floor(at[1] / f); W, H = int(np.ceil((at[0] + w) / f - x0)), int(np.ceil((at[1] + h) / f - y0))
    xs = np.floor((np.arange(W)[:, None] + x0 + (np.arange(n) + .5) / n) * f - at[0]).astype(int); ys = np.floor((np.arange(H)[:, None] + y0 + (np.arange(n) + .5) / n) * f - at[1]).astype(int)
    inside = ((ys >= 0) & (ys < h))[:, None, :, None] & ((xs >= 0) & (xs < w))[None, :, None, :]; xs, ys = xs.clip(0, w - 1), ys.clip(0, h - 1)
    cell = rgb[ys[:, None, :, None], xs[None, :, None, :]].reshape(H, W, n * n, 3); full = ((a[ys[:, None, :, None], xs[None, :, None, :]] > 127) & inside).reshape(H, W, -1).mean(2)
    # Whiskers are thinner than a pixel. They stay, and get no rim.
    body = nd.binary_opening(np.pad(full > .5, 2, mode='edge'), np.ones((3, 3)))[2:-2, 2:-2]; body = nd.binary_dilation(body) & (full > .5); al = body | (full > .34)
    lab, m = nd.label(al, np.ones((3, 3))); size = nd.sum(al, lab, range(1, m + 1)) if m else []; al = np.isin(lab, 1 + np.flatnonzero(np.asarray(size) > max(3, al.sum() * .002)))
    if not al.any(): al = full > .2
    L = oklab(cell.reshape(-1, 3)).reshape(H, W, n * n, 3) * np.array([1, 1.4, 1.4]); d = ((L[:, :, :, None] - L[:, :, None]) ** 2).sum(4); pick = np.exp(-d / .004).sum(3).argmax(2)
    small = np.take_along_axis(cell, pick[:, :, None, None].repeat(3, 3), 2)[:, :, 0]; L = oklab(small[al].astype(np.float32)); C = palette(L, k); q = ((L[:, None] * [1, 1.5, 1.5] - C[None]) ** 2).sum(2).argmin(1)
    col = np.array([np.median(small[al][q == i], 0) if (q == i).any() else [0, 0, 0] for i in range(len(C))]); m = np.full((H, W), -1); m[al] = q; dist = np.sqrt(((C[:, None] - C[None]) ** 2).sum(2))
    for _ in range(3):    # grain joins its neighbours, a drawn dot stays
        v = np.stack([nd.uniform_filter((m == i).astype(np.float32), 3) * 9 for i in range(len(C))]); best = v.argmax(0); own = np.take_along_axis(v, np.maximum(m, 0)[None], 0)[0]
        m = np.where(al & (own < calm) & (dist[np.maximum(m, 0), best] < .16), best, m)
    out = np.zeros((H, W, 4), np.uint8); out[al, :3] = col[m[al]]; out[al, 3] = 255
    if line:
        edge = body & al & ~nd.binary_erosion(np.pad(al, 1, constant_values=line == 'open'), np.ones((3, 3)) if line == 'fat' else None, border_value=1)[1:-1, 1:-1]
        if line == 'cut': edge[-1] = False    # the body goes on behind the table
        out[edge, :3] = (out[edge, :3] * .2 + INK * .8).astype(np.uint8)
    return out, (int(x0), int(y0))

def pack(pieces, name, width=1024):
    """pieces: name -> list of (picture, size it is made for, x, y, painted width, painted height)."""
    todo = sorted(((key, i, p[0]) for key, list_ in pieces.items() for i, p in enumerate(list_)), key=lambda t: (-t[2].shape[0], -t[2].shape[1])); sheets, info = [], {}
    x = y = row = 0; sheet = np.zeros((width, width, 4), np.uint8); used = 0
    for key, i, im in todo:
        h, w = im.shape[:2]
        if x + w > width: x, y, row = 0, y + row + 1, 0
        if y + h > width: sheets.append(sheet[:used]); sheet = np.zeros((width, width, 4), np.uint8); x = y = row = used = 0
        sheet[y:y + h, x:x + w] = im; _, s, ox, oy, pw, ph = pieces[key][i]; info.setdefault(key, {})[i] = [len(sheets), x, y, w, h, round(s, 3), ox, oy, pw, ph]; row = max(row, h); used = max(used, y + h); x += w + 1
    sheets.append(sheet[:used]); os.makedirs(OUT, exist_ok=True); total = 0
    for n, s in enumerate(sheets): Image.fromarray(s).save(f'{OUT}{name}-{n}.webp', lossless=True, quality=100, method=6); total += os.path.getsize(f'{OUT}{name}-{n}.webp')
    json.dump({'sheets': len(sheets), 'pieces': {k: [v[i] for i in sorted(v)] for k, v in sorted(info.items())}}, open(f'{OUT}{name}.json', 'w'), separators=(',', ':')); print(name, len(sheets), 'sheets', total // 1024, 'KB')

def book(name): return json.load(open(f'{ART}{name}.json'))
SHEETS = {}
def piece(name, key):
    n, x, y, w, h, ox, oy = book(name)['pieces'][key]; f = f"{ART}{name}{'-cats' if name in ('alley', 'river', 'catfish') else ''}-{n}.webp"
    if f not in SHEETS: SHEETS[f] = np.asarray(Image.open(f).convert('RGBA'))
    return SHEETS[f][y:y + h, x:x + w], ox, oy
SIZES = json.load(open(ROOT + '/tools/art/fishy-sizes.json'))
def cats():
    for place in ('alley', 'river', 'catfish'):
        out = {}
        for key in book(place)['pieces']:
            if key.endswith('/eyes'): continue
            q, ox, oy = piece(place, key); h, w = q.shape[:2]; who = key.split('/')[0]
            if who == 'fish': p, (x, y) = clean(q, G, 30, 26, False, (ox, oy)); out[key] = [(p, 1, x * G, y * G, p.shape[1] * G, p.shape[0] * G)]
            elif who in ('dish', 'plate', 'lid'): out[key] = [(clean(q, G / s, 16, 26)[0], s, ox, oy, w, h) for s in sorted({1., 1.16, *([.72] if who != 'dish' else [])})]
            else: p, (x, y) = clean(q, G, 26, 24, 'cut', (ox, oy)); out[key] = [(p, 1, x * G, y * G, p.shape[1] * G, p.shape[0] * G)]
        # The eyes that glow in the dark are the eyes of the straight face, to the pixel.
        for key in book(place)['pieces']:
            if not key.endswith('/eyes'): continue
            q, ox, oy = piece(place, key); face, _, fx, fy, *_ = out[key[:-4] + 'calm'][0]; m = np.zeros(face.shape[:2], bool)
            for y in range(face.shape[0]):
                for x in range(face.shape[1]):
                    u, v = int(fx + (x + .5) * G - ox), int(fy + (y + .5) * G - oy); m[y, x] = 0 <= u < q.shape[1] and 0 <= v < q.shape[0] and q[v, u, 3] > 127
            ys, xs = np.flatnonzero(m.any(1)), np.flatnonzero(m.any(0)); p = np.where(m[..., None], face, 0)[ys[0]:ys[-1] + 1, xs[0]:xs[-1] + 1]; out[key] = [(p, 1, fx + xs[0] * G, fy + ys[0] * G, p.shape[1] * G, p.shape[0] * G)]
        pack(out, place)
def common():
    out = {}
    for key in book('common')['pieces']:
        q, ox, oy = piece('common', key); h, w = q.shape[:2]; kind = key.split('/')[0]; sizes = SIZES.get(key) or {'thing': [.36, .47, .66, .79, 1.05], 'mark': [.18, .26, .34, .92], 'face': [.74]}.get(kind, [1.])
        if kind == 'thing': sizes = sorted({.36, .47, .66, .79, 1.05} | {s for s in sizes if all(abs(s / t - 1) > .07 for t in (.36, .47, .66, .79, 1.05))})
        if kind == 'mark': sizes = [.18, .26, .34, .92]
        if kind in ('face', 'paw', 'cream'): sizes = {'face': [.5, .74], 'paw': [1.], 'cream': [.29, 1.]}[kind]
        out[key] = [(clean(q, G / s, 14 if max(w, h) * s < 110 else 22, 26, 'cut' if kind in ('paw', 'cream') else True)[0], s, ox, oy, w, h) for s in sizes]
    pack(out, 'common')
def letters():
    signs = json.load(open(ART + 'letters.json')); chars = [k.split('/', 2)[2] for k in signs['pieces'] if k.startswith('letter/m/')]; out, widths = {}, {}
    for cap in (8, 9, 10, 11, 12, 13, 14, 16, 18, 20, 22, 25, 28, 32, 38):
        f = ImageFont.truetype(FONT, 800); top, low = f.getbbox('H')[1], f.getbbox('H')[3]; z = (low - top) / cap; widths[cap] = {}
        for ch in chars:
            x0, y0, x1, y1 = f.getbbox(ch); w, h = int(np.ceil((x1 - x0) / z)), int(np.ceil((max(y1, low) - top) / z)) + 1; im = Image.new('L', (int(w * z) + 1, int(h * z) + 1)); ImageDraw.Draw(im).text((-x0, -top), ch, font=f, fill=255)
            m = np.asarray(im.resize((w, h), Image.BOX)) > (112 if cap > 12 else 132); m = np.pad(m, ((1, 2), (1, 1))); rim = nd.binary_dilation(m, np.ones((3, 3))); rim |= np.roll(rim, 1, 0); shade = np.roll(m, 1, 0) & ~m
            q = np.zeros((*m.shape, 4), np.uint8); q[rim] = (26, 18, 24, 255); q[shade] = (150, 104, 70, 255) if cap > 12 else (84, 56, 48, 255); q[m] = (255, 244, 218, 255)
            if cap > 12: q[m & ~np.roll(m, 1, 0)] = (255, 255, 246, 255)
            out.setdefault('letter/' + ch, []).append((q, cap, 0, 0, q.shape[1] * G, q.shape[0] * G)); widths[cap][ch] = int(m.any(0).sum() + 1)
        widths[cap][' '] = round(cap * .42)
    pack(out, 'letters', 512); j = json.load(open(OUT + 'letters.json')); j['widths'] = widths; json.dump(j, open(OUT + 'letters.json', 'w'), separators=(',', ':'))
NEW = ROOT + '/docs/look/fishy-business/new/'
def draft():
    """Stand-ins cut out of the first painting, only until the real pieces are there."""
    a = np.asarray(Image.open(NEW + '1-boat-rain.png').convert('RGB')); out = {}
    box = {'stall/noodles': (212, 144, 408, 262), 'stall/fish': (440, 140, 628, 262), 'stall/tea': (662, 144, 842, 262), 'bridge': (836, 126, 1492, 288), 'boat/lamp/0': (926, 280, 1180, 368), 'boat/lantern': (68, 62, 180, 246), 'house/0': (280, 66, 482, 150), 'house/1': (545, 60, 700, 150), 'boat/awning': (0, 0, 1536, 48), 'boat/post-left': (0, 0, 46, 800), 'boat/post-right': (1484, 0, 1536, 800)}
    for key, (x0, y0, x1, y1) in box.items():
        q = np.dstack([a[y0:y1, x0:x1], np.full((y1 - y0, x1 - x0), 255, np.uint8)])
        if key == 'boat/lantern': Y, X = np.mgrid[:q.shape[0], :q.shape[1]]; q[..., 3] = np.where((np.abs(X - 56) < 52) & (Y > 4), 255, 0)
        p, _ = clean(q, 3, 24, 20, False); out[key] = [(p, 1, 0, 0, p.shape[1] * G, p.shape[0] * G)]
    p = np.zeros((110, 640, 4), np.uint8); p[..., 3] = 255; p[...] = (24, 24, 52, 255); p[0:4] = (74, 48, 72, 255); p[4:5] = (40, 30, 56, 255); out['boat/rail'] = [(p, 1, 0, 0, 640 * G, 110 * G)]
    p = np.zeros((112, 640, 4), np.uint8); p[...] = (124, 66, 56, 255); p[0:2] = (168, 96, 72, 255); p[22:24] = (84, 44, 48, 255); p[24:62] = (112, 58, 52, 255); p[62:64] = (76, 40, 46, 255); p[64:] = (98, 50, 50, 255); out['boat/table'] = [(p, 1, 0, 0, 640 * G, 112 * G)]
    rng = np.random.default_rng(4)
    for key, w in (('tunnel/left', 40), ('tunnel/middle', 128), ('tunnel/right', 40)):
        p = np.zeros((190, w, 4), np.uint8); p[...] = (30, 34, 66, 255)
        for r in range(0, 190, 24): p[r:r + 1] = (18, 20, 44, 255); p[r + 1:r + 2] = (40, 46, 84, 255); [p.__setitem__((slice(r, r + 24), slice(c, c + 1)), (18, 20, 44, 255)) for c in range((r // 24 % 2) * 21, w, 42)]
        if w == 40: p[:, slice(0, 8) if key.endswith('left') else slice(-8, None)] = (52, 60, 104, 255)
        out[key] = [(p, 1, 0, 0, w * G, 190 * G)]
    pack(out, 'world')
def reliefs():
    """Which way every pixel faces, for the live light. Cats and paws go on where the table or the screen cuts them off."""
    for name in ('alley', 'river', 'catfish', 'common'):
        info = json.load(open(OUT + name + '.json'))
        for n in range(info['sheets']):
            sheet = np.asarray(Image.open(f'{OUT}{name}-{n}.webp').convert('RGBA')).astype(np.float32); out = np.zeros((*sheet.shape[:2], 2), np.float32)
            for key, sizes in info['pieces'].items():
                if key.startswith(('ui/', 'fish/')) and key != 'ui/candle': continue
                for s, x, y, w, h, *_ in sizes:
                    if s != n: continue
                    q = sheet[y:y + h, x:x + w]; cut = key.split('/')[0] in ('paw', 'cream', 'kitten', 'ginger', 'black', 'tabby', 'white', 'lady', 'tiny', 'sailor', 'siamese'); q = np.pad(q, ((0, 30), (0, 0), (0, 0)), mode='edge') if cut else q
                    a = np.pad(q[..., 3], 3) > 127; lum = np.pad(q[..., :3] @ np.array([.3, .55, .15]), 3) / 255; far = max(2.5, min(24., min(h, w) * .24)); d = np.minimum(nd.distance_transform_edt(a), far) / far
                    up = nd.gaussian_filter(far * np.sqrt(np.maximum(0, 1 - (1 - d) ** 2)), .9); inside = nd.gaussian_filter(a.astype(float), 2) + 1e-3; up = up + 9 * nd.gaussian_filter(lum * a, 2) / inside
                    dy, dx = np.gradient(up); v = np.dstack([-dx, -dy, np.full(dx.shape, .8)]); v /= np.linalg.norm(v, axis=2, keepdims=True); out[y:y + h, x:x + w] = v[3:3 + h, 3:3 + w, :2]
            rgb = np.dstack([out * .5 + .5, np.full((*out.shape[:2], 1), .5)]); Image.fromarray((rgb * 255).round().clip(0, 255).astype(np.uint8)).save(f'{OUT}{name}-{n}-relief.webp', quality=88, method=6); print(name, n, 'relief', os.path.getsize(f'{OUT}{name}-{n}-relief.webp') // 1024, 'KB')
if __name__ == '__main__':
    for t in sys.argv[1:] or ['cats', 'common', 'letters', 'reliefs']: {'cats': cats, 'common': common, 'letters': letters, 'reliefs': reliefs, 'draft': draft}[t]()
