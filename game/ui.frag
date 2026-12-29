#version 300 es
precision highp float;
uniform highp sampler2D sheet;
uniform ivec2 source, dest;
uniform int maskOffset;
uniform float power, ignition;
uniform vec2 titlePulse;
layout(location=0) out vec4 result;
layout(location=1) out vec4 glow;

void main() {
  ivec2 p = ivec2(gl_FragCoord.xy) - dest;
  ivec2 uv = source + p;
  result = texelFetch(sheet, uv, 0);
  if (result.a == 0.) discard;
  glow = vec4(0.);
  if (maskOffset == 0) {
    if (power > 1.) {
      vec3 warm = vec3(1., .54, .08) * (power - 1.) * result.r;
      result.rgb += (1. - result.rgb) * warm;
      glow = vec4(.35 * warm, 1.);
    }
    return;
  }
  vec4 tube = texelFetch(sheet, uv + ivec2(maskOffset, 0), 0);
  if (tube.a == 0.) return;
  float light = power + (p.y < 65 ? titlePulse.x : titlePulse.y);
  if (ignition < 2.) {
    // Each tube catches, stutters once, then stays on.
    int letter = p.y < 65 ? (p.x < 77 ? 0 : p.x < 106 ? 1 : 2)
      : (p.x < 52 ? 3 : p.x < 72 ? 4 : p.x < 102 ? 5 : p.x < 131 ? 6 : 7);
    float t = ignition - float(letter) * .107;
    if (t < 0. || (t > .044 && t < .089)) light *= .065;
  }
  result.rgb *= .14 + .86 * light;
  glow = vec4(tube.rgb * light * .77, 1.);
}
