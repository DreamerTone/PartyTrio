// Run from game/ with node tools/pillow-assets.mjs path/to/KayKit-Furniture-Bits-1.0
// https://github.com/KayKit-Game-Assets/KayKit-Furniture-Bits-1.0 (CC0)
// Bundle only the scenery used in Pillow Fort. UVs address the toon palette.
import { readFileSync, writeFileSync, copyFileSync } from 'node:fs'
import { join } from 'node:path'
const src = join(process.argv[2], 'addons/kaykit_furniture_bits/Assets/gltf')
const dst = 'public/party-assets/pillow/'
const pack = {
  asset: {
    version: '2.0',
    copyright: 'KayKit Furniture Bits by Kay Lousberg (CC0)',
  },
  scene: 0,
  scenes: [{ nodes: [] }],
  nodes: [],
  meshes: [],
  accessors: [],
  bufferViews: [],
  buffers: [{ byteLength: 0 }],
}
const data = []
for (const name of [
  'bed_single_A',
  'couch_pillows',
  'armchair_pillows',
  'pillow_A',
  'cabinet_medium',
  'cabinet_small',
  'lamp_table',
  'lamp_standing',
  'cactus_medium_A',
]) {
  const p = JSON.parse(readFileSync(join(src, name + '.gltf'), 'utf8'))
  const prim = p.meshes[0].primitives[0]
  delete prim.material
  for (const k in prim.attributes) prim.attributes[k] += pack.accessors.length
  prim.indices += pack.accessors.length
  const mesh = pack.meshes.length
  pack.nodes.push({ name, mesh })
  pack.scenes[0].nodes.push(mesh)
  pack.meshes.push({ primitives: [prim] })
  for (const a of p.accessors)
    pack.accessors.push({
      ...a,
      bufferView: a.bufferView + pack.bufferViews.length,
    })
  for (const v of p.bufferViews)
    pack.bufferViews.push({
      ...v,
      byteOffset: v.byteOffset + pack.buffers[0].byteLength,
    })
  const bin = readFileSync(join(src, p.buffers[0].uri))
  const pad = Buffer.alloc((4 - (bin.length % 4)) % 4)
  data.push(bin, pad)
  pack.buffers[0].byteLength += bin.length + pad.length
}
function words(...nums) {
  const out = Buffer.alloc(nums.length * 4)
  nums.forEach((n, i) => out.writeUInt32LE(n, 4 * i))
  return out
}
const s = JSON.stringify(pack)
const json = Buffer.from(s.padEnd(Math.ceil(s.length / 4) * 4))
const length = pack.buffers[0].byteLength
writeFileSync(
  dst + 'furniture.glb',
  Buffer.concat([
    words(0x46546c67, 2, 28 + json.length + length, json.length, 0x4e4f534a),
    json,
    words(length, 0x004e4942),
    ...data,
  ]),
)
copyFileSync(join(process.argv[2], 'LICENSE.txt'), dst + 'LICENSE.txt')
