"""Three songs for Fishy Business, 64 seconds each, in two layers: the band and the tune.
While everybody stares at a dish the tune goes quiet. python3 tools/music/fishy/songs.py [alley river catfish]"""
import sys, os, subprocess, functools
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE + '/../shack'); sys.path.insert(0, HERE + '/..')
from shack import *
import shack
from scipy.io import wavfile
from scipy.ndimage import maximum_filter1d
memo = functools.lru_cache(None); LONG = 64.

class Song:
    def __init__(s, bpm, bars, swing=.5): s.b = 60 / bpm; s.bars = bars; s.swing = swing; s.t = {}; assert abs(bars * 4 * s.b - LONG) < .01, bars * 4 * s.b
    def at(s, bar, x):
        whole = np.floor(x); part = x - whole                       # swung eighths: the second one comes late
        part = part * 2 * s.swing if part <= .5 else s.swing + (part - .5) * 2 * (1 - s.swing)
        return (bar * 4 + whole + part) * s.b
    def add(s, part, bar, x, sound, v, p=0.): s.t.setdefault(part, Track(LONG)).add(max(0, s.at(bar, x) + hum(.004)), sound, v, p)
    def line(s, part, bar, notes, make, v, p=0.):
        for x, d, n in notes: s.add(part, bar, x, make(N(n), d * s.b), v, p)

@memo
def flute(m, dur):
    n = int((dur + .3) * SR); t = np.arange(n) / SR; f = hz(m) * (1 + .006 * np.sin(2 * np.pi * 5 * t) * np.clip(t * 3 - .5, 0, 1)); p = 2 * np.pi * np.cumsum(f) / SR
    return (np.sin(p) + .22 * np.sin(2 * p) + .06 * np.sin(3 * p) + .10 * bp(rng.normal(0, 1, n), hz(m) * .9, hz(m) * 2.4)) * env(n, .05, .6, .8, .14, dur) * .5
@memo
def tuba(m, dur):
    n = int((dur + .12) * SR); f = hz(m); return np.tanh(lp(osc(f, n, 'saw', harm=16), 420) * 1.6 + .5 * np.sin(2 * np.pi * f * np.arange(n) / SR)) * env(n, .03, .25, .7, .05, dur) * .8
snap = memo(lambda: mixin2((0, 1., rim() * 1.4), (0, .5, clap())))
def mixin2(*parts):
    n = max(int(a * SR) + len(x) for a, _, x in parts); y = np.zeros(n)
    for a, v, x in parts: i = int(a * SR); y[i:i + len(x)] += v * x
    return y

