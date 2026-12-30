// Every morning three presents float down. One tap and it's part of the kitchen.
const GRILL = 1, DRUM = 2, PICKS = 3, NET = 4, BABY = 5, PLATES = 6, HEART = 7
const newGift = () => ({ kind: 0, x: 0, y: 0 })

function bringGifts(s) {
  const left = [GRILL, DRUM, PICKS, NET, BABY, PLATES].filter(kind => !s.gear[kind])
  // Whoever lost a heart can also get one back instead.
  const heart = s.angry ? Math.floor(random(s) * 3) : -1
  s.gifts.forEach((g, i) => {
    const kind = i === heart ? HEART : left.splice(Math.floor(random(s) * left.length), 1)[0] ?? 0
    Object.assign(g, { kind, x: 250 + 80 * i, y: -40 - 24 * i })
  })
  s.choosing = s.gifts.some(g => g.kind) ? 1 : 2
  s.since = s.tick
}

function choose(s, i, by = -1) {
  const g = s.gifts[i]
  if (s.choosing !== 1 || !g?.kind || g.y < 40) return
  if (g.kind === HEART) heal(s)
  else s.gear[g.kind] = 1
  if (g.kind === GRILL) s.grill[2].open = true
  emit(s, 'set', g.x, g.y, g.kind, -1, by)
  g.kind = 0
  s.choosing = 2
  s.since = s.tick
}

function stepGifts(s) {
  if (!s.choosing) return
  for (const g of s.gifts) if (g.kind) {
    if (s.choosing === 1) g.y = Math.min(170, g.y + 130 * dt)
    else if ((g.y -= 110 * dt) < -60) g.kind = 0
  }
  // Nobody there to choose? Then the first one stays by itself.
  if (s.choosing === 1 && s.tick - s.since > 25 * second) choose(s, s.gifts.findIndex(g => g.kind))
  if (s.choosing === 2 && s.tick - s.since > 1.6 * second) openShop(s)
}

function openShop(s) {
  for (const g of s.gifts) g.kind = 0
  s.choosing = s.clock = s.seated = 0
  s.nextGuest = s.tick + second
  fillTrays(s)
  emit(s, 'open', 320, 0, s.day)
}
