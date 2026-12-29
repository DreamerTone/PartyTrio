import type { State, Player } from '../../kit/types'
import { escape } from '../../kit/menu'
import {
  ALARM,
  LIMIT,
  type Mine,
  atCart,
  onRope,
  openShaft,
  rules,
  buttons,
} from './rules'
const names = ['Peach Quarry', 'Lantern Grotto', 'Dragon Furnace']
const colors = ['#ff969c', '#90ffcb', '#86ceff']
const sec = (time: number) => Math.ceil(time) + 's'
export function hud(
  s: State,
  p: Player,
  device: string,
): [string, string, string, string] {
  const d = s.data as Mine,
    i = s.players.indexOf(p),
    m = d.miners[i]
  const warm = s.phase === 'warm',
    rope = onRope(d, p),
    cart = atCart(d, p),
    shaft = openShaft(d, p)
  const [act, special] = buttons(s, p),
    touch = device === 'touch',
    pad = device === 'pad'
  const dig = touch ? 'Dig' : pad ? 'X' : 'E',
    jump = touch ? 'Jump' : pad ? 'A' : 'Space',
    up = touch ? 'Stick up' : pad ? 'Left stick up' : 'W',
    call = touch ? special || 'Rope' : pad ? 'B' : 'Q'
  const weight = m.bag,
    full = weight >= LIMIT
  const delta = d.rope - p.x
  const dir = Math.abs(delta) < 1 ? '' : delta < 0 ? 'left ' : 'right '
  const marker = 'Rope ' + dir + Math.ceil(Math.abs(delta) / 2) + ' blocks'
  const title = warm
    ? 'Try your pick'
    : s.twist < 0
      ? names[d.arena]
      : rules.twists[s.twist]
  function objective() {
    if (d.summary) return d.summary
    if (m.lost) return 'Lava got your bag • Watching the team'
    if (m.safe) return 'Home safe • Waiting for the crew'
    if (warm && s.time > 21.4)
      return 'Dig for gems, then climb out before the lava gets you!'
    if (d.alarm)
      return (
        'Lava rising! Get above ground • ' +
        Math.ceil(Math.max(0, -p.y) / 2) +
        ' levels left'
      )
    if (!warm && s.time < ALARM + 5)
      return 'Get ready to escape • Alarm in ' + sec(s.time - ALARM)
    if (warm) {
      if (!m.dug) return 'Hold ' + dig + ' to dig straight down'
      if (!m.used && !cart)
        return 'One rope for everyone • Call it down your shaft'
      if (cart && m.bag) return 'Cart banks team gems • Carry gold out yourself'
      if (!m.climbed && rope && p.y < 0)
        return 'Climb the line to save your bag'
      if (!m.jumped) return jump + ' to hop up a ledge'
      return 'Deep gems pay more • Heavy bags slow you down'
    }
    if (!m.dug && s.players.filter((q) => !q.bot).length === 1)
      return 'Dig to start the crew • Get five hauls home'
    if (d.bank >= d.quota) return 'Enough gems! Get at least one miner home'
    if (full) return 'Bag full • Bank or climb out'
    if (m.gold) return 'Gold is yours if you make it out'
    if (m.bag) return 'Cart or surface to bank ' + m.value + ' for the team'
    return d.arena === 1
      ? 'Hard rock takes longer • Look for soft seams'
      : d.arena === 2
        ? 'Mine deep before lava surges'
        : 'Team gems • Win five digs together'
  }
  function tip() {
    if (d.summary)
      return (
        names[d.arena] +
        (s.round === 9 ? ' • See results next' : ' • Vote together next')
      )
    if (m.safe || m.lost)
      return d.bank >= d.quota
        ? 'Gems safe • One miner must escape'
        : 'Need ' + (d.quota - d.bank) + ' more gem points'
    if (
      rope &&
      p.y < -0.15 &&
      (d.alarm || m.climb || !m.bag || (full && !cart))
    )
      return up + ' to climb the rope'
    if (m.climb && p.y === 0) return 'Move sideways onto solid ground'
    if (p.y <= -19.98 && !m.bag && !m.gold && !d.alarm)
      return 'Bedrock • Hold ' + dig + ' and move sideways'
    if (cart && m.bag)
      return call + ' • Send ' + m.value + ' up   /   ' + up + ' to climb'
    if (!warm && s.time < ALARM + 5 && p.y >= 0)
      return 'Stay above ground to escape'
    if (!warm && d.bank >= d.quota && p.y >= 0)
      return 'Stay safe or try for more gold'
    if (d.alarm || full) {
      if (!d.cooldown && shaft && !rope)
        return call + ' • Call line / ' + up + ' to climb'
      return marker + ' • ' + jump + ' up steps'
    }
    if (warm && !m.dug)
      return 'Hold ' + dig + ' alone for down • Move sideways to tunnel'
    if (!rope && shaft && p.y < 0 && !d.cooldown && (!m.used || m.bag))
      return call + ' • Bring rope and cart here'
    if (!shaft && p.y < 0) return 'Find open sky for rope • ' + marker
    if (m.climbed && warm)
      return jump + ' to hop • Hold ' + dig + ' and move to tunnel'
    if (p.y <= -19.98) return 'Bedrock • Hold ' + dig + ' and move sideways'
    if (rope && p.y < 0) return up + ' to climb • Hold ' + dig + ' to dig'
    return 'Hold ' + dig + ' to mine • ' + jump + ' up ledges'
  }
  const last = d.summary
    ? d.miners.filter((v) => v.safe).length +
      ' / ' +
      s.players.length +
      ' escaped'
    : m.noteTime > 0
      ? m.note
      : s.newsTime > 0 && s.news && s.news !== s.game
        ? s.news
        : m.note
          ? 'Last • ' + m.note
          : 'Gems for the team'
  const team = [...s.players]
    .sort((a, b) => b.score - a.score)
    .map((q) => {
      const n = s.players.indexOf(q),
        r = d.miners[n]
      return (
        '<div style="color:' +
        colors[n] +
        '"><span>' +
        escape(q === p ? 'You' : q.profile.name) +
        '</span><b>' +
        (r.lost ? 'Out · ' : r.safe ? 'Safe · ' : '') +
        q.score +
        '</b></div>'
      )
    })
    .join('')
  const timer = d.summary
    ? 'Next ' + sec(s.time)
    : d.alarm
      ? 'Lava ' + sec(s.time)
      : warm
        ? sec(s.time)
        : 'Lava in ' + sec(s.time - ALARM)
  const info =
    '<div class="dt-hud' +
    (d.alarm ? ' dt-hot' : '') +
    '"><div class="dt-bar"><b>' +
    timer +
    '</b>Team gems <em class="dt-haul">' +
    d.bank +
    '/' +
    d.quota +
    '</em><span>' +
    p.rounds +
    (p.rounds >= 5 ? ' saved' : '/5 digs') +
    '</span></div><strong>' +
    escape(objective()) +
    '</strong><small>' +
    escape(last) +
    '</small></div>' +
    '<aside class="dt-gold"><strong>Gold brought out</strong>' +
    team +
    '</aside>' +
    '<aside class="dt-bag"><strong>Bag ' +
    weight +
    '/' +
    LIMIT +
    '</strong><div>Gems <b>' +
    m.value +
    '</b></div><div>Gold <b>' +
    m.gold +
    '</b></div><span>' +
    (d.cooldown > 0 ? 'Rope in ' + sec(d.cooldown) : 'Rope ready') +
    '</span><small>' +
    escape(title) +
    '</small></aside>'
  return [act, special, tip(), info]
}
