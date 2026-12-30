#version 300 es
precision highp float;
uniform sampler2D sheet;
in vec2 uv;
flat in vec4 vTint, vWash;
out vec4 color;
void main() {
  vec4 c = texture(sheet, uv);
  c.rgb *= vTint.rgb;
  // Two more in the last number means: only add light.
  float add = step(1.5, vWash.a), k = vWash.a - 2. * add;
  c.rgb = mix(c.rgb, vWash.rgb * c.a, k);
  c *= vTint.a;
  color = vec4(c.rgb, c.a * (1. - add));
}