def alley():
    s = Song(105, 28, .64)
    A = ['Cm', 'Cm', 'Fm', 'Fm', 'G7', 'Ab', 'G7', 'Cm']; BB = ['Ab', 'Ab', 'Eb', 'Eb', 'Fm', 'D7', 'G7', 'G7']; CHO = ['Cm', 'Cm', 'Fm', 'G7'] + A + BB + A
    root = dict(Cm=36, Fm=41, G7=43, Ab=44, Eb=39, D7=38); top = dict(Cm=(60, 63, 67), Fm=(60, 65, 68), G7=(59, 65, 67), Ab=(60, 63, 68), Eb=(58, 63, 67), D7=(60, 66, 68))
    for bar, c in enumerate(CHO):
        r = root[c]; up = bar % 2 == 0; major = c in ('Ab', 'Eb', 'G7', 'D7'); walk = [r, r + (4 if major else 3), r + 5, r + 6] if up else [r + 7, r + 6, r + 5, r + (4 if major else 3)]
        for k, n in enumerate(walk): s.add('bass', bar, k, upright(n - (12 if n > 47 else 0), s.b * .92), 1. if k % 2 == 0 else .82, -.03)
        if bar % 4 == 3: s.add('bass', bar, 3.5, upright(walk[3] - (12 if walk[3] > 47 else 0) + 1, s.b * .3), .55, -.03)
        for x in (1.5, 3.5) if bar % 2 else (.5, 1.5, 3.5): [s.add('strings', bar, x, P(n, .45, .5, .28, .2), .5, -.4 + .12 * i) for i, n in enumerate(top[c])]
        for x in (1, 3): s.add('drums', bar, x, snap(), .55, .22)
        for x, v in ((0, .3), (1, .42), (1.5, .24), (2, .3), (3, .42), (3.5, .26)): s.add('drums', bar, x, shaker(.1), v * .8, -.3); s.add('drums', bar, x, hat(.03), v * .35, -.3)
        if bar % 4 == 0: s.add('drums', bar, 0, kick(46, .4), .4)
    T1 = {0: [(.5, .3, 'G4'), (1, .3, 'G#4'), (1.5, .3, 'G4'), (2, .8, 'D#4'), (3, .3, 'C4'), (3.5, .3, 'D#4')], 1: [(0, .8, 'F#4'), (1, 1.3, 'G4'), (3, .3, 'C5'), (3.5, .3, 'B4')], 2: [(0, .8, 'A#4'), (1, .3, 'G#4'), (1.5, .3, 'F4'), (2, 1.2, 'G#4'), (3.5, .3, 'G4')], 3: [(0, .4, 'F4'), (.5, .4, 'E4'), (1, 1.6, 'F4')],
          4: [(.5, .3, 'D4'), (1, .3, 'F4'), (1.5, .3, 'G#4'), (2, .8, 'B4'), (3, .3, 'C5'), (3.5, .3, 'D5')], 5: [(0, 1.3, 'D#5'), (1.5, .3, 'D5'), (2, .8, 'C5'), (3, .8, 'G#4')], 6: [(0, .3, 'G4'), (.5, .3, 'G#4'), (1, .3, 'G4'), (1.5, .3, 'F4'), (2, .3, 'D#4'), (2.5, .3, 'D4'), (3, .8, 'B3')], 7: [(0, 1.6, 'C4'), (3, .25, 'G4'), (3.5, .25, 'G4')]}
    T2 = {0: [(0, 1.9, 'C5'), (2, 1.9, 'D#5')], 1: [(0, 1.4, 'D5'), (1.5, .4, 'C5'), (2, 1.9, 'G#4')], 2: [(0, 1.9, 'A#4'), (2, 1.9, 'G4')], 3: [(0, .9, 'F4'), (1, .9, 'G4'), (2, 1.9, 'D#4')], 4: [(0, 1.9, 'G#4'), (2, 1.9, 'C5')], 5: [(0, 1.4, 'C5'), (1.5, .4, 'D5'), (2, 1.9, 'F#4')], 6: [(0, .9, 'G4'), (1, .9, 'B4'), (2, .9, 'D5'), (3, .9, 'F5')], 7: [(0, 2.8, 'D#5'), (3, .9, 'D5')]}
    for start in (4, 20):
        for k, v in T1.items(): s.line('tune', start + k, v, reed, .8, .08)
    for k, v in T2.items(): s.line('tune2', 12 + k, v, lambda m, d: bars(m + 12, 1.1), .8, .2); s.line('tune', 12 + k, [(x, d, n) for x, d, n in v], lambda m, d: reed(m - 12, d), .32, -.2)
    return s, dict(bass=-19, strings=-29, drums=-31, tune=-24.5, tune2=-29), .32

