#version 300 es
precision highp float;
uniform sampler2D scene, near, far, pane;
uniform vec2 art, size;
uniform vec4 lens, focus, flash;
uniform float bloom;
in vec2 at;
out vec4 color;
// Big pixels with clean edges at any size: only the last sliver is blended.
vec4 crisp(sampler2D from, vec2 p, vec2 zoom) {
  vec2 q = p * art, i = floor(q), f = q - i - .5, r = .5 - .5 / zoom;
  return textureLod(from, (i + (f - clamp(f, -r, r)) * zoom + .5) / art, 0.);
}
void main() {
  vec2 zoom = size / art, p = lens.xy + at * lens.zw, q = vec2(p.x, 1. - p.y);
  vec3 c = crisp(scene, q, max(vec2(1.), zoom / lens.zw)).rgb;
  vec2 away = (at - focus.xy) * vec2(size.x / size.y, 1.);
  c *= 1. - focus.w * smoothstep(focus.z, focus.z * 2.4, length(away));
  vec3 glow = (texture(near, q).rgb * .25 + texture(far, q).rgb * .55) * bloom;
  // What's bright already keeps its colour, the glow lies around it.
  c += glow * (1. - max(c.r, max(c.g, c.b)));
  vec2 v = at - .5;
  c *= 1. - .24 * smoothstep(.3, .95, dot(v, v) * 1.9) * (1. - smoothstep(.12, .5, texture(near, q).r));
  c = mix(c, flash.rgb, flash.a);
  vec4 sign = crisp(pane, vec2(at.x, 1. - at.y), max(vec2(1.), zoom));
  color = vec4(c * (1. - sign.a) + sign.rgb, 1);
}
