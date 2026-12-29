import { escape } from '../../kit/menu'
import { direction } from '../../kit/direction'
import { distance } from '../../kit/rules'
import type { State, Player } from '../../kit/types'
import {
  rules,
  near,
  buttons,
  capacity,
  trickCost,
  COOK,
  TRAYS,
  hasCook,
  radius,
  type Market,
} from './rules'
const streets = ['Lido Lane', 'Fiesta Row', 'Snowcap Square']
const trick = ['Pigeons', 'Salt', 'Mime']
const problems = [
  'Pigeons block sales',
  'Salt stops cooking',
  'Mime stops calls',
]
const shade = ['#ff8e99', '#60f0c6', '#78c8ff']
const food = ['Ice pops', 'Waffles']
const letter = (n: number) => ['Red', 'Mint', 'Blue'][n]
const seconds = (n: number) => Math.ceil(n) + 's'
export function hud(
  s: State,
  p: Player,
  device: string,
  yaw: number,
): [string, string, string, string] {
  const d = s.data as Market,
    i = s.players.indexOf(p),
    h = d.stands[i],
    x = h.x
  const station = near(s, p),
    [yellow, mint] = buttons(s, p)
  const touch = device === 'touch',
    pad = device === 'pad'
  const use = touch ? yellow || 'Cook' : pad ? 'X' : 'E',
    call = touch ? mint || 'Call' : pad ? 'B' : 'Q',
    jump = touch ? 'Jump' : pad ? 'A' : 'Space'
  const warm = s.phase === 'warm',
    done = !!d.summary
  const cap = capacity(s, h),
    [left, right] = h.stock
  const people = d.guests.filter(
    (g) =>
      g.target === -1 &&
      distance(g, p) <= radius(s) &&
      (g.rich || h.price === 3),
  )
  const queued = d.guests.filter((g) => g.target === i)
  const count = (n: number) => people.filter((g) => g.food === n).length
  function locate(dx: number, z: number, title: string) {
    const spot = { x: x + dx, z }
    return (
      direction(p, spot, yaw) +
      ' • ' +
      title +
      ' ' +
      Math.ceil(distance(p, spot)) +
      ' m'
    )
  }
  const price = 'One coin pays $3 • Two pay $6'
  function goal() {
    if (done) return d.summary
    if (warm && s.time > 21.5)
      return 'Your stand against theirs. Most cash by sunset wins!'
    if (h.trouble > 0) return problems[d.arena] + ' • ' + seconds(h.trouble)
    if (warm) {
      if (s.time <= 5) return 'Green sign to grow • Rival purple box for tricks'
      if (!h.cooked)
        return 'Make a snack in your ' + letter(i).toLowerCase() + ' stand'
      if (!h.called) return 'Use ' + call + ' near shoppers to draw them in'
      if (!h.jumped && s.time > 12) return jump + ' to hop over the cookers'
      if (!h.changed && s.time > 8)
        return 'Ring the gold bell to set your price'
      if (station?.kind === 'help')
        return 'Spend cash to hire help or expand trays'
      return price
    }
    if (s.time < 8 && s.round === 9)
      return 'Sunset in ' + seconds(s.time) + ' • Most cash wins!'
    if (s.round === 1 && s.time > 40)
      return 'Most cash by sunset wins • Stock your stand'
    if (
      station?.kind === 'bell' &&
      station.n === i &&
      !queued.length &&
      !people.length
    )
      return price
    if (queued.length) {
      if (h.price === 6 && queued.some((g) => !g.rich))
        return 'One-coin shopper waiting • Lower the price or pass'
      const missing = queued.find((g) => h.stock[g.food] === 0)
      if (missing)
        return (
          'Waiting for ' +
          food[missing.food].toLowerCase() +
          ' • Cook before they leave'
        )
      return queued.length + ' coming • Sales happen at the bell'
    }
    if (people.length)
      return 'Orders nearby • Pops ' + count(0) + ' • Waffles ' + count(1)
    if (h.price === 6) return 'Only two-coin shoppers pay $6'
    return 'Get close to shoppers and call them over'
  }
  function guide() {
    if (done)
      return s.round === 9
        ? 'Sunset • Count the cash'
        : 'Cash and upgrades carry over'
    if (h.trouble > 0) {
      if (station?.kind === 'box' && station.n === i)
        return use + ' • Clear ' + trick[d.arena].toLowerCase()
      return locate(3.5, 6, 'Your trick box')
    }
    if (station) {
      if (station.n !== i) {
        if (station.kind === 'box')
          return h.used
            ? 'One trick per shift'
            : d.stands[station.n].trouble > 0
              ? 'Stand already hit • Wait or try another'
              : p.score < trickCost(s)
                ? 'Need $' + trickCost(s)
                : use + ' • ' + trick[d.arena] + ' $' + trickCost(s)
        return h.used
          ? locate(0, 3, 'Your stand')
          : 'Rival stand • Trick box behind on right'
      }
      if (station.kind === 'bell')
        return use + ' • Set price to $' + (h.price === 3 ? 6 : 3)
      if (station.kind === 'help')
        return [
          !h.helper ? use + ' • Cook $' + COOK : 'Cook hired',
          !h.trays ? call + ' • Trays $' + TRAYS : 'Trays expanded',
        ].join('   /   ')
      if (station.kind === 'box')
        return 'Clear trouble here • Raid at a rival box'
      const k = station.kind === 'pop' ? 0 : 1
      if (!warm || !h.cooked || h.called)
        return (
          (h.stock[k] >= cap
            ? food[k] + ' full'
            : use + ' • Make ' + food[k].toLowerCase()) +
          (h.call > 0 ? '' : ' • ' + call + ' draws shoppers')
        )
    }
    if (Math.abs(p.x - x) > 5.6) return locate(0, 3, 'Your stand')
    if (!h.cooked) return 'Cookers • Pink pops left, waffles right'
    if (warm && !h.called) return call + ' • Bring in nearby shoppers'
    if (warm && h.called && !h.changed) return locate(0, 0, 'Price bell')
    if (!left && !right) return locate(0, 3, 'Empty trays')
    if (p.score >= TRAYS && (!h.helper || !h.trays) && s.round < 7)
      return locate(-3.5, 6, 'Green sign to grow')
    if (!h.call) return call + ' • Bring in shoppers'
    return 'Stand by a cooker or price bell'
  }
  const ranks = [...s.players]
    .sort((a, b) => b.score - a.score)
    .map((q) => {
      const n = s.players.indexOf(q),
        r = d.stands[n]
      return (
        '<div style="--stall:' +
        shade[n] +
        '"><span>' +
        escape(q === p ? 'You' : q.profile.name) +
        '</span><b' +
        (q === p ? ' class="sh-cash"' : '') +
        '>$' +
        q.score +
        '</b>' +
        (r.trouble > 0
          ? '<small>' + trick[d.arena] + ' ' + seconds(r.trouble) + '</small>'
          : '') +
        '</div>'
      )
    })
    .join('')
  const title = warm
    ? 'Try both snacks'
    : s.twist < 0
      ? streets[d.arena]
      : rules.twists[s.twist]
  const last =
    h.noteTime > 0
      ? h.note
      : s.newsTime > 0 &&
          s.news &&
          s.news !== 'Side Hustle' &&
          s.news !== d.summary
        ? s.news
        : h.note
          ? 'Last • ' + h.note
          : 'Match shopper pictures'
  const board =
    '<div class="sh-head"><div><b>' +
    seconds(s.time) +
    '</b>' +
    escape(title) +
    '<b style="background:' +
    shade[i] +
    '">' +
    letter(i) +
    ' stand</b></div><strong>' +
    escape(goal()) +
    '</strong><small>' +
    escape(last) +
    '</small></div>'
  const stock =
    '<aside class="sh-stats"><div>Price<b class="sh-price">$' +
    h.price +
    '</b></div><div>Pops<b>' +
    left +
    '/' +
    cap +
    '</b></div><div>Waffles<b>' +
    right +
    '/' +
    cap +
    '</b></div><span>' +
    (h.call > 0 ? 'Call in ' + seconds(h.call) : 'Call ready') +
    '</span>' +
    (hasCook(s, h) ? '<span>Cook on</span>' : '') +
    '</aside>'
  return [
    done ? '' : yellow,
    done ? '' : mint,
    guide(),
    board +
      stock +
      '<aside class="sh-ranks"><strong>Cash</strong>' +
      ranks +
      '</aside>',
  ]
}
