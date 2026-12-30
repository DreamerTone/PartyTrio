#version 300 es
precision highp float;
precision highp sampler2D;
uniform sampler2D atlas, relief;
flat in highp ivec3 direct;
flat in vec4 vSpot, vCut, vBend, vLook;
layout(location=0) out vec4 paint;
layout(location=1) out vec4 facts; // which way it faces, what it is, how far away

const int dots[16] = int[16](0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5);

void main() {
  ivec2 at = ivec2(gl_FragCoord.xy);
  if (direct.z == 1) {
    ivec2 pos = at + direct.xy;
    vec4 c = texelFetch(atlas, pos, 0);
    if (c.a < .5) discard;
    paint = vec4(c.rgb, 1.);
    facts = vec4(texelFetch(relief, pos, 0).rgb, vLook.y);
    return;
  }
  ivec2 q = at - ivec2(vSpot.xy), full = ivec2(vCut.zw);
  int kind = int(vBend.x), pad = int(vBend.y);
  float a = vBend.z, b = vBend.w, away = vLook.y;
  if (kind == 1) { // leg: the knee gives way, the foot slides
    int foot = 15, tall = int(vSpot.w);
    q.y = q.y < tall - foot ? q.y * (full.y - foot) / (tall - foot) : full.y - tall + q.y;
    float down = clamp(float(q.y) / float(full.y - foot), 0., 1.);
    q.x -= pad + int(round(a * down * down * (3. - 2. * down)));
  } else if (kind == 2) { // cloth: tied at the top, the hem moves in the wind
    float x = float(q.x), hem = clamp(float(q.y - pad) / float(full.y), 0., 1.);
    float loose = sin(3.1416 * (x + 8.) / float(full.x + 16));
    q.y -= pad + int(round(hem * loose * ((1. + .7 * b) * sin(x * .05 - a * 1.9) + b * 1.6 * sin(x * .11 - a * 5.3) - 2.2 * b)));
  } else if (kind == 3) { // leaning by whole pixels
    q.y -= pad + int(round((float(q.x) - .5 * float(full.x)) * a));
    if (b > 1.) q.y = int(floor((float(q.y) + .5) * b));
  } else if (kind == 4) { // endless strip
    q.x = int(mod(float(q.x) + a, float(full.x)));
  } else if (kind == 5) { // ground: the nearer a row, the faster it passes
    q.x = int(mod(floor(float(q.x) + a * (float(q.y) + b)), float(full.x)));
    away = max(0., .2 * (1. - float(q.y) / 90.));
    if (q.y >= full.y) q.y = 2 * full.y - 2 - q.y;
  } else if (kind == 6) { // neck: as long as it has to be, never quite still. Its top hangs over by b.
    float t = 1. - float(q.y) / vSpot.w;
    q.x -= pad + int(round(b * t * t + (1. - t) * t * 3. * sin(a + 2. * t)));
    q.y = q.y % full.y;
  } else if (kind == 7) q.y = q.y % full.y; // repeated downwards
  else if (kind == 8) q = ivec2((vec2(q) + .5) * vec2(full) / vSpot.zw);
  if (vLook.x > .5) q.x = full.x - 1 - q.x;
  if (q.x < 0 || q.y < 0 || q.x >= full.x || q.y >= full.y) discard;
  if (vLook.w > 0. && float(dots[(at.x & 3) + 4 * (at.y & 3)]) < vLook.w * 16.) discard;
  ivec2 from = ivec2(vCut.xy) + q;
  vec4 c = texelFetch(atlas, from, 0);
  if (c.a < .5) discard;
  vec3 r = texelFetch(relief, from, 0).rgb;
  if (vLook.x > .5) r.x = 1. - r.x;
  paint = vec4(mix(c.rgb, vec3(1.), vLook.z), 1.);
  facts = vec4(r, away);
}
