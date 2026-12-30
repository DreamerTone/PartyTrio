#version 300 es
precision highp float;
// The water is a mirror: everything above the line lies in it upside down,
// cut into dashes that never stand still. Lamps draw long bright streaks.
uniform sampler2D mirror;
uniform vec4 view;
uniform vec3 deep[3];
uniform float time, line, low, rough, calm, wake;
in vec2 at;
layout(location=0) out vec4 color;
layout(location=1) out vec4 gleam;
// What shines by itself: warm and bright, like a lamp or a lit window.
float shining(vec3 c) { return smoothstep(.72, .96, c.r) * smoothstep(1.12, 1.45, c.r / max(c.b, .01)); }
float hash(vec2 p) { p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float wave(float x, float row) { float i = floor(x), f = x - i; f *= f * (3. - 2. * f); return mix(hash(vec2(i, row)), hash(vec2(i + 1., row)), f); }
vec4 above(vec2 p) {
  p = (p - view.xy) / view.zw;
  vec3 c = textureLod(mirror, vec2(p.x, 1. - p.y), 0.).rgb;
  return vec4(c, shining(c));
}
void main() {
  vec2 p = view.xy + at * view.zw;
  if (p.y < line) discard;
  float t = (p.y - line) / (low - line), row = floor((p.y - line) / 2.5), s = clamp(t, 0., .999) * 2.;
  vec3 c = mix(deep[int(s)], deep[int(s) + 1], floor(fract(s) * 4.) / 4.);
  // Swell: broad lighter and darker dashes.
  float drift = time * (.10 + .12 * t) + wake * .0016;
  float dash = wave(p.x * mix(.016, .007, t) + drift, floor(row * mix(1., .5, t)) + floor(time * 1.6 + row * .37) * 17.);
  c *= 1. + .13 * step(.72, dash) - .10 * step(dash, .22);
  // Two rows wide steps, so the picture breaks into bands instead of blurring.
  float two = floor(row * .5), push = (sin(two * 1.9 + time * 2.3) * .6 + sin(two * .61 - time * 1.4) * .5) * (1.2 + 9. * t) * (1. + 1.4 * rough);
  vec2 q = vec2(p.x + floor(push + .5) * 2.5, line - (p.y - line) * mix(1.02, .92, t) - 3.);
  vec4 m = above(q), a = above(q - vec2(0., 14. + 30. * t)), b = above(q + vec2(0., 12. + 22. * t));
  // Bright things stretch: a lamp becomes a long streak.
  vec3 l = max(m.rgb, max(a.rgb, b.rgb) * vec3(.92, .84, .78));
  float shine = max(max(m.a, a.a), b.a), high = max(l.r, max(l.g, l.b));
  float broken = step(hash(vec2(two, floor(time * 3. + two * .7))), .82 - .42 * t);
  float k = mix(.22 * calm, .85, smoothstep(.42, .78, high + .5 * shine)) * broken;
  c = mix(c, mix(m.rgb, l, smoothstep(.4, .7, high)), k * (1. - .35 * t));
  color = vec4(c, 1.);
  gleam = vec4(c * shine * k * .5, 1.);
}
