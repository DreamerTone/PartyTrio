#version 300 es
precision highp float;
// How the light differs from the painting, in a tiny picture because light is
// soft. The painting shows every lamp burning quietly: then nothing changes.
uniform vec4 view;
uniform int count, also;
uniform vec4 lamps[24], glow[24]; // x, y, reach squared, strength; colour, how it burns now
uniform vec4 more[12], tone[12];  // lights that aren't in the painting
uniform vec3 ambient;
uniform vec4 bolt;
in vec2 at;
layout(location=0) out vec4 times; // what the painting is multiplied with
layout(location=1) out vec4 way;   // where the light comes from, and how much of that is new
layout(location=2) out vec4 shine; // the lamps' own light
void main() {
  vec2 p = view.xy + at * view.zw, was = vec2(0.), is = vec2(0.);
  vec3 a = vec3(1.), b = ambient, c = vec3(0.);
  for (int i = 0; i < count; i++) {
    vec2 d = lamps[i].xy - p;
    float r = dot(d, d), w = 1. + r / lamps[i].z;
    w = lamps[i].w / (w * w);
    vec3 l = glow[i].rgb * w;
    d *= w * inversesqrt(r + 2500.);
    a += l;
    was += d;
    b += l * glow[i].a;
    c += l * glow[i].a;
    is += d * glow[i].a;
  }
  for (int i = 0; i < also; i++) {
    vec2 d = more[i].xy - p;
    float r = dot(d, d), w = 1. + r / more[i].z;
    w = more[i].w / (w * w);
    b += tone[i].rgb * w;
    c += tone[i].rgb * w;
    is += d * w * inversesqrt(r + 900.);
  }
  b += bolt.rgb * bolt.a;
  c += bolt.rgb * bolt.a * .5;
  is += vec2(-1., -1.8) * bolt.a;
  times = vec4(sqrt(min(b / a, 4.) * .25), 1.);
  way = vec4(is / (1. + length(is)) * .5 + .5, clamp((is - was) / (1. + length(was)) * .5, -1., 1.) * .5 + .5);
  shine = vec4(min(c * .25, 1.), 1.);
}
