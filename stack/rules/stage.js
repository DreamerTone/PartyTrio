// Where everything stands, in art pixels.
const stage = {
  floor: 262,
  grill: [176, 232, 288],
  // Finished meat that nobody needs yet waits up here and stays warm.
  warm: [184, 230, 276], shelf: 174,
  // Every guest has his own plate right in front of him.
  seats: [{ plate: 366, guest: 408 }, { plate: 446, guest: 488 }, { plate: 526, guest: 568 }],
  mouth: 118, edge: [106, 594]
}
const clamp = (v, low, high) => Math.max(low, Math.min(high, v))
const second = 240, dt = 1 / second
