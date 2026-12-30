"""Every sound of Fishy Business in one file. python3 tools/music/fishy/fx.py"""
import sys, os, json; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE + '/../shack'); sys.path.insert(0, HERE + '/..')
import fx as old; from fx import *; from scipy.io import wavfile
O = dict(old.S); S = {}
# Cats: a buzz through a mouth that opens and closes again. m-ee-ow.
def cat(P0, F, d, amp=None, breath=.05): a = amp or [(0, 0), (.03, .8), (d * .5, 1), (d, 0)]; y = mouth(P0, d, F, a, .26) * 3; n = len(y); return y + breath * bp(rng.normal(0, 1, n), 2200, 7000) * shape(a, n)
for i, (p, f, d) in enumerate(((560, 1500, .13), (640, 1900, .11), (500, 1150, .16), (700, 1700, .10), (590, 1300, .19))): S[f'say{i}'] = cat([(0, p * .86), (d * .35, p * 1.12), (d, p * .82)], [(0, 700), (d * .4, f), (d, 780)], d)
S['meow'] = cat([(0, 520), (.12, 780), (.3, 690), (.62, 430)], [(0, 600), (.12, 1900), (.34, 1250), (.62, 620)], .62)
S['shout'] = mixin((0, 1., cat([(0, 640), (.06, 930), (.3, 880), (.55, 520)], [(0, 900), (.08, 1500), (.35, 1250), (.55, 760)], .55, [(0, 0), (.015, 1), (.35, .9), (.55, 0)], .2)), (0, .5, slap(900, 5200, 60, .1)))
S['hiss'] = noise(sec(.55), 2600, 9500) * shape([(0, 0), (.04, 1), (.3, .7), (.55, 0)], sec(.55))
S['yum'] = mixin((0, 1., cat([(0, 420), (.2, 560), (.7, 400)], [(0, 420), (.25, 900), (.7, 480)], .7)), (.05, .8, noise(sec(.75), 90, 420) * (1 + .9 * np.sign(np.sin(2 * np.pi * 25 * T(.75)))) * shape([(0, 0), (.1, 1), (.75, 0)], sec(.75))))
S['yuck'] = mixin((0, 1., cat([(0, 430), (.1, 470), (.6, 210)], [(0, 1100), (.15, 800), (.6, 420)], .6, None, .25) * (1 + .5 * np.sin(2 * np.pi * 21 * T(.6)))), (.34, .5, noise(sec(.4), 400, 2600) * shape([(0, 0), (.05, 1), (.4, 0)], sec(.4))))
S['eek'] = cat([(0, 760), (.05, 1250), (.2, 1180), (.34, 980)], [(0, 1300), (.08, 2500), (.34, 1700)], .34)
S['laugh'] = mixin(*[(.13 * k, 1 - .07 * k, cat([(0, 640 - 26 * k), (.04, 800 - 30 * k), (.11, 520 - 20 * k)], [(0, 900), (.04, 1450), (.11, 900)], .115)) for k in range(6)])
S['gulp'] = mixin((0, 1., O['gulp']), (.1, .6, thump(150, 70, 22, .2)))
S['sniff'] = mixin(*[(.24 * k, 1. - .2 * k, noise(sec(.2), 900, 5200) * shape([(0, 0), (.12, 1), (.2, 0)], sec(.2))) for k in range(2)])
# What you hear when you shake, sniff or knock. Sounds, smells, life: three of each.
S['shake'] = noise(sec(.8), 500, 3800) * (np.abs(np.sin(2 * np.pi * 3.4 * T(.8))) ** 3) * shape([(0, 1), (.8, .3)], sec(.8)) * .6
S['soft'] = mixin(*[(.15 * k, 1. - .14 * k, mixin((0, 1., thump(150, 80, 34, .12)), (0, .35, noise(sec(.09), 200, 1200) * np.exp(-T(.09) * 40)))) for k in range(5)])
S['hard'] = mixin(*[(.15 * k + .01 * (k % 2), 1. - .12 * k, mixin((0, 1., wood(420 + 60 * (k % 2), 30, .1)), (0, .5, ring(sec(.16), ((1240 + 90 * k, 1, 34, 0), (2210, .6, 46, .4)))))) for k in range(5)])
S['wet'] = mixin(*[(.17 * k, 1. - .12 * k, mixin((0, 1., glide([(0, 260 + 40 * k), (.07, 520 + 60 * (k % 2)), (.16, 300)], .16, [(0, 0), (.02, 1), (.16, 0)])), (0, .8, noise(sec(.2), 500, 2600) * shape([(0, 0), (.04, 1), (.2, 0)], sec(.2))))) for k in range(5)])
S['nothing'] = noise(sec(.5), 1500, 5000) * shape([(0, 0), (.2, .6), (.5, 0)], sec(.5))
S['sea'] = mixin((0, 1., noise(sec(1.1), 400, 4200) * shape([(0, 0), (.45, 1), (1.1, 0)], sec(1.1))), (.3, .3, bell(86, .8, 6)))
S['stink'] = mixin((0, 1., reed(43, .22)), (.2, 1., reed(42, .5) * (1 + .3 * np.sin(2 * np.pi * 9 * np.arange(len(reed(42, .5))) / SR))))
S['knock'] = mixin(*[(.24 * k, 1., mixin((0, 1., ring(sec(.3), ((560, 1, 18, 0), (1330, .6, 24, .3), (2480, .3, 34, .9)))), (0, .6, thump(210, 120, 40, .1)))) for k in range(3)])
S['still'] = mixin((0, .5, bell(79, .7, 8)), (.22, .4, bell(74, 1., 6)))
S['scratch'] = mixin(*[(.11 * k + .03 * (k % 2), 1. - .08 * k, noise(sec(.08), 1800, 7200) * shape([(0, 0), (.02, 1), (.08, 0)], sec(.08)) * (1 + .8 * np.sin(2 * np.pi * 90 * T(.08)))) for k in range(6)])
S['wobble'] = mixin((0, 1., O['boing']), (.16, .8, S['hard'][:sec(.12)]), (.42, .6, S['hard'][:sec(.12)]))
# Dishes, paws, coins.
S['pick'] = mixin((0, 1., slap(700, 3600, 90, .06)), (.02, .6, P(76, .2, .4, .2)))
S['card'] = mixin((0, 1., noise(sec(.09), 1500, 8000) * np.exp(-T(.09) * 45)), (.05, .5, slap(900, 4000, 120, .05)))
S['ready'] = mixin((0, 1., ring(sec(.9), ((1050, 1, 5, 0), (2890, .5, 7, .4), (5470, .25, 11, 1.)))), (0, .5, thump(240, 120, 40, .1)))
S['bell'] = mixin((0, 1., bell(91, 1.1, 4)), (0, .4, bell(98, .8, 7)))
S['slide'] = mixin((0, 1., noise(sec(.6), 900, 5200) * shape([(0, 0), (.1, 1), (.5, .5), (.6, 0)], sec(.6)) * .5), (.52, 1., ring(sec(.3), ((640, 1, 16, 0), (1510, .6, 22, .3), (2700, .3, 30, .8)))))
S['vote'] = mixin((0, 1., thump(180, 80, 26, .18)), (0, .5, slap(500, 2600, 90, .06)))
S['stamp'] = mixin((0, 1., thump(150, 60, 18, .24)), (0, .8, slap(400, 2600, 60, .09)), (.03, .4, wood(330, 26, .12)))
r = np.random.default_rng(5); n = sec(1.25); t = T(1.25); S['drum'] = mixin(*[(k * .042, .25 + .75 * (k / 29) ** 1.4, mixin((0, .5, noise(sec(.07), 900, 6800) * np.exp(-T(.07) * 60)), (0, .6, thump(205, 170, 50, .06)))) for k in range(29)])
S['lid'] = mixin((0, 1., ring(sec(1.4), ((1180, 1, 4.5, 0), (2790, .6, 6, .3), (4410, .35, 9, .8), (6900, .15, 14, 1.2)))), (0, .5, slap(1500, 8000, 60, .08)), (.02, .5, env2(sweep(sec(.35), 600, 3200, .8), .3, .6)))
S['truth'] = mixin(*[(.07 * k, .9, bars((72, 76, 79, 84)[k], 1.)) for k in range(4)], (.28, .7, bell(96, 1.2, 5)), *[(.02 * k, .5, P(m, 1.2, .5, .8, .15)) for k, m in enumerate((60, 64, 67, 72))])
S['lie'] = mixin((0, 1., reed(55, .2)), (.22, 1., reed(54, .2)), (.44, 1.1, reed(53, .75) * (1 + .3 * np.sin(2 * np.pi * 6 * np.arange(len(reed(53, .75))) / SR))), (.44, .8, upright(29, .8)))
S['coin'] = O['coin']
S['lost'] = mixin((0, 1., glide([(0, 520), (.1, 430), (.3, 250)], .32, [(0, 0), (.02, 1), (.32, 0)])), (.06, .5, bars(57, .4)))
S['twitch'] = mixin((0, 1., harp(57, .9, .3)), (0, .6, glide([(0, 700), (.05, 1100), (.12, 760), (.2, 1200)], .22, [(0, 0), (.01, 1), (.22, 0)])))
S['calm'] = mixin((0, 1., bars(76, .5)), (.08, 1., bars(83, .7)))
S['tell'] = mixin((0, 1., glide([(0, 900), (.12, 500), (.24, 820), (.4, 380)], .42, [(0, 0), (.02, 1), (.42, 0)])))
S['round'] = mixin((0, 1., ring(sec(2.6), ((98, 1, 1.4, 0), (163, .8, 1.8, .3), (247, .6, 2.4, .9), (391, .4, 3.4, 1.3), (640, .25, 5, .2)))), (0, .5, thump(110, 50, 12, .3)))
S['thunder'] = O['thunder']; S['swallow'] = mixin((0, 1., O['gulp'][:sec(.1)]), (.05, 1.2, glide([(0, 220), (.25, 90), (.6, 46)], .62, [(0, 0), (.05, 1), (.62, 0)])), (.8, 1., O['burp']))
S['win'] = mixin(*[(.12 * k, .9, bars(m, 1.)) for k, m in enumerate((67, 72, 76, 79, 84))], (.6, 1., bell(96, 1.6, 4)), (.6, .8, bell(91, 1.6, 4)), *[(.6 + .02 * k, .7, P(m, 1.6, .5, 1., .15)) for k, m in enumerate((48, 55, 60, 64, 67, 72))], (.0, .7, S['meow']))
S['lose'] = O['over']; S['tap'] = mixin((0, 1., wood(620, 40, .07)))
if __name__ == '__main__':
    R = HERE + '/../../../fishy/'; os.makedirs(R + 'sounds', exist_ok=True); out = []; table = {}; at = 0.
    for k, x in S.items():
        x = hp(np.asarray(x, float), 42); x = x / np.abs(x).max() * .92; e = sec(.008); x[-e:] *= np.linspace(1, 0, e); table[k] = [round(at, 4), round(len(x) / SR, 4), round(float(loud(x)), 1)]; out += [x, np.zeros(sec(.05))]; at += (len(x) + sec(.05)) / SR
    y = sg.resample_poly(np.concatenate(out), 1, 2); wavfile.write('/tmp/fishy-fx.wav', SR // 2, (np.clip(y, -1, 1) * 32767).astype(np.int16)); wavfile.write(R + 'sounds/effects.wav', SR // 2, (np.clip(y, -1, 1) * 32767).astype(np.int16))
    open(R + 'sounds/effects.json', 'w').write(json.dumps(table)); print(len(S), 'sounds', f'{at:.1f} s', os.path.getsize(R + 'sounds/effects.wav') // 1024, 'KB')
