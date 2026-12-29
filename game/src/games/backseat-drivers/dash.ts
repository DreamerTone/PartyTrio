import type { Player, State } from '../../kit/types'
import { escape } from '../../kit/menu'
import {
  role,
  prompts,
  finish,
  tools,
  loads,
  checks,
  fork,
  rules,
  type Match,
} from './rules'

const names = ['Bellflower City', 'Marmot Pass', 'Saltwater Sands']
const gear = ['Clear cars', 'Clean the screen', 'Go faster', 'Collect repairs']
const colors = ['#ff5768', '#39e7ad', '#61ccff']

export function dashboard(
  s: State,
  p: Player,
  device: string,
): [string, string, string, string] {
  const d = s.data as Match
  const duty = role(d, p),
    warm = s.phase === 'warm',
    over = d.stage === 'delivery'
  const touch = device === 'touch',
    pad = device === 'pad'
  const [a, b] = prompts(s, p)
  const movement = touch ? 'Left thumb' : pad ? 'Left stick' : ''
  const primary = touch ? a : pad ? 'X' : 'E',
    secondary = touch ? b : pad ? 'B' : 'Q'
  const jump = touch ? 'Jump' : pad ? 'A' : 'Space'
  const target = d.objects
    .filter(
      (o) =>
        !o.gone &&
        -o.z - d.progress > 0 &&
        -o.z - d.progress < 37 &&
        o.kind !== 'gate' &&
        (o.kind !== 'repair' ||
          (d.hp < 100 &&
            (!d.side || d.side !== fork(d.progress) || s.twist === 5))) &&
        (!d.side ||
          d.side === fork(d.progress) ||
          !['splash', 'rough'].includes(o.kind)),
    )
    .sort((a, b) => b.z - a.z)[0]
  const junction = fork(d.progress + 19)
  const next = checks[d.checkpoint] ?? finish
  const remain = Math.max(0, Math.ceil(next - d.progress))
  function job() {
    if (over) return d.cleared ? 'Delivery made!' : d.reason
    if (warm && !d.roof && duty === 'Driver')
      return (
        (movement ? movement + ' left/right' : 'A/D') +
        ' to steer • Horn clears cars • Wipe splats'
      )
    if (warm && !d.roof && duty === 'Pedals')
      return (
        (movement ? movement + ' up/down' : 'W/S') +
        ' gas/brake • Boost speed • Grab repairs'
      )
    if (duty === 'Driver')
      return movement
        ? movement + ' left or right to steer'
        : 'Steer with A and D'
    if (duty === 'Pedals')
      return movement
        ? movement + ' up for gas • Down to brake'
        : 'W for gas • S to brake'
    return (
      (touch ? 'Next swaps tools' : secondary + ' swaps tools') +
      ' • ' +
      (d.cooldowns[d.tool] > 0
        ? tools[d.tool] + ' ready in ' + Math.ceil(d.cooldowns[d.tool]) + 's'
        : primary + ' to ' + gear[d.tool].toLowerCase())
    )
  }
  const wheel = d.roof ? 'Roof' : 'Driver'
  const engine = d.roof ? 'Roof' : 'Pedals'
  function hazard() {
    if (over) return d.cleared ? 'Safely across the line!' : 'Delivery missed'
    if (warm && d.ticks < 128)
      return d.roof
        ? 'Deliver 5 loads • Swap steering, pedals and roof tools'
        : 'Deliver 5 loads • Swap steering and pedals at each gate'
    if (warm && d.ticks < 222)
      return 'Swap every 8s here • At each gate in the race'
    if (warm && duty === 'Roof')
      return 'Horn clears cars • Wipe splats • Boost speed • Grab repairs'
    if (!warm && d.ticks < 90)
      return 'Reach 720 m before time runs out • Keep cargo above 0%'
    if (d.sway > 0.68) return 'Cake wobbling • Ease off the gas'
    if (d.splat > 0) return wheel + ' • Wipe the splat'
    if (
      target &&
      -target.z - d.progress < 27 &&
      !(s.twist === 0 && ['rough', 'barrier'].includes(target.kind))
    ) {
      const tip = {
        gate: 'Choose a lane',
        barrier: 'Hop the barrier • ' + jump,
        rough: 'Jump the rough strip',
        splash: 'Dodge the puddle',
        repair:
          -target.z - d.progress > (s.twist === 5 ? 25 : 13)
            ? 'Repairs ahead'
            : engine + ' • Grab repairs',
        rock: 'Steer around rocks',
        traffic: wheel + ' • Honk at traffic',
      }[target.kind]
      return tip + ' • ' + Math.ceil(-target.z - d.progress) + ' m'
    }
    if (junction && !d.side)
      return (
        (junction === 1 ? 'Right' : 'Left') +
        ' fast • ' +
        (junction === 1 ? 'Left' : 'Right') +
        ' safe'
      )
    if (d.side)
      return d.side === fork(d.progress)
        ? 'Fast lane • Mind the bumps'
        : 'Safe lane • Check the clock'
    if (warm)
      return d.checkpoint === 2
        ? 'Practice run • Keep the cargo intact'
        : 'Seat swap in ' +
            Math.ceil(8 * (d.checkpoint + 1) - d.ticks / 30) +
            's'
    return next === finish
      ? 'Finish in ' + remain + ' m'
      : 'Seat swap in ' + remain + ' m'
  }
  const seats = [d.driver, d.pedals, d.roof]
    .filter(Boolean)
    .map((id, i) => {
      const n = s.players.findIndex((q) => q.id === id),
        who = s.players[n]
      return (
        '<div ' +
        (p === who ? 'class="mine"' : '') +
        '><i style="background:' +
        colors[n] +
        '"></i><span>' +
        ['Driver', 'Pedals', 'Roof'][i] +
        '<small>' +
        escape(
          who === p ? 'You' : who.profile.name + (who.bot ? ' • Bot' : ''),
        ) +
        '</small></span></div>'
      )
    })
    .join('')
  const toolBar =
    duty !== 'Roof'
      ? ''
      : '<div class="road-tools">' +
        tools
          .map(
            (name, i) =>
              '<span ' +
              (d.tool === i ? 'class="hot"' : '') +
              '>' +
              name +
              (d.cooldowns[i] > 0
                ? ' ' + Math.ceil(d.cooldowns[i]) + 's'
                : '') +
              '</span>',
          )
          .join('') +
        '</div>'
  const place =
    names[d.arena] + (s.twist >= 0 ? ' • ' + rules.twists[s.twist] : '')
  const top =
    '<div class="road-dash ' +
    (touch ? 'road-touch' : '') +
    '"><div><b>' +
    Math.ceil(s.time) +
    's</b>' +
    escape(place) +
    '<b class="' +
    (d.hp < 40 ? 'danger' : '') +
    '">' +
    loads[d.cargo] +
    ' ' +
    Math.ceil(d.hp) +
    '%</b></div><span>' +
    escape(hazard()) +
    '</span><small>' +
    escape(
      warm && d.ticks < 130
        ? jump + ' • Anyone can hop barriers'
        : s.newsTime > 0
          ? s.news
          : s.news
            ? 'Last • ' + s.news
            : 'All aboard',
    ) +
    '</small></div>'
  const progress =
    '<div class="odometer"><span>' +
    Math.floor(d.progress) +
    ' / ' +
    finish +
    ' m</span><span>' +
    Math.round(d.speed * 3.6) +
    ' km/h</span></div>'
  const shipped = p.rounds + (over && d.cleared && s.phase === 'play' ? 1 : 0)
  const side =
    '<aside class="driver-seats"><strong>' +
    shipped +
    (shipped < 5 ? '/5 delivered' : ' delivered • Won') +
    '</strong>' +
    seats +
    '</aside>'
  const windshield =
    (d.splat ? '<div class="road-mud"></div>' : '') +
    (d.hit > 0.64 ? '<div class="road-hit"></div>' : '') +
    (d.wipe
      ? '<div class="road-blade" style="transform:rotate(' +
        Math.round(77 * Math.cos((2 * Math.PI * d.wipe) / 0.82)) +
        'deg)"></div>'
      : '')
  return [a, b, job(), windshield + top + side + toolBar + progress]
}
