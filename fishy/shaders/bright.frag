#version 300 es
precision highp float;
uniform sampler2D scene;
in vec2 at;
out vec4 color;
void main() { color = vec4(texture(scene, vec2(at.x, 1. - at.y)).rgb, 1); }
