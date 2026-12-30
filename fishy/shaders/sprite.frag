#version 300 es
precision highp float;
uniform sampler2D sheet, relief, times, way, shine;
uniform vec2 size;
in vec2 uv;
flat in vec4 vTint, vWash, vAxes;
flat in float vLit;
out vec4 color;
void main() {
  vec4 c = texture(sheet, uv);
  c.rgb *= vTint.rgb;
  // Whatever stands in the world gets the light of the place it's at. Two
  // hundredths more than one: metal, the lamps slide over it.
  // Sheets are premultiplied. No light can survive in a transparent margin.
  if (vLit > 0. && c.a > 0.) {
    vec2 q = gl_FragCoord.xy / size, n = textureLod(relief, uv, 0.).rg * 2. - 1.;
    vec3 k = textureLod(times, q, 0.).rgb, lamp = textureLod(shine, q, 0.).rgb * 4.;
    vec4 from = textureLod(way, q, 0.) * 2. - 1.;
    k *= k * 4.;
    n = n.x * vAxes.xy + n.y * vAxes.zw;
    // More light from the left lights the left cheek. A lamp that's gone leaves it dark.
    k *= clamp(1. + 3. * dot(n, from.zw), .15, 2.2);
    float grey = dot(c.rgb, vec3(.3, .55, .15)), slope = length(n), strong = length(from.xy);
    vec3 was = c.rgb;
    c.rgb *= k;
    // An edge that faces a light catches it.
    float facing = max(0., dot(n, from.xy)) / max(.001, strong * slope);
    c.rgb += lamp * (.12 * c.a + .5 * grey) * smoothstep(.62, .96, slope) * facing * facing * strong * .42;
    if (vLit > 1.) {
      vec2 e = n - from.xy / max(.001, strong) * .5;
      c.rgb += lamp * c.a * (vLit - 1.) * exp(-dot(e, e) * 24.) * .2;
    }
    // Whatever gets brighter keeps its drawing instead of turning white.
    c.rgb -= max(c.rgb - was, 0.) * (was / max(c.a, .001));
    // Leave some of the painted contrast even at the peak of a flash.
    c.rgb = min(c.rgb, mix(was, vec3(c.a), .68));
  }
  // Two more in the last number means: only add light.
  float add = step(1.5, vWash.a), k = vWash.a - 2. * add;
  c.rgb = mix(c.rgb, vWash.rgb * c.a, k);
  c *= vTint.a;
  color = vec4(c.rgb, c.a * (1. - add));
}
