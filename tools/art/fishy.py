"""Cuts Fishy Business straight out of the paintings in docs/look/fishy-business.
Nothing gets redrawn: the pixels in fishy/art are the pixels of the paintings.
python3 tools/art/fishy.py [alley river catfish common letters soft light extras]   (no name: everything)
After cutting anything anew, run `light` too: it works out which way every pixel faces."""
import json, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
LOOK, OUT = ROOT + '/docs/look/fishy-business/', ROOT + '/fishy/art/'
W, H = 1536, 1024
PLACES = {'alley': ('1-rain-a.png', ('kitten', 'ginger', 'black')), 'river': ('2-river-a.png', ('tabby', 'white', 'lady')), 'catfish': ('3-catfish-b.png', ('tiny', 'sailor', 'siamese'))}
MOODS = ('cats', 'calm', 'blink', 'sell', 'talk', 'tell', 'think', 'liar', 'yum', 'yuck', 'caught', 'win')

def part(name):
    for end in ('.webp', '.png'):
        if os.path.exists(LOOK + 'parts/' + name + end): return np.asarray(Image.open(LOOK + 'parts/' + name + end).convert('RGB')).astype(np.float32)

def cut(a):
    """Takes the magenta away. Only pixels right at the edge can be see-through."""
    key = np.median(np.concatenate([a[:6].reshape(-1, 3), a[-6:].reshape(-1, 3)]), 0)
    m = np.clip((np.minimum(a[..., 0], a[..., 2]) - a[..., 1]) / max(1, min(key[0], key[2]) - key[1]), 0, 1)
    back = m > .72
    near = nd.binary_dilation(back, iterations=3)
    alpha = np.where(back, 0, np.where(near, 1 - m, 1))
    alpha = np.where(alpha < .12, 0, np.where(alpha > .9, 1, alpha))
    rgb = np.where(((alpha > 0) & near)[..., None], (a - key * (1 - alpha)[..., None]) / np.maximum(alpha, .12)[..., None], a)
    # Nothing at the edge may shine pink.
    g = rgb[..., 1:2]
    pink = near[..., None] & (np.minimum(rgb[..., :1], rgb[..., 2:]) > g + 24) & (alpha < 1)[..., None]
    rgb = np.where(pink, np.minimum(rgb, g + 24), rgb)
    # Thin white things like whiskers and cotton threads caught some of the magenta. Real pink is much redder than it's blue.
    low = np.minimum(rgb[..., 0], rgb[..., 2]); lilac = nd.binary_dilation(back, iterations=6) & (alpha > 0) & (low - rgb[..., 1] > 14) & (np.abs(rgb[..., 0] - rgb[..., 2]) < 46)
    rgb = np.where(lilac[..., None], rgb - (low - rgb[..., 1] - 6)[..., None] * np.array([1, 0, 1], np.float32), rgb)
    # Specks that belong to nothing.
    lab, n = nd.label(alpha > 0, np.ones((3, 3)))
    if n: alpha = np.where(np.isin(lab, 1 + np.flatnonzero(nd.sum(alpha > 0, lab, range(1, n + 1)) < 14)), 0, alpha)
    return np.dstack([np.clip(rgb, 0, 255) * (alpha > 0)[..., None], alpha * 255])

def trim(q, x=0, y=0):
    on = q[..., 3] > 0
    if not on.any(): return None
    ys, xs = np.flatnonzero(on.any(1)), np.flatnonzero(on.any(0))
    return q[ys[0]:ys[-1] + 1, xs[0]:xs[-1] + 1], x + int(xs[0]), y + int(ys[0])

