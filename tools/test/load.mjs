// Loads the rules of Stack Shack without a browser. Used by every test in here.
import fs from 'fs'
export const files = ['stage', 'food', 'plate', 'cook', 'guests', 'tortoise', 'gear', 'helpers', 'kitchen']
export function load(patch = x => x) {
  const src = patch(files.map(f => fs.readFileSync(new URL('../../stack/rules/' + f + '.js', import.meta.url), 'utf8')).join('\n'))
  return new Function(src + '\nreturn { stage, second, dayLength, hunger, newKitchen, stepKitchen, setPerson, newHelper, decide, perform, stackHeight, stackTop, layerAt, lineX, whatNow, fitsOrder, foodHeight, usable, hands, HEEL, CROWN, RAW, PATTY }')()
}
