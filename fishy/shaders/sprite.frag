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
  if (vLit > 0.) {
    vec2 q = gl_FragCoord.xy / size, n = texture(relief, uv).rg * 2. - 1.;
    vec3 k = texture(times, q).rgb, lamp = texture(shine, q).rgb * 4.;
    vec4 from = texture(way, q) * 2. - 1.;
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
    c.rgb = mix(c.rgb, was + (c.rgb - was) * (1. - was / max(c.a, .001)), step(was, c.rgb));
    c.rgb = min(c.rgb, c.a);
  }
  // Two more in the last number means: only add light.
  float add = step(1.5, vWash.a), k = vWash.a - 2. * add;
  c.rgb = mix(c.rgb, vWash.rgb * c.a, k);
  c *= vTint.a;
  color = vec4(c.rgb, c.a * (1. - add));
}
