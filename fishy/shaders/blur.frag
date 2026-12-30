#version 300 es
precision highp float;
uniform sampler2D scene;
uniform vec2 way;
in vec2 at;
out vec4 color;
void main() {
  vec2 p = vec2(at.x, 1. - at.y);
  vec3 c = texture(scene, p).rgb * .227;
  c += (texture(scene, p + way * 1.385).rgb + texture(scene, p - way * 1.385).rgb) * .316;
  c += (texture(scene, p + way * 3.231).rgb + texture(scene, p - way * 3.231).rgb) * .0703;
  color = vec4(c, 1);
}
