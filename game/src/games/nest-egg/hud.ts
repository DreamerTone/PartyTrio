import type { Player, State } from '../../kit/types'
import { distance } from '../../kit/rules'
import { direction } from '../../kit/direction'
import { escape } from '../../kit/menu'
import {
  missingBlocks,
  action,
  placement,
  target,
  rules,
  type Match,
} from './rules'

const colors = ['#ff8686', '#60f3be', '#77ceff']
const places = ['Peach Sunrise', 'Windmill Heights', 'Spring Orchard']
const gold = { x: 0, z: 0 }

export function hud(
  s: State,
  me: Player,
  device: string,
  yaw: number,
  watch: Player,
): [string, string, string, string] {
  const d = s.data as Match,
    c = d.crew[me.id],
    warm = s.phase === 'warm'
  const home = d.homes.find((h) => h.owner === me.id)!
  const a = action(s, me),
    mark = target(s, me),
    next = placement(s, me)
  const pad = device === 'pad',
    touch = device === 'touch'
  const key = (label: string) => (touch ? label : pad ? 'X' : 'E')
  const bash = touch ? 'Bash' : pad ? 'B' : 'Q',
    jump = touch ? 'Jump' : pad ? 'A' : 'Space'
  const radius = distance(me, gold)
  const spot = (p: typeof gold, name: string) =>
    direction(me, p, yaw) +
    ' • ' +
    name +
    ' • ' +
    Math.ceil(distance(me, p)) +
    ' m'
  const eggs = s.players
    .filter((p) => p !== me && d.crew[p.id].egg > 0)
    .map((p) => ({
      pos: d.homes.find((h) => h.owner === p.id)!.egg,
      name: p.profile.name + '’s egg',
    }))
  const targets = eggs.length
    ? eggs
    : s.players
        .filter((p) => p !== me && !d.crew[p.id].out)
        .map((p) => ({ pos: p, name: p.profile.name }))
  const rival = targets.sort(
    (p, q) => distance(p.pos, me) - distance(q.pos, me),
  )[0]
  const left = 25 - s.time
  const threat =
    c.egg > 0 &&
    s.players.some(
      (p) =>
        p !== me &&
        !d.crew[p.id].out &&
        !d.crew[p.id].respawn &&
        distance(p, home.egg) < 3.6,
    )
  function lesson() {
    if (left < 3.5) return 'Protect your egg. Smash theirs.'
    if (c.hits > 0 && left < 17)
      return c.jump
        ? 'A heavy hammer deals double damage'
        : jump + ' to clear gaps and dodge a bash'
    if (left < 7 && !c.armour && a === 'Armour')
      return 'Add two layers to your egg for three twigs'
    if (left < 10 && radius <= 4)
      return 'Gold island • Two gold buys a heavy hammer'
    if (left < 10 && radius > 4 && missingBlocks(d, home) === 0)
      return 'Cross the bridge • Collect gold'
    if (left < 10 && radius > 4)
      return 'Hold ' + key('Bridge') + ' to cross • One twig per block'
    if (left < 13 && !c.gear)
      return 'Collect gold • Spend two on a heavy hammer'
    if (left < 16) return 'Get close and ' + bash + ' to hit a striped egg'
    if (left < 18.5) return jump + ' to dodge a bash • Knock rivals off'
    if (left < 21.9) return 'You come back until your egg breaks'
    return 'Egg smashed +2 • Last standing +3'
  }
  function title() {
    if (d.finished) return d.reason
    if (c.respawn > 0)
      return c.reason + ' • Return in ' + Math.ceil(c.respawn) + 's'
    if (c.out) return c.reason + ' • Watching ' + watch.profile.name
    if (warm) return lesson()
    if (me.y < -0.5)
      return c.egg
        ? 'Falling • Your egg brings you back'
        : 'Falling • Last life'
    if (threat) return 'Your egg is under attack • Bash to defend'
    if (d.warning) return 'Crosswind coming • Stay off narrow bridges'
    if (d.wind) return 'Crosswind • Steer into the gust'
    if (!c.egg) return 'Last life • Bash rivals off the islands'
    if (mark?.kind === 'egg') return 'Smash the egg for two points'
    if (mark?.kind === 'player') return 'Bash rivals off • Jump to dodge'
    if (d.drift) return 'Islands closing in • Jump the last gap'
    if (d.ticks < 154) return 'Egg smashed +2 • Last standing +3'
    if (a === 'Armour')
      return c.armour
        ? 'Armour on • Collect twigs for a bridge'
        : 'Armour your egg or rush the centre'
    if (radius < 4 && !c.gear) return 'Two gold buys a heavy hammer'
    if (a === 'Bridge' && next) return 'A bridge works both ways'
    if (d.arena === 2) return 'Ride a spring pad over a gap'
    return eggs.length
      ? 'Break their egg to stop respawns'
      : 'Last one standing gets three points'
  }
  function hint() {
    if (d.finished)
      return c.out && c.reason
        ? c.reason
        : 'Most points after twelve flights wins'
    if (c.respawn > 0)
      return c.egg
        ? 'Keep your egg safe to respawn'
        : 'Egg broken • One final life'
    if (c.out) return 'Out this flight • ' + key('Watch') + ' to switch'
    if (warm) {
      if (c.hits > 0)
        return c.jump
          ? 'Most points in twelve flights wins'
          : jump + ' once • Clear gaps'
      if (radius > 4) {
        if (missingBlocks(d, home) === 0) return spot(gold, 'Gold island')
        if (!c.armour && a === 'Armour')
          return key('Armour') + ' near your egg • Costs 3 twigs'
        return (
          (a === 'Armour'
            ? 'Run to the rim • Then hold '
            : 'Run forward • Hold ') +
          key('Bridge') +
          ' to build'
        )
      }
      if (!c.gear && c.gold >= 2) return key('Gear') + ' for a heavy hammer'
      if (!c.gear) return 'Walk over the gold bars'
      return mark
        ? bash + ' the striped egg'
        : 'Move closer • ' + bash + ' the practice egg'
    }
    if (mark) {
      const targetName =
        s.players.find((p) => p.id === mark.owner)?.profile.name || 'Rival'
      return (
        (me.cool > 0
          ? 'Ready in ' + (Math.ceil(me.cool * 10) / 10).toFixed(1) + 's'
          : bash + ' now') +
        ' • ' +
        targetName +
        (mark.kind === 'egg' ? '’s egg' : '')
      )
    }
    if (threat) return spot(home.egg, 'Your egg')
    if (a === 'Armour' && !c.armour && c.twigs >= 3)
      return (
        key('Armour') +
        ' costs 3 twigs • Gold ' +
        direction(me, gold, yaw).toLowerCase()
      )
    if (a === 'Gear' && !c.gear) {
      if (c.gold >= 2) return key('Gear') + ' • Spend 2 gold for double damage'
      const coin = d.pickups
        .filter((q) => q.gold && q.cool <= 0)
        .sort((l, r) => distance(l, me) - distance(r, me))[0]
      if (coin) return spot(coin, 'Gold')
    }
    if (next) {
      if (c.twigs || s.twist === 1)
        return (
          'Hold ' +
          key('Bridge') +
          ' to build • ' +
          (s.twist === 1 ? 'Free blocks' : '1 twig each')
        )
      return 'No twigs • ' + jump + ' or return home'
    }
    if (distance(me, home) < 4) {
      if (missingBlocks(d, home) === 0) return spot(gold, 'Gold island')
      const item = d.pickups.find(
        (q) => q.owner === me.id && !q.gold && q.cool <= 0,
      )
      if (item && s.twist !== 1 && c.twigs < missingBlocks(d, home))
        return spot(item, 'Twigs')
      return (
        direction(me, gold, yaw) + ' • Hold ' + key('Bridge') + ' at the rim'
      )
    }
    if (rival) return spot(rival.pos, rival.name)
    return 'Stay on the island'
  }
  const locked = c.out || c.respawn > 0 || d.finished
  const score =
    '<aside class="ne-score"><strong>Points</strong>' +
    s.players
      .map((p, i) => {
        const q = d.crew[p.id]
        const egg = q.egg
          ? 'Egg ' + q.egg + (q.armour ? ' +' + q.armour : '')
          : q.out && !q.respawn
            ? 'Out'
            : 'Last life'
        return (
          '<div style="--bird:' +
          colors[i] +
          '"><span>' +
          escape(me === p ? 'You' : p.profile.name) +
          '</span><b>' +
          p.score +
          '</b><small>' +
          egg +
          '</small></div>'
        )
      })
      .join('') +
    '</aside>'
  const info = locked
    ? ''
    : '<aside class="ne-info"><span>Health <b>' +
      c.hp +
      '/4</b></span><span>Twigs <b>' +
      c.twigs +
      '</b></span><span>Gold <b>' +
      c.gold +
      '</b></span><strong>' +
      (c.gear ? 'Heavy ×2' : 'Hammer') +
      '</strong></aside>'
  const band =
    '<div class="ne-head"><div><b>' +
    Math.ceil(s.time) +
    's</b>' +
    places[d.arena] +
    '<b>' +
    (warm
      ? 'Practice'
      : s.twist >= 0
        ? escape(rules.twists[s.twist])
        : 'Flight ' + s.round + '/12') +
    '</b></div><strong>' +
    escape(title()) +
    '</strong><small>' +
    (d.finished
      ? 'Flight complete • ' + s.round + ' of ' + rules.rounds
      : warm && s.news === s.game
        ? touch
          ? 'Drag right side to look'
          : pad
            ? 'Right stick to look'
            : 'Move mouse to look'
        : (s.newsTime > 0 ? '' : 'Last • ') + escape(s.news || 'Nest Egg')) +
    '</small></div>'
  return [
    c.out && !d.finished && !c.respawn ? 'Watch' : locked ? '' : a,
    locked ? '' : 'Bash',
    hint(),
    score + info + band,
  ]
}
