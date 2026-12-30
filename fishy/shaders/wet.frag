#version 300 es
precision highp float;
// The wet street and the wet table. Whatever shines above lies in them as long
// broken streaks: lanterns, windows, a candle. Laid over what's painted there.
uniform sampler2D mirror, mask; // what shines; red: street, green: table
uniform vec4 view;
uniform float time, rough;
in vec2 at;
layout(location=0) out vec4 color;
layout(location=1) out vec4 gleam;
float hash(vec2 p) { p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
vec3 above(vec2 p) {
  p = (p - view.xy) / view.zw;
  return textureLod(mirror, vec2(p.x, 1. - p.y), 0.).rgb;
}
void main() {
  vec2 p = view.xy + at * view.zw, m = p / vec2(1536., 1024.);
  m.x = m.x < 0. ? -m.x : m.x > 1. ? 2. - m.x : m.x;
  vec2 wet = textureLod(mask, m, 0.).rg;
  if (wet.r + wet.g < .1) discard;
  float row = floor(p.y / 2.5), street = step(wet.g, wet.r);
  // Farther away the streaks are short, close to us they're long.
  float t = street > .5 ? (p.y - 372.) / 380. : (p.y - 762.) / 262.;
  float up = street > .5 ? 318. - 236. * t : 300. - 190. * t;
  float push = floor((sin(row * .9 + time * 2.1) * .6 + sin(row * .37 - time * 1.3) * .5) * (.6 + 1.7 * t) * (1. + rough) + .5) * 2.5;
  vec3 c = vec3(0.);
  for (float i = -2.; i < 3.; i++) c = max(c, above(vec2(p.x + push, up + i * 27.)) * (1. - .16 * abs(i)));
  for (float i = -1.; i < 2.; i += 2.) c = max(c, .55 * above(vec2(p.x + push + i * 5., up)));
  // Paving and planks cut them into dashes that never stand still.
  float cut = step(hash(vec2(floor(row * .5), floor(time * 2.2 + row * .23))), .80 - .18 * t);
  c *= cut * max(wet.r, wet.g) * (street > .5 ? .62 : .5);
  color = vec4(c, .0);
  gleam = vec4(c * .35, 0.);
}
