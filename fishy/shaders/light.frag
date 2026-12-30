#version 300 es
precision highp float;
// How the light differs from the painting, in a tiny picture because light is
// soft. The painting shows every lamp burning quietly: then nothing changes.
uniform vec4 view;
uniform float time;
uniform int count, also;
uniform vec4 lamps[24], glow[24]; // x, y, reach squared, strength; colour, how it burns now
uniform vec4 more[12], tone[12];  // lights that aren't in the painting
uniform vec3 ambient;
uniform vec4 bolt;
in vec2 at;
layout(location=0) out vec4 times; // what the painting is multiplied with
layout(location=1) out vec4 way;   // where the light comes from, and how much of that is new
layout(location=2) out vec4 shine; // the lamps' own light
float hash(vec2 p) { p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float cloud(vec2 p) {
  vec2 i = floor(p), f = p - i;
  f *= f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + 1.), f.x), f.y);
}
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
  // The mist changes slowly over hundreds of pixels. Carry its density
  // in spare alpha and let the painting clip it against full detail depth.
  vec2 m = p * vec2(.0036, .0085) + vec2(-time * .045, time * .006);
  float fog = .62 * cloud(m) + .38 * cloud(m * 2.3 + 7.);
  times = vec4(sqrt(min(b / a, 4.) * .25), smoothstep(.34, .86, fog));
  way = vec4(is / (1. + length(is)) * .5 + .5, clamp((is - was) / (1. + length(was)) * .5, -1., 1.) * .5 + .5);
  shine = vec4(min(c * .25, 1.), 1.);
}
