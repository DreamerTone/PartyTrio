#version 300 es
precision highp float;
// A soft shadow lying on whatever has been drawn so far. It multiplies.
flat in vec4 vSpot, vBend;
layout(location=0) out vec4 paint;
layout(location=1) out vec4 facts;
const int dots[16] = int[16](0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5);
void main() {
  ivec2 at = ivec2(gl_FragCoord.xy);
  vec2 d = (gl_FragCoord.xy - vSpot.xy - .5 * vSpot.zw) / (.5 * vSpot.zw);
  float r = 1. - dot(d, d);
  if (r <= 0.) discard;
  float grain = (float(dots[(at.x & 3) + 4 * (at.y & 3)]) + .5) / 16.;
  float deep = floor(min(1., r * vBend.y) * 3. + grain) / 3.;
  paint = vec4(mix(vec3(1.), vec3(.56, .47, .60), deep * vBend.x), 1.);
  facts = vec4(1.);
}
