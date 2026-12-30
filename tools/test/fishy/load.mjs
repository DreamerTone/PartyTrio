// Loads the rules of Fishy Business without a browser. Used by every test in here.
import fs from 'fs'
export const files = ['stage', 'things', 'cats', 'charms', 'night', 'hands', 'minds', 'hint']
export function load(patch = x => x) {
  const src = patch(files.map(f => fs.readFileSync(new URL('../../../fishy/rules/' + f + '.js', import.meta.url), 'utf8')).join('\n'))
  return new Function(src + '\nreturn { second, things, tricks, fishes, isFish, signsOf, misfits, locals, localAt, newNight, stepNight, setPerson, planOf, plans, priceOf, sellerAt, charms, newsNow, freeLooks, lookPrice, canLook, caughtOut, stories, best, worth, bestLook, hint, hand, packHand, unpackHand, random, PACK, SERVE, JUDGE, REVEAL, TALLY, RAIN, DARK, HICCUPS, SHARP, BUY, LIAR }')()
}
