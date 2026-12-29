import { escape } from '../../kit/menu'
import { direction } from '../../kit/direction'
import { distance } from '../../kit/rules'
import type { Player, State } from '../../kit/types'
import {
  action,
  waveSpeed,
  nearStand,
  roles,
  actions,
  powers,
  rules,
  type Match,
} from './rules'

const place = ['Sugar Street', 'Cactus Canyon', 'Sherbet Beach']
const upgrade = ['Wide', 'Quick']
const accent = ['#ffd171', '#ffa7bf', '#87ebff']
const tenth = (x: number) => (Math.ceil(x * 10) / 10).toFixed(1) + 's'
export function hud(
  s: State,
  p: Player,
  device: string,
  yaw: number,
): [string, string, string, string] {
  const d = s.data as Match,
    c = d.crew[p.id]
  const warm = s.phase === 'warm',
    prep = d.prep > 0
  const distanceToTruck = distance(p, d.truck),
    escort = distanceToTruck <= d.ring
  const yellow = action(s, p),
    r = c.role,
    tool = nearStand(s, p)
  const pad = device === 'pad',
    touch = device === 'touch'
  const use = touch ? yellow : pad ? 'X' : 'E',
    big = touch ? powers[r] : pad ? 'B' : 'Q',
    jump = touch ? 'Jump' : pad ? 'A' : 'Space'
  const boss = d.enemies.find((e) => e.boss)
  const arrival = (p.z - d.wave) / waveSpeed
  const imminent =
    !c.crossed && arrival > 0 && arrival < 1.2 && d.shield < arrival
  const elapsed = 25 - s.time
  const home =
    direction(p, d.truck, yaw) + ' • Truck ' + Math.ceil(distanceToTruck) + ' m'
  const cooldown = c.power > 0 ? tenth(c.power) : 'Ready'
  const teach = [
    ['Hold ' + use + ' to shoot heat critters', big + ' fires three scoops'],
    ['Hold ' + use + ' to push critters away', big + ' blocks all heat'],
    ['Hold ' + use + ' to slow heat critters', big + ' traps a crowd in ice'],
  ]
  function goal() {
    if (d.finished) return d.reason
    if (warm && elapsed < 3.8)
      return 'Get the ice cream truck to the beach before it melts'
    if (warm && elapsed >= 21)
      return 'Save five tubs, including the beach delivery'
    if (c.stun > 0) return 'Heat wave hit • Jump the next one'
    if (d.charge > 0)
      return (
        'Sunbeam in ' + tenth(d.charge) + ' • ' + d.burst + ' hits to stop it'
      )
    if (imminent)
      return 'Heat wave in ' + tenth(arrival) + ' • Clear the orange line'
    if (prep && r < 0) return 'Choose different tools • Left to right'
    if (prep && s.round >= 2)
      return c.upgrade < 0
        ? 'Pick an upgrade • Left Wide or right Quick'
        : 'Choose a road • Quiet left or shortcut right'
    if (prep) return 'Step inside the ring to move the truck'
    if (!d.moving && d.progress < 0.999)
      return 'Truck stopped • Someone stand in the ring'
    if (warm) {
      if (!c.used && elapsed < 12) return teach[r][0]
      if (!c.special && elapsed < 16) return teach[r][1]
      if (!c.jump && elapsed < 19) return jump + ' over orange waves'
      if (elapsed < 21) return 'Stand in the ring • Clear the swarm'
      return 'Save five tubs, including the beach delivery'
    }
    if (boss) return 'Defeat the sun • Keep the truck cold'
    if (s.round === 1 && d.ticks >= 346 && d.ticks < 530)
      return 'One tub per stop • Keep it cold to the line'
    if (d.enemies.some((e) => e.brute))
      return 'Armoured critter • Use a power or combo'
    if (d.heat > 72) return 'Ice cream melting • Clear the ring!'
    if (d.shield > 0) return 'Shield up • Push critters back'
    if (d.enemies.some((e) => e.frozen > 0))
      return 'Hit frozen critters to shatter them'
    if (s.round === 9) return 'Beach delivery • Stop the giant sun'
    if (d.ticks < 346) return 'Save five tubs, including the beach delivery'
    if (d.arena === 1) return 'Guard the front • Stop the charge'
    if (d.arena === 2) return 'Watch both sides • Jump the waves'
    return 'Stay with the truck • Clear the swarm'
  }
  function hint() {
    if (d.finished)
      return d.won ? 'Tub packed • Keep five cold' : 'No tub this stop'
    if (r < 0)
      return tool >= 0
        ? use +
            ' • ' +
            roles[tool] +
            ' • ' +
            actions[tool] +
            ' + ' +
            powers[tool]
        : 'Find a tool • Scooper, Cone or Sprinkler'
    if (c.stun > 0) return 'Back in ' + tenth(c.stun)
    if (prep && s.round >= 2 && c.upgrade < 0)
      return 'Through a gate • Wide attack or fast power'
    if (prep && s.round >= 2 && c.vote < 0)
      return 'Run to a flag • Shortcut has more heat'
    if (prep && s.round >= 2)
      return (c.vote ? 'Shortcut' : 'Quiet road') + ' • Stand in the ring'
    if (d.charge > 0 && d.shield > 0)
      return 'Shield up • Keep attacking the sun'
    if (d.charge > 0 && c.power <= 0)
      return (
        big +
        ' now • ' +
        ['Strike three times', 'Block the beam', 'Stop the beam'][r]
      )
    if (d.charge > 0) return 'Hold ' + use + ' • Hit the sun together'
    if (imminent)
      return !p.ground
        ? 'Above the wave'
        : arrival < 0.56
          ? jump + ' now!'
          : 'Get ready to jump'
    if (!escort) return home
    if (warm && elapsed < 10)
      return 'Hold ' + use + ' • Aims at nearby critters'
    if (warm && !c.special) return teach[r][1]
    if (boss)
      return (
        direction(p, boss, yaw) + ' • ' + roles[r] + ' • ' + use + ' to attack'
      )
    if (!c.used) return teach[r][0]
    if (d.enemies.length && c.power <= 0) return teach[r][1]
    return 'Inside ring • ' + (d.moving ? 'Moving' : 'Hold position')
  }
  const players =
    '<aside class="mt-crew"><b>Helpers</b>' +
    s.players
      .map((q) => {
        const a = d.crew[q.id]
        return (
          '<div style="--flavour:' +
          (accent[a.role] || '#fffbdb') +
          '"><span>' +
          escape(q === p ? 'You' : q.profile.name) +
          '</span><small>' +
          (a.role < 0 ? 'Picking…' : roles[a.role]) +
          '</small></div>'
        )
      })
      .join('') +
    '</aside>'
  const stock =
    r < 0 || d.finished
      ? ''
      : '<aside class="mt-ability"><b>' +
        actions[r] +
        '</b><span>Hold ' +
        (touch ? 'to use' : use) +
        '</span><b>' +
        powers[r] +
        '</b><span>' +
        cooldown +
        '</span>' +
        (c.upgrade < 0 ? '' : '<strong>' + upgrade[c.upgrade] + '</strong>') +
        '</aside>'
  const status = prep
    ? 'Leaving in ' + Math.ceil(d.prep) + 's'
    : d.finished
      ? 'Stop over'
      : warm
        ? 'Practice'
        : s.twist >= 0
          ? rules.twists[s.twist]
          : place[d.arena]
  const meter = (name: string, percent: number, tint: string) =>
    '<span class="mt-bar"><i style="width:' +
    Math.max(0, Math.min(100, percent)) +
    '%;background:' +
    tint +
    '"></i><b>' +
    name +
    ' ' +
    Math.ceil(percent) +
    '%</b></span>'
  const title =
    '<div class="mt-head"><div class="mt-total"><b>' +
    Math.ceil(s.time) +
    's</b>' +
    escape(status) +
    '<b>' +
    (d.saved >= 5 ? d.saved + ' cold tubs' : 'Tubs ' + d.saved + '/5') +
    '</b></div>' +
    '<div class="mt-meters">' +
    meter('Cold', 100 - d.heat, d.heat > 75 ? '#ff8161' : '#67e3f7') +
    meter('Trip', 100 * d.progress, '#7bf3bf') +
    (boss ? meter('Sun', (boss.hp * 100) / boss.max, '#ffab54') : '') +
    '</div><strong>' +
    escape(goal()) +
    '</strong><small>' +
    escape(
      d.finished
        ? s.round === 9
          ? 'Final delivery'
          : 'Next stop • Team vote'
        : s.news === 'Meltdown'
          ? 'Stand by the tool you want'
          : (s.newsTime > 0 ? '' : 'Last • ') + (s.news || 'Meltdown'),
    ) +
    '</small></div>'
  return [
    d.finished ? '' : yellow,
    d.finished || r < 0 ? '' : powers[r],
    hint(),
    title + players + stock,
  ]
}
