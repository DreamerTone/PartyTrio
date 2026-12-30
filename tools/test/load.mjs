// Loads the rules of Stack Shack without a browser. Used by every test in here.
import fs from 'fs'
export const files = ['stage', 'food', 'tower', 'grill', 'guests', 'tortoise', 'gifts', 'stations', 'hands', 'hint', 'kitchen']
export function load(patch = x => x) {
  const src = patch(files.map(f => fs.readFileSync(new URL('../../stack/rules/' + f + '.js', import.meta.url), 'utf8')).join('\n'))
  return new Function(src + '\nreturn { stage, second, newKitchen, stepKitchen, setPerson, stackHeight, towerTop, layerAt, danger, wanted, doneness, gauge, hint, hand, packHand, unpackHand, isRaw, isBurnt, recipeOf, foodHeight, quota, hunger, mayUse, stationsOf, stationOf, ownerOf, manners, random, HEEL, CROWN, RAW, PATTY, BURNT }')()
}
