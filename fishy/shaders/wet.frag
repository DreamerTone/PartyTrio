#version 300 es
precision highp float;
// The wet street and the wet table. Below every lamp lies one long calm streak:
// yellow in the middle, orange, then a deep red that melts into the dark.
uniform sampler2D mask; // red: street, green: table
uniform vec4 view, poles[24], hues[24]; // x, top, half its width, length; colour, strength
uniform int count;
uniform float time, rough, table;
in vec2 at;
layout(location=0) out vec4 color;
layout(location=1) out vec4 gleam;
void main() {
  vec2 p = view.xy + at * view.zw, m = p / vec2(1536., 1024.);
  m.x = m.x < 0. ? -m.x : m.x > 1. ? 2. - m.x : m.x;
  vec2 wet = textureLod(mask, m, 0.).rg * vec2(1. - table, table);
  if (wet.r + wet.g < .1) discard;
  float row = floor(p.y / 2.5), near = clamp((p.y - 340.) / 412., 0., 1.);
  // The water moves a little, slowly. Close to us you see more of it.
  float push = (sin(row * .19 + time * .8) + .6 * sin(row * .43 - time * 1.1)) * (.8 + 2.6 * near) * (1. + 1.4 * rough);
  bool street = wet.r > wet.g;
  vec3 c = vec3(0.);
  for (int i = 0; i < count; i++) {
    float s = (p.y - poles[i].y) / poles[i].w;
    if (s < 0. || s > 1.) continue;
    float d = (p.x + push - poles[i].x) / (poles[i].z * (.7 + .6 * s));
    float v = exp(-1.7 * d * d) * smoothstep(0., .3, s) * (1. - s) * (1. + s) * hues[i].a * (street ? 1.3 : 1.);
    c += v * mix(hues[i].rgb * vec3(.82, .3, .3), hues[i].rgb, smoothstep(.2, .85, v));
  }
  // Hardly there: slow ripples, never the same twice.
  c *= .95 + .05 * sin(row * .74 - time * .5) * sin(row * .27 + time * .33);
  c = min(c, 1.) * max(wet.r, wet.g);
  // Where it's bright you don't see the stone below.
  color = vec4(c, .85 * max(c.r, c.g));
  gleam = vec4(c * .7 * wet.r, 0.);
}
