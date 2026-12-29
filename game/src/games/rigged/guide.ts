import type { Player, State } from '../../kit/types'
import { escape } from '../../kit/menu'
import { direction } from '../../kit/direction'
import {
  rules,
  prompts,
  checks,
  free,
  snap,
  center,
  kinds,
  type Match,
} from './rules'

const arenas = ['Rubber Duck Rapids', 'Canopy Club', 'Caldera Run']
const effects = [
  'Bridges gaps and refills Dash',
  'Blows runners sideways',
  'Slows a landing',
  'Punches from below',
  'Fires across a row',
]
const colors = ['#ff515a', '#20dfae', '#46b9ff']
const flag = { x: 0, z: -22.5 }
const clockwise = (t: number) => Math.max(0, Math.ceil(t)) + 's'

export function guide(
  s: State,
  me: Player,
  device: string,
  yaw: number,
  following?: Player,
): [string, string, string, string] {
  const d = s.data as Match
  const r = d.racers[me.id]
  const build = d.stage === 'build',
    practice = s.phase === 'warm'
  const [action, special] = prompts(s, me)
  const tap = device === 'touch'
  const use = tap ? action : device === 'keys' ? 'E' : 'X'
  const specialKey = tap ? special : device === 'keys' ? 'Q' : 'B'
  const jump = tap ? 'Jump' : device === 'keys' ? 'Space' : 'A'
  const mine = d.pieces.find((q) => q.owner === me.id && q.round === d.round)
  const clock = clockwise(s.time - (practice && build ? 13 : 0))
  const hazard =
    d.arena === 0
      ? 'Soap slides'
      : d.arena === 1
        ? 'Gusts push ' + (d.wind > 0 ? 'right' : 'left')
        : 'Jump the lava'
  const nearing = d.pieces.find((piece) => {
    const at = center(piece.tile)
    return (
      piece.windup > 0 &&
      Math.abs(me.z - at.z) < 2 &&
      (piece.kind === 4 || Math.abs(me.x - at.x) < 3)
    )
  })
  const goal = () => {
    if (build) {
      if (!free(d, me))
        return checks.includes(center(snap(me)).z)
          ? 'Checkpoint • Move to another tile'
          : 'Taken • Find an empty tile'
      if (mine) return 'Piece set • Walk to a new tile to move it'
      return tap
        ? 'Walk to a tile • Next swaps • Place sets it'
        : 'Walk to a tile • ' + specialKey + ' swaps • ' + use + ' places'
    }
    if (r.done)
      return action
        ? tap
          ? 'Fire your trap from the finish'
          : use + ' to fire your trap from the finish'
        : 'Flag reached • Watch the other runners'
    if (r.stun > 0) return 'Knocked back • Regain your footing'
    if (r.sticky > 0 && r.charges === 0)
      return 'Sticky feet • Jump out of the honey'
    if (r.sticky > 0)
      return 'Stuck in honey • ' + (tap ? 'Tap Dash' : use + ' to dash out')
    if (nearing && r.brace > 0) return 'Braced against ' + kinds[nearing.kind]
    if (nearing && r.braceCool > 0)
      return kinds[nearing.kind] + ' winding up • Jump clear'
    if (nearing)
      return (
        kinds[nearing.kind] +
        ' winding up • ' +
        (tap ? 'Tap Brace' : specialKey + ' to brace')
      )
    if (practice)
      return tap
        ? 'Reach the flag • Jump gaps • Dash • Brace for hits'
        : jump + ' jumps • ' + use + ' dashes • ' + specialKey + ' braces'
    const bearing = direction(me, flag, yaw).toLowerCase()
    return 'Run to the flag ' + bearing + ' • ' + hazard
  }
  const sentence =
    practice && build
      ? 'Add a trap, then survive everyone’s traps.'
      : arenas[d.arena] + (s.twist >= 0 ? ' • ' + rules.twists[s.twist] : '')
  const cue = build
    ? kinds[r.choice] + ' • ' + effects[r.choice]
    : practice
      ? 'Flag +1 • If everyone finishes, nobody scores'
      : r.done
        ? following
          ? 'Safe • Watching ' + following.profile.name
          : 'Safe at the flag • All finish = no points'
        : 'Checkpoint ' +
          r.checkpoint +
          '/2 • ' +
          (r.dash > 0
            ? 'Dashing'
            : r.charges
              ? 'Dash ready'
              : 'Dash ' + clockwise(r.reload)) +
          ' • ' +
          (r.brace > 0
            ? 'Braced'
            : r.braceCool > 0
              ? 'Brace ' + clockwise(r.braceCool)
              : 'Brace ready')
  const rows = s.players
    .slice()
    .sort((a, b) => b.score - a.score)
    .map((p) => {
      const rider = d.racers[p.id]
      const stat = build
        ? d.pieces.some((x) => x.owner === p.id && x.round === d.round)
          ? 'Placed'
          : 'Building'
        : rider.done
          ? 'Finished'
          : Math.round(Math.min(99, Math.max(0, ((24 - p.z) * 100) / 46))) + '%'
      return (
        '<div><i style="background:' +
        colors[s.players.indexOf(p)] +
        '"></i><span>' +
        escape(p.profile.name) +
        (p === me ? ' (you)' : '') +
        '<small>' +
        stat +
        '</small></span><strong>' +
        p.score +
        '</strong></div>'
      )
    })
    .join('')
  const line =
    !s.news || s.news === s.game || s.news.startsWith('Round ')
      ? build
        ? 'One piece each • Gaps open at the whistle'
        : 'Race to the flag'
      : s.news
  const report =
    '<div class="ribbon"><div><b>' +
    (build ? 'Build' : 'Race') +
    ' ' +
    clock +
    '</b>' +
    escape(sentence) +
    '</div><span>' +
    escape(cue) +
    '</span><em>' +
    escape(line) +
    '</em></div><aside class="racers">Points' +
    rows +
    '</aside>'
  return [action, special, goal(), report]
}
