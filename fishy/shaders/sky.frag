#version 300 es
precision highp float;
// A quiet sky in flat bands. Below the line it goes on as the bank's darkness.
uniform vec4 view, moon; // moon: x, y, radius, strength
uniform vec3 sky[4], bright;
uniform float time, line, stars, flash, streaks;
in vec2 at;
layout(location=0) out vec4 color;
layout(location=1) out vec4 gleam;
const int dots[16] = int[16](0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5);
float hash(vec2 p) { p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float wave(float x, float row) { float i = floor(x), f = x - i; f *= f * (3. - 2. * f); return mix(hash(vec2(i, row)), hash(vec2(i + 1., row)), f); }
void main() {
  vec2 p = view.xy + at * view.zw, g = floor(p / 2.5);
  ivec2 b = ivec2(gl_FragCoord.xy) & 3;
  float grain = (float(dots[b.x + 4 * b.y]) + .5) / 16.;
  float s = clamp(p.y / line, 0., .999) * 3., i = floor(s);
  float t = floor((s - i) * 4. + mix(.5, grain, .55)) / 4.;
  vec3 c = mix(sky[int(i)], sky[int(i) + 1], t);
  // Long thin clouds, each a few rows high, drifting by.
  float row = floor(g.y / 5.);
  float cloud = wave(p.x * .0032 + time * .006 * (1. + .6 * hash(vec2(row, 3.))) + row * 7.7, row);
  c = mix(c, c * 1.16 + .015, step(.66, cloud) * streaks);
  if (stars > 0.) {
    float h = hash(g);
    if (h > .9978) c += (.25 + .55 * hash(g + 5.)) * (.7 + .3 * sin(time * 1.7 + h * 900.)) * stars * smoothstep(line * .9, line * .2, p.y);
  }
  float glow = 0.;
  if (moon.w > 0.) {
    float r = length(floor((p - moon.xy) / 2.5) + .5) * 2.5 / moon.z;
    c = mix(c, bright, (r < 1.18 ? .30 : r < 1.42 ? .17 : r < 1.8 ? .08 : 0.) * moon.w);
    glow = .35 * moon.w * step(r, 1.);
  }
  c = mix(c, vec3(.72, .84, 1.), flash);
  color = vec4(c, 1.);
  gleam = vec4(c * glow, 1.);
}
