import type { State, Player } from "../../kit/types";
import { escape } from "../../kit/menu";
import { distance } from "../../kit/rules";
import { direction } from "../../kit/direction";
import {
  rules,
  stations,
  action,
  target,
  near,
  effects,
  type Match,
} from "./rules";
import { inkColors } from "./rewind";
import { stationColors } from "./arenas";

const places = ["Robot wedding", "Museum gala", "School disco"];
export function hud(
  s: State,
  me: Player,
  watch: Player,
  device: string,
  yaw: number,
): [string, string, string, string] {
  const d = s.data as Match,
    c = d.crew[me.id];
  const e = effects(d);
  const film = d.stage === "replay",
    warm = s.phase === "warm";
  const pad = device === "pad",
    touch = device === "touch";
  const jump = touch ? "Jump" : pad ? "A" : "Space";
  const a = action(s, me),
    use = touch ? a : pad ? "X" : "E",
    thrower = touch ? "Pie" : pad ? "B" : "Q";
  const stops = stations(d.arena);
  const todo = c.jobs
    .filter((j) => !c.done.includes(j))
    .sort((a, b) => distance(me, stops[a]) - distance(me, stops[b]));
  const at = near(s, me),
    aim = target(s, me);
  const incoming = d.pies.some((p) => p.target === s.players.indexOf(me));
  const verbs = () => {
    if (film) return "Solid trails reveal players • Dots follow party robots";
    if (c.out)
      return (
        "Caught • Watching " + watch.profile.name + " • " + use + " to switch"
      );
    if (incoming) return "Incoming pie! " + jump + " to dodge";
    if (warm) {
      if (d.ticks < 89)
        return "Blend in with the robots and catch the players who don’t";
      if (d.ticks < 150) return jump + " to dodge pies • Walk to turn and aim";
      if (d.ticks < 244)
        return thrower + " at the gold ring • Hit a robot and you glow for 3s";
      if (d.ticks < 355)
        return "Hit a player • They’re out and you get 2 points";
      if (d.ticks < 484) return use + " away from errands to fake a routine";
      if (d.ticks < 590)
        return "Three errands • Two pies • Most points in ten parties wins";
    }
    if (c.exposed > 0)
      return "Exposed to everyone • " + Math.ceil(c.exposed) + "s";
    if (e.mob) return "Flash mob • Hide in the rush";
    if (e.toast) return "Wedding toast • The robots stop to pose";
    if (e.dark) return "Lights out • Only nearby suits are visible";
    if (d.arena === 1) return "Stand still in the beam or be seen";
    if (!todo.length)
      return c.pies
        ? "Errands done • Watch for sudden turns"
        : "Errands done • Keep your cover";
    if (s.twist === 0) return "Big pies • Dodge with a high jump";
    if (s.twist === 1) return "Double jump • " + jump + " again in the air";
    return d.arena === 2
      ? "Move to the beat • Stop between steps"
      : "Copy the crowd • Spot anyone who breaks rhythm";
  };
  const tip = () => {
    if (film) return "Replay • " + (me.score - c.base) + " points this party";
    if (c.out) return "Out this party • Keep your " + me.score + " points";
    if (c.pose > 0)
      return (
        (c.station < 0
          ? "Fake routine"
          : stops[c.station].name + " • Stay here") +
        " • " +
        c.pose.toFixed(1) +
        "s"
      );
    if (at >= 0)
      return (
        (touch ? "Tap " + a : use + " to " + a.toLowerCase()) +
        " • Stay 2s for 1 point"
      );
    if (warm && d.ticks < 340)
      return (
        "Walk to a numbered circle • " +
        (touch ? "Tap Pose to blend in" : use + " elsewhere to pose")
      );
    if (aim >= 0 && me.cool <= 0 && c.pies)
      return "Gold ring • " + thrower + " if you suspect a player";
    if (todo.length) {
      const k = todo[0],
        next = stops[k];
      return (
        direction(me, next, yaw) +
        " • " +
        next.name +
        " • " +
        Math.ceil(distance(me, next)) +
        " m"
      );
    }
    return c.pies
      ? "Face a suspect • " + thrower + " to throw"
      : "No pies left • " + jump + " to dodge";
  };
  const score =
    '<aside class="tin-score"><strong>Points</strong>' +
    s.players
      .map((p, i) => {
        const seat = d.crew[p.id];
        return (
          '<div><i style="background:' +
          inkColors[i] +
          '"></i><span>' +
          escape(p === me ? "You" : p.profile.name) +
          (seat.out ? " <small>Out</small>" : "") +
          "</span><b>" +
          p.score +
          "</b></div>"
        );
      })
      .join("") +
    "</aside>";
  const list =
    film || c.out
      ? ""
      : '<aside class="tin-jobs"><strong>Errands ' +
        c.done.length +
        "/3</strong>" +
        c.jobs
          .map(
            (j) =>
              '<div class="' +
              (c.done.includes(j) ? "complete" : "") +
              '"><i style="background:' +
              stationColors[j] +
              '">' +
              (j + 1) +
              "</i>" +
              stops[j].name +
              "</div>",
          )
          .join("") +
        "</aside>";
  const load = film
    ? "Replay"
    : c.out
      ? "Out"
      : warm
        ? "Free pies"
        : c.pies + " pie" + (c.pies === 1 ? "" : "s");
  const place =
    places[d.arena] +
    (s.twist < 0 || film ? "" : " • " + rules.twists[s.twist]);
  const note = film
    ? "Follow your color • Cross marks a catch"
    : s.newsTime > 0
      ? s.news
      : s.news
        ? "Last • " + s.news
        : "Mingle!";
  const top =
    '<div class="tin-top"><div><b>' +
    Math.ceil(s.time) +
    "s</b>" +
    escape(place) +
    "<b>" +
    load +
    "</b></div><span>" +
    escape(verbs()) +
    "</span><small>" +
    escape(note) +
    "</small></div>";
  const special =
    film || c.out || !c.pies ? "" : me.cool > 0 ? "Refill" : "Pie";
  return [film ? "" : a, special, tip(), top + score + list];
}