def river():
    s = Song(90, 24)
    CHO = ['D', 'D', 'Bm', 'Bm', 'G', 'G', 'A', 'A'] * 2 + ['G', 'A', 'F#m', 'Bm', 'G', 'A', 'D', 'D']
    notes = dict(D=(50, 57, 62, 66, 69, 74), Bm=(47, 54, 59, 62, 66, 71), G=(43, 50, 59, 62, 67, 71), A=(45, 52, 57, 61, 64, 69)); notes['F#m'] = (42, 54, 57, 61, 66, 69)
    for bar, c in enumerate(CHO):
        q = notes[c]
        for k, i in enumerate((0, 2, 3, 4, 5, 4, 3, 2) if bar % 2 == 0 else (0, 3, 4, 5, 4, 5, 3, 4)): s.add('harp', bar, k / 2, P(q[i] + (12 if i > 1 else 0), 1.6, .42, 1.3, .13), .8 if k == 0 else .55, -.35 + .1 * i)
        s.add('bass', bar, 0, upright(q[0] - (12 if q[0] > 47 else 0), s.b * 1.8), .9); s.add('bass', bar, 2.5, upright(q[1] - 12, s.b * 1.2), .6)
        if bar >= 4:
            for x, v in ((0, .5), (2.5, .25)): s.add('drums', bar, x, tom(82, .5), v, -.1)
            for x in (1, 3): s.add('drums', bar, x, block(740 if x == 1 else 620), .22, .35)
            for k in range(8): s.add('drums', bar, k / 2, shaker(.12), .12 if k % 2 else .2, .4)
    T1 = {0: [(0, 1.4, 'A4'), (1.5, .4, 'B4'), (2, 1.8, 'D5')], 1: [(0, .9, 'F#5'), (1, .9, 'E5'), (2, 1.8, 'D5')], 2: [(0, 1.4, 'F#5'), (1.5, .4, 'E5'), (2, 1.8, 'B4')], 3: [(0, 2.6, 'D5'), (3, .4, 'B4'), (3.5, .4, 'A4')], 4: [(0, 1.4, 'B4'), (1.5, .4, 'D5'), (2, 1.8, 'E5')], 5: [(0, .9, 'G5'), (1, .9, 'F#5'), (2, 1.8, 'D5')], 6: [(0, 1.4, 'E5'), (1.5, .4, 'F#5'), (2, 1.4, 'E5'), (3.5, .4, 'C#5')], 7: [(0, 3.2, 'A4')]}
    T2 = {0: [(0, .9, 'B4'), (1, .9, 'D5'), (2, 1.8, 'G5')], 1: [(0, .9, 'F#5'), (1, .9, 'E5'), (2, 1.8, 'C#5')], 2: [(0, .9, 'A4'), (1, .9, 'C#5'), (2, 1.8, 'F#5')], 3: [(0, 1.4, 'E5'), (1.5, .4, 'D5'), (2, 1.8, 'B4')], 4: [(0, .9, 'B4'), (1, .9, 'D5'), (2, .9, 'E5'), (3, .9, 'G5')], 5: [(0, 1.4, 'A5'), (1.5, .4, 'F#5'), (2, 1.8, 'E5')], 6: [(0, 3.6, 'D5')], 7: [(2, .9, 'A4'), (3, .9, 'B4')]}
    for k, v in T1.items(): s.line('tune', 8 + k, v, flute, .8, .1); s.line('tune2', k, v[::2] if k % 2 else v[:1], lambda m, d: bars(m + 12, 1.4), .6, .3)
    for k, v in T2.items(): s.line('tune', 16 + k, v, flute, .85, .1); s.line('tune2', 16 + k, v, lambda m, d: P(m - 12, 1., .5, .9, .13), .5, -.3)
    return s, dict(harp=-24, bass=-23, drums=-33, tune=-25, tune2=-31), .55

def catfish():
    s = Song(90, 24, .6)
    CHO = (['Em'] * 4 + ['Am'] * 2 + ['Em'] * 2 + ['B7', 'C7', 'B7', 'Em']) * 2; root = dict(Em=28, Am=33, B7=35, C7=36); top = dict(Em=(64, 67, 71), Am=(64, 69, 72), B7=(63, 69, 71), C7=(64, 67, 70))
    for bar, c in enumerate(CHO):
        r = root[c]
        for x, n, d in ((0, r + 12, .7), (1.5, r + 12, .3), (2, r + 19 if r < 33 else r + 7, .7), (3.5, r + 11, .3)): s.add('bass', bar, x, tuba(n, d * s.b), 1. if x in (0, 2) else .6, -.02)
        for k, x in enumerate((.5, 1, 1.5, 2.5, 3, 3.5)): s.add('wood', bar, x, bars(top[c][(k * 2 + bar) % 3] + 12 * (k % 2), .8), .5 if k % 3 else .7, .32 - .1 * k)
        for x, f, v in ((0, 70, .9), (.5, 0, .3), (1, 104, .5), (2, 70, .7), (2.5, 88, .45), (3, 104, .55)): s.add('drums', bar, x, tom(f, .5) if f else shaker(.1), v, -.2 + .1 * x)
        for k in range(8): s.add('drums', bar, k / 2, shaker(.09), .16 if k % 2 else .26, .4)
        if bar % 2: s.add('drums', bar, 3, harp(40, .7, .6), .5, .3)
        for i, n in enumerate(top[c]): s.add('strings', bar, 0, strings(n - 12, 3.8 * s.b, 1), .3, (-.4, 0, .4)[i])
    T1 = {0: [(1, .4, 'E3'), (1.5, .4, 'G3'), (2, .9, 'A3'), (3, .4, 'A#3'), (3.5, .4, 'B3')], 1: [(0, 1.8, 'B3'), (2.5, .4, 'A3'), (3, .9, 'G3')], 2: [(1, .4, 'E3'), (1.5, .4, 'G3'), (2, .9, 'A3'), (3, .4, 'B3'), (3.5, .4, 'D4')], 3: [(0, 2.6, 'E4')], 4: [(0, .9, 'E4'), (1, .4, 'D4'), (1.5, .4, 'C4'), (2, 1.8, 'A3')], 5: [(1, .4, 'C4'), (1.5, .4, 'A3'), (2, .9, 'G3'), (3, .9, 'E3')], 6: [(0, 1.8, 'B3'), (2, .9, 'A3'), (3, .9, 'G3')], 7: [(0, 2.8, 'E3')],
          8: [(0, .9, 'D#4'), (1, .4, 'F#4'), (1.5, .4, 'D#4'), (2, 1.8, 'B3')], 9: [(0, .9, 'E4'), (1, .4, 'G4'), (1.5, .4, 'E4'), (2, 1.8, 'C4')], 10: [(0, .4, 'B3'), (.5, .4, 'C4'), (1, .4, 'B3'), (1.5, .4, 'A3'), (2, .9, 'G3'), (3, .9, 'F#3')], 11: [(0, 2.4, 'E3')]}
    for k, v in T1.items(): s.line('tune', k, v, reed, .8, -.05); s.line('tune', 12 + k, v, lambda m, d: reed(m + 12, d), .6, .05); s.line('tune2', 12 + k, v, lambda m, d: twang(m, max(.4, d)), .5, .25)
    return s, dict(bass=-19, wood=-28, drums=-26, strings=-34, tune=-25, tune2=-30), .4

