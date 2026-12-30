// Where everything stands, in art pixels. The art's layout.json has the same numbers.
const stage = {
  floor: 262, edge: [106, 594],
  lofts: [{ y: 174, x: [168, 290] }],
  grill: [196],
  line: { y: 112, from: 172, to: 588, gap: 56, speed: 48 },
  racks: [330, 386], seats: [450, 506, 562], tray: 130, mouth: 118, bird: 420
}
const clamp = (v, low, high) => Math.max(low, Math.min(high, v))
const second = 240, dt = 1 / second

// The first thing to stand on at or below y. Lofts only stop what comes from above.
function below(x, y) {
  let surface = stage.floor
  for (const loft of stage.lofts) if (loft.y >= y - .001 && loft.y < surface && x >= loft.x[0] && x <= loft.x[1]) surface = loft.y
  return surface
}
