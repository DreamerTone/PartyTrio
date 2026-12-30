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
def folk(out):
    for sheet, names in (('folk-a', ('red', 'old', 'child', 'monger')), ('folk-b', ('lady', 'friends', 'thief', 'guard'))):
        rows = things(NEW + f'parts/{sheet}.png')
        for who, row in zip(names, rows):
            # All four steps on one floor and around one middle, so nobody jitters.
            high = max(p.shape[0] for p, *_ in row); wide = max(p.shape[1] for p, *_ in row)
            for i, (p, x, y) in enumerate(row[:4]): c = np.zeros((high, wide, 4), np.uint8); c[high - p.shape[0]:, :p.shape[1]] = p; put(out, f'folk/{who}/{i}', c, 8, 16)
def boat(out):
    awning, lantern, *_ = [None] * 3; found = [t[0] for r in things(NEW + 'parts/boat.png') for t in r]
    wide = [p for p in found if p.shape[1] > 1200]; tall = [p for p in found if p.shape[0] > 600]; lantern = [p for p in found if p.shape[1] < 200 and p.shape[0] < 300][0]
    awning, board, table = sorted(wide, key=lambda p: p.shape[0])[0], max(wide, key=lambda p: p.shape[0]), sorted(wide, key=lambda p: p.shape[0])[1]
    put(out, 'boat/awning', awning, 3, 12); put(out, 'boat/post', tall[0], 3, 8); put(out, 'boat/lantern', lantern, 3, 18)
    # Board and table are the same from left to right, so they fit every screen. The light on them is live.
    def column(q, x, high): c = q[:, x:x + 24, :3]; ys = ((np.arange(high) + .5) * len(c) / high).astype(int); return np.median(c, 1)[ys].astype(np.uint8)
    top = np.flatnonzero(board[:, 700, 3] > 0)[0]
    for key, col in (('boat/board', column(board[top:], 700, 106)), ('boat/table', column(table, 760, 110))): p = np.zeros((len(col), 16, 4), np.uint8); p[..., :3] = col[:, None]; p[..., 3] = 255; out[key] = [(p, 1, 0, 0, 16 * G, len(col) * G)]
    x = np.flatnonzero(board[2, :, 3] > 0); x = x[x < 200]; put(out, 'boat/stake', board[:, x[0]:x[-1] + 1], 3, 8)
def houses(out):
    """Plain houses. Where their windows are goes along, so the game can put them on and off."""
    panes = {}
    for i, (q, *_) in enumerate(t for r in things(NEW + 'parts/houses.png') for t in r):
        put(out, f'house/{i}', q, 3, 14); p = out[f'house/{i}'][0][0].astype(int); warm = (p[..., 3] > 0) & (p[..., 0] > 110) & (p[..., 0] > p[..., 2] * 1.5); lab, n = nd.label(warm, np.ones((3, 3)))
        panes[f'house/{i}'] = [[b[1].start, b[0].start, b[1].stop - b[1].start, b[0].stop - b[0].start] for b in nd.find_objects(lab) if (b[1].stop - b[1].start) * (b[0].stop - b[0].start) >= 6]
    return panes
def stalls(out):
    for name, (q, *_) in zip(('noodles', 'fish', 'lanterns', 'tea', 'fruit', 'masks'), (t for r in things(NEW + 'parts/stalls.png') for t in r)): put(out, 'stall/' + name, q, 3, 18)
def tunnel(out):
    for name, (q, *_) in zip(('left', 'middle', 'right'), sorted((t for r in things(NEW + 'parts/tunnel.png', 3) for t in r), key=lambda t: t[1])): put(out, 'tunnel/' + name, q, 3, 12)
def boats(out):
    for name, row in zip(('lamp', 'crates', 'children', 'rowers'), things(NEW + 'parts/boats.png', 6)):
        for i, (q, *_) in enumerate(row[:2]): put(out, f'boat/{name}/{i}', q, 3, 14)
def giant(out):
    t = [p for r in things(NEW + 'parts/catfish.png', 4) for p in r]; body = max(t, key=lambda p: p[0].shape[1]); right = sorted([p for p in t if p[1] > 1000], key=lambda p: (p[2] + p[0].shape[0] / 2, p[1]))
    put(out, 'giant/body', body[0], 3, 24)
    for name, pair in zip(('open', 'pupil', 'shut', 'angry'), (right[0:2], right[2:4], right[4:6], right[6:8])):
        for side, (q, *_) in zip('lr', sorted(pair, key=lambda p: p[1])): put(out, f'giant/{name}-{side}', q, 3, 10)
    low = [p for p in t if p[1] < 1000 and p is not body]; whiskers = sorted([p for p in low if p[2] < 600], key=lambda p: p[1]); rest = sorted([p for p in low if p[2] >= 600], key=lambda p: p[1])
    for side, (q, *_) in zip('lr', whiskers): put(out, f'giant/whisker-{side}', q, 3, 6)
    put(out, 'giant/mouth', rest[0][0], 3, 14); put(out, 'giant/tail', rest[1][0], 3, 10)
def lake(out):
    r = things(NEW + 'parts/lake.png', 5, 30); names = [['moon', 'reed/0', 'reed/1', 'reed/2'], ['lotus/0', 'lotus/1', 'lotus/2'], ['float', 'post'], ['pads/0', 'pads/1', 'pads/2'], ['hop/0', 'hop/1', 'hop/2', 'duck/0', 'duck/1'], ['splash/0', 'splash/1', 'splash/2']]
    for row, keys in zip(r, names):
        for key, (q, *_) in zip(keys, row): put(out, key, q, 3, 10)
def far(out):
    for name, r in zip(('town', 'hills', 'reeds'), things(NEW + 'parts/far.png', 3)):
        q = max(r, key=lambda t: t[0].shape[1])[0]; put(out, 'far/' + name, q, 3, 5)
def river(out):
    path = NEW + 'parts/river.png'
    if not os.path.exists(path): return
    names = json.load(open(NEW + 'parts/river.json'))    # looked at and named by hand: name -> somewhere inside it
    found = [t for r in things(path, 4, 30) for t in r]
    for key, (x, y) in names.items():
        q = min(found, key=lambda t: max(t[1] - x, 0, x - t[1] - t[0].shape[1]) + max(t[2] - y, 0, y - t[2] - t[0].shape[0]))[0]; put(out, 'river/' + key, q, 3, 14)
def world():
    out = {}; boat(out); folk(out); panes = houses(out); stalls(out); tunnel(out); boats(out); giant(out); lake(out); far(out); river(out); put(out, 'bridge', things(NEW + 'parts/bridge.png', 4)[0][0][0], 3, 8); pack(out, 'world')
    j = json.load(open(OUT + 'world.json')); j['panes'] = panes; json.dump(j, open(OUT + 'world.json', 'w'), separators=(',', ':'))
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
    for t in sys.argv[1:] or ['cats', 'common', 'letters', 'reliefs']: {'cats': cats, 'common': common, 'letters': letters, 'reliefs': reliefs, 'world': world, 'guides': guides}[t]()
