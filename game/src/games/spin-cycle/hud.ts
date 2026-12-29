import { chapter, stretch, pace } from '../../kit/checkpoints'
import { distance } from '../../kit/rules'
import { direction } from '../../kit/direction'
import { escape } from '../../kit/menu'
import type { Player, State } from '../../kit/types'
import type { Controls } from '../../kit/controls'
import { hint, power, target, resumePad, type Spin, rules } from './rules'

const chapters = ['Spinning Drum', 'Runaway Sock', 'Hot Press', 'Lint Monster']
const tips = [
  ['Static sticks to walls', 'Bubble lifts friends', 'Steam launches the crew'],
  ['Helm turns the sock', 'Patch mends the tear', 'Sail speeds everyone up'],
  ['Pump moves the valves', 'Frost stops the press', 'Piston launches friends'],
  ['Hook strips armour', 'Trap snares the lint', 'Blast hits the heart'],
]
function prompt(
  s: State,
  me: Player,
  n: number,
  device: Controls['device'],
  yaw: number,
) {
  const d = s.data as Spin,
    role = d.roles[n],
    pad = d.pads[role],
    r = d.riders[n],
    tool = power(s, me, n)
  const warm = s.phase === 'warm'
  const action = device === 'pad' ? 'X' : device === 'touch' ? tool : 'E'
  const jump = device === 'pad' ? 'A' : device === 'touch' ? 'Jump' : 'Space'
  const dash = device === 'pad' ? 'B' : device === 'touch' ? 'Dash' : 'Q'
  if (warm && r.onPad)
    return (
      (device === 'touch' ? (d.resume ? 'Cancel' : 'Resume') : action) +
      ' • ' +
      (d.resume ? 'Start fresh' : 'Use save')
    )
  if (warm && !r.jumped) return jump + ' • Clear the red bars'
  if (warm && !r.dashed) return dash + ' • Burst forward'
  if (warm && !r.used)
    return (
      action +
      ' • ' +
      (device === 'touch'
        ? tips[d.chapter][role].split(' ').slice(1).join(' ')
        : tips[d.chapter][role])
    )
  const clue = hint(s, me, n)
  if (r.arrived) {
    if (d.pads.every((p) => p.on))
      return (
        (device === 'touch' ? 'Pull' : action) + ' • Bring friends to the zip'
      )
    return clue
  }
  if (clue.startsWith('Jump the')) return jump + ' • ' + clue
  if (clue.startsWith('Need ') || clue.startsWith('Catch ')) return clue
  const goal = target(s, me, n),
    dist = distance(me, goal)
  if (!pad.on && !d.parcels[role] && dist < (s.twist === 5 ? 4.7 : 2.35))
    return action + ' • ' + clue
  const face = direction(me, goal, yaw)
  if (!pad.on && !d.parcels[role] && dist > 5 && !clue.includes('roller')) {
    return face + ' • ' + tool + ' machine • ' + Math.ceil(dist) + ' m'
  }
  return face + ' • ' + clue
}

export function hud(
  s: State,
  me: Player,
  device: Controls['device'],
  yaw: number,
): [string, string, string, string] {
  const d = s.data as Spin,
    n = s.players.indexOf(me),
    role = d.roles[n],
    r = d.riders[n]
  const warm = s.phase === 'warm',
    tool = power(s, me, n),
    all = d.pads.every((p) => p.on)
  const action =
    warm && r.onPad
      ? d.resume
        ? 'Cancel'
        : 'Resume'
      : r.arrived && all
        ? 'Pull'
        : tool
  const crew = s.players
    .map((p, i) => {
      const ident = d.roles[i],
        who = p === me ? 'You' : escape(p.profile.name.slice(0, 8))
      const state = d.riders[i].arrived
        ? 'Zip'
        : d.pads[ident].on
          ? 'Done'
          : d.riders[i].carry
            ? 'Bag'
            : who
      return (
        '<span class="sc-role sc-r' +
        ident +
        (p === me ? ' sc-mine' : '') +
        '"><b>' +
        power(s, p, i) +
        '</b> ' +
        (p === me && state !== who ? 'You • ' + state : state) +
        '</span>'
      )
    })
    .join('')
  const headline = warm
    ? 'You’re shrunk inside a giant laundromat. Get out together.'
    : chapters[d.chapter] + ' • ' + d.title + ' ' + (d.beat + 1) + '/10'
  const resume = warm && d.save > 1
  const sub = resume
    ? (d.resume ? 'Resuming' : 'Gold pad to resume') +
      ' • Ch ' +
      chapter(d.save) +
      ' / ' +
      stretch(d.save)
    : warm
      ? 'Press ' +
        (device === 'pad' ? 'X' : device === 'touch' ? tool : 'E') +
        ' at your machine'
      : s.twist >= 0
        ? rules.pictures[s.twist] + ' ' + rules.twists[s.twist]
        : 'Zip together'
  const waiting = d.pads.filter((p) => p.on && !p.auto).length
  const last =
    r.noteTime > 0
      ? r.note
      : s.newsTime > 0 && s.news && s.news !== s.game
        ? s.news
        : r.carry
          ? 'Carrying • A friend nearby helps'
          : d.clock < 2.45 && d.beat
            ? 'Team zip! ' + d.beat + ' clear'
            : warm
              ? r.used && r.jumped && r.dashed
                ? 'All moves tried!'
                : 'Try all three buttons'
              : all
                ? 'All powered • Zip together'
                : waiting + ' / ' + s.players.length + ' machines on'
  const time = warm ? '' : pace(d.elapsed)
  const info =
    '<div class="sc-run"><span class="sc-goal">' +
    headline +
    '</span><div class="sc-crew">' +
    crew +
    '</div></div>' +
    '<div class="sc-sub">' +
    sub +
    '</div><div class="sc-clock">' +
    time +
    '</div>' +
    '<div class="sc-recent"><span>' +
    escape(last) +
    '</span></div>' +
    '<div class="sc-tool sc-r' +
    role +
    '">' +
    tool +
    (r.cool > 0 ? ' • Dash in ' + Math.ceil(r.cool) : ' • Dash ready') +
    '</div>'
  return [action, 'Dash', prompt(s, me, n, device, yaw), info]
}
