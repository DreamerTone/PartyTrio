#version 300 es
precision highp float;
// Lays the soft street back into the picture, darker and paler with distance,
// so whoever sits at the table stands out.
uniform sampler2D scene, shine, mask;
uniform vec4 view;
uniform vec3 behind;
uniform float dim, fog;
in vec2 at;
layout(location=0) out vec4 color;
layout(location=1) out vec4 gleam;
void main() {
  vec2 q = vec2(at.x, 1. - at.y), m = (view.xy + at * view.zw) / vec2(1536., 1024.);
  m.x = m.x < 0. ? -m.x : m.x > 1. ? 2. - m.x : m.x;
  float d = textureLod(mask, m, 0.).b, k = smoothstep(.02, .14, d);
  vec3 c = textureLod(scene, q, 0.).rgb, g = textureLod(shine, q, 0.).rgb;
  float dark = 1. - dim * pow(d, .6), lamp = smoothstep(.1, .6, max(g.r, g.g));
  c *= mix(dark, min(1., dark + .22), lamp);
  c = mix(c, vec3(.075, .085, .17) * behind, fog * d);
  color = vec4(c * k, k);
  gleam = vec4(g * k * .8, k);
}
