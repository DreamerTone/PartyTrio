"""Cuts Fishy Business straight out of the paintings in docs/look/fishy-business.
Nothing gets redrawn: the pixels in fishy/art are the pixels of the paintings.
python3 tools/art/fishy.py [alley river catfish common]   (no name: everything)"""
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
    back = m > .8
    near = nd.binary_dilation(back, iterations=3)
    alpha = np.where(back, 0, np.where(near, 1 - m, 1))
    alpha = np.where(alpha < .12, 0, np.where(alpha > .9, 1, alpha))
    rgb = np.where(((alpha > 0) & near)[..., None], (a - key * (1 - alpha)[..., None]) / np.maximum(alpha, .12)[..., None], a)
    # Nothing at the edge may shine pink.
    g = rgb[..., 1:2]
    pink = near[..., None] & (np.minimum(rgb[..., :1], rgb[..., 2:]) > g + 24) & (alpha < 1)[..., None]
    rgb = np.where(pink, np.minimum(rgb, g + 24), rgb)
    # Specks that belong to nothing.
    lab, n = nd.label(alpha > 0, np.ones((3, 3)))
    if n: alpha = np.where(np.isin(lab, 1 + np.flatnonzero(nd.sum(alpha > 0, lab, range(1, n + 1)) < 14)), 0, alpha)
    return np.dstack([np.clip(rgb, 0, 255) * (alpha > 0)[..., None], alpha * 255])

def trim(q, x=0, y=0):
    on = q[..., 3] > 0
    if not on.any(): return None
    ys, xs = np.flatnonzero(on.any(1)), np.flatnonzero(on.any(0))
    return q[ys[0]:ys[-1] + 1, xs[0]:xs[-1] + 1], x + int(xs[0]), y + int(ys[0])

def cells(name, columns, rows, names):
    """One piece per cell. A piece may hang over the edge of its cell a little."""
    a = part(name)
    if a is None: return {}
    q = cut(a); h, w = q.shape[:2]; cw, ch = w / columns, h / rows
    lab, n = nd.label(nd.binary_dilation(q[..., 3] > 0, iterations=4))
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
    q, _ = plate(painting, empty)
    os.makedirs(OUT, exist_ok=True)
    Image.fromarray(q.round().clip(0, 255).astype(np.uint8)).save(f'{OUT}{name}.webp', quality=93, method=6)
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
    d = cells(name + '/dishes', 4, 3, [f'{k}/{w}' for k in ('dish', 'plate', 'lid') for w in ('left', 'middle', 'right', 'mine')])
    pieces.update(d)
    info, n = pack(pieces, name + '-cats')
    json.dump({'sheets': n, 'edges': edges, 'pieces': info}, open(f'{OUT}{name}.json', 'w'), separators=(',', ':'))

def common():
    pieces = {}
    pieces.update({'thing/' + k: v for k, v in cells('things/fish', 4, 2, ('sardine', 'crab', 'octopus', 'oyster', 'salmon', 'eel', 'lobster', 'koi')).items()})
    pieces.update({'thing/' + k: v for k, v in cells('things/rubbish', 4, 3, ('boot', 'sock', 'duck', 'clock', 'rat', 'puffer', 'can', 'bone', 'toycrab', 'frog', 'slime', 'mouse')).items()})
    for paws, tag in (('paws', 'red'), ('paws-ginger', 'blue'), ('paws-grey', 'green')):
        pieces.update({f'paw/{tag}/{k}': v for k, v in cells('you/' + paws, 4, 2, ('left', 'right', 'pinch', 'knock', 'hold-left', 'hold-right', 'point', 'push')).items()})
    for sheet, moods in (('cat-1', ('calm', 'blink', 'sell', 'tell')), ('cat-2', ('think', 'liar', 'yum', 'yuck')), ('cat-3', ('caught', 'win', 'talk', 'twitch'))):
        pieces.update({'cream/' + k: v for k, v in cells('you/' + sheet, 2, 2, moods).items()})
    pieces.update({'ui/' + k: v for k, v in cells('ui/signs', 3, 4, ('green', 'red', 'plank', 'shake', 'sniff', 'knock', 'lemon', 'cotton', 'musicbox', 'coin', 'bell', 'mirror')).items()})
    pieces.update({'mark/' + k: v for k, v in cells('ui/marks', 3, 3, ('soft', 'hard', 'wet', 'nothing', 'sea', 'stink', 'still', 'scratch', 'wobble')).items()})
    pieces.update({'ui/' + k: v for k, v in cells('ui/board', 2, 2, ('crate', 'menu', 'candle', 'notebook')).items()})
    pieces.update({'ui/' + k: v for k, v in cells('ui/title', 1, 1, ('title',)).items()})
    if not pieces: return print('nothing for everybody yet')
    info, n = pack(pieces, 'common')
    json.dump({'sheets': n, 'pieces': info}, open(OUT + 'common.json', 'w'), separators=(',', ':'))

if __name__ == '__main__':
    todo = sys.argv[1:] or [*PLACES, 'common']
    for t in todo: common() if t == 'common' else place(t)
