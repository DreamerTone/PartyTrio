#version 300 es
precision highp float;
uniform sampler2D scene;
in vec2 at;
out vec4 color;
void main() {
  vec4 c = texture(scene, vec2(at.x, 1. - at.y));
  color = vec4(c.rgb * c.a, 1);
}
