import * as T from 'three'
import { Batch, toon } from '../../kit/art'
import { plant } from './sphere'

// Curved-world counterpart to kit/Copies. Each stamp uses a tangent frame
// instead of a translation over a level plane.
export class Stamps {
  private meshes: T.InstancedMesh[] = []
  private size = new T.Vector3()
  constructor(private scene: T.Scene) {}
  add(b: Batch, capacity = 100, shadow = false, material: T.Material = toon) {
    const g = b.mesh(new T.Group(), false).geometry
    const m = new T.InstancedMesh(g, material, capacity)
    m.frustumCulled = false
    m.count = 0
    m.castShadow = shadow
    m.receiveShadow = true
    this.scene.add(m)
    this.meshes.push(m)
    return (
      x: number,
      z: number,
      h = 0,
      yaw = 0,
      w = 1,
      height = w,
      depth = w,
      lean = 0,
    ) => {
      if (m.count >= capacity) return
      const matrix = plant(x, z, h, yaw, 0, lean).matrix
      m.setMatrixAt(m.count++, matrix.scale(this.size.set(w, height, depth)))
    }
  }
  begin() {
    for (const m of this.meshes) m.count = 0
  }
  end() {
    for (const m of this.meshes) {
      m.visible = m.count > 0
      if (m.visible) m.instanceMatrix.needsUpdate = true
    }
  }
}
