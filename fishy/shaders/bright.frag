#version 300 es
precision highp float;
uniform sampler2D scene;
in vec2 at;
out vec4 color;
void main() {
  vec3 c = texture(scene, vec2(at.x, 1. - at.y)).rgb;
  float v = max(c.r, max(c.g, c.b));
  color = vec4(c * smoothstep(.72, 1., v), 1);
}