def level(y): h = int(.4 * SR); z = hp(y, 60).mean(1) if y.ndim > 1 else y; p = np.array([np.mean(z[i:i + h] ** 2) for i in range(0, len(z) - h, h // 2)]); p = p[p > p.max() * 1e-3]; return 10 * np.log10(p.mean() + 1e-12)
def make(name):
    s, loud, wet = globals()[name](); n = int(LONG * SR); parts = {}
    for k, t in s.t.items(): y = t.b.copy(); y[:len(y) - n] += y[n:]; y = y[:n]; parts[k] = y * 10 ** ((loud[k] - level(y)) / 20)
    layers = {'band': sum(v for k, v in parts.items() if not k.startswith('tune')), 'tune': sum(v for k, v in parts.items() if k.startswith('tune'))}
    for k in layers: r = room(np.vstack([layers[k]] * 2) * wet, 1.9, 3600)[n:2 * n]; layers[k] = hp(np.vstack([layers[k]] * 2) + np.vstack([r] * 2), 32)[n:]
    whole = layers['band'] + layers['tune']; g = 10 ** ((-18.5 - level(whole)) / 20); peak = np.abs(np.vstack([whole] * 2)).max(1) * g; hold = maximum_filter1d(peak, 1500); duck = np.minimum(1, .86 / np.maximum(hold, 1e-6)); w = 700; duck = np.convolve(duck, np.hanning(w) / np.hanning(w).sum(), 'same')[n:]
    out = HERE + '/../../../fishy/music/'; os.makedirs(out, exist_ok=True)
    for k, y in layers.items():
        y = np.clip(y * g * duck[:n, None], -.99, .99); q = int(.25 * SR); wavfile.write(f'/tmp/{name}-{k}.wav', SR, (np.vstack([y[-q:], y, y[:q]]) * 32767).astype(np.int16)); subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', f'/tmp/{name}-{k}.wav', '-c:a', 'libmp3lame', '-b:a', '112k', '-map_metadata', '-1', f'{out}{name}-{k}.mp3'], check=True)
    y = (whole * g * duck[:n, None]).mean(1); f, q = sg.welch(y, SR, nperseg=16384); v = [10 * np.log10(q[(f >= a) & (f < 2 * a)].sum() + 1e-12) for a in (31, 62, 125, 250, 500, 1000, 2000, 4000, 8000)]
    print(f'{name:8s} level {level(whole * g * duck[:n, None]):.1f} peak {np.abs(whole * g * duck[:n, None]).max():.2f} octaves', ' '.join(f'{a - max(v):.0f}' for a in v), 'files', [os.path.getsize(f'{out}{name}-{k}.mp3') // 1024 for k in layers])
if __name__ == '__main__':
    for w in sys.argv[1:] or ['alley', 'river', 'catfish']: make(w)
