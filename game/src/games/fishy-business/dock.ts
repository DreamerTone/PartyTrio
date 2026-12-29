import type { State, Player } from '../../kit/types'
import { distance } from '../../kit/rules'
import { escape } from '../../kit/menu'
import { direction } from '../../kit/direction'
import {
  boat,
  fish,
  banned,
  ice,
  cargo,
  hidden,
  bluff,
  nearest,
  rules,
  type Match,
} from './rules'
const ports = ['Brine Bay', 'Parade Pier', 'Moonlit Cove']
const colors = ['#ff5864', '#22dca6', '#48bbff']

export function dock(
  s: State,
  p: Player,
  yaw: number,
  device: string,
  action: string,
  special: string,
): [string, string] {
  const d = s.data as Match,
    k = d.crew[p.id]
  const officer = p.id === d.inspector
  const warm = s.phase === 'warm',
    reveal = d.stage === 'reveal'
  const item = d.crates[k.carrying]
  const key = device === 'keys' ? 'E' : device === 'pad' ? 'X' : action
  const alt = device === 'keys' ? 'Q' : device === 'pad' ? 'B' : special
  const go = (target: { x: number; z: number }, msg: string) =>
    direction(p, target, yaw) + ' • ' + msg
  const point = nearest(s, p)
  const next = d.crates
    .filter((c) => !hidden(c) && !c.revealed)
    .sort((a, b) => distance(p, a) - distance(p, b))[0]
  const contraband = cargo[d.arena]
  const shown = s.twist >= 0 ? ' · ' + rules.twists[s.twist] : ''
  const banner =
    warm && !officer
      ? 'Get your crates past the inspector, and lie about what’s inside.'
      : reveal
        ? 'Opening the cargo'
        : ports[d.arena] + ' · ' + contraband + ' banned' + shown
  const loaded = d.crates.filter((c) => c.loaded).length
  const fact = () => {
    if (reveal) return loaded + ' on board • Watch the lids'
    if (officer)
      return (
        'Inspector • ' +
        (d.opened >= 0 ? 'Check spent' : 'Open ONE crate') +
        ' · ' +
        loaded +
        ' loaded'
      )
    if (item)
      return (
        'Carrying ' +
        (item.banned ? contraband : 'fish') +
        (item.iced ? ' on ice' : k.sneak ? ' quietly' : '') +
        ' · ' +
        k.loaded +
        '/3 loaded'
      )
    return (
      'Smuggler • ' +
      k.loaded +
      '/3 loaded · Fish +' +
      (s.twist === 5 ? 2 : 1) +
      ' or ' +
      contraband +
      ' +3'
    )
  }
  const aim = () => {
    if (reveal) return 'Each delivery pays its owner'
    if (officer) {
      if (d.opened >= 0) return 'Lid used • Watch the remaining deliveries'
      if (point >= 0) {
        if (d.hold > 0)
          return (
            'Keep holding • ' +
            Math.min(100, Math.round((100 * d.hold) / 1.1)) +
            '%'
          )
        return (
          '#' +
          (point + 1) +
          ' • ' +
          (device === 'touch'
            ? 'Tap Shake to test • Hold to open'
            : 'Tap ' + key + ' to shake • Hold to open')
        )
      }
      if (next) return go(next, 'Inspect a crate • Ask what’s inside')
      return (
        'Question the crew • Watch for ' +
        ['drips', 'rattles', 'squeaks'][d.arena]
      )
    }
    if (d.grace) return 'Boat sealed • Last chance to bluff out loud'
    if (item) {
      if (action === 'Load') return key + ' • Hand off your crate'
      if (action === 'Ice') return key + ' to mask clues • Or head to boat'
      if (hidden(p))
        return go(
          boat,
          device === 'touch'
            ? 'Carry to boat • Sneak hides clues'
            : 'Carry to boat • ' + alt + ' to ' + (k.sneak ? 'run' : 'sneak'),
        )
      if (k.sneak)
        return go(
          boat,
          device === 'touch'
            ? 'Sneaking to the boat'
            : 'Sneaking • ' + alt + ' to run',
        )
      if (!item.iced && distance(ice, p) < 4)
        return go(ice, 'Add ice to cover your tracks')
      return go(
        boat,
        item.iced
          ? 'Load at boat • Ice masks clues'
          : s.twist === 1
            ? 'Load at boat • Stay quiet'
            : 'Load at boat • Hide noise near the band',
      )
    }
    if (action === 'Bluff')
      return key + ' • Fake a tell on crate #' + (bluff(s, p) + 1)
    if (k.packed === 3) {
      const bait = d.crates.find(
        (c) => c.owner === p.id && !c.baited && !c.revealed,
      )
      if (d.opened < 0 && bait) return go(bait, 'Bluff at your loaded crate')
      return 'All aboard • Talk your way out of trouble'
    }
    if (action === 'Pack')
      return (
        (device === 'touch' ? 'Tap Pack for ' : key + ' • Pack ') +
        (distance(p, fish) < distance(p, banned) ? 'fish' : contraband)
      )
    if (hidden(p))
      return (
        'Walk to fish or ' +
        contraband +
        ' • ' +
        (device === 'touch' ? 'Tap Pack' : key + ' to pack')
      )
    return go({ x: 0, z: 5.4 }, 'Return to the packing shed')
  }
  const all = s.players.slice().sort((a, b) => b.score - a.score)
  const list = all
    .map((q) => {
      const who = q.profile.name + (q === p ? ' (you)' : '')
      const n = s.players.indexOf(q)
      return (
        '<div><i style="background:' +
        colors[n] +
        '"></i><span>' +
        escape(who) +
        (q.id === d.inspector ? '<em>Inspector</em>' : '') +
        '</span><b>' +
        q.score +
        '</b></div>'
      )
    })
    .join('')
  const clue =
    officer && point >= 0 && d.crates[point].clueTime > 0
      ? d.crates[point].clue
      : ''
  const signals = d.crates.flatMap((c, i) =>
    c.tell > 0 && !hidden(c) && !c.revealed
      ? [
          s.players.find((q) => q.id === c.owner)!.profile.name +
            ' #' +
            (i + 1) +
            ' ' +
            ['drips!', 'rattles!', 'squeaks!'][d.arena],
        ]
      : [],
  )
  const news = [clue || s.news || 'The boat is here', ...signals].join('  ·  ')
  const advice = officer
    ? 'Catch +3 • Fish costs 2'
    : k.carrying >= 0
      ? 'Bluff out loud!'
      : 'Fish is safe'
  const report =
    '<div class="harbor"><div class="fish-top"><span>' +
    escape(banner) +
    '</span><b>' +
    Math.ceil(s.time) +
    's</b></div><div class="job">' +
    escape(fact()) +
    '</div><div class="dock-news">' +
    escape(news) +
    '</div></div>'
  const score =
    '<div class="manifest"><strong>Coins</strong>' +
    list +
    '<small>' +
    advice +
    '</small></div>'
  return [aim(), report + score]
}
