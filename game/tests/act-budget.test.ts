import * as T from "three";
import { it, expect } from "vitest";
import { create, add, register, tick } from "../src/kit/rules";
import { arenas } from "../src/games/act-natural/arenas";
import { suits } from "../src/games/act-natural/suits";
import { rules, type Match } from "../src/games/act-natural/rules";
import { count } from "./mesh-budget";

it("fits 28 revealed suits, three pies, a splat, station tags and the replay on each floor", () => {
  const scene = new T.Scene(),
    paint = arenas(scene),
    crowd = suits(scene);
  const s = create();
  for (let n = 0; n < 3; n++)
    add(s, "p" + n, { name: "Test", hat: 0, animal: 1 });
  const positions = s.players.map(() => new T.Vector3());
  const player = s.players[0];
  s.game = "Act Natural";
  register(s.game, rules);
  let calls = 0,
    triangles = 0,
    samples = 0;
  for (let r = 1; r <= 3; r++) {
    Object.assign(s, { phase: "play", round: r, twist: 5 });
    rules.start(s);
    const d = s.data as Match;
    for (let frame = 0; frame < 1700 && s.phase === "play"; frame++) {
      tick(s, {});
      if (frame % 20) continue;
      const copy = structuredClone(s);
      const current = copy.data as Match;
      for (const c of [...current.crowd, ...Object.values(current.crew)])
        c.exposed = 3;
      if (d.stage === "party") {
        current.pies = s.players.map((p) => ({
          ...p,
          from: p.id,
          target: 1,
          start: p,
          end: p,
          life: 0.2,
          duration: 0.4,
        }));
        current.splat = { ...player, life: 0.6, kind: "robot" };
      }
      const me = copy.players[0];
      paint(frame / 30, copy, me);
      crowd(frame / 30, copy, me, me, positions, 0);
      const budget = count(scene);
      calls = Math.max(calls, budget.calls + 6);
      triangles = Math.max(triangles, budget.triangles + 12);
      samples++;
    }
  }
  console.log("Party upper estimate including six tag planes", {
    samples,
    calls,
    triangles,
  });
  expect(calls).toBeLessThan(150);
  expect(triangles).toBeLessThan(150000);
}, 30000);
