#version 300 es
precision highp float;
// The painting behind the cats. A second small picture says what moves in it:
// red sways, green is the rhythm, blue is water and wet stone, alpha is light.
// A third one says how far away everything is: 1 is right in front of us.
uniform sampler2D plate, other, life, depth, times, way, shine;
uniform vec4 view;
uniform vec3 haze;
uniform vec2 cam;
uniform float time, rain, change, wind, breath, mist;
in vec2 at;
out vec4 color;
const vec2 size = vec2(1536., 1024.);
float hash(vec2 p) { p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float cloud(vec2 p) {
  vec2 i = floor(p), f = p - i;
  f *= f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + 1.), f.x), f.y);
}
void main() {
  vec2 p = view.xy + at * view.zw, from = p, uv = vec2(at.x, 1. - at.y);
  // The cats stay where they are. What's behind them slides one way when we
  // sway, what's in front of them the other way.
  float z = texture(depth, p / size).r;
  p -= cam * (z - .76);
  z = texture(depth, p / size).r;
  p = from - cam * (z - .76);
  // Beyond the edges of the painting it goes on as in a mirror, only darker.
  float out_ = max(0., max(-from.x, from.x - size.x));
  p.x = p.x < 0. ? -p.x : p.x > size.x ? 2. * size.x - p.x : p.x;
  p.y = clamp(p.y, .5, size.y - .5);
  vec4 l = texture(life, p / size);
  float beat = l.g * 25.13;
  vec2 d = vec2(l.r * (9. + 16. * wind) * sin(time * 1.25 + beat) + l.r * 9. * wind, l.r * 2. * sin(time * 2.1 + beat));
  float row = floor(p.y / 3.);
  // Water shimmers in rows. Above it, whatever is on the big fish's back goes up and down with him.
  if (breath > 0. && p.y < 492.) d.y += l.b * 4. * sin(time * .9);
  else d.x += l.b * 3.4 * (sin(row * .83 + time * 2.3) + .8 * sin(row * .31 - time * 1.6));
  vec2 q = (p + floor(d + .5)) / size;
  vec3 c = texture(plate, q).rgb;
  if (change > 0.) c = mix(c, texture(other, q).rgb, change);
  vec3 k = texture(times, uv).rgb, lamp = texture(shine, uv).rgb * 4.;
  k *= k * 4.;
  // Whatever stands out has an edge, and the edge that faces a light catches it.
  vec2 e = vec2(texture(depth, (p + vec2(3., 0.)) / size).r - texture(depth, (p - vec2(3., 0.)) / size).r, texture(depth, (p + vec2(0., 3.)) / size).r - texture(depth, (p - vec2(0., 3.)) / size).r) * -5.;
  e /= max(1., length(e));
  vec4 now = texture(way, uv) * 2. - 1.;
  float grey = dot(c, vec3(.3, .55, .15)), facing = max(0., dot(e, now.xy));
  k *= clamp(1. + 2.4 * dot(e, now.zw), .4, 2.);
  vec3 lit = c * k + lamp * (.04 + .4 * grey) * facing * facing * .5;
  c = mix(lit, c + (lit - c) * (1. - c), step(c, lit));
  // Mist hangs in the distance, and the lamps shine into it.
  float far = 1. - z;
  if (mist > 0. && far > .2) {
    vec2 m = from * vec2(.0036, .0085) + vec2(-time * .045, time * .006);
    float thick = .62 * cloud(m) + .38 * cloud(m * 2.3 + 7.);
    thick = smoothstep(.34, .86, thick) * mist * smoothstep(.2, .8, far);
    c = mix(c, haze * k + lamp * .07, thick);
  }
  // Rain falls in three depths. Whatever stands nearer than a drop hides it.
  if (rain > 0.) for (float i = 0.; i < 3.; i++) {
    float deep = .3 + .19 * i, open = smoothstep(deep + .04, deep - .04, z);
    if (open <= 0.) continue;
    float wide = 2. + i, column = floor((from.x + from.y * (.03 + .16 * wind)) / wide), h = hash(vec2(column, i * 7.3));
    float y = from.y / (110. + 100. * i) - time * (3. + .9 * i + h) + h * 19.;
    float drop = step(fract(y), .13 + .1 * h) * step(hash(vec2(column, floor(y) + i * 31.)), .10 * rain);
    c += drop * open * (vec3(.42, .5, .6) * k + lamp * .34) * (.26 + .15 * i);
  }
  c *= 1. - .55 * smoothstep(0., 210., out_);
  // Lamps and their mirror images say in alpha how much they glow.
  color = vec4(c, l.a);
}
