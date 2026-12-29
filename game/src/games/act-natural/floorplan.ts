import * as T from "three";
import type { State, Player } from "../../kit/types";
import { distance } from "../../kit/rules";
import { stations, type Match } from "./rules";
import { stationColors } from "./arenas";
import { inkColors } from "./rewind";

function badge(scene: T.Scene) {
  const cv = document.createElement("canvas");
  cv.width = 384;
  cv.height = 96;
  const g = cv.getContext("2d")!;
  const map = new T.CanvasTexture(cv);
  map.colorSpace = T.SRGBColorSpace;
  const material = new T.MeshBasicMaterial({
    map,
    transparent: true,
    toneMapped: false,
    alphaTest: 0.26,
    depthWrite: false,
  });
  const plane = new T.Mesh(new T.PlaneGeometry(1, 0.25), material);
  scene.add(plane);
  plane.visible = false;
  let last = "";
  return {
    plane,
    write: (value: string, color: string) => {
      const id = color + value;
      if (last === id) return;
      last = id;
      g.clearRect(0, 0, 384, 96);
      g.beginPath();
      g.roundRect(5, 5, 374, 76, 36);
      g.fillStyle = color;
      g.fill();
      g.lineWidth = 8;
      g.strokeStyle = "#1b1440";
      g.stroke();
      g.beginPath();
      g.moveTo(165, 79);
      g.lineTo(192, 96);
      g.lineTo(219, 79);
      g.fillStyle = "#1b1440";
      g.fill();
      g.font = '48px "Lilita One", sans-serif';
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(value, 192, 46, 328);
      map.needsUpdate = true;
    },
  };
}
export function floorplan(scene: T.Scene) {
  const jobs = Array.from({ length: 3 }, () => badge(scene)),
    exposed = Array.from({ length: 3 }, () => badge(scene));
  const old = scene.onBeforeRender;
  const point = new T.Vector3();
  scene.onBeforeRender = function (...args) {
    old?.apply(this, args);
    const cam = args[2];
    // Prefer reveal tags. Drop a redundant world label before it can
    // collide with the score, news strip, thumb controls or another tag.
    const used: { x: number; y: number }[] = [];
    for (const { plane } of [...exposed, ...jobs])
      if (plane.visible) {
        plane.quaternion.copy(cam.quaternion);
        point.copy(plane.position).applyMatrix4(cam.matrixWorldInverse);
        const depth = -point.z;
        point.applyMatrix4(cam.projectionMatrix);
        const w = Math.min(134, Math.max(90, innerHeight * 0.25));
        const x = ((point.x + 1) * innerWidth) / 2,
          y = ((1 - point.y) * innerHeight) / 2;
        const margin = Math.min(160, innerWidth * 0.21);
        plane.visible =
          depth > 5.3 &&
          x - w / 2 > margin &&
          x + w / 2 < innerWidth - margin &&
          y - w / 8 > (innerHeight < 541 ? 84 : 121) &&
          y + w / 8 < innerHeight * 0.62 &&
          !used.some(
            (b) => Math.abs(b.x - x) < w + 4 && Math.abs(b.y - y) < w / 4 + 4,
          );
        if (!plane.visible) continue;
        used.push({ x, y });
        plane.scale.setScalar(
          (2 * w * depth) / (innerHeight * cam.projectionMatrix.elements[5]),
        );
        plane.updateMatrixWorld(true);
      }
  };
  return (s: State, me: Player, points: T.Vector3[]) => {
    const d = s.data as Match,
      c = d.crew[me.id];
    for (const b of [...jobs, ...exposed]) b.plane.visible = false;
    if (d.stage !== "party") return;
    if (!c.out)
      c.jobs.forEach((j, k) => {
        if (c.done.includes(j)) return;
        const mark = jobs[k],
          a = stations(d.arena)[j];
        mark.write(j + 1 + " " + a.name, stationColors[j]);
        mark.plane.position.set(a.x, 2.74, a.z * 1.53);
        mark.plane.visible = distance(me, a) > 2.6;
      });
    s.players.forEach((p, i) => {
      const c = d.crew[p.id];
      if (p === me || c.out || c.exposed <= 0) return;
      const name = exposed[i];
      name.write(
        p.profile.name + " • " + Math.ceil(c.exposed) + "s",
        inkColors[i],
      );
      name.plane.position.copy(points[i]).y += 2.983;
      name.plane.visible = true;
    });
  };
}
