import { Batch } from '../../kit/art'
export const cream = 0xfff4c7,
  butter = 0xffc639,
  rose = 0xff4483,
  honey = 0xd75d1c
// Miniature snacks on the cart use the same silhouettes as the orders.
export function snack(b: Batch, flavour: number, detailed = true) {
  if (!flavour) {
    b.box(0xfbb376, 0, -0.37, 0, 0.16, 0.41, 0.108, 0.021)
    b.box(rose, 0, 0.096, 0, 0.62, 0.759, 0.27, 0.041)
    b.box(0xff8fb0, 0, 0.32, 0.01, 0.627, 0.17, 0.28)
    for (const s of [-1, 1])
      b.box(0xc91e5a, s * 0.14, 0.095, 0.144, 0.082, 0.446, 0.051)
    if (detailed) b.box(cream, -0.176, 0.319, 0.152, 0.115, 0.143, 0.029)
  } else {
    b.box(honey, 0, 0, 0, 0.849, 0.849, 0.204, 0.038)
    for (const s of [-1, 0, 1]) {
      b.box(butter, 0, s * 0.281, 0.118, 0.85, 0.078, 0.061)
      b.box(butter, s * 0.281, 0, 0.113, 0.078, 0.85, 0.06)
    }
    if (detailed)
      b.box(cream, 0.027, 0.047, 0.198, 0.232, 0.232, 0.069, 0.019, 0, 0, 0.363)
  }
  return b
}
export function coin(b: Batch, x: number, y: number, z: number, r: number) {
  b.cyl(butter, x, y, z, r, 0.074, 0.023, Math.PI / 2)
  b.box(0xe48011, x, y, z + 0.045, r * 0.39, r * 1.3, 0.026)
}
