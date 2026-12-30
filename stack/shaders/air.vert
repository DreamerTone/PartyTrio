#version 300 es
// Dust, smoke, sparks, rain: thin things on top of the finished light.
layout(location=0) in vec4 spot;
layout(location=1) in vec4 tint;
layout(location=2) in vec4 form; // kind, seed, glow, share of its life
uniform vec2 size;
flat out vec4 vSpot, vTint, vForm;
void main() {
  vec2 corner = vec2(gl_VertexID & 1, gl_VertexID >> 1);
  vSpot = spot;
  vTint = tint;
  vForm = form;
  gl_Position = vec4((spot.xy + corner * spot.zw) / size * 2. - 1., 0., 1.);
}
