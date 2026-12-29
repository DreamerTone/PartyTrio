import * as T from 'three'
import { Batch, ink, shape } from '../../kit/art'

const signs = [-1, 1],
  quarter = Math.PI / 2,
  cream = 0xfff1ce,
  brass = 0xffb636,
  iron = 0x464574,
  timber = 0x954435,
  drum = new T.CylinderGeometry(1, 1, 1, 8),
  taper = new T.CylinderGeometry(0.64, 1, 1, 8),
  rock = new T.DodecahedronGeometry(1),
  bud = new T.SphereGeometry(1, 6, 4),
  disc = new T.CircleGeometry(1, 24),
  chip = new T.CircleGeometry(1, 5),
  flat = new T.MeshBasicMaterial({
    vertexColors: true,
    fog: false,
    toneMapped: false,
  })

const sites = [
  {
    dawn: 0xffefb0,
    sky: 0x50c9f6,
    ridge: 0xb585b3,
    slope: 0xf29267,
    sod: 0x94d93d,
    cliffs: [0xd16b44, 0xac4e43, 0x773650, 0x502d4f, 0x33213f],
    cave: [0x542c46, 0x40243d, 0x311f3d, 0x271934, 0x221634],
  },
  {
    dawn: 0x58e3ee,
    sky: 0x423394,
    ridge: 0x3c65a7,
    slope: 0x285384,
    sod: 0x18c8b1,
    cliffs: [0x40749b, 0x45489a, 0x463679, 0x382460, 0x221d46],
    cave: [0x1a3758, 0x1e2854, 0x1f1c40, 0x181536, 0x140e31],
  },
  {
    dawn: 0xffdd57,
    sky: 0xe93261,
    ridge: 0x9b355a,
    slope: 0x723250,
    sod: 0xae534a,
    cliffs: [0x8b4757, 0x723452, 0x512a48, 0x41203e, 0x331b33],
    cave: [0x44243d, 0x331a34, 0x2b1830, 0x22172d, 0x20112a],
  },
]
type Site = (typeof sites)[number]

