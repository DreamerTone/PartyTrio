import * as T from 'three'

// Upper bound for any camera. Count everything submitted,
// even behind the camera, then add a second pass for every shadow caster.
export function count(scene: T.Scene, shadows = true) {
  let triangles = 0,
    calls = 0
  scene.traverseVisible((child) => {
    if (!(child instanceof T.Mesh) && !(child instanceof T.Sprite)) return
    const g = child.geometry
    const elements = Math.min(
      g.index?.count ?? g.attributes.position.count,
      g.drawRange.count,
    )
    const passes = shadows && child.castShadow ? 2 : 1
    calls += passes
    triangles +=
      ((passes * elements) / 3) *
      (child instanceof T.InstancedMesh ? child.count : 1)
  })
  return { triangles, calls }
}
