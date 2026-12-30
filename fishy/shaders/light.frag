#version 300 es
precision highp float;
// All the light at every spot, in a tiny picture because light is soft: how
// much and which colour, and where most of it comes from.
uniform vec4 view;
uniform int count;
uniform vec4 lamps[24], glow[24]; // x, y, reach squared, strength now; colour, strength in the painting
uniform vec4 bolt;
in vec2 at;
layout(location=0) out vec4 times;
layout(location=1) out vec4 way;
void main() {
  vec2 p = view.xy + at * view.zw, from = vec2(0.);
  vec3 c = vec3(0.);
  float calm = 0.;
  for (int i = 0; i < count; i++) {
    vec2 d = lamps[i].xy - p;
    float r = dot(d, d), w = 1. + r / lamps[i].z;
    w = 1. / (w * w);
    calm += glow[i].a * w * dot(glow[i].rgb, vec3(.3, .55, .15));
    w *= lamps[i].w;
    c += glow[i].rgb * w;
    from += d * w * inversesqrt(r + 1600.);
  }
  c += bolt.rgb * bolt.a;
  from += vec2(-.8, -1.6) * bolt.a;
  times = vec4(sqrt(min(c, 4.) * .25), 1.);
  // Third: how much light the painting already has here.
  way = vec4(from / (1. + length(from)) * .5 + .5, sqrt(min(calm, 4.) * .25), 1.);
}
