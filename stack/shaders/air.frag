#version 300 es
precision highp float;
precision highp sampler2D;
uniform sampler2D noiseMap;
flat in vec4 vSpot, vTint, vForm;
layout(location=0) out vec4 result;
layout(location=1) out vec4 glow;
const int dots[16] = int[16](0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5);
void main() {
  ivec2 at = ivec2(gl_FragCoord.xy);
  float grain = (float(dots[(at.x & 3) + 4 * (at.y & 3)]) + .5) / 16.;
  vec4 c = vTint;
  int kind = int(vForm.x);
  if (kind > 0) {
    vec2 d = (gl_FragCoord.xy - vSpot.xy - .5 * vSpot.zw) / (.5 * vSpot.zw);
    float r = length(d);
    if (kind == 1) { // a puff with a lit and a dark side
      float lumps = texture(noiseMap, d * .055 * min(3., vSpot.z / 12.) + vForm.y).r;
      float size = 1. - .55 * lumps;
      if (r > size) discard;
      if (grain > c.a * (1.35 - .5 * r / size)) discard;
      float side = dot(d, vec2(-.55, -.8)) + .9 * (lumps - .5);
      c.rgb *= side > .12 ? 1. : side > -.32 ? .87 : .73;
      c.a = 1.;
    } else { // a ring
      float line = vForm.y / vSpot.z;
      if (r > 1. || r < 1. - 2. * line * (1. - vForm.w)) discard;
      if (grain > c.a) discard;
      c.a = 1.;
    }
  }
  result = c;
  glow = vec4(c.rgb * vForm.z, c.a);
}
