"""Fishy Business in big quiet pixels. Takes the cut out pieces in fishy/art, throws the
painted grain away, keeps every face, and puts them on the same pixel grid as Stack Shack:
one pixel is 2.5 units wide, so an iPad shows 590 x 410 of them.
python3 tools/art/calm.py [cats common letters reliefs]   (no name: everything)
Every piece comes in the sizes the game really shows (fishy-sizes.json), never stretched."""
import collections, json, os, sys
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
    L = oklab(cell.reshape(-1, 3)).reshape(H, W, n * n, 3) * np.array([1, 1.4, 1.4]); pick = np.concatenate([np.exp(-((l[:, :, :, None] - l[:, :, None]) ** 2).sum(4) / .004).sum(3).argmax(2) for l in np.array_split(L, max(1, H // 48))])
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

def calmer(pieces, name):
    """Lids, signs and boards that were painted over with quieter surfaces, exactly in place on their guides."""
    places = json.load(open(ROOT + '/docs/look/fishy-business/new/calm/places.json'))
    for sheet, (z, bookname, keys) in SHEETS_TO_CALM.items():
        path = f'{CALM}things/{sheet}.png'
        if bookname != name or not os.path.exists(path): continue
        q = keyed(path); print(' ', sheet, 'painted over')
        for key in keys:
            if key not in pieces: continue
            x, y, w, h, s = places[sheet][key]; p = q[y:y + h * z, x:x + w * z]
            pieces[key] = [(p[::z, ::z].copy() if abs(t - s) < .006 else clean(p.copy(), z * s / t, 18, 14, False, calm=2)[0], t, *rest) for _, t, *rest in pieces[key]]
def pack(pieces, name, width=1024):
    """pieces: name -> list of (picture, size it is made for, x, y, painted width, painted height)."""
    if name in ('alley', 'river', 'catfish', 'common'): calmer(pieces, name)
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
            if who == 'fish': continue    # his face comes with the lake now
            if who in ('dish', 'plate', 'lid'): out[key] = [(clean(q, G / s, 16, 26)[0], s, ox, oy, w, h) for s in sorted({1., 1.16, *([.72] if who != 'dish' else [])})]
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
# Sheets to be painted over: every piece stays exactly where it is, only its surface gets quieter.
SHEETS_TO_CALM = {
    'dishes-alley': (2, 'alley', [k + '/' + w for k in ('dish', 'plate', 'lid') for w in ('left', 'middle', 'right', 'mine')]),
    'dishes-river': (2, 'river', [k + '/' + w for k in ('dish', 'plate', 'lid') for w in ('left', 'middle', 'right', 'mine')]),
    'dishes-lake': (2, 'catfish', [k + '/' + w for k in ('dish', 'plate', 'lid') for w in ('left', 'middle', 'right', 'mine')]),
    'signs': (2, 'common', ['ui/title', 'ui/green', 'ui/red', 'ui/plank', 'ui/banner', 'ui/bubble', 'ui/tag', 'ui/coin', 'ui/crown', 'ui/badge', 'ui/arrow', 'ui/bell', 'ui/tick', 'ui/cross', 'ui/mirror']),
    'boards': (2, 'common', ['ui/crate', 'ui/menu', 'ui/card', 'ui/notebook']),
    'tools': (2, 'common', ['ui/shake', 'ui/sniff', 'ui/knock', 'ui/lemon', 'ui/cotton', 'ui/musicbox', 'ui/candle', *('mark/' + m for m in ('soft', 'hard', 'wet', 'nothing', 'sea', 'stink', 'still', 'scratch', 'wobble'))]),
}
def guides():
    places = {}
    for name, (z, bookname, keys) in SHEETS_TO_CALM.items():
        info = json.load(open(f'{OUT}{bookname}.json'))['pieces']; o = np.zeros((1024, 1536, 4), np.uint8); o[...] = (255, 0, 255, 255); x = y = 16; row = 0; places[name] = {}
        for key in keys:
            n, sx, sy, w, h, s, *_ = info[key][-1]; im = np.asarray(Image.open(f'{OUT}{bookname}-{n}.webp').convert('RGBA'))[sy:sy + h, sx:sx + w].repeat(z, 0).repeat(z, 1)
            if x + im.shape[1] > 1524: x, y, row = 16, y + row + 18, 0
            if y + im.shape[0] > 1016: raise SystemExit(f'{name}: {key} does not fit')
            m = im[..., 3] > 0; o[y:y + im.shape[0], x:x + im.shape[1]][m] = im[m]; places[name][key] = [x, y, w, h, s]; x += im.shape[1] + 18; row = max(row, im.shape[0])
        Image.fromarray(o[..., :3]).save(f'{NEW}calm/{name}-guide.png', optimize=True); print(name, len(keys), 'bottom', y + row)
    json.dump(places, open(NEW + 'calm/places.json', 'w'), indent=0)
def keyed(path):
    """Takes the magenta away. True pixels have hard edges, so there's nothing in between."""
    a = np.asarray(Image.open(path).convert('RGB')).astype(np.float32); m = np.minimum(a[..., 0], a[..., 2]) - a[..., 1]
    return np.dstack([a, np.where(m > 95, 0, 255)]).astype(np.uint8)
def things(path, join=9, least=60):
    """Every thing on a sheet by itself, row by row and from left to right: (picture, x, y)."""
    q = keyed(path); lab, n = nd.label(nd.binary_dilation(q[..., 3] > 0, iterations=join)); out = []
    for i, box in enumerate(nd.find_objects(lab)):
        m = (lab[box] == i + 1) & (q[box][..., 3] > 0)
        if m.sum() < least: continue
        ys, xs = np.flatnonzero(m.any(1)), np.flatnonzero(m.any(0)); p = np.dstack([q[box][..., :3], m * 255]).astype(np.uint8)[ys[0]:ys[-1] + 1, xs[0]:xs[-1] + 1]
        out.append((p, box[1].start + int(xs[0]), box[0].start + int(ys[0])))
    rows = []
    for t in sorted(out, key=lambda t: t[2] + t[0].shape[0] / 2):
        mid = t[2] + t[0].shape[0] / 2
        if rows and abs(mid - rows[-1][0]) < rows[-1][1] * .5: rows[-1][2].append(t)
        else: rows.append((mid, t[0].shape[0], [t]))
    return [sorted(r[2], key=lambda t: t[1]) for r in rows]
def put(out, key, q, f, k=20, line=False, sr=16): p, _ = clean(q, f, k, sr, line, calm=2.5); out[key] = [(p, 1, 0, 0, p.shape[1] * G, p.shape[0] * G)]
CALM = ROOT + '/docs/look/fishy-business/calm/'
def twice(q):
    """Twice as big, with clean slopes instead of stairs."""
    e = np.pad(q, ((1, 1), (1, 1), (0, 0)), mode='edge').astype(int); c, up, down, left, right = e[1:-1, 1:-1], e[:-2, 1:-1], e[2:, 1:-1], e[1:-1, :-2], e[1:-1, 2:]
    same = lambda u, v: (u == v).all(2, keepdims=True); plain = same(up, down) | same(left, right); o = np.zeros((q.shape[0] * 2, q.shape[1] * 2, 4), int)
    for (y, x), (u, v) in {(0, 0): (left, up), (0, 1): (up, right), (1, 0): (left, down), (1, 1): (down, right)}.items(): o[y::2, x::2] = np.where(~plain & same(u, v), u, c)
    return o.astype(np.uint8)
def regrid(q, at=(0, 0), k=30, z=3, line=False):
    """From the painter's pixels (z big) to the game's (2.5 big), without uneven rows. Gives the picture and where it lies."""
    small, (x, y) = clean(q, z, k, 14, False, at, calm=1.5); big = twice(twice(small)); f = G * 4 / z
    p, (u, v) = clean(big, f, k, 6, line, (x * 4, y * 4), calm=1.5)
    return p, u * G, v * G
# What moves, and where it is in his pictures: name -> box around it. Looked up by hand on the sheets.
HANG = {'alley': {**{f'lamp/{i}': box for i, box in enumerate([(530, 95, 615, 225), (636, 128, 704, 232), (728, 158, 782, 242), (803, 168, 843, 235), (857, 174, 898, 236), (953, 183, 988, 232), (998, 177, 1040, 238), (1048, 165, 1096, 244), (1105, 140, 1172, 238), (1270, 228, 1350, 350)])},
                  'fish': (710, 0, 1125, 172), 'net': (1430, 302, 1536, 465), **{f'squid/{i}': box for i, box in enumerate([(24, 135, 73, 295), (76, 150, 117, 308), (117, 150, 157, 312), (157, 150, 197, 316), (197, 150, 245, 325)])}, 'dots': (900, 212, 1012, 276), 'ours': (1395, 768, 1536, 1012)}}
CAST = {'alley': {'cook': (315, 262, 500, 425), 'look-left': (420, 60, 480, 132), 'look-right': (480, 86, 535, 146), 'wave': (1300, 70, 1384, 190), 'sleep': (1384, 90, 1480, 190), 'trade': (995, 300, 1230, 475)}}
def boxed(path, places):
    q = keyed(path); out = {}
    for key, (x0, y0, x1, y1) in places.items():
        p = q[y0:y1, x0:x1]; m = p[..., 3] > 0
        lab, n = nd.label(nd.binary_dilation(m, iterations=2)); size = nd.sum(m, lab, range(1, n + 1)) if n else [0]
        if key != 'dots': m &= np.isin(lab, 1 + np.flatnonzero(np.asarray(size) > max(size) * .22)); p = np.dstack([p[..., :3], m * 255]).astype(np.uint8)
        if not m.any(): print('  nothing at', key); continue
        ys, xs = np.flatnonzero(m.any(1)), np.flatnonzero(m.any(0)); out[key] = (p[ys[0]:ys[-1] + 1, xs[0]:xs[-1] + 1].copy(), x0 + int(xs[0]), y0 + int(ys[0]))
    return out
def apart(path, join=4, least=30):
    """Everything on a sheet by itself: (picture, x, y). On these sheets nothing touches."""
    q = keyed(path); lab, n = nd.label(nd.binary_dilation(q[..., 3] > 0, iterations=join)); out = []
    for i, box in enumerate(nd.find_objects(lab)):
        m = (lab[box] == i + 1) & (q[box][..., 3] > 0)
        if m.sum() < least: continue
        ys, xs = np.flatnonzero(m.any(1)), np.flatnonzero(m.any(0)); out.append((np.dstack([q[box][..., :3], m * 255]).astype(np.uint8)[ys[0]:ys[-1] + 1, xs[0]:xs[-1] + 1], box[1].start + int(xs[0]), box[0].start + int(ys[0])))
    return sorted(out, key=lambda t: t[1] + t[0].shape[1] / 2)
def rows_of(path, rows, cols):
    """A sheet of figures: rows of poses, every row cut to the box all its poses share."""
    q = keyed(path); cw, ch = q.shape[1] / cols, q.shape[0] / rows; out = []
    for r in range(rows):
        cell = [q[round(r * ch):round((r + 1) * ch), round(c * cw):round((c + 1) * cw)] for c in range(cols)]; high, wide = min(c.shape[0] for c in cell), min(c.shape[1] for c in cell); cell = [c[:high, :wide] for c in cell]
        m = np.max([c[..., 3] for c in cell], 0) > 0; ys, xs = np.flatnonzero(m.any(1)), np.flatnonzero(m.any(0)); out.append([c[ys[0]:ys[-1] + 1, xs[0]:xs[-1] + 1] for c in cell])
    return out
# The bridge on the river: where the cats walk. Its railing goes in front of them.
ARCH = [(985, 212), (1040, 186), (1080, 170), (1120, 156), (1160, 147), (1200, 141), (1240, 139), (1280, 141), (1320, 148), (1360, 162), (1400, 180)]
SKY = {'river': (980, 116, 1060, 170, 212), 'catfish': (740, 0, 940, 180, 120)}
TALL = {'river': ((0, 690, 240, 924), (1418, 664, 1536, 912)), 'catfish': ((12, 740, 142, 944),)}
EDGE = {'alley': 301, 'river': 302, 'catfish': 307}
def wet(place, a):
    """Where the ground mirrors the light: street or water in red, the table in green. Blue: how far away it is."""
    r, g, b = (a[..., i].astype(int) for i in range(3)); Y, X = np.mgrid[:a.shape[0], :a.shape[1]]; lum = (r + g + b) / 3; edge = {'alley': 752, 'river': 754, 'catfish': 766}[place]
    if place == 'alley': street = (b > r + 10) & (lum < 74) & (Y > 330) & (Y < edge); seed = (600, 768)
    if place == 'river': street = (g > r + 14) & (b > r + 14) & (Y > 236) & (Y < edge); seed = (600, 768)
    if place == 'catfish': street = (b >= r) & (lum < 90) & (Y > 470) & (Y < edge); seed = (700, 768)
    lab, n = nd.label(nd.binary_opening(street, iterations=2)); street = lab == lab[seed]; street = nd.binary_closing(street, iterations=5) & (Y < edge)
    table = (r > b + 8) & (lum < (78 if place == 'alley' else 130)) & (Y > edge + 4); table = nd.binary_opening(nd.binary_closing(table, iterations=3), iterations=4); m = np.dstack([street, table, np.zeros_like(table)]).astype(np.uint8) * 255
    # From the end of the street, or the far bank, towards us. Our table and the awning above us are near.
    if place == 'alley':
        near = np.maximum(abs(X - 900) / 900, (Y - 325) / 430).clip(0, 1); far = 1 - .74 * near ** .8
        top = (r > 110) & (Y < 100); lab, n = nd.label(nd.binary_dilation(top, iterations=2)); ours = np.isin(lab, np.unique(lab[0])[1:]); far[nd.binary_erosion(ours, iterations=1, border_value=1)] = 0
    else: near = np.maximum(((Y - 240) / 500).clip(0, 1) ** .7, ((abs(X - 860) - 300) / 640).clip(0, 1) * (.75 if place == 'river' else .2)); far = 1 - .76 * near
    if place == 'catfish':
        # He's close and huge. We always see his face clearly.
        far *= .8; him = nd.binary_dilation(keyed(CALM + 'catfish/fish.png')[..., 3] > 0, iterations=5) & (abs(X - 768) < 560); far[him] = .3
    far[Y > edge] = 0; m[..., 2] = far * 255
    Image.fromarray(m).resize((614, 410), Image.NEAREST).save(f'{OUT}{place}-wet.png', optimize=True); print(place, 'wet', round(float(street.mean()) * 100), '%', round(float(table.mean()) * 100), '%')
def scene(place, out):
    folder = CALM + place + '/'; one = lambda p, x, y: [(p, 1, x, y, p.shape[1] * G, p.shape[0] * G)]; there = lambda n: os.path.exists(folder + n + '.png'); number = {}
    def name(kind): number[kind] = number.get(kind, -1) + 1; return f'{place}/{kind}/{number[kind]}'
    def poses(kind, files, wanted=lambda x, y: True):
        """Three sheets, three poses. Everything is cut from all of them with the same box."""
        sheets = [keyed(f) for f in files]; every = np.max([q[..., 3] for q in sheets], 0) > 0; lab, n = nd.label(nd.binary_dilation(every, iterations=3))
        for i, box in enumerate(nd.find_objects(lab)):
            if (every[box] & (lab[box] == i + 1)).sum() < 200 or not wanted((box[1].start + box[1].stop) / 2, box[0].stop): continue
            thing = name(kind)
            for pose, q in enumerate(sheets): p = q[box].copy(); p[lab[box] != i + 1, 3] = 0; out[f'{thing}/{pose}'] = one(*regrid(p, (box[1].start, box[0].start), 22))
    if there('still'):
        a = np.asarray(Image.open(folder + 'still.png').convert('RGB')); wet(place, a); q = np.dstack([a, np.full(a.shape[:2], 255, np.uint8)]); p, _, _ = regrid(q, k=72); cut = EDGE[place]
        # Behind the table and the table itself are two pictures: on a wide phone the far one slides down, so that you still see it all.
        usual = np.stack([max(map(tuple, row), key=collections.Counter(map(tuple, row)).get) for row in p[:, 150:420].tolist()]).astype(np.uint8)
        table = p[cut:].copy(); out[place + '/table'] = one(table, 0, cut * G); out[place + '/plank'] = one(np.repeat(usual[cut:, None], 8, 1), 0, cut * G); p = p[:cut].copy()
        for x0, y0, x1, y1 in TALL.get(place, ()): u, v, w = int(x0 / G), int(y0 / G), int(np.ceil(x1 / G)); p[v:cut, u:w] = usual[v:cut, None]
        out[place + '/still'] = one(p, 0, 0)
        # Sun and moon shine by themselves.
        if place in SKY:
            x0, y0, x1, y1, least = SKY[place]; q = a[y0:y1, x0:x1]; m = q.astype(int).sum(2) > least * 3; lab, n = nd.label(m); m = lab == 1 + int(np.argmax(nd.sum(m, lab, range(1, n + 1)))); ys, xs = np.flatnonzero(m.any(1)), np.flatnonzero(m.any(0))
            out[place + '/over/sky'] = one(*regrid(np.dstack([q, m * 255]).astype(np.uint8)[ys[0]:ys[-1] + 1, xs[0]:xs[-1] + 1], (x0 + int(xs[0]), y0 + int(ys[0])), 12))
        if place == 'river':
            Y, X = np.mgrid[:a.shape[0], :a.shape[1]]; deck = np.interp(X, *zip(*ARCH)); lum = a.mean(2); r, b = a[..., 0].astype(int), a[..., 2].astype(int)
            m = (Y > deck - 34) & (Y < deck + 12) & (X > 978) & (X < 1404) & ((lum < 118) | (r > b + 74) & (lum < 150)); rail = np.dstack([a, m * 255]).astype(np.uint8); ys, xs = np.flatnonzero(m.any(1)), np.flatnonzero(m.any(0)); out[place + '/over/bridge'] = one(*regrid(rail[ys[0]:ys[-1] + 1, xs[0]:xs[-1] + 1], (int(xs[0]), int(ys[0])), 14))
        # What stands on the table and is taller than its edge goes in front of the cats.
        for i, (x0, y0, x1, y1) in enumerate(TALL.get(place, ())):
            q = a[y0:y1, x0:x1].astype(int); key = q[..., 0] << 16 | q[..., 1] << 8 | q[..., 2]; back = a[y0:y1, 260:1250].astype(int); known = np.unique(back[..., 0] << 16 | back[..., 1] << 8 | back[..., 2]); m = np.isin(key, known) & (q.sum(2) > 100)
            lab, n = nd.label(m); rim = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]])); water = nd.sum((q[..., 1] > q[..., 0] + 14) & (q[..., 2] > q[..., 0] + 14), lab, range(1, n + 1)) / np.maximum(1, nd.sum(m, lab, range(1, n + 1))) if n else []; size = nd.sum(m, lab, range(1, n + 1)) if n else []
            out_ = np.isin(lab, rim[rim > 0]) | np.isin(lab, 1 + np.flatnonzero((np.asarray(water) > .9) & (np.asarray(size) > 400))); m = ~out_; lab, n = nd.label(m); m = lab == 1 + int(np.argmax(nd.sum(m, lab, range(1, n + 1))))
            out[name('tall')] = one(*regrid(np.dstack([a[y0:y1, x0:x1], m * 255]).astype(np.uint8), (x0, y0), 24))
    if there('fish'):
        # The big fish comes straight from the painting. All his faces share one palette, and only what changes gets cut out.
        q = [keyed(folder + n + '.png')[:486] for n in ('fish', 'fish-blink', 'fish-angry', 'fish-open', 'fish-left', 'fish-right') if there(n)]; big = clean(np.concatenate(q), G, 26, 26, False, calm=3)[0]; high = big.shape[0] / len(q); part = [big[round(i * high):round((i + 1) * high)] for i in range(len(q))]
        body = part[0]; ys = np.flatnonzero((body[..., 3] > 0).any(1)); top = ys[0]; body = body[top:].copy(); out[place + '/fish'] = one(body, 0, top * G)
        # On a wide phone his whiskers go on beyond the picture.
        for side, (x0, x1) in {'left': (0, 88), 'right': (body.shape[1] - 88, body.shape[1])}.items(): out[f'{place}/over/whisker-{side}'] = one(body[:, x0:x1].copy(), x0 * G, top * G)
        for name_, p, src in zip(('blink', 'angry', 'open', 'left', 'right'), part[1:], q[1:]):
            d = (abs(src.astype(int) - q[0].astype(int)).sum(2) > 24).astype(np.uint8); d = cv2.resize(d.astype(np.float32), (body.shape[1], round(high)), interpolation=cv2.INTER_AREA) > .12; d = nd.binary_dilation(nd.binary_opening(d), iterations=2) & (p[:d.shape[0], :, 3] > 0); ys, xs = np.flatnonzero(d.any(1)), np.flatnonzero(d.any(0))
            if len(ys): x0, x1, y0, y1 = xs[0], xs[-1] + 1, ys[0], ys[-1] + 1; out[f'{place}/face/{name_}'] = one(np.dstack([p[y0:y1, x0:x1, :3], d[y0:y1, x0:x1] * 255]).astype(np.uint8), x0 * G, y0 * G)
    if there('village'): q = keyed(folder + 'village.png'); ys, xs = np.flatnonzero((q[..., 3] > 0).any(1)), np.flatnonzero((q[..., 3] > 0).any(0)); out[place + '/village'] = one(*regrid(q[ys[0]:ys[-1] + 1, xs[0]:xs[-1] + 1], (int(xs[0]), int(ys[0])), 40))
    if there('fins'):
        for q, x, y in apart(folder + 'fins.png', least=1000): out[f'{place}/under/body' if q.shape[1] > 700 else name('under/fin')] = one(*regrid(q, (x, y), 10))
    if there('hanging') and place in HANG:
        for key, (q, x, y) in boxed(folder + 'hanging.png', HANG[place]).items(): out[f'{place}/hang/{key}'] = one(*regrid(q, (x, y), 18))
    elif there('hanging'):
        for q, x, y in apart(folder + 'hanging.png', 3):
            c = q[q[..., 3] > 0][:, :3].astype(int); r, g, b = c.mean(0); p, u, v = regrid(q, (x, y), 18)
            hot = ((c[:, 0] > 225) & (c[:, 1] > 170)).mean() > .18 or ((c[:, 0] > 200) & (c[:, 1] < 140) & (c[:, 2] < 70)).mean() > .4
            if y > 700: out[name('hang/ours')] = one(p, u, v)
            elif g > r + 4:
                # A strand gets cut into short pieces, so that it can bend.
                strand = name('hang/willow'); n = max(1, round(p.shape[0] / 17)); cut = [round(i * p.shape[0] / n) for i in range(n + 1)]
                for i in range(n): out[f'{strand}/{i}'] = one(p[cut[i]:cut[i + 1]], u, v + cut[i] * G)
            elif hot: out[name('hang/lamp')] = one(p, u, v)
            else: out[name('hang/thing')] = one(p, u, v)
    if there('floating'):
        for q, x, y in apart(folder + 'floating.png'):
            r, g, b = (q[q[..., 3] > 0][:, i].mean() for i in range(3)); out[name('float/lamp' if r > 180 and g > 130 and r > b + 60 and q.shape[1] < q.shape[0] * 2 else 'tall' if y > 900 else 'float/reed' if q.shape[0] > 100 else 'float/lily')] = one(*regrid(q, (x, y), 16))
    if there('boats-3'): poses('boat', [folder + f'boats-{i}.png' for i in (1, 2, 3)])
    if there('seats'):
        for q, x, y in apart(folder + 'seats.png', least=2000): out[name('seat')] = one(*regrid(q, (x, y), 18))
    if there('cats-3') and place not in CAST: poses('cast', [folder + f'cats-{i}.png' for i in (1, 2, 3)], lambda x, y: place != 'catfish' or not 790 < x < 990)
    for i in range(3):
        if there(f'cats-{i + 1}') and place in CAST:
            for key, (q, x, y) in boxed(folder + f'cats-{i + 1}.png', CAST[place]).items(): out[f'{place}/cast/{key}/{i}'] = one(*regrid(q, (x, y), 20))
    if there('walkers') and place == 'alley':
        for who, cell in zip(('back0', 'back1', 'back2', 'front0', 'front1', 'front2'), rows_of(folder + 'walkers.png', 6, 4)):
            # Near the table they're big, at the end of the street tiny. Every size is drawn anew.
            for i, c in enumerate(cell): high, wide = c.shape[:2]; tall = 190.; out[f'{place}/walk/{who}/{i}'] = [(clean(c.copy(), high / (tall * z / G), 16, 14, False, calm=2)[0], z, 0, 0, wide * tall / high, tall) for z in (.26, .3, .35, .41, .48, .56, .66, .78, .9)]
    elif there('walkers'):
        cells = rows_of(folder + 'walkers.png', 6 if place == 'river' else 3, 4); usual = np.median([c[0].shape[0] for c in cells])
        for r, cell in enumerate(cells):
            for i, c in enumerate(cell): high, wide = c.shape[:2]; tall = round(62 * high / usual / G) * G; p = clean(c.copy(), high / (tall / G), 14, 14, False, calm=2)[0]; out[f'{place}/walk/{r}/{i}'] = one(p, 0, 0)
    if there('koi'):
        for r, cell in enumerate(rows_of(folder + 'koi.png', 3, 4)):
            for i, c in enumerate(cell): high, wide = c.shape[:2]; long = 100.; out[f'{place}/koi/{r}/{i}'] = [(clean(c.copy(), wide / (long * z / G), 12, 14, False, calm=2)[0], z, 0, 0, long, high * long / wide) for z in (.55, .7, .85, 1)]
