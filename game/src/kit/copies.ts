import * as T from 'three'
import { Batch, toon } from './art'

// A moving set of identical toon props takes one draw call. Write the poses
// every frame so a newly loaded or rewound room never inherits an old count.
export class Copies {
  private meshes: T.InstancedMesh[] = []
  private pose = new T.Object3D()
  constructor(private scene: T.Scene) {}
  part(b: Batch, capacity = 36, cast = false) {
    const geo = b.mesh(new T.Object3D(), false).geometry
    const mesh = new T.InstancedMesh(geo, toon, capacity)
    mesh.castShadow = cast
    mesh.receiveShadow = true
    mesh.frustumCulled = false
    mesh.count = 0
    this.scene.add(mesh)
    this.meshes.push(mesh)
    return (
      x: number,
      y: number,
      z: number,
      yaw = 0,
      size = 1,
      height = size,
      pitch = 0,
      roll = 0,
      depth = size,
    ) => {
      if (mesh.count >= capacity) return
      this.pose.position.set(x, y, z)
      this.pose.rotation.set(pitch, yaw, roll, 'YXZ')
      this.pose.scale.set(size, height, depth)
      this.pose.updateMatrix()
      mesh.setMatrixAt(mesh.count++, this.pose.matrix)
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
