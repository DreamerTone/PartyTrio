// Sixty steps a second are plenty for a table. Everything counts in steps.
const second = 60, dt = 1 / second
const clamp = (v, low, high) => Math.max(low, Math.min(high, v))
// Four cats sit at every table. Players take the first three seats, the last
// one always belongs to a cat who lives here.
const seats = 4
function random(s) {
  s.seed = (Math.imul(1664525, s.seed) + 1013904223) >>> 0
  return s.seed / 4294967296
}
const chance = (s, p) => random(s) < p
const anyOf = (s, list) => list[Math.floor(random(s) * list.length)]
function emit(s, type, by = -1, value = 0, id = -1) {
  s.events.push({ type, by, value, id })
}
