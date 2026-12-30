#version 300 es
precision highp float;
uniform sampler2D scene, near, far;
uniform vec2 size;
uniform vec4 focus;
uniform vec4 flash;
uniform float bloom;
in vec2 at;
out vec4 color;
void main() {
  vec2 p = vec2(at.x, 1. - at.y);
  vec3 c = texture(scene, p).rgb;
  vec2 away = (at - focus.xy) * vec2(size.x / size.y, 1.);
  c *= 1. - focus.w * smoothstep(focus.z, focus.z * 2.4, length(away));
  vec3 glow = (texture(near, p).rgb * .25 + texture(far, p).rgb * .55) * bloom;
  c += min(glow, (1. - c) * .65);
  vec2 v = at - .5;
  c *= 1. - .5 * smoothstep(.25, .95, dot(v, v) * 1.9);
  c = mix(c, flash.rgb, flash.a);
  color = vec4(c, 1);
}
