import type { Player, State } from '../../kit/types'
import { escape } from '../../kit/menu'
import { direction } from '../../kit/direction'
import { distance } from '../../kit/rules'
import {
  rules,
  aim,
  intercept,
  placement,
  effects,
  darkTime,
  type Match,
} from './rules'

const color = ['#ff6f73', '#4de9b8', '#69c9ff']
const place = ['Bedroom', 'Living room', 'Laundry']
export function hud(
  s: State,
  me: Player,
  device: string,
  yaw: number,
  watch: Player,
): [string, string, string, string] {
  const d = s.data as Match,
    c = d.crew[me.id],
    warm = s.phase === 'warm',
    effect = effects(d)
  const touch = device === 'touch',
    pad = device === 'pad'
  const disabled = c.out || c.respawn > 0 || d.finished
  const build = me.ground ? 'Wall' : 'Ramp',
    fire = me.ground ? 'Pillow' : 'Sock'
  const a = touch ? build : pad ? 'X' : 'E',
    b = touch ? fire : pad ? 'B' : 'Q',
    jump = touch ? 'Jump' : pad ? 'A' : 'Space'
  const landing = aim(s, me)
  const closest = s.players
    .filter((p) => p !== me && !d.crew[p.id].out && !d.crew[p.id].respawn)
    .sort((p, q) => distance(me, p) - distance(me, q))[0]
  const mark = s.players.find((p) => p.id === landing.target)
  const center = { x: 0, z: 0 }
  const r = Math.hypot(me.x, me.z)
  const danger = d.dark && r > d.radius - 0.95
  const t = 25 - s.time
  const before = darkTime(s)
  function teach() {
    if (t < 4) return 'Build a fort and knock the others out before lights-out'
    if (t < 12 && c.ramp) return 'Follow the arrows up • Fire from high ground'
    if (t < 12 && c.wall)
      return jump + ' then ' + (touch ? 'Ramp' : a) + ' to replace your wall'
    if (t < 8) return (touch ? 'Wall' : a) + ' builds cover • Cushions refill'
    if (t < 12)
      return jump + ' then ' + (touch ? 'Ramp' : a) + ' • Run up your ramp'
    if (t < 16) return (touch ? 'Pillow' : b) + ' fires straight • Move to aim'
    if (t < 20)
      return jump + ' then ' + (touch ? 'Sock' : b) + ' • Lob over walls'
    if (t < 23) return 'Three hits knock you out • Return until dark'
    return 'Each knockout +2 • Last in the light +3'
  }
  function goal() {
    if (d.finished) return d.reason

    if (c.respawn > 0)
      return c.reason + ' • Back in ' + Math.ceil(c.respawn) + 's'
    if (c.out) return c.reason + ' • Watching ' + watch.profile.name
    if (warm) return teach()
    if (danger) return 'Darkness hurts! Run to the lamp'
    if (d.dark) return 'Last life • Stay in the light for +3'
    if (s.time < before + 4)
      return 'Dark in ' + Math.ceil(s.time - before) + 's • Get to the lamp'
    if (effect.warning)
      return d.arena === 1
        ? 'Train coming • Jump the tracks'
        : 'Brace for a gust'
    if (effect.wind) return 'Fan on • Run against the gust'
    if (d.ticks < 165)
      return 'Three hits to knock out • Each KO +2 • Last lit +3'
    if (s.twist === 1) return 'Tall walls • Jump and lob a sock'
    if (s.twist === 0) return 'Moon jumps • Build a ramp in the air'
    if (s.twist === 2) return 'Giant blasts • Lob a sock from a jump'
    if (s.twist === 3) return 'Instant cushions • Build while you run'
    if (s.twist === 4) return 'Rapid fire • Keep moving'
    if (s.twist === 5) return 'Early dark • Take the middle'
    return [
      'Bounce on the mattress to get above cover',
      'Stay off the tracks or jump the train',
      'Use the gust to flank a rival',
    ][d.arena]
  }
  function tip() {
    if (d.finished)
      return c.out && c.reason
        ? c.reason
        : d.victor !== 'tie'
          ? 'Night over • +3 for surviving'
          : 'Night over'
    if (c.respawn > 0) return 'Jump then fire to lob over cover'
    if (c.out) return 'Out this night • ' + (touch ? 'Watch' : a) + ' to switch'
    if (warm) {
      if (c.wall && !c.ramp && t < 8)
        return jump + ' then ' + (touch ? 'Ramp' : a) + ' • Run up it'
      if (t < 4)
        return (touch ? 'Tap Wall' : a + ' builds a wall') + ' • Move to aim'
      if (t < 12)
        return c.ramp
          ? me.y > 1
            ? 'Fire from the top of the ramp'
            : 'Run up the ramp • Jump to clear cover'
          : jump + ' then ' + (touch ? 'Ramp' : a) + ' to build up'
      if (t < 16 && intercept(d, landing) < 1)
        return 'Aim blocked • Run to the top'
      if (t < 16) return 'Face a target • ' + b + ' to fire'
      if (t < 20) return jump + ' then ' + (touch ? 'Sock' : b) + ' to lob'
      return 'Most points in nine nights wins'
    }
    if (danger)
      return (
        direction(me, center, yaw) + ' • Night-light • ' + Math.ceil(r) + ' m'
      )
    if (c.hit > 0) return c.hp + ' of 3 left • Get behind a wall'
    if (c.shield > 0) return 'Protected for ' + c.shield.toFixed(1) + 's'
    if (mark && me.ground && intercept(d, landing) < 1)
      return 'Cover ahead • ' + jump + ' then ' + (touch ? 'Sock' : b)
    if (mark)
      return (
        (me.cool > 0
          ? 'Reload ' + (Math.ceil(me.cool * 10) / 10).toFixed(1) + 's'
          : b + (me.ground ? ' • Fire at ' : ' • Lob at ')) +
        (me.cool > 0 ? ' • ' : '') +
        mark.profile.name
      )
    if (!closest) return 'Move to the lamp • Last survivor +3'
    return (
      direction(me, closest, yaw) +
      ' • ' +
      closest.profile.name +
      ' • ' +
      Math.ceil(distance(me, closest)) +
      ' m'
    )
  }
  const lock = placement(s, me)
  const kit = disabled
    ? ''
    : '<aside class="pf-stock">' +
      '<span>' +
      (touch ? '' : a + ' ') +
      build +
      '</span><b>' +
      (c.build > 0
        ? (Math.ceil(c.build * 10) / 10).toFixed(1) + 's'
        : lock
          ? 'Ready'
          : 'Move') +
      '</b>' +
      '<span>' +
      (touch ? '' : b + ' ') +
      fire +
      '</span><b>' +
      (me.cool > 0
        ? (Math.ceil(me.cool * 10) / 10).toFixed(1) + 's'
        : 'Ready') +
      '</b></aside>'
  const score =
    '<aside class="pf-score"><strong>Points</strong>' +
    s.players
      .map((p, i) => {
        const q = d.crew[p.id]
        return (
          '<div><span style="color:' +
          color[i] +
          '">' +
          escape(p === me ? 'You' : p.profile.name) +
          '</span><b>' +
          p.score +
          '</b></div><div class="pf-lives">' +
          (q.respawn > 0
            ? 'Back in ' + Math.ceil(q.respawn) + 's'
            : q.out
              ? 'Out'
              : [1, 2, 3]
                  .map(
                    (n) => '<i class="' + (n <= q.hp ? 'lit' : '') + '"></i>',
                  )
                  .join('')) +
          '</div>'
        )
      })
      .join('') +
    '</aside>'
  const phase = warm
    ? 'Practice'
    : d.finished
      ? 'Over'
      : d.dark
        ? 'Last life'
        : 'Dark in ' + Math.ceil(s.time - before) + 's'
  const news = d.finished
    ? 'Most points after nine nights wins'
    : (s.newsTime > 0 ? '' : 'Last • ') + (s.news || 'Build a fort')
  const top =
    '<div class="pf-top"><div><b>' +
    Math.ceil(s.time) +
    's</b>' +
    place[d.arena] +
    (s.twist < 0 ? '' : ' • ' + escape(rules.twists[s.twist])) +
    '<b>' +
    phase +
    '</b></div><strong>' +
    escape(goal()) +
    '</strong><small>' +
    escape(news) +
    '</small></div>'
  return [
    c.out && !d.finished && !c.respawn ? 'Watch' : disabled ? '' : build,
    disabled ? '' : fire,
    tip(),
    top + score + kit,
  ]
}
