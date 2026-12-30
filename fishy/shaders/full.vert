#version 300 es
layout(location=0) in vec2 corner;
out vec2 at;
void main() {
  at = corner;
  gl_Position = vec4(corner.x * 2. - 1., 1. - corner.y * 2., 0, 1);
}
