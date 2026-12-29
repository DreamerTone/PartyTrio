import { escape } from '../../kit/menu'
import type { State, Player } from '../../kit/types'
import {
  powers,
  arenas,
  costs,
  rules,
  shrine,
  index,
  pos,
  delta,
  type Planet,
} from './rules'
const shades = ['#ff9289', '#57ffd1', '#86d5ff']
const icons = ['💧', '🌱', '🐄', '🌉', '⚡', '🐸']
function clock(t: number) {
  const v = Math.ceil(t)
  return Math.floor(v / 60) + ':' + String(v % 60).padStart(2, '0')
}
export function hud(
  s: State,
  p: Player,
  device: string,
): [string, string, string, string] {
  const d = s.data as Planet,
    n = s.players.indexOf(p),
    a = d.tribes[n],
    k = a.power
  const warm = s.phase === 'warm',
    free = d.free,
    active = !free && !warm
  const area = index(p),
    tile = d.tiles[area],
    pad = (warm || free) && area === shrine(a)
  const touch = device === 'touch',
    gamepad = device === 'pad'
  const mode = warm ? 'Practice' : free ? 'Free play' : 'Race'
  const action = pad ? (free ? 'Finish' : 'Free') : powers[k],
    use = touch ? action : gamepad ? 'X' : 'E',
    next = touch ? 'Next' : gamepad ? 'B' : 'Q',
    jump = touch ? 'Home' : gamepad ? 'A' : 'Space'
  const flag = pos(a.home),
    atHome = Math.abs(delta(p.x - flag.x)) < 1.25 && Math.abs(p.z) < 1.25
  const pop = Math.max(...d.tribes.map((v) => v.pop))
  const land = d.tribes.reduce(
    (x, t, j) =>
      Math.abs(delta(p.x - pos(t.home).x)) <
      Math.abs(delta(p.x - pos(d.tribes[x].home).x))
        ? j
        : x,
    0,
  )
  const title =
    land === n ? 'Your island' : s.players[land].profile.name + '’s island'
  const vote = d.tribes.filter((v, j) => v.vote && !s.players[j].bot).length
  const limit = Math.floor(s.players.filter((v) => !v.bot).length / 2) + 1
  const ballot = vote + '/' + limit + ' votes'
  const help = [
    tile.fire
      ? 'Put out the fire'
      : d.arena === 1 && !tile.land
        ? 'Freeze the water for a crossing'
        : 'Water crops and fight fires',
    tile.tree
      ? 'Clear trees to plant a field'
      : tile.land && tile.house == null
        ? 'Sow grass • Rain ripens crops'
        : 'Fly over open grass to plant',
    tile.farm ? 'Milk makes a richer harvest' : 'Drop on crops for milk',
    'Cross the northern sea to reach farms',
    tile.wet ? 'Wet ground won’t burn' : 'Strike dry forest to start a fire',
    'A hungry frog eats the harvest',
  ]
  function guide() {
    if (pad)
      return a.vote
        ? 'Voted • ' + use + ' to undo'
        : use + ' to vote • ' + (free ? 'End together' : 'Play without a goal')
    if (warm) {
      if (!(a.lesson & 1))
        return (
          (k === 0 ? use + ' • Water the grass' : next + ' until Rain') +
          ' in the yellow ring'
        )
      if (!(a.lesson & 2)) return next + ' • Change miracles to Seed'
      if (!(a.lesson & 4)) return 'Fly right • Move the yellow ring to grass'
      if (!(a.lesson & 8))
        return k === 1
          ? use + ' • Plant in the ring'
          : next + ' until Seed • Plant on grass'
      if (!(a.lesson & 16)) return jump + ' • Fly straight back to your flag'
    }
    if (active && a.charge < costs[k])
      return 'Need ' + costs[k] + ' charge • ' + next + ' to switch'
    return powers[k] + ' • ' + help[k]
  }
  function goal() {
    if (warm && s.time > 22)
      return 'Look after your little people, and mess with everyone else’s.'
    if (s.focus && s.focusTime > 0 && s.newsTime > 0 && s.news) return s.news
    if (warm && a.vote) return 'Free play • ' + ballot
    if (pad) return (free ? 'Finish' : 'Free play') + ' • ' + ballot
    if (free)
      return vote
        ? 'Finish together • ' + ballot
        : 'No goal • Experiment with miracles'
    if (warm && (a.lesson === 31 || s.time < 8))
      return 'Fly down from your flag to vote for free play'
    if (warm || d.tick < 460) return 'Grow the biggest tribe in ten minutes'
    if (a.pop > a.cap) return 'Short of homes • Keep land open to build'
    if (a.food < 4) return 'Low food • Seed grass, then rain on it'
    if (a.grudge >= 0)
      return 'Your people are raiding ' + s.players[a.grudge].profile.name
    if (a.pop === pop && d.tribes.filter((q) => q.pop === pop).length > 1)
      return 'Tied for first • Five spare food grows the tribe'
    if (a.pop === pop) return 'Keep the lead • Feed your people'
    return 'Grow by ' + (pop - a.pop + 1) + ' to take the lead'
  }
  const tab = d.tribes
    .map(
      (t, i) =>
        '<span style="color:' +
        shades[i] +
        '">' +
        (!free && t.pop === pop ? '★ ' : '') +
        escape(i === n ? 'You' : s.players[i].profile.name) +
        ' <b' +
        (i === n ? ' class="pg-pop"' : '') +
        '>' +
        t.pop +
        '</b></span>',
    )
    .join('')
  const subject = tile.fire
    ? 'Fire'
    : tile.ice
      ? 'Ice'
      : tile.bridge
        ? 'Bridge'
        : !tile.land
          ? 'Sea'
          : tile.tree
            ? 'Woods'
            : tile.cow
              ? 'Pasture'
              : tile.house != null
                ? 'House'
                : tile.farm
                  ? tile.farm === 3
                    ? 'Ripe'
                    : 'Field'
                  : pad
                    ? 'Vote'
                    : 'Grass'
  const status =
    a.until > d.tick
      ? a.note
      : s.newsTime > 0 && s.news && s.news !== s.game
        ? s.news
        : a.note
          ? 'Last • ' + a.note
          : 'Three food builds a house'
  const weather = arenas[d.arena]
  const info =
    '<div class="pg-top"><div><b class="pg-mode">' +
    mode +
    '</b>' +
    (active ? '<strong>' + clock((18000 - d.tick) / 30) + '</strong>' : '') +
    tab +
    '</div><em>' +
    escape(goal()) +
    '</em><small>' +
    escape(status) +
    '</small></div>' +
    '<aside class="pg-left"><strong>' +
    weather +
    '</strong><div>Food <b>' +
    a.food +
    '</b></div><div>Room for <b>' +
    a.cap +
    '</b></div>' +
    (s.twist < 0
      ? ''
      : '<small>' +
        rules.pictures[s.twist] +
        ' ' +
        rules.twists[s.twist] +
        '</small>') +
    '</aside>' +
    '<aside class="pg-right"><strong style="color:' +
    shades[land] +
    '">' +
    escape(title) +
    '</strong><div>' +
    subject +
    (tile.wet ? ' • Wet' : '') +
    '</div>' +
    (atHome && !active
      ? '<small>↓ Stripes • ' + (free ? 'Finish' : 'Free play') + '</small>'
      : '') +
    '</aside>' +
    '<div class="pg-hands"><span>' +
    icons[k] +
    ' <b class="pg-power">' +
    powers[k] +
    '</b>' +
    (active ? ' × ' + costs[k] : '') +
    '</span>' +
    (active
      ? '<i>' +
        Array.from(
          { length: 6 },
          (_, n) => '<u class="' + (n < a.charge ? 'on' : '') + '"></u>',
        ).join('') +
        '</i>'
      : '') +
    '<span>' +
    next +
    ' › ' +
    icons[(k + 1) % 6] +
    ' ' +
    powers[(k + 1) % 6] +
    '</span></div>'
  return [action, 'Next', guide(), info]
}