def world():
    out = {}
    for place in ('alley', 'river', 'catfish'): scene(place, out)
    pack(out, 'world') if out else None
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
def loading():
    """While it loads: somebody peeks out from under the golden lid. 8 frames in the game's own pixels."""
    info = json.load(open(OUT + 'alley.json'))['pieces']; W, H = 110, 96
    def small(key): n, x, y, w, h, *_ = min(info[key], key=lambda p: p[5]); return Image.open(f'{OUT}alley-{n}.webp').convert('RGBA').crop((x, y, x + w, y + h))
    plate, lid = small('plate/middle'), small('lid/middle'); strip = Image.new('RGBA', (W * 8, H)); left = (W - lid.width) // 2; low = H - 13
    for i in range(8):
        f = Image.new('RGBA', (W, H)); a = 15 * np.sin(i / 8 * np.pi) ** 2; f.alpha_composite(plate, ((W - plate.width) // 2, H - plate.height - 1)); big = Image.new('RGBA', (W, H)); big.alpha_composite(lid, (left, low - lid.height))
        turned = np.asarray(big.resize((W * 5, H * 5), Image.NEAREST).rotate(a, Image.NEAREST, center=((left + 3) * 5, low * 5)))[2::5, 2::5] if a > .1 else np.asarray(big)
        if a > 3:
            # Dark below the lid, and two eyes in it.
            y1 = low - 1; dark = np.zeros((H, W, 4), np.uint8)
            for x in range(left + 8, left + lid.width - 8): up = int((x - left - 3) * np.tan(np.radians(a))); dark[max(0, y1 - up):y1 + 3, x] = (18, 12, 18, 255)
            open_ = max(1, round(a / 4))
            for x in (62, 78): dark[y1 - 3 - open_:y1 - 3 + open_, x - 4:x + 5] = (255, 214, 60, 255); dark[y1 - 3 - open_:y1 - 3 + open_, x - 1:x + 1] = (18, 12, 18, 255); dark[[y1 - 3 - open_, y1 - 4 + open_], x - 4] = dark[[y1 - 3 - open_, y1 - 4 + open_], x + 4] = (18, 12, 18, 255)
            f.alpha_composite(Image.fromarray(dark))
        f.alpha_composite(Image.fromarray(turned)); strip.alpha_composite(f, (i * W, 0))
    strip.save(ART + 'loading.webp', lossless=True, quality=100, method=6); print('loading', os.path.getsize(ART + 'loading.webp') // 1024, 'KB'); return strip
if __name__ == '__main__':
    for t in sys.argv[1:] or ['cats', 'common', 'letters', 'reliefs']: {'cats': cats, 'common': common, 'letters': letters, 'reliefs': reliefs, 'world': world, 'guides': guides, 'loading': loading}[t]()
