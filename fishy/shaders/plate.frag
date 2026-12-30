#version 300 es
precision highp float;
// The painting behind the cats. A second small picture says what moves in it:
// red sways, green is the rhythm, blue is water and wet stone, alpha is light.
uniform sampler2D plate, other, life;
uniform vec4 view;
uniform float time, rain, change, shade, wind, breath;
in vec2 at;
out vec4 color;
const vec2 size = vec2(1536., 1024.);
float hash(vec2 p) { p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
void main() {
  vec2 p = view.xy + at * view.zw;
  // Beyond the edges of the painting it goes on as in a mirror, only darker.
  float out_ = max(0., max(-p.x, p.x - size.x));
  p.x = p.x < 0. ? -p.x : p.x > size.x ? 2. * size.x - p.x : p.x;
  vec4 l = texture(life, p / size);
  float beat = l.g * 25.13;
  vec2 d = vec2(l.r * (9. + 8. * wind) * sin(time * 1.25 + beat), l.r * 2. * sin(time * 2.1 + beat));
  float row = floor(p.y / 3.);
  // Water shimmers in rows. Above it, whatever is on the big fish's back goes up and down with him.
  if (breath > 0. && p.y < 492.) d.y += l.b * 4. * sin(time * .9);
  else d.x += l.b * 3.4 * (sin(row * .83 + time * 2.3) + .8 * sin(row * .31 - time * 1.6));
  vec2 q = (p + floor(d + .5)) / size;
  vec3 c = texture(plate, q).rgb;
  if (change > 0.) c = mix(c, texture(other, q).rgb, change);
  float lamp = .55 * sin(time * 2.3 + beat) + .3 * sin(time * 5.9 + beat * 2.) + .25 * sin(time * 11.3 + beat * 3.);
  c *= 1. + l.a * .13 * lamp;
  if (rain > 0.) for (float i = 0.; i < 3.; i++) {
    float wide = 3. + i, column = floor(p.x / wide), h = hash(vec2(column, i * 7.3));
    float y = p.y / (150. + 90. * i) - time * (2.6 + 1.1 * i + h) + h * 19.;
    float drop = step(fract(y), .13 + .1 * h) * step(hash(vec2(column, floor(y) + i * 31.)), .10 * rain);
    c += drop * vec3(.42, .5, .6) * (.30 + .16 * i);
  }
  c *= (1. - shade) * (1. - .55 * smoothstep(0., 210., out_));
  // Lamps and their mirror images say in alpha how much they glow.
  color = vec4(c, l.a);
}
