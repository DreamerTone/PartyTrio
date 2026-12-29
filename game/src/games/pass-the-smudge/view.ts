import * as T from 'three'
import { arenas } from './arenas'
import { gallery as makeGallery } from './gallery'
import { el } from '../../kit/menu'
import { distance } from '../../kit/rules'
import { direction } from '../../kit/direction'
import type { View } from '../../kit/world'
import { easel, nearestExhibit, chainFor, rules, type Match } from './rules'
import { brush } from './brush'
import './style.css'
export { rules } from './rules'
export function make(scene: T.Scene): View {
  const drawRoom = arenas(scene),
    drawPictures = makeGallery(scene)
  const root = document.createElement('div')
  root.id = 'studio'
  root.innerHTML =
    '<div class="stamp"><strong></strong><b></b></div><small></small>'
  el('hud').append(root)
  const board = brush(root)
  const title = root.querySelector('strong')!,
    clock = root.querySelector('b')!,
    note = root.querySelector('small')!
  const set = (node: HTMLElement, txt: string) => {
    if (node.textContent !== txt) node.textContent = txt
  }
  const view: View = {
    sample: board.sample,
    studio: true,
    dispose() {
      board.dispose()
      root.remove()
      delete document.body.dataset.paint
    },
    fact: (p) =>
      p.stat === 0
        ? 'Gallery wallflower'
        : p.stat === 1
          ? 'One dramatic toss'
          : p.stat + ' gallery gifts',
    update(t, s, me, device, yaw) {
      const d: Match = s.data,
        seat = s.players.indexOf(me)
      if (!d.stage || !d.chains?.[seat])
        return ['', '', 'Unpacking the paints…', '']
      drawRoom(t, s)
      drawPictures(s, d)
      const author = chainFor(s, seat)
      const stage = d.stage,
        warm = s.phase === 'warm'
      const here = distance(me, easel(seat)) <= 2.6
      const mode = stage === 'draw' && !here ? 'walk' : stage
      const drawing = mode === 'draw',
        gallery = stage === 'gallery'
      const entered = mode === 'draw' || stage === 'peek' || stage === 'guess'
      const image = d.chains[author]?.[d.pass - Number(stage === 'peek')] || ''
      const effect = d.effects[d.pass]
      const key = [d.seed, s.round, d.pass, mode].join('-')
      board.show(key, mode, image, effect, t)
      if (document.body.dataset.paint !== mode)
        document.body.dataset.paint = mode
      const pad = device === 'pad',
        touch = device === 'touch'
      const progress = d.pass ? 'Copy ' + d.pass + ' of 5' : 'Original'
      const goal = 'Copy what you saw before it smudges.'
      const exhibit = nearestExhibit(s, me)
      const prompt = d.prompts[author] || 'Surprise subject'
      const header = warm
        ? gallery
          ? 'Practice gallery'
          : goal
        : mode === 'write'
          ? 'Make up a secret subject'
          : mode === 'walk'
            ? 'Your easel is waiting'
            : drawing
              ? d.pass
                ? 'Draw it from memory!'
                : prompt
              : stage === 'peek'
                ? rules.twists[effect] + ' • Remember this!'
                : stage === 'guess'
                  ? 'Say your guess out loud!'
                  : exhibit < 0
                    ? 'Walk closer to a picture'
                    : d.prompts[exhibit]
      const artist = s.players[exhibit]?.profile.name
      const caption =
        mode === 'walk'
          ? 'Walk up to your easel'
          : mode === 'write'
            ? 'Optional • A surprise subject is ready'
            : drawing
              ? warm
                ? 'Draw a face • Passes automatically'
                : progress + ' • Passes automatically'
              : stage === 'peek'
                ? progress +
                  (image ? ' • Five-second peek' : ' • Blank page! Improvise')
                : stage === 'guess'
                  ? 'Last drawing • Prompt revealed in the gallery'
                  : exhibit >= 0
                    ? artist +
                      '’s wall • ' +
                      (s.news.includes('tomato') || s.news.includes('rose')
                        ? s.news
                        : 'Throw a rose or tomato')
                    : 'Gallery tour'
      set(title, header)
      set(note, caption)
      set(
        clock,
        Math.max(0, Math.ceil(s.time - (warm && stage === 'draw' ? 6 : 0))) +
          's',
      )
      const aim =
        mode === 'walk'
          ? direction(me, easel(seat), yaw) + ' • Walk to your canvas'
          : drawing
            ? touch
              ? 'Draw with your finger or Pencil'
              : pad
                ? 'Hold X and move the left stick'
                : 'Drag to paint • Right click for color'
            : stage === 'peek'
              ? 'Next, redraw from memory'
              : stage === 'guess'
                ? 'What was the original subject?'
                : gallery
                  ? exhibit < 0
                    ? 'Approach a painting'
                    : touch
                      ? 'Choose a gift'
                      : pad
                        ? 'X rose • B tomato'
                        : 'E rose • Q tomato'
                  : 'Share only when the gallery opens'
      view.jump = drawing ? 'Undo' : gallery || mode === 'walk' ? 'Jump' : ''
      root.classList.toggle('paper-open', entered)
      return [
        gallery ? 'Rose' : drawing && !touch ? 'Paint' : '',
        gallery ? 'Tomato' : drawing ? 'Next color' : '',
        aim,
        '',
      ]
    },
  }
  return view
}
