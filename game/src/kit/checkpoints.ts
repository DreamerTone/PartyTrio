import type { State } from './types'

// A bookmark is the next stretch to play. Replaying an earlier stretch
// with friends must never silently roll a device back.
export const trailKey = 'trio:spin:v1'
type Trail = {
  next: number
  records: number[]
  completed: boolean
}
const valid = (n: number) => Number.isInteger(n) && n >= 1 && n <= 24
export function progress(): Trail {
  try {
    const d = JSON.parse(localStorage.getItem(trailKey) || 'null')
    if (d && valid(d.next))
      return {
        next: d.next,
        completed: d.completed === true,
        records: Array.from({ length: 24 }, (_, i) => {
          const t = d.records?.[i]
          return Number.isFinite(t) && t > 0 ? t : 0
        }),
      }
  } catch {}
  return { next: 1, records: [], completed: false }
}

export function bookmark(s: State) {
  if (s.game !== 'Spin Cycle' || !valid(s.round)) return
  const d = progress()
  const finished =
    s.phase === 'twist' || (s.phase === 'results' && s.winner === 'team')
  if (!finished && s.phase !== 'play') return
  const next = Math.min(24, s.round + Number(finished))
  const time = s.data.elapsed
  const best = d.records[s.round - 1]
  const record =
    finished && time > 0 && Number.isFinite(time) && (!best || best > time)
  if (next <= d.next && !record && (s.phase !== 'results' || d.completed))
    return
  d.next = Math.max(next, d.next)
  d.completed ||= finished && s.round === 24
  if (record) d.records[s.round - 1] = time
  try {
    localStorage.setItem(trailKey, JSON.stringify(d))
  } catch {}
}
export const chapter = (round: number) => Math.ceil(round / 6)
export const stretch = (round: number) => 1 + ((round - 1) % 6)
export function pace(t: number) {
  return (
    Math.floor(t / 60) +
    'm ' +
    String(Math.floor(t % 60)).padStart(2, '0') +
    's'
  )
}
