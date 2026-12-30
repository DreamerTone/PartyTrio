#version 300 es
precision highp float;
uniform sampler2D sheet, relief, times, way;
uniform vec2 size;
uniform vec3 before, behind; // how dark it is where no lamp reaches: at our table, and out there
uniform float time;
in vec2 uv;
flat in vec4 vTint, vWash, vAxes;
flat in float vLit;
layout(location=0) out vec4 color;
layout(location=1) out vec4 gleam;
const int dots[16] = int[16](0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5);
// What shines by itself: warm and bright, like a lamp or a lit window.
float shining(vec3 c) { return smoothstep(.72, .96, c.r) * smoothstep(1.12, 1.45, c.r / max(c.b, .01)); }
void main() {
  ivec2 b = ivec2(gl_FragCoord.xy) & 3;
  float grain = (float(dots[b.x + 4 * b.y]) + .5) / 16.;
  vec2 from = uv;
  // Three and more: the mirror image of something that swims.
  if (vLit >= 3.) {
    float row = floor(gl_FragCoord.y * .5);
    from.x += floor(1.6 * sin(row * 1.7 + time * 2.4) + .5) / float(textureSize(sheet, 0).x);
    if (fract(sin(row * 12.9 + floor(time * 3.)) * 43758.5) > .72) discard;
  }
  vec4 c = texture(sheet, from);
  c.rgb *= vTint.rgb;
  bool lamp = vLit > .7 && vLit < .8, back = vLit > 0. && vLit < .7 || vLit >= 3., dull = vLit > .55;
  vec3 more = vec3(0.);
  if (vLit > 0. && c.a > 0. && !lamp) {
    vec2 q = gl_FragCoord.xy / size;
    vec3 l = textureLod(times, q, 0.).rgb;
    vec3 w = textureLod(way, q, 0.).rgb;
    vec2 d = w.rg * 2. - 1.;
    l *= l * 4.;
    // Compared with the painting: when every lamp burns quietly nothing changes.
    float calm = w.b * w.b * 4., lum = dot(l, vec3(.3, .55, .15));
    vec3 k, rest = .8 + l * (lum > .001 ? calm / lum : 1.);
    if (back) k = mix(behind * (.8 + l) / rest, vec3(1.), dull ? 0. : .7 * shining(c.rgb));
    else {
      vec2 n = textureLod(relief, uv, 0.).rg * 2. - 1.;
      n = n.x * vAxes.xy + n.y * vAxes.zw;
      float strong = length(d), slope = length(n), facing = dot(n, d) / max(.001, strong);
      k = before * (.8 + l * (1. + .75 * facing)) / rest;
      // Five or six steps of light, like shading done by hand.
      float m = max(k.r, max(k.g, k.b));
      k *= (floor(m * 7. + mix(.5, grain, .1 + .7 * step(.1, slope))) + .15) / 7. / max(m, .001);
      float grey = dot(c.rgb, vec3(.3, .55, .15)), edge = max(0., facing) / max(.001, slope);
      more = l * (.08 * c.a + .5 * grey) * step(.72, slope) * step(.62, edge) * strong * .5;
      // Metal: the lamps slide over it.
      if (vLit > 1.) {
        vec2 e = n - d / max(.001, strong) * .5;
        more += l * c.a * (vLit - 1.) * step(dot(e, e), .035) * .42;
      }
    }
    vec3 was = c.rgb;
    c.rgb *= k;
    c.rgb -= max(c.rgb - was, 0.) * (was / max(c.a, .001)) * .8;
    c.rgb = min(c.rgb + more, c.a);
  }
  float bright = lamp ? smoothstep(.55, .9, max(c.r, c.g)) : back && !dull ? shining(c.rgb) * .55 : 0.;
  // Two more in the last number means: only add light.
  float add = step(1.5, vWash.a), k = vWash.a - 2. * add;
  c.rgb = mix(c.rgb, vWash.rgb * c.a, k);
  c *= vTint.a;
  color = vec4(c.rgb, c.a * (1. - add));
  gleam = vec4(c.rgb * bright, c.a * (1. - add));
}