def cells(name, columns, rows, names, loose=4):
    """One piece per cell. A piece may hang over the edge of its cell a little."""
    a = part(name)
    if a is None: return {}
    q = cut(a); h, w = q.shape[:2]; cw, ch = w / columns, h / rows
    lab, n = nd.label(nd.binary_dilation(q[..., 3] > 0, iterations=loose))
    at = nd.center_of_mass(q[..., 3] > 0, lab, range(1, n + 1)); size = nd.sum(q[..., 3] > 0, lab, range(1, n + 1))
    owner = np.zeros(n + 1, int) - 1
    for i, (y, x) in enumerate(at):
        if size[i] > 30: owner[i + 1] = int(min(y / ch, rows - 1)) * columns + int(min(x / cw, columns - 1))
    who = owner[lab]; out = {}
    for i, label in enumerate(names):
        t = trim(np.dstack([q[..., :3], np.where(who == i, q[..., 3], 0)]))
        if t is None: print('  missing', name, label); continue
        p, x, y = t; out[label] = (p, round(x - (i % columns + .5) * cw), round(y - (i // columns + .5) * ch))
    return out

def pack(pieces, name, width=2048, quality=92):
    """Everything with a name goes onto as few sheets as possible."""
    order = sorted(pieces, key=lambda k: -pieces[k][0].shape[0]); sheets, info = [], {}
    x = y = row = 0; sheet = np.zeros((2048, width, 4), np.float32)
    for k in order:
        p, ox, oy = pieces[k]; h, w = p.shape[:2]
        if x + w + 2 > width: x, y, row = 0, y + row + 2, 0
        if y + h + 2 > 2048: sheets.append(sheet); sheet = np.zeros((2048, width, 4), np.float32); x = y = row = 0
        sheet[y:y + h, x:x + w] = p; info[k] = [len(sheets), x, y, w, h, int(ox), int(oy)]; x += w + 2; row = max(row, h)
    sheets.append(sheet[:max(4, y + row)])
    os.makedirs(OUT, exist_ok=True)
    for i, s in enumerate(sheets):
        # Colour runs on a little under the see-through part, so scaling never shows a dark seam.
        a = s[..., 3] > 0; near = nd.distance_transform_edt(~a, return_distances=False, return_indices=True); rgb = s[..., :3][near[0], near[1]]; far = nd.binary_dilation(a, iterations=5)
        Image.fromarray(np.dstack([np.where(far[..., None], rgb, 0), s[..., 3]]).round().astype(np.uint8), 'RGBA').save(f'{OUT}{name}-{i}.webp', quality=quality, method=6, exact=True, alpha_quality=100)
    print(name, len(info), 'pieces on', len(sheets), 'sheets', [s.shape[:2] for s in sheets], sum(os.path.getsize(f'{OUT}{name}-{i}.webp') for i in range(len(sheets))) // 1024, 'KB')
    return info, len(sheets)

def shift(a, b, box):
    """How far b has moved against a, in whole pixels."""
    y0, y1, x0, x1 = box; f = [np.fft.fft2((q[y0:y1, x0:x1].mean(2) - q[y0:y1, x0:x1].mean()) * np.outer(np.hanning(y1 - y0), np.hanning(x1 - x0))) for q in (a, b)]
    c = np.fft.ifft2(f[0] * np.conj(f[1]) / (np.abs(f[0] * np.conj(f[1])) + 1e-3)).real; dy, dx = np.unravel_index(c.argmax(), c.shape)
    return (dy if dy < (y1 - y0) / 2 else dy - (y1 - y0)), (dx if dx < (x1 - x0) / 2 else dx - (x1 - x0))

def plate(painting, empty):
    """The painting itself, and only where something was taken away the new part."""
    dy, dx = shift(painting, empty, (0, 160, 0, W)); empty = np.roll(empty, (dy, dx), (0, 1))
    soft = [nd.gaussian_filter(q, (5, 5, 0)) for q in (painting, empty)]
    gone = nd.binary_opening(np.abs(soft[0] - soft[1]).max(2) > 22, iterations=3)
    lab, n = nd.label(nd.binary_dilation(gone, iterations=10)); size = nd.sum(gone, lab, range(1, n + 1))
    gone = nd.binary_fill_holes(np.isin(lab, 1 + np.flatnonzero(size > 2500)))
    k = nd.gaussian_filter(gone.astype(np.float32), 4)[..., None]; k = np.clip(k * 2, 0, 1)
    print('  moved', (dy, dx), 'new part', round(float(gone.mean()) * 100), '%')
    return painting * (1 - k) + empty * k, gone

def place(name):
    file, cats = PLACES[name]; painting = np.asarray(Image.open(LOOK + file).convert('RGB')).astype(np.float32)
    empty = part(name + '/empty'); base = part(name + '/cats')
    if empty is None or base is None: return print(name, 'not painted yet')
    q, _ = plate(painting, empty); q0 = q.copy()
    os.makedirs(OUT, exist_ok=True)
    Image.fromarray(q.round().clip(0, 255).astype(np.uint8)).save(f'{OUT}{name}.webp', quality=93, method=6)
    life(name, q)
    print(name, 'plate', os.path.getsize(f'{OUT}{name}.webp') // 1024, 'KB')
    # Where each cat sits: three big bodies from left to right.
    c0 = cut(base); lab, n = nd.label(c0[..., 3] > 0); size = nd.sum(c0[..., 3] > 0, lab, range(1, n + 1)); big = np.argsort(-size)[:3]
    middle = sorted(nd.center_of_mass(lab == i + 1)[1] for i in big); gaps = []
    for l, r in zip(middle, middle[1:]):
        col = (c0[..., 3] > 0).sum(0)[int(l):int(r)]; low = np.flatnonzero(col == col.min()); gaps.append(int(l) + int(low[len(low) // 2]))
    edges = [0, *gaps, W]; pieces = {}
    for mood in MOODS:
        a = part(name + '/' + mood)
        if a is None: continue
        q = cut(a)
        # A paw may reach over to the neighbour: whole bodies count, not columns.
        lab, n = nd.label(q[..., 3] > 0); at = nd.center_of_mass(q[..., 3] > 0, lab, range(1, n + 1))
        who = np.array([-1] + [int(np.searchsorted(gaps, x)) for _, x in at])[lab]
        for i, cat in enumerate(cats):
            t = trim(np.dstack([q[..., :3], np.where(who == i, q[..., 3], 0)]))
            if t: pieces[cat + '/' + mood] = t
    # When the lanterns go out only the eyes are left: that's where an open and a closed face differ.
    a, b = part(name + '/calm'), part(name + '/blink')
    if a is not None and b is not None:
        q = cut(a); new = np.abs(nd.gaussian_filter(a, (2, 2, 0)) - nd.gaussian_filter(b, (2, 2, 0))).max(2) > 34; new &= q[..., 3] > 200
        for i, cat in enumerate(cats):
            p, x, y = pieces[cat + '/calm']; m = np.zeros(new.shape, bool); m[y + int(p.shape[0] * .12):y + int(p.shape[0] * .5), x:x + p.shape[1]] = True; m &= new
            m = nd.binary_closing(nd.binary_opening(m, iterations=1), iterations=5); lab, n = nd.label(m); size = nd.sum(m, lab, range(1, n + 1)); m = np.isin(lab, 1 + np.argsort(-size)[:2])
            light = q[..., :3].max(2); t = trim(np.dstack([q[..., :3], 255. * (nd.binary_erosion(m, iterations=1) & (light > 60))]))
            if t: pieces[cat + '/eyes'] = t
    d = cells(name + '/dishes', 4, 3, [f'{k}/{w}' for k in ('dish', 'plate', 'lid') for w in ('left', 'middle', 'right', 'mine')])
    pieces.update(d)
    # The giant catfish has three more faces. Only what changed is laid over the painting.
    for face in ('blink', 'angry', 'open'):
        a = part(name + '/fish-' + face)
        if a is None: continue
        dy, dx = shift(q0, a, (0, 330, 0, W)); a = np.roll(a, (dy, dx), (0, 1)); soft_ = [nd.gaussian_filter(v, (4, 4, 0)) for v in (q0, a)]
        new = nd.binary_opening(np.abs(soft_[0] - soft_[1]).max(2) > 13, iterations=2); new[755 if face == 'open' else 620:] = False; lab, n = nd.label(nd.binary_dilation(new, iterations=8)); size = nd.sum(new, lab, range(1, n + 1))
        new = nd.binary_fill_holes(np.isin(lab, 1 + np.flatnonzero(size > 900))); k = np.clip(nd.gaussian_filter(new.astype(np.float32), 4) * 1.6, 0, 1); print('  fish', face, 'moved', (int(dy), int(dx)), 'covers', round(float(new.mean()) * 100, 1), '%')
        pieces['fish/' + face] = trim(np.dstack([a, np.round(k * 255)]))
    info, n = pack(pieces, name + '-cats')
    json.dump({'sheets': n, 'edges': edges, 'pieces': info}, open(f'{OUT}{name}.json', 'w'), separators=(',', ':'))

def ellipse(x, y, rx, ry): Y, X = np.mgrid[:256, :384]; return np.clip(1.6 * (1 - ((X * 4 + 2 - x) / rx) ** 2 - ((Y * 4 + 2 - y) / ry) ** 2), 0, 1)
def area(points):
    from PIL import ImageDraw
    m = Image.new('L', (384, 256)); ImageDraw.Draw(m).polygon([(x / 4, y / 4) for x, y in points], fill=255); return nd.gaussian_filter(np.asarray(m) / 255., 3)
# What hangs and sways (x, y, half width, half height, how much), and where water and wet stones mirror the light.
LIFE = {
    'alley': dict(sway=[(573, 150, 46, 74, 1), (671, 172, 38, 60, .9), (756, 192, 32, 48, .8), (824, 196, 26, 38, .7), (879, 200, 24, 34, .6), (969, 208, 22, 32, .6), (1015, 204, 24, 34, .6), (1070, 200, 30, 44, .7), (1136, 184, 36, 56, .85), (1311, 280, 46, 74, 1), (905, 92, 250, 90, .55), (52, 230, 30, 90, .7), (98, 230, 26, 90, .8), (142, 230, 26, 90, .7), (187, 230, 26, 90, .8), (222, 230, 26, 90, .7), (1490, 390, 56, 110, .5), (390, 160, 80, 44, .35)],
                  water=[([(470, 372), (985, 372), (1190, 752), (330, 752)], 1), ([(110, 762), (1400, 762), (1400, 1024), (110, 1024)], .35)]),
    'river': dict(sway=[(20, 330, 40, 170, .9), (60, 190, 60, 160, .6), (240, 60, 70, 120, .7), (340, 80, 70, 130, .8), (440, 90, 60, 130, .8), (560, 60, 60, 110, .8), (640, 50, 60, 100, .75), (720, 50, 50, 110, .8), (50, 240, 34, 50, .8), (320, 285, 30, 40, .4), (1426, 146, 34, 50, .8), (170, 270, 80, 56, .3)],
                  water=[([(0, 225), (1536, 225), (1536, 760), (0, 760)], 1)], blue=True),
    'catfish': dict(sway=[(55, 335, 44, 78, .9), (115, 312, 28, 46, .7), (181, 396, 50, 88, 1), (249, 386, 28, 46, .7), (1287, 384, 28, 46, .7), (1371, 402, 48, 86, 1), (1421, 346, 28, 46, .7), (1482, 330, 44, 78, .9), (70, 170, 110, 150, .5), (200, 110, 70, 110, .5), (1440, 80, 110, 110, .6), (1500, 160, 50, 130, .6), (30, 520, 60, 120, .5), (1490, 500, 60, 130, .5)],
                    # Above the water blue says what breathes with the big fish.
                    water=[([(0, 502), (1536, 502), (1536, 764), (0, 764)], .8), ([(240, 446), (330, 150), (440, 40), (1170, 40), (1240, 150), (1300, 446)], .9)]),
}
def life(name, q):
    """A small picture that says what moves: red sways, green is the rhythm, blue is water, alpha is light."""
    small = np.asarray(Image.fromarray(q.round().clip(0, 255).astype(np.uint8)).resize((384, 256), Image.BOX)).astype(np.float32); r, g, b = small[..., 0], small[..., 1], small[..., 2]
    sway, beat, water = np.zeros((256, 384)), np.zeros((256, 384)), np.zeros((256, 384))
    Y, X = np.mgrid[:256, :384]; beat = (np.floor(X / 26) * .37 + np.floor(Y / 26) * .61) % 1
    for i, (x, y, rx, ry, k) in enumerate(LIFE[name]['sway']):
        m = ellipse(x, y, rx, ry) * k; beat = np.where(m > sway, (i * .381) % 1, beat); sway = np.maximum(sway, m)
    for points, k in LIFE[name]['water']: water = np.maximum(water, area(points) * k)
    if LIFE[name].get('blue'):    # only the water itself moves, not what swims on it
        wet = nd.binary_opening((b > r + 24) & (b > g - 34) & (g > r + 12), iterations=1); water *= nd.gaussian_filter(wet.astype(float), .8)
    lamp = nd.gaussian_filter(np.clip((r - 150) / 80, 0, 1) * np.clip((r - b - 40) / 90, 0, 1), 1.2)
    out = np.dstack([sway, nd.uniform_filter(beat, 1), water, np.maximum(lamp, 1 / 255)])
    Image.fromarray((out * 255).round().clip(0, 255).astype(np.uint8), 'RGBA').save(f'{OUT}{name}-life.png', optimize=True)

FONT = ROOT + '/tools/art/fonts/alfa-slab-one.ttf'
SIGNS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!?.,:'+-&"
# The lamps in the paintings: x, y, how big, which colour. Mirror images don't count.
RED, GOLD, PAPER, SUN, MOON = (1, .5, .24), (1, .72, .36), (1, .82, .52), (1, .7, .5), (.7, .84, 1)
LAMPS = {
    'alley': [(570, 146, 34, RED), (665, 164, 28, RED), (754, 186, 22, RED), (824, 196, 17, RED), (879, 200, 15, RED), (970, 204, 15, RED), (1015, 204, 16, RED), (1071, 198, 20, RED), (1136, 178, 27, RED),
              (1311, 269, 38, RED), (536, 269, 28, GOLD), (1225, 133, 30, GOLD), (1237, 303, 27, GOLD), (1500, 306, 26, RED), (374, 380, 24, RED), (404, 40, 20, GOLD), (1473, 926, 62, GOLD, 1)],
    'river': [(1035, 141, 95, SUN, 2), (521, 374, 24, PAPER), (568, 461, 26, PAPER), (507, 536, 28, PAPER), (91, 443, 26, PAPER), (317, 376, 22, PAPER), (829, 370, 22, PAPER), (907, 299, 18, PAPER), (982, 560, 28, PAPER),
              (1168, 434, 30, PAPER), (1302, 293, 18, PAPER), (1441, 477, 30, PAPER), (1504, 437, 26, PAPER), (744, 321, 18, PAPER), (50, 238, 28, GOLD), (333, 212, 24, GOLD), (1506, 129, 28, GOLD), (1370, 849, 62, PAPER, 1)],
    'catfish': [(839, 69, 90, MOON, 2), (57, 325, 44, RED), (115, 346, 22, RED), (180, 386, 48, RED), (247, 380, 22, RED), (1285, 374, 22, RED), (1370, 374, 44, RED), (1419, 346, 22, RED), (1473, 323, 44, RED),
                (354, 135, 18, GOLD), (439, 129, 18, GOLD), (289, 146, 18, RED), (697, 77, 22, GOLD), (1148, 111, 24, GOLD), (1215, 152, 18, GOLD), (1267, 152, 16, RED), (1453, 859, 56, GOLD, 1), (158, 966, 40, GOLD, 1)],
}
# Bodies the picture has to move in one piece, because other pictures get laid over them.
WHOLE = {'catfish': 'fish/open'}
def depth(name):
    """How far away everything is, white is near. Painted by hand, or a simple guess as long as there's no painting."""
    a = part(name + '/depth')
    if a is None:
        Y, X = np.mgrid[:H, :W].astype(np.float32); far = np.clip((Y - 200) / 560, 0, 1); side = np.abs(X / W - .5) * 2
        d = np.where(Y > 756, .8 + .2 * (Y - 756) / 268, .08 + .4 * far + .34 * side ** 2)
    else: d = a.mean(2) / 255; d = d / max(.5, np.percentile(d[1000:], 50)); d = nd.median_filter(d, 3)
    if name in WHOLE:
        info = json.load(open(f'{OUT}{name}.json'))['pieces'][WHOLE[name]]; n, x, y, w, h, ox, oy = info
        m = np.zeros((H, W)); sheet = np.asarray(Image.open(f'{OUT}{name}-cats-{n}.webp').convert('RGBA'))[y:y + h, x:x + w, 3]; m[oy:oy + h, ox:ox + w] = (sheet > 20)[:H - oy, :W - ox]
        m = nd.binary_dilation(m > 0, iterations=10); k = np.clip(nd.gaussian_filter(m.astype(np.float32), 8) * 1.7, 0, 1); d = d * (1 - k) + .46 * k
    d = nd.gaussian_filter(np.clip(d, 0, 1), .8)
    Image.fromarray((d * 255).round().astype(np.uint8)).resize((W // 2, H // 2), Image.BOX).save(f'{OUT}{name}-depth.webp', quality=90, method=6); print(name, 'depth', 'guessed' if a is None else 'painted', os.path.getsize(f'{OUT}{name}-depth.webp') // 1024, 'KB')

def relief(piece, cut_off=False):
    """Which way every pixel of a cut out piece faces: round like a pillow, with the painted shading as bumps."""
    h, w = piece.shape[:2]; pad = 6
    # Cats end behind the table and paws at the edge of the screen. There they go on instead of curving away.
    if cut_off: piece = np.pad(piece, ((0, 70), (0, 0), (0, 0)), mode='edge')
    a = np.pad(piece[..., 3], pad) / 255.; lum = np.pad(piece[..., :3] @ np.array([.3, .55, .15]), pad) / 255.
    far = max(6., min(64., min(h, w) * .24)); d = np.minimum(nd.distance_transform_edt(a > .5), far) / far
    up = far * np.sqrt(np.maximum(0, 1 - (1 - d) ** 2)); up = nd.gaussian_filter(up, 2.2)
    inside = nd.gaussian_filter((a > .5).astype(float), 5) + 1e-3; lum = nd.gaussian_filter(lum * (a > .5), 5) / inside
    up = up + 26 * lum; dy, dx = np.gradient(up); n = np.dstack([-dx, -dy, np.full(dx.shape, .8)]); n /= np.linalg.norm(n, axis=2, keepdims=True)
    return n[pad:pad + h, pad:pad + w, :2]

def reliefs():
    """The same sheets again, half as big, with directions instead of colours."""
    for book in ('common', *(p + '-cats' for p in PLACES)):
        info = json.load(open(f"{OUT}{book.replace('-cats', '')}.json"))
        for n in range(info['sheets']):
            sheet = np.asarray(Image.open(f'{OUT}{book}-{n}.webp').convert('RGBA')).astype(np.float32); H_, W_ = sheet.shape[:2]
            out = np.zeros((H_, W_, 2), np.float32)
            for key, (s, x, y, w, h, *_) in info['pieces'].items():
                if s == n and not key.startswith(('ui/', 'fish/', 'letter/')): out[y:y + h, x:x + w] = relief(sheet[y:y + h, x:x + w], key.startswith('paw/') or key.split('/')[0] in sum((c for _, c in PLACES.values()), ()))
            # What faces nowhere takes over from its neighbour, so nothing dark creeps in at the edges.
            on = sheet[..., 3] > 127; idx = nd.distance_transform_edt(~on, return_distances=False, return_indices=True); out = out[tuple(idx)]
            rgb = np.dstack([out * .5 + .5, np.full((H_, W_, 1), .5)]); im = Image.fromarray((rgb * 255).round().clip(0, 255).astype(np.uint8)).resize((W_ // 2, H_ // 2), Image.BOX)
            im.save(f'{OUT}{book}-{n}-relief.webp', quality=88, method=6); print(book, n, im.size, os.path.getsize(f'{OUT}{book}-{n}-relief.webp') // 1024, 'KB')

def light():
    if sys.argv[2:] == ['depth']: return [depth(name) for name in PLACES]
    json.dump({name: [[x, y, size, *colour, *(kind or [0])] for x, y, size, colour, *kind in LAMPS[name]] for name in LAMPS}, open(OUT + 'lamps.json', 'w'), separators=(',', ':'))
    for name in PLACES: depth(name)
    reliefs()

def letters():
    """Letters like the ones on the signs: drawn small, then three times as big, with a dark rim."""
    from PIL import ImageFont, ImageDraw
    pieces, widths = {}, {}
    for tag, size, z in (('s', 11, 3), ('m', 15, 3), ('l', 25, 3)):
        f = ImageFont.truetype(FONT, size * 8); top = f.getbbox('H')[1]; low = f.getbbox('H')[3]; widths[tag] = {}
        for ch in SIGNS:
            x0, y0, x1, y1 = f.getbbox(ch); w = int(np.ceil((x1 - x0) / 8)) + 1; h = int(np.ceil((low - top) / 8)) + 5
            im = Image.new('L', (w * 8, h * 8)); ImageDraw.Draw(im).text((-x0 + 2, -top + 8), ch, font=f, fill=255)
            m = np.asarray(im.resize((w, h), Image.BOX)) > 118; m = np.pad(m, ((1, 2), (1, 1)))
            rim = nd.binary_dilation(m, np.ones((3, 3))); rim |= np.roll(rim, 1, 0); shade = np.roll(m, 1, 0) & ~m
            q = np.zeros((*m.shape, 4), np.float32); q[rim] = (26, 18, 24, 255); q[shade] = (150, 104, 70, 255); q[m] = (255, 244, 218, 255); hi = m & ~np.roll(m, 1, 0); q[hi] = (255, 255, 246, 255)
            pieces[f'letter/{tag}/{ch}'] = (q.repeat(z, 0).repeat(z, 1), 0, 0); widths[tag][ch] = int(m.any(0).sum() + 1) * z
        widths[tag][' '] = round(size * .42) * z; widths[tag]['high'] = (int(np.ceil((low - top) / 8)) + 1) * z
    info, n = pack(pieces, 'letters', 1024, 96); json.dump({'sheets': n, 'pieces': info, 'widths': widths}, open(OUT + 'letters.json', 'w'), separators=(',', ':'))

def soft():
    """Light, shadow and smoke: a round spot, a puff, rays."""
    Y, X = np.mgrid[:128, :128]; d = np.hypot(X - 63.5, Y - 63.5) / 64; white = np.ones((128, 128, 3), np.float32) * 255
    spot = np.clip(1 - d, 0, 1) ** 2; n = nd.gaussian_filter(np.random.default_rng(3).random((128, 128)), 7); n = (n - n.min()) / (n.max() - n.min())
    puff = np.round(np.clip(1.5 * (1 - d) - .6 * n, 0, 1) * 4) / 4 * np.clip(6 * (1 - d), 0, 1)
    y, x = np.mgrid[:9, :27]; r = np.hypot((x - 13) / 13, (y - 4) / 4); ring = np.zeros((9, 27, 4), np.float32); ring[(r < 1.06) & (r > .72)] = (214, 228, 244, 255); ring = ring.repeat(3, 0).repeat(3, 1)
    drop = np.zeros((9, 3, 4), np.float32); drop[:, 1] = (196, 216, 240, 200); drop[5:, :] = (226, 238, 252, 255); drop[8, (0, 2)] = 0; drop = drop.repeat(3, 0).repeat(3, 1)
    petal = np.zeros((6, 8, 4), np.float32); y, x = np.mgrid[:6, :8]; m = np.hypot((x - 3.5) / 4, (y - 2.5) / 2.6) < 1; petal[m] = (255, 170, 196, 255); petal[m & (y < 2)] = (255, 214, 226, 255); petal[m & (y > 3)] = (222, 112, 150, 255); petal = petal.repeat(3, 0).repeat(3, 1)
    a = np.arctan2(Y - 63.5, X - 63.5); rays = (np.sin(a * 11 + .6 * np.sin(a * 3)) > .1) * np.clip(1 - d, 0, 1) ** 1.3 * np.clip(d * 5, 0, 1)

    info, n = pack({'soft/spot': (np.dstack([white, spot * 255]), 0, 0), 'soft/puff': (np.dstack([white, puff * 255]), 0, 0), 'soft/rays': (np.dstack([white, rays * 255]), 0, 0), 'soft/dot': (np.ones((8, 8, 4), np.float32) * 255, 0, 0), 'soft/ring': (ring, 0, 0), 'soft/drop': (drop, 0, 0), 'soft/petal': (petal, 0, 0)}, 'soft', 512, 100)
    json.dump({'sheets': n, 'pieces': info}, open(OUT + 'soft.json', 'w'), separators=(',', ':'))

def common():
    pieces = {}
    pieces.update({'thing/' + k: v for k, v in cells('things/fish', 4, 2, ('sardine', 'crab', 'octopus', 'oyster', 'salmon', 'eel', 'lobster', 'koi')).items()})
    pieces.update({'thing/' + k: v for k, v in cells('things/rubbish', 4, 3, ('boot', 'sock', 'duck', 'clock', 'rat', 'puffer', 'can', 'bone', 'toycrab', 'frog', 'slime', 'mouse')).items()})
    for paws, tag in (('paws', 'red'), ('paws-ginger', 'blue'), ('paws-grey', 'green')):
        pieces.update({f'paw/{tag}/{k}': v for k, v in cells('you/' + paws, 4, 2, ('left', 'right', 'pinch', 'knock', 'hold-left', 'hold-right', 'point', 'push')).items()})
    for sheet, moods in (('cat-1', ('calm', 'blink', 'sell', 'tell')), ('cat-2', ('think', 'liar', 'yum', 'yuck')), ('cat-3', ('caught', 'win', 'talk', 'twitch'))):
        pieces.update({'cream/' + k: v for k, v in cells('you/' + sheet, 2, 2, moods).items()})
    pieces.update({'ui/' + k: v for k, v in cells('ui/signs', 3, 4, ('green', 'red', 'plank', 'shake', 'sniff', 'knock', 'lemon', 'cotton', 'musicbox', 'coin', 'bell', 'mirror')).items()})
    pieces.update({'mark/' + k: v for k, v in cells('ui/marks', 3, 3, ('soft', 'hard', 'wet', 'nothing', 'sea', 'stink', 'still', 'scratch', 'wobble'), 1).items()})
    if 'ui/cotton' in pieces:    # its loose threads are cotton, not pink
        p, x, y = pieces['ui/cotton']; pink = (p[..., 2] > p[..., 1] + 4) & (p[..., :3].max(2) > 110); p[..., :3] = np.where(pink[..., None], p[..., :1] * np.array([1, .92, .82], np.float32), p[..., :3])
    # The signs lie on the screen, they don't hang: off with the ropes.
    for k in ('green', 'red', 'plank'):
        if 'ui/' + k in pieces: p, x, y = pieces['ui/' + k]; wide = (p[..., 3] > 0).sum(1); top = int(np.flatnonzero(wide > wide.max() * .6)[0]); pieces['ui/' + k] = trim(p[top:], x, y + top)
    pieces.update({'ui/' + k: v for k, v in cells('ui/board', 2, 2, ('crate', 'menu', 'candle', 'notebook')).items()})
    pieces.update({'ui/' + k: v for k, v in cells('ui/more', 3, 3, ('bubble', 'card', 'banner', 'tag', 'tick', 'cross', 'arrow', 'crown', 'badge'), 2).items()})
    pieces.update({'ui/' + k: v for k, v in cells('ui/title', 1, 1, ('title',)).items()})
    if 'cream/calm' in pieces and 'cream/blink' in pieces:
        (p, x, y), (q, u, v) = pieces['cream/calm'], pieces['cream/blink']; H_, W_ = max(p.shape[0], q.shape[0]) + 40, max(p.shape[1], q.shape[1]) + 40
        lay = lambda r, a, b: (lambda c: (c.__setitem__((slice(b - y + 20, b - y + 20 + r.shape[0]), slice(a - x + 20, a - x + 20 + r.shape[1])), r), c)[1])(np.zeros((H_, W_, 4), np.float32)); a, b = lay(p, x, y), lay(q, u, v)
        new = (np.abs(nd.gaussian_filter(a[..., :3], (2, 2, 0)) - nd.gaussian_filter(b[..., :3], (2, 2, 0))).max(2) > 34) & (a[..., 3] > 200); new[:int(p.shape[0] * .12)] = False; new[int(p.shape[0] * .5):] = False
        m = nd.binary_closing(nd.binary_opening(new, iterations=1), iterations=5); lab, n = nd.label(m); size = nd.sum(m, lab, range(1, n + 1)); m = np.isin(lab, 1 + np.argsort(-size)[:2])
        t = trim(np.dstack([a[..., :3], 255. * (nd.binary_erosion(m, iterations=1) & (a[..., :3].max(2) > 60))]), x - 20, y - 20)
        if t: pieces['cream/eyes'] = t
    # The face in the mirror: a round cut-out of the head.
    here = lambda mood, name: (lambda a: None if a is None else a)(pieces.get('cream/' + mood) if name == 'cream' else heads.get(name + '/' + mood))
    heads = {}
    for mood in ('calm', 'blink', 'tell'):
        a = part('alley/' + mood)
        if a is None: continue
        q = cut(a); heads['kitten/' + mood] = trim(q[:, :430]); heads['ginger/' + mood] = trim(np.dstack([q[:, 430:1043]]))
    for tag, name, high in (('red', 'cream', .50), ('green', 'kitten', .56), ('blue', 'ginger', .46)):
        base = here('calm', name)
        if base is None: continue
        p, bx, by = base; r = int(p.shape[0] * high * .5) + 8; top = p[:2 * r, :, 3] > 0; cx = bx + int(np.average(np.arange(p.shape[1]), weights=top.sum(0) + 1e-6)); cy = by + r - 2
        for mood in ('calm', 'blink', 'tell', 'twitch'):
            t = here(mood, name) or (here('tell', name) if mood == 'twitch' else None)
            if t is None: continue
            p, x, y = t; S_ = 2 * r; out = np.zeros((S_, S_, 4), np.float32); Y, X = np.mgrid[:S_, :S_]; d = np.hypot(X - r + .5, Y - r + .5) / r
            out[..., :3] = np.array([64, 84, 104]) * (1.15 - .5 * (Y / S_))[..., None]
            for yy in range(S_):
                for_y = yy + cy - r - y
                if 0 <= for_y < p.shape[0]:
                    xs = np.arange(S_) + cx - r - x; ok = (xs >= 0) & (xs < p.shape[1]); a = p[for_y, xs[ok], 3:] / 255; out[yy, ok, :3] = out[yy, ok, :3] * (1 - a) + p[for_y, xs[ok], :3] * a
            out[..., 3] = np.where(d < 1, 255, 0); pieces[f'face/{tag}/{mood}'] = (out, 0, 0)
    if not pieces: return print('nothing for everybody yet')
    info, n = pack(pieces, 'common')
    json.dump({'sheets': n, 'pieces': info}, open(OUT + 'common.json', 'w'), separators=(',', ':'))

def extras():
    """Icon, share picture and the little loading picture, all from the first painting."""
    p = Image.open(LOOK + PLACES['alley'][0]).convert('RGB'); face = p.crop((588, 282, 900, 594))
    for n in (180, 512): face.resize((n, n), Image.LANCZOS).save(f'{OUT}icon-{n}.png', optimize=True)
    p.resize((1200, 800), Image.LANCZOS).crop((0, 100, 1200, 730)).save(OUT + 'share.jpg', quality=88)
    d = cells('alley/dishes', 4, 3, [f'{k}/{w}' for k in ('dish', 'plate', 'lid') for w in ('left', 'middle', 'right', 'mine')])
    im = lambda k: Image.fromarray(d[k][0].round().clip(0, 255).astype(np.uint8), 'RGBA')
    plate, lid = im('plate/middle'), im('lid/middle'); w, h, n = 440, 330, 8; strip = Image.new('RGBA', (w * n, h))
    from PIL import ImageDraw
    for i in range(n):
        f = Image.new('RGBA', (w, h)); a = 15 * np.sin(i / n * np.pi) ** 2; f.alpha_composite(plate, ((w - plate.width) // 2, h - plate.height - 6))
        if a > 3:
            e = ImageDraw.Draw(f)
            for x in (232, 290): e.ellipse((x - 17, 246 - 13 * a / 15, x + 17, 246 + 13 * a / 15), fill=(255, 224, 70, 255), outline=(30, 20, 26, 255), width=3); e.ellipse((x - 5, 246 - 11 * a / 15, x + 5, 246 + 11 * a / 15), fill=(30, 20, 26, 255))
        big = Image.new('RGBA', (w, h + 160)); big.alpha_composite(lid, ((w - lid.width) // 2, h + 160 - 36 - 160 - lid.height + 0)); pivot = ((w - lid.width) // 2 + 14, h - 40)
        f.alpha_composite(big.rotate(a, Image.BICUBIC, center=pivot).crop((0, 0, w, h))); strip.alpha_composite(f, (i * w, 0))
    strip.resize((w * n // 2, h // 2), Image.LANCZOS).save(OUT + 'loading.webp', quality=90, method=6)
    print('extras', {f: os.path.getsize(OUT + f) // 1024 for f in ('icon-180.png', 'icon-512.png', 'share.jpg', 'loading.webp')})

if __name__ == '__main__':
    todo = sys.argv[1:] or [*PLACES, 'common', 'letters', 'soft', 'light', 'extras']
    for t in todo[:1] if todo[-1] == 'depth' else todo: {'common': common, 'letters': letters, 'soft': soft, 'light': light, 'extras': extras}.get(t, lambda: place(t))()
