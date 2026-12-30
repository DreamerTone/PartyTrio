#version 300 es
precision highp float;
uniform vec4 view;
layout(location=0) in vec2 corner;
layout(location=1) in vec4 turn;
layout(location=2) in vec4 place;
layout(location=3) in vec4 source;
layout(location=4) in vec4 tint;
layout(location=5) in vec4 wash;
out vec2 uv;
flat out vec4 vTint, vWash, vAxes;
flat out float vLit;
void main() {
  vec2 p = mat2(turn.xy, turn.zw) * corner + place.xy;
  uv = source.xy + corner * source.zw;
  vTint = vec4(tint.rgb, place.z);
  vWash = vec4(wash.rgb, wash.a + 2. * place.w);
  vLit = tint.a;
  vAxes = vec4(turn.xy / max(.001, length(turn.xy)), turn.zw / max(.001, length(turn.zw)));
  vec2 q = (p - view.xy) / view.zw * 2. - 1.;
  gl_Position = vec4(q.x, -q.y, 0, 1);
}
