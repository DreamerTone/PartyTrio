import * as T from 'three'
import { Batch, shape, ink } from '../../kit/art'
import { plant, onMap, tints, floor, radius } from './sphere'
import { Stamps } from './stamps'
import { index, pos, type Planet } from './rules'
import type { Player } from '../../kit/types'

const gem = new T.OctahedronGeometry(1)
function vapor(color: number) {
  const b = new Batch()
  b.add(shape.ball, color, 0, -0.268, 0, 0.821, 0.275, 0.526, 0.042)
  b.add(shape.ball, 0xfff9ec, 0, -0.146, 0, 0.713, 0.233, 0.512, 0.014)
  for (const n of [-1, 1]) {
    b.add(shape.ball, 0xfffbf4, n * 0.518, -0.096, 0, 0.332, 0.28, 0.353, 0.029)
    b.add(
      shape.ball,
      0xfffcf3,
      n * 0.263,
      -0.176,
      0.269,
      0.341,
      0.181,
      0.287,
      0.021,
    )
  }
  return b
}
function cursor() {
  const b = new Batch()
  for (const [h, c, w] of [
    [0, ink, 0.088],
    [0.036, 0xfff14c, 0.055],
  ]) {
    b.add(
      new T.TorusGeometry(1.07, w, 6, 32),
      c,
      0,
      h,
      0,
      1,
      1,
      1,
      0,
      Math.PI / 2,
    )
  }
  for (let n = 0; n < 4; n++) {
    b.setFrame(0, 0, 0, (n * Math.PI) / 2)
    b.add(gem, 0xfff45c, 1.083, 0.149, 0, 0.143, 0.196, 0.139, 0.023)
  }
  return b
}
function lightning() {
  const b = new Batch()
  for (let n = 0; n < 4; n++) {
    b.box(
      0xfffc6f,
      n % 2 ? 0.117 : -0.137,
      0.32 + n * 0.59,
      0,
      0.175,
      0.881,
      0.136,
      0.026,
      0,
      0,
      n % 2 ? 0.5 : -0.884,
    )
  }
  return b
}

export function miracles(scene: T.Scene) {
  const set = new Stamps(scene)
  const clouds = tints.map((c) => set.add(vapor(c), 1, true))
  const badge = tints.map((c) =>
    set.add(new Batch().add(gem, c, 0, 0, 0, 0.193, 0.301, 0.191, 0.033), 1),
  )
  const reticle = set.add(
    cursor(),
    1,
    false,
    new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
  )
  const drip = set.add(
    new Batch().add(gem, 0x51cfff, 0, 0, 0, 0.061, 0.191, 0.067, 0.021),
    140,
  )
  const bolt = set.add(lightning(), 10)
  const halo = set.add(
    new Batch().add(
      shape.ring,
      0xfff39d,
      0,
      0,
      0,
      0.782,
      0.782,
      0.329,
      0.026,
      Math.PI / 2,
    ),
    14,
  )
  const pollen = set.add(
    new Batch().add(gem, 0xffe55d, 0, 0, 0, 0.083, 0.183, 0.084, 0.018),
    80,
  )
  const steam = set.add(
    new Batch().add(gem, 0xc6ffff, 0, 0, 0, 0.045, 0.091, 0.048),
    180,
  )
  const blaze = set.add(
    new Batch()
      .add(gem, 0xff4a21, 0, 0.591, 0, 0.487, 0.916, 0.446, 0.032)
      .add(gem, 0xffcd32, 0.217, 0.403, 0.214, 0.326, 0.588, 0.243, 0.019)
      .add(
        gem,
        0xff8320,
        -0.391,
        0.327,
        -0.193,
        0.203,
        0.736,
        0.314,
        0,
        0,
        0,
        0.35,
      ),
    80,
  )
  return (
    d: Planet,
    p: Player,
    time: number,
    positions: T.Vector3[],
    local: number,
  ) => {
    set.begin()
    positions.forEach((point, n) => {
      const v = onMap(point)
      clouds[n](
        v.x,
        v.z,
        v.y,
        -0.046 * Math.sin(1.4 * time + n),
        1.127,
        1.12 + Math.sin(time * 3 + n) * 0.037,
        1.11,
      )
      if (local !== n)
        badge[n](v.x, v.z, v.y + 1.64 + 0.116 * Math.sin(time * 4), time * 4)
    })
    const sel = index(p),
      where = pos(sel)
    reticle(
      where.x,
      where.z,
      floor(d.tiles[sel]) + 0.189 + 0.036 * Math.sin(time * 6),
      0,
      Math.cos(where.z / radius),
      1,
      1,
    )
    for (const drop of d.drops) {
      const { x, z } = pos(drop.at)
      const u = drop.age / 30
      const height = floor(d.tiles[drop.at])
      if (drop.power === 0) {
        for (let n = 0; n < 13; n++) {
          const fx = Math.cos(2.4 * n),
            fz = Math.sin(2.4 * n),
            r = 0.32 + 0.316 * (n % 3)
          drip(
            x + fx * r,
            z + fz * r,
            height + 0.196 + 2.031 * (1 - ((u * 1.656 + n * 0.167) % 1)),
            n,
          )
        }
      } else if (drop.power === 4)
        bolt(x, z, height, u * 11, 0.88 + 0.333 * Math.sin(23 * u), 1, 1)
      else
        for (let n = 0; n < 7; n++) {
          const a = u * 0.628 + (n * 6.28) / 7
          pollen(
            x + Math.sin(a) * u,
            z + u * Math.cos(a),
            0.358 + height + Math.sin(u * 3.14) * 1.324,
            a,
            1 - u * 0.83,
          )
        }
      halo(x, z, height + 0.221, 0, 0.45 + u * 1.5, 1.05 - u, 0.45 + u * 1.5)
    }
    for (let i = 0; i < d.tiles.length; i++) {
      const a = d.tiles[i]
      if (!a.fire && !a.wet && !a.ice) continue
      const { x, z } = pos(i)
      if (a.fire)
        blaze(
          x,
          z,
          0.035,
          time * 0.6 + i,
          0.964,
          1 + 0.326 * Math.sin(11 * time + i),
          0.953,
        )
      else {
        const u = (time * 1.201 + i * 0.716) % 1
        steam(
          x + 0.711 * Math.cos(i),
          z + 0.61 * Math.sin(i),
          floor(a) + 0.19 + u * 0.302,
          time + i,
          1.296 * (1 - u),
        )
      }
    }
    set.end()
  }
}
