#version 300 es
precision highp float;
// Our eyes are on the cats. The farther away something is, the softer we see
// it, and lights turn into round spots.
uniform sampler2D scene, shine, mask; // blue: how far away
uniform vec4 view;
uniform vec2 one;
uniform float reach;
in vec2 at;
layout(location=0) out vec4 color;
layout(location=1) out vec4 gleam;
float far(vec2 a) {
  vec2 m = (view.xy + a * view.zw) / vec2(1536., 1024.);
  m.x = m.x < 0. ? -m.x : m.x > 1. ? 2. - m.x : m.x;
  return textureLod(mask, m, 0.).b;
}
void main() {
  vec2 q = vec2(at.x, 1. - at.y);
  float d = far(at), n = 1.;
  vec3 c = textureLod(scene, q, 0.).rgb, g = textureLod(shine, q, 0.).rgb;
  if (d > .01) for (int i = 0; i < 18; i++) {
    float turn = float(i) * (i < 6 ? 1.0472 : .5236), wide = i < 6 ? .5 : 1.;
    vec2 o = vec2(cos(turn), sin(turn)) * wide * reach * (.25 + .75 * d) * one;
    vec3 s = textureLod(scene, q + o, 0.).rgb;
    // Nothing that's nearer smears into what's behind it.
    float w = smoothstep(d - .34, d - .14, far(at + vec2(o.x, -o.y))) * (1. + 1.3 * s.r * s.r);
    c += s * w;
    g += textureLod(shine, q + o, 0.).rgb * w;
    n += w;
  }
  color = vec4(c / n, 1.);
  gleam = vec4(g / n, 1.);
}
