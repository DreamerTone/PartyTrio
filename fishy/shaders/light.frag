#version 300 es
precision highp float;
// All the light at every spot, in a tiny picture because light is soft: how
// much and which colour, and where most of it comes from.
uniform vec4 view;
uniform int count;
uniform vec4 lamps[24], glow[24]; // x, y, reach squared, strength; colour
uniform vec4 bolt;
in vec2 at;
layout(location=0) out vec4 times;
layout(location=1) out vec4 way;
void main() {
  vec2 p = view.xy + at * view.zw, from = vec2(0.);
  vec3 c = vec3(0.);
  for (int i = 0; i < count; i++) {
    vec2 d = lamps[i].xy - p;
    float r = dot(d, d), w = 1. + r / lamps[i].z;
    w = lamps[i].w / (w * w);
    c += glow[i].rgb * w;
    from += d * w * inversesqrt(r + 1600.);
  }
  c += bolt.rgb * bolt.a;
  from += vec2(-.8, -1.6) * bolt.a;
  times = vec4(sqrt(min(c, 4.) * .25), 1.);
  way = vec4(from / (1. + length(from)) * .5 + .5, 0., 1.);
}