// Two bevels on the exposed edge of each deposit. The joint heights match
// across neighbouring facets, while their depths vary independently.
function strata(scene: T.Scene, side: number, palette: number[]) {
  const pos: number[] = [],
    rgb: number[] = []
  const count = side ? 16 : 18
  const color = new T.Color()
  function seam(row: number, i: number) {
    const x = side ? side * (15 + 2.7 * i) : 2.2 * (i - count / 2)
    const y =
      row === 0
        ? 0
        : -1.86 * row +
          0.46 * Math.sin(x * 0.46 + row * 0.61) +
          0.23 * Math.cos(row * 2 + i * 1.89) +
          0.08 * Math.sin(i * 21 + row)
    const z = side
      ? 0.59 + Math.min(i, 5) * 0.156 + 0.164 * Math.sin(i * 6.33 + row * 3.8)
      : -2.86 + 0.23 * Math.sin(i + row * 4)
    return { x, y, z }
  }
  function section(row: number, i: number) {
    const a = seam(row, i),
      b = seam(row + 1, i)
    return [
      a,
      { x: a.x, y: a.y - 0.15, z: a.z + 0.24 },
      { x: a.x, y: b.y + 0.24, z: b.z + 0.32 },
      b,
    ]
  }
  for (let row = 0; row < 19; row++) {
    const tint = new T.Color(palette[Math.min(4, Math.floor(row / 3))])
    tint.lerp(
      new T.Color(palette[Math.min(4, Math.floor(row / 3) + 1)]),
      (row % 3) / 3,
    )
    tint.multiplyScalar(0.87 + 0.16 * Math.cos(row * 4.05))
    for (let i = 0; i < count; i++) {
      const a = section(row, i),
        b = section(row, i + 1)
      for (let f = 0; f < 3; f++) {
        const shade = [1.5, 1, 0.57][f] * (1 + 0.11 * Math.sin(i * 7.7 + row))
        color.copy(tint).multiplyScalar(shade)
        const corners = [a[f], a[f + 1], b[f], b[f], a[f + 1], b[f + 1]]
        if (side < 0) corners.reverse()
        for (const p of corners) {
          pos.push(p.x, p.y, p.z)
          rgb.push(color.r, color.g, color.b)
        }
      }
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
  scene.add(new T.Mesh(g, flat))
}

// Faint impressions in the bedrock, revealed a little at a time by digging.
function fossils(b: Batch, site: Site) {
  for (let i = 0; i < 136; i++) {
    const x = 14.9 * Math.sin(i * 11.2),
      y = -0.5 - ((3.787 * i) % 19.1)
    const size = 0.11 + 0.13 * (1 + Math.sin(i * 6.12))
    const c = new T.Color(site.cave[Math.floor(-y / 5)]).multiplyScalar(
      i % 3 ? 0.64 : 1.42,
    )
    b.add(chip, c.getHex(), x, y, -2.25, size, size * 0.62, 1, 0, 0, 0, i * 0.4)
  }
  for (const [x, y] of [
    [-8, -5],
    [6, -9],
    [-1, -15],
  ]) {
    b.setFrame(x, y, -2.17, 0, 0, x * 0.065)
    const c = new T.Color(site.cave[Math.floor(-y / 5)])
      .multiplyScalar(1.73)
      .getHex()
    if (y === -9) {
      // A coiled ammonite.
      for (let j = 0; j < 31; j++) {
        const r = 0.14 + j * 0.037,
          a = j * 0.32
        b.box(
          c,
          r * Math.cos(a),
          r * Math.sin(a),
          0,
          0.15 + r * 0.37,
          0.063 + r * 0.207,
          0.05,
          0,
          0,
          0,
          a,
        )
      }
      continue
    }
    if (y === -15) {
      // A trilobite.
      b.add(disc, c, -0.91, 0, 0, 0.62, 0.84, 1)
      for (const s of signs)
        b.add(chip, site.cave[3], -1.15, 0.41 * s, 0.015, 0.149, 0.172, 1)
      for (let j = 0; j < 9; j++) {
        b.add(chip, c, -0.38 + j * 0.22, 0, 0, 0.118, 0.811 - j * 0.067, 1)
      }
      b.add(disc, c, 0.51, 0, 0.011, 1.18, 0.173, 1)
      continue
    }
    b.box(c, 0, 0, 0, 2.54, 0.13, 0.04)
    b.add(chip, c, 1.41, 0.08, 0, 0.69, 0.58, 1)
    b.add(chip, site.cave[Math.floor(-y / 5)], 1.55, 0.16, 0.019, 0.13, 0.13, 1)
    for (const s of signs) {
      b.box(c, -1.48, s * 0.22, 0, 0.83, 0.15, 0.066, 0, 0, 0, -s * 0.71)
      for (let j = 0; j < 4; j++)
        b.box(
          c,
          -0.91 + j * 0.51,
          s * (0.14 + j * 0.06),
          0,
          0.12,
          0.41 + j * 0.11,
          0.057,
          0,
          0,
          0,
          -s * 0.43,
        )
    }
  }
  b.setFrame()
}

function landscape(scene: T.Scene, b: Batch, lights: Batch, k: number) {
  const site = sites[k]
  const sky = new T.PlaneGeometry(360, 36)
  const colors: number[] = []
  for (const c of [site.sky, site.sky, site.dawn, site.dawn]) {
    new T.Color(c).toArray(colors, colors.length)
  }
  sky.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  sky.translate(0, 10, -65)
  scene.add(new T.Mesh(sky, flat))
  const x = k === 1 ? -8 : -14
  lights.add(disc, [0xfffbd5, 0xe4fff4, 0xfff28b][k], x, 16.5, -62, 6.4, 6.4, 1)
  if (k)
    for (let i = 0; i < 82; i++) {
      const s = 0.06 + (i % 7) * 0.035
      lights.add(
        chip,
        k === 1 ? 0xfff8cb : 0xffc352,
        ((i * 31.71) % 143) - 71,
        3 + ((i * 5.6) % 24),
        -59,
        s,
        s * 1.5,
        1,
      )
    }
  for (let i = -10; i <= 10; i++) {
    const h = 9.5 + 5.9 * Math.sin(i * 8.15)
    b.add(
      k === 0 ? taper : shape.cone,
      site.ridge,
      9 * i,
      h / 2 - 4,
      -38,
      9,
      h,
      7,
    )
    const j = 7.5 + 3.5 * Math.sin(i * 6.95 + 0.83)
    if (k === 0) {
      b.add(taper, site.slope, i * 6, j / 2 - 5, -23, 4.77, j, 4.8)
      b.add(drum, 0xffc076, i * 6, j - 5, -23, 3.39, 0.69, 3.36)
    } else {
      b.add(
        k === 1 ? shape.cone : taper,
        site.slope,
        i * 6,
        j / 2 - 5,
        -23,
        5.21,
        j,
        5.2,
      )
      if (k === 1)
        b.add(
          shape.cone,
          0x343978,
          i * 6,
          20 - j / 2,
          -25,
          5.2,
          j,
          4.8,
          0,
          Math.PI,
        )
    }
  }
  if (k === 1) b.box(0x343978, 0, 34, -27, 180, 30, 9)
  if (k !== 1)
    for (let i = -4; i <= 4; i++) {
      for (let j = -1; j <= 1; j++) {
        lights.add(
          shape.ball,
          k ? 0xffaa79 : cream,
          i * 17 + 4 * j,
          15 + 9 * Math.sin(i * 8.92) + (j ? 0 : 1.5),
          -51,
          5,
          1.39 + (j ? 0 : 1.52),
          2.8,
        )
      }
    }
  // Continuous ground beyond the lip closes the gap to the horizon.
  b.box(site.sod, 0, -0.19, -11.95, 30, 0.38, 19.7)
  for (const s of signs) {
    b.box(site.cliffs[2], s * 36.5, -17.74, -1.49, 43, 34.6, 3.77)
    b.box(site.sod, s * 36.5, -0.23, -10.22, 43, 0.46, 23.16)
  }
}

function braces(b: Batch, k: number) {
  for (const s of signs) {
    b.setFrame(15.45 * s, 0, 1.35)
    b.box(k === 2 ? iron : timber, 0, -10.61, 0, 0.62, 21.19, 0.62, 0.055)
    b.box(
      k === 2 ? 0x837891 : 0xd97b47,
      -s * 0.15,
      -10.61,
      0.313,
      0.083,
      21.15,
      0.04,
    )
    for (let j = 0; j < 5; j++) {
      const y = -0.47 - j * 5
      b.box(k === 2 ? iron : timber, 1.52 * s, y, 0.12, 3.69, 0.55, 0.67, 0.054)
      b.box(
        k === 2 ? iron : 0x793838,
        0.92 * s,
        y - 1.02,
        0.12,
        0.39,
        2.84,
        0.46,
        0.053,
        0,
        0,
        -s * 0.76,
      )
      b.box(iron, 0, y, 0.2, 0.817, 0.806, 0.66, 0.041)
      b.add(drum, 0xbdb3bd, 0, y, 0.57, 0.209, 0.18, 0.209, 0.033, quarter)
      for (const side of signs)
        b.box(
          k === 2 ? brass : 0xc08049,
          1.63 * s,
          y + side * 0.13,
          0.459,
          2.16,
          0.05,
          0.035,
        )
    }
  }
  b.setFrame()
}

function wheelTower(b: Batch) {
  b.setFrame(-16.84, 0, -3.43, 0.21)
  for (const s of signs) {
    b.box(timber, s * 1.27, 2.48, 0, 0.47, 5.36, 0.63, 0.061, 0, 0, s * 0.217)
    b.box(0xcc6a33, 0, 1.41, -0.18, 4.36, 0.298, 0.36, 0.042, 0, 0, s * 0.67)
    b.box(iron, s * 1.757, 0.29, 0, 0.872, 0.76, 0.85, 0.058)
  }
  b.box(timber, 0, 4.18, 0, 3.42, 0.464, 0.86, 0.057)
  b.add(
    new T.TorusGeometry(1, 0.154, 6, 16),
    iron,
    0,
    4.72,
    0.589,
    1.35,
    1.35,
    1.35,
    0.05,
  )
  for (let i = 0; i < 4; i++)
    b.box(
      brass,
      0,
      4.72,
      0.588,
      0.168,
      2.62,
      0.23,
      0.03,
      0,
      0,
      (i * quarter) / 2,
    )
  b.cyl(iron, 0, 4.72, 0.67, 0.464, 0.64, 0.042, quarter)
  b.cyl(brass, 0, 4.72, 1.013, 0.218, 0.17, 0.027, quarter)
}

function quarry(b: Batch) {
  wheelTower(b)
  for (const [x, z, h] of [
    [16, -3, 4.72],
    [20, -6, 3.9],
    [-22, -5, 5.3],
    [10, -11, 3.4],
    [-10.5, -10, 3.9],
    [-27, -5, 4.84],
    [27, -6, 4.7],
  ]) {
    b.setFrame(x, 0, z)
    b.add(taper, timber, 0, h * 0.32, 0, 0.45, h * 0.73, 0.43, 0.051)
    for (const s of signs) {
      b.box(
        timber,
        s * 0.46,
        h * 0.435,
        0,
        0.32,
        1.41,
        0.31,
        0.043,
        0,
        0,
        -s * 0.82,
      )
      b.add(
        shape.ball,
        s === 1 ? 0x41b456 : 0x8ddb41,
        s * 0.94,
        h * 0.74,
        0,
        1.6,
        1.34,
        1.59,
        0.048,
      )
    }
    b.add(shape.ball, 0x9bdc35, 0.16, h, -0.11, 1.73, 1.53, 1.62, 0.05)
    for (const [dx, y] of [
      [-1.52, h * 0.69],
      [0.76, h * 0.83],
      [-0.41, h + 0.09],
    ]) {
      b.add(bud, 0xff7942, dx, y, 1.46, 0.5, 0.491, 0.44, 0.04)
      b.add(bud, 0xffaa42, dx + 0.21, y + 0.02, 1.48, 0.33, 0.422, 0.43)
      b.add(
        bud,
        0x297851,
        dx + 0.32,
        y + 0.41,
        1.469,
        0.48,
        0.173,
        0.14,
        0,
        0,
        0,
        0.39,
      )
    }
  }
  b.setFrame()
  for (const s of signs) {
    // The orchard throws out roots through the top beds of sandstone.
    for (let j = 0; j < 3; j++) {
      const x = s * (19.24 + j * 3.19)
      const h = 2.65 + Math.sin(4 * j)
      b.add(
        taper,
        0x793638,
        x,
        -h * 0.43,
        1.82,
        0.26,
        h,
        0.215,
        0.029,
        0,
        0,
        Math.PI - s * 0.25,
      )
      b.add(
        shape.cone,
        0x793638,
        x - s * h * 0.08,
        -h * 0.97,
        1.89,
        0.191,
        h * 0.55,
        0.164,
        0.027,
        0,
        0,
        Math.PI + s * 0.51,
      )
      b.add(
        shape.cone,
        0x793638,
        x - s * 0.559,
        -h * 0.65,
        1.87,
        0.187,
        1.29,
        0.162,
        0.024,
        0,
        0,
        Math.PI - s * 0.98,
      )
    }
    for (let i = 0; i < 7; i++) {
      const x = s * (6 + i * 1.5)
      b.box(0xe08a46, x, 0.609, -2.78, 0.215, 1.27, 0.224, 0.033)
      if (i < 6)
        b.box(0xffb75f, x + 0.75 * s, 0.779, -2.918, 1.556, 0.257, 0.135, 0.028)
    }
    for (let i = 0; i < 14; i++) {
      const h = 0.22 + 0.39 * Math.sin(i * 2.24) ** 2
      b.add(
        bud,
        0x6fa92e,
        s * (16 + i * 0.81),
        -0.204,
        1.876,
        0.546,
        h + 0.23,
        0.353,
        0,
        0,
        0,
        s * 0.41,
      )
    }
  }
}

const glowMaterial = new T.MeshBasicMaterial({
  vertexColors: true,
  transparent: true,
  depthWrite: false,
  toneMapped: false,
  blending: T.AdditiveBlending,
  fog: false,
})
function lantern(
  glow: Batch,
  b: Batch,
  lights: Batch,
  x: number,
  y: number,
  z: number,
  r: number,
) {
  b.setFrame(x, y, z)
  b.box(ink, 0, -r * 0.47, 0, 0.07, r, 0.07)
  lights.add(drum, 0xffdc75, x, y - 1.39 * r, z, r, r * 1.72, r)
  glow.add(disc, 0x9a4a13, x, y - 1.39 * r, z + r, 3.8 * r, 3.8 * r, 1)
  for (const s of signs) {
    b.add(
      drum,
      iron,
      0,
      -1.39 * r + s * r * 0.921,
      0,
      r * 1.087,
      r * 0.29,
      r * 1.087,
      0.031,
    )
    b.box(
      0xeb573f,
      s * r * 0.65,
      -1.39 * r,
      r * 0.72,
      r * 0.133,
      1.87 * r,
      r * 0.133,
    )
  }
  b.add(taper, 0xeb573f, 0, -2.79 * r, 0, r * 0.211, r * 0.889, r * 0.211)
}

function grotto(scene: T.Scene, b: Batch, lights: Batch) {
  const glow = new Batch()
  for (const s of signs) {
    for (const [x, h] of [
      [5, 3.59],
      [18, 5.76],
    ]) {
      b.setFrame(s * x, 0, -5)
      b.box(0x46345b, 0, h / 2, 0, 0.33, h, 0.36, 0.032)
      b.box(0xef6253, 0, h - 0.23, 0, 0.476, 0.43, 0.486, 0.03)
      b.add(shape.cone, iron, 0, h + 0.135, 0, 0.571, 0.433, 0.58, 0.031)
    }
    b.setFrame()
    // Fit the cables between the posts and hang lamps at their junctions.
    function height(t: number) {
      return 3.47 + 2.17 * t - 1.03 * Math.sin(t * Math.PI)
    }
    for (let i = 0; i < 8; i++) {
      const x = 5 + (13 * i) / 8,
        y = height(i / 8),
        dy = height((i + 1) / 8) - y
      b.box(
        ink,
        s * (x + 13 / 16),
        y + dy / 2,
        -5,
        Math.hypot(13 / 8, dy) + 0.042,
        0.076,
        0.083,
        0,
        0,
        0,
        Math.atan2(s * dy, 13 / 8),
      )
      if (i % 2 === 1)
        lantern(glow, b, lights, s * x, y, -5, i === 5 ? 0.468 : 0.352)
      b.setFrame()
    }
    for (let i = 0; i < 4; i++) {
      const y = -0.71 - i * 5
      lantern(glow, b, lights, s * 18, y, 1.91, 0.457)
    }
  }
  const colors = glow.mesh(scene, false, glowMaterial).geometry.attributes.color
  // Each disc has one bright centre and an unlit rim.
  for (let i = 0; i < colors.count; i++)
    if (i % disc.attributes.position.count) colors.setXYZ(i, 0, 0, 0)
  const dome = new T.SphereGeometry(1, 10, 4, 0, Math.PI * 2, 0, quarter)
  for (const [x, z, h] of [
    [-21, -3, 3.42],
    [-16.4, -3.75, 4.72],
    [-14.25, -3, 1.69],
    [14, -3, 2.12],
    [17.6, -3.5, 4.22],
    [22, -3, 5.37],
    [-7, -14, 2.92],
    [10, -12, 3.3],
    [-28, -6, 3.74],
    [27, -7, 4.06],
  ]) {
    b.setFrame(x, 0, z)
    const r = h * 0.55
    b.add(taper, 0xa6d3e7, 0, h * 0.484, 0, r * 0.256, h, r * 0.25, 0.046)
    b.add(dome, x < 0 ? 0xbe5af3 : 0x17dece, 0, h, 0, r, r * 0.722, r, 0.051)
    lights.add(drum, 0xb2fff2, x, h, z, r, 0.176, r)
    for (const s of [-1, 0, 1]) {
      const a = s * 0.75
      b.add(
        bud,
        0xedfff9,
        r * 0.8 * Math.sin(a),
        h + r * 0.418,
        r * 0.8 * Math.cos(a),
        r * 0.169,
        r * 0.154,
        r * 0.15,
      )
    }
  }
  b.setFrame()
  for (const s of signs) {
    for (let i = 5; i < 16; i++) {
      const h = 0.32 + 1.4 * Math.sin(i * 1.89) ** 2
      b.add(
        taper,
        0x17adad,
        s * (15.94 + i * 0.59),
        -h / 2 + 0.08,
        1.64,
        0.369,
        h,
        0.32,
        0.024,
        Math.PI,
      )
    }
  }
}

function kiln(b: Batch, lights: Batch) {
  // Kiln doors form a pair of jaws with a bellows grate behind the teeth.
  b.setFrame(16.97, 0, -5, -0.32)
  lights.setFrame(16.97, 0, -5, -0.32)
  b.box(0x57335a, 0, 1.79, 0, 5.63, 3.66, 3.39, 0.075)
  b.box(ink, 0, 1.53, 1.81, 4.71, 2.81, 0.54, 0.052)
  lights.box(0xff6e24, 0, 1.21, 2.125, 4.42, 2.06, 0.23)
  lights.box(0xffc64a, 0, 0.76, 2.253, 4.39, 1.27, 0.08)
  for (let i = -3; i <= 3; i++)
    b.box(ink, i * 0.61, 1.03, 2.39, 0.13, 1.94, 0.174)
  for (const s of signs) {
    b.add(
      shape.cone,
      brass,
      s * 2.01,
      4.85,
      0.13,
      0.659,
      2.63,
      0.656,
      0.057,
      0,
      0,
      -s * 0.397,
    )
    b.add(rock, 0xd74841, s * 1.47, 3.81, 0.72, 1.45, 1.45, 1.37, 0.052)
    b.add(
      bud,
      ink,
      s * 1.48,
      3.79,
      1.865,
      0.874,
      0.629,
      0.427,
      0.026,
      0,
      0,
      s * 0.325,
    )
    lights.add(
      bud,
      0xffed6b,
      s * 1.48,
      3.78,
      2.024,
      0.745,
      0.475,
      0.409,
      0,
      0,
      0,
      s * 0.325,
    )
    b.add(bud, ink, s * 1.46, 3.782, 2.415, 0.152, 0.364, 0.097)
    b.box(
      0x9c323c,
      s * 1.57,
      4.365,
      2.044,
      2.18,
      0.443,
      0.756,
      0.063,
      0,
      0,
      s * 0.349,
    )
    b.add(
      shape.cone,
      cream,
      s * 1.69,
      1.62,
      2.733,
      0.393,
      1.51,
      0.391,
      0.046,
      Math.PI,
    )
  }
  b.box(0xd74841, 0, 2.768, 2.315, 4.62, 1.216, 1.776, 0.083)
  for (const s of signs)
    b.add(
      bud,
      ink,
      s * 0.804,
      2.85,
      3.17,
      0.254,
      0.318,
      0.129,
      0,
      0,
      0,
      s * 0.49,
    )
  b.box(0xac363c, 0, 0.28, 2.03, 5.27, 0.611, 2.31, 0.061)
  b.setFrame()
  lights.setFrame()
}

function furnace(b: Batch, lights: Batch) {
  kiln(b, lights)
  for (const [x, z, h] of [
    [-17, -5, 6.12],
    [-13, -6, 4.62],
    [-20, -4, 3.62],
    [22, -6, 6.72],
    [8, -13, 3.49],
    [-26, -10, 5.19],
    [26, -8, 4.23],
  ]) {
    b.setFrame(x, 0, z)
    b.add(taper, 0x782e4b, 0, h / 2, 0, 1.43, h, 1.43, 0.06)
    for (let i = 0; i < 3; i++) {
      const r = 1.46 - i * 0.204
      b.add(drum, iron, 0, h * (0.13 + i * 0.43), 0, r, 0.62, r, 0.051)
      b.add(
        drum,
        brass,
        0,
        h * (0.13 + i * 0.43),
        0,
        r + 0.019,
        0.211,
        r + 0.019,
      )
    }
    for (let i = 0; i < 4; i++) {
      const r = 0.91 + i * 0.383
      b.add(
        shape.ball,
        i % 2 ? 0x753555 : 0x8a4260,
        0.36 + i * 0.84,
        h + 0.61 + i * 1.237,
        0,
        r,
        r * 0.93,
        r,
      )
    }
  }
  const elbow = new T.TorusGeometry(1, 0.435, 6, 9, quarter)
  const wheel = new T.TorusGeometry(1, 0.143, 4, 10)
  for (const s of signs) {
    b.setFrame(s * 18, 0, 1.95)
    b.add(elbow, 0xb45546, s, -2, 0, 1, 1, 1, 0, 0, s > 0 ? Math.PI : 0)
    b.add(drum, 0xb45546, s * 15, -1, 0, 0.435, 28, 0.435, 0.046, 0, 0, quarter)
    b.add(drum, 0xb45546, 0, -15, 0, 0.435, 26, 0.435, 0.046)
    for (let i = 0; i < 5; i++) {
      b.add(
        drum,
        iron,
        s * (1.45 + i * 4),
        -1,
        0,
        0.572,
        0.48,
        0.572,
        0.031,
        0,
        0,
        quarter,
      )
      for (const dy of [-1.09, 1.09]) {
        const y = -5.47 - i * 5 + dy
        b.add(drum, iron, 0, y, 0, 0.58, 0.41, 0.58, 0.041)
        b.add(drum, brass, 0, y, 0, 0.593, 0.136, 0.593)
      }
      if (i % 2 === 0) {
        const y = -5.47 - i * 5
        b.add(wheel, 0xe94036, 0, y, 0.72, 0.852, 0.852, 0.852, 0.042)
        for (const dir of signs)
          b.box(0xf06437, 0, y, 0.72, 0.144, 1.61, 0.136, 0, 0, 0, dir * 0.785)
        b.add(drum, iron, 0, y, 0.65, 0.24, 0.77, 0.24, 0.033, quarter)
      }
    }
  }
  b.setFrame()
}

export function backdrop(scene: T.Scene, arena: number): void {
  const site = sites[arena]
  scene.background = new T.Color(site.sky)
  scene.fog = new T.Fog(site.dawn, 36, 91)
  const surface = new Batch(),
    lights = new Batch()
  strata(scene, 0, site.cave)
  for (const s of signs) strata(scene, s, site.cliffs)
  fossils(lights, site)
  landscape(scene, surface, lights, arena)
  braces(surface, arena)
  if (arena === 0) quarry(surface)
  if (arena === 1) grotto(scene, surface, lights)
  if (arena === 2) furnace(surface, lights)
  surface.mesh(scene, false)
  lights.mesh(scene, false, flat)
}
