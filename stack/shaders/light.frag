#version 300 es
precision highp float;
precision highp sampler2D;
// Every painted pixel gets its light here: sun or moon, all the lamps and the
// air between us and the mountains. Where nothing was painted there is sky.
uniform sampler2D paint, facts, noiseMap;
uniform vec2 corner; // where the world begins on the canvas
uniform float time, stars, power, storm, flash;
uniform vec3 sky[4], haze, ambient, sunlight, cloudLit, cloudShade;
uniform vec4 sun, moon; // x, y, radius, strength
uniform highp uvec2 lit[32], tile;
uniform vec4 lamps[24];      // x, y, radius, strength
uniform vec4 lampColors[24]; // rgb, 1 for fire
layout(location=0) out vec4 result;
layout(location=1) out vec4 glow;

const int dots[16] = int[16](0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5);
float grain() {
  ivec2 p = ivec2(gl_FragCoord.xy) & 3;
  return (float(dots[p.x + 4 * p.y]) + .5) / 16.;
}
float steps(float v, float n) { return floor(v * n + grain()) / n; }
float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * .1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

// Five bands of light, like shading done by hand. Flat ground gets a fine grain
// instead, otherwise the edges of the bands would show on it.
float soften = .5;
float facing(vec3 normal, vec3 d) {
  float cosine = dot(normal, d) * inversesqrt(max(dot(d, d), 1.));
  return .25 * floor(4. * clamp(cosine, 0., 1.) + soften);
}

vec3 starlight(vec2 p) {
  vec3 c = vec3(0.);
  float up = 1. - smoothstep(120., 270., p.y);
  float s = hash(p);
  float band = texture(noiseMap, p / vec2(340., 190.)).r;
  float stripe = (p.y - 150. + .42 * p.x - 60. * (band - .5)) / 34.;
  float milky = exp(-stripe * stripe);
  if (s > .9972 - .006 * milky * band) c += vec3(.75, .85, 1.) * (.25 + .75 * hash(p + 9.)) * (.7 + .3 * sin(time * (1. + 4. * s) + s * 900.));
  // A few big ones, a whole cross of pixels.
  vec2 cell = floor(p / 46.), o = p - cell * 46. - floor(6. + 34. * vec2(hash(cell + 3.), hash(cell + 7.)));
  float m = abs(o.x) + abs(o.y);
  if (m < 2.5 && min(abs(o.x), abs(o.y)) < .5 && hash(cell) > .45) {
    float blink = .6 + .4 * sin(time * 1.7 + 6. * hash(cell));
    c += vec3(.9, .95, 1.) * (m < .5 ? 1. : m < 1.5 ? .55 * blink : .2 * blink);
  }
  c += steps(milky * band * .5, 5.) * vec3(.16, .17, .34);
  return c * up * stars;
}

void heaven(vec2 p) {
  float s = clamp(p.y / 306., 0., .999) * 3.;
  int i = int(s);
  vec3 c = mix(sky[i], sky[i + 1], steps(fract(s), 7.));
  glow = vec4(0., 0., 0., 1.);
  if (stars > 0.) {
    vec3 far = starlight(p);
    c += far * (1. - c);
    glow.rgb += .35 * far;
  }
  if (sun.w > 0.) {
    vec2 d = p - floor(sun.xy) - .5;
    float r = length(d), halo = exp(-length(d * vec2(.8, 1.15)) / 62.);
    c += (1. - c) * steps(halo, 9.) * .72 * sun.w * sunlight / max(sunlight.r, .001);
    if (r < sun.z) {
      c = mix(vec3(1., .86, .52), vec3(1., .97, .86), step(r, sun.z - 2.5));
      glow.rgb = vec3(1., .62, .26) * sun.w;
    }
  }
  if (moon.w > 0.) c += (1. - c) * steps(exp(-length(p - floor(moon.xy) - .5) / 44.), 8.) * .38 * moon.w * vec3(.55, .68, 1.);
  c = mix(c, vec3(.75, .85, 1.), flash * .55);
  result = vec4(c, 1.);
}

void main() {
  ivec2 at = ivec2(gl_FragCoord.xy);
  vec4 base = texelFetch(paint, at, 0), fact = texelFetch(facts, at, 0);
  vec2 p = gl_FragCoord.xy - corner;
  if (base.a < .5) {
    heaven(p);
    return;
  }
  float far = fact.a;
  int what = int(fact.b * 255. + .5);
  glow = vec4(0., 0., 0., 1.);
  if (far > .97) { // signs and pictures: always readable
    result = vec4(base.rgb, 1.);
    if (what == 64) glow.rgb = base.rgb * vec3(1., .82, .55) * .42 * power;
    return;
  }
  if (far > .955) { // the moon
    vec3 c = mix(sky[1], base.rgb, moon.w);
    result = vec4(c, 1.);
    glow.rgb = vec3(.42, .5, .72) * moon.w;
    return;
  }
  if (far > .9) { // clouds have their own two colours
    float lum = smoothstep(.74, .97, dot(base.rgb, vec3(.3, .5, .2)));
    vec3 c = mix(cloudShade, cloudLit, lum);
    c = mix(c, vec3(.86, .92, 1.), flash * .6 * lum);
    result = vec4(c, 1.);
    return;
  }
  float edge = what == 255 ? 1. : 0.;
  vec3 n = vec3(fact.xy * 2. - 1., 0.);
  if (dot(n, n) < .001) {
    n = vec3(0.);
    soften = grain();
  }
  n.z = sqrt(max(0., 1. - dot(n, n)));
  float near = 1. - smoothstep(.02, .2, far);
  vec3 source = sun.w > 0. ? vec3(sun.xy - p, 60.) : vec3(moon.xy - p, 60.);
  vec3 light = sunlight * (n.z > .999 ? .55 : facing(n, source));
  vec3 warm = vec3(0.);
  highp uvec2 cell = uvec2(at) / tile;
  highp uint mask = near > 0. ? lit[cell.x].x & lit[cell.y].y : 0u;
  for (int i = 0; mask != 0u; ++i, mask >>= 1) {
    if ((mask & 1u) == 0u) continue;
    vec4 lamp = lamps[i];
    vec2 d = lamp.xy - p;
    float r2 = dot(d, d) / (lamp.z * lamp.z);
    if (r2 >= 1.) continue;
    float strength = lamp.w * (1. - r2) * (1. - r2);
    warm += lampColors[i].rgb * facing(n, vec3(d, .36 * lamp.z)) * strength;
  }
  warm *= near;
  if (flash > 0.) light += flash * vec3(.5, .7, 1.) * (.4 + facing(n, vec3(-40., -200., 60.)));
  vec3 c = base.rgb * (ambient * (1. + .07 * facing(n, vec3(0., -1., 0.))) + light + 1.15 * warm);
  c += .10 * warm * smoothstep(.1, .55, base.rgb);
  // Ink facing a lamp catches it along the outline.
  vec3 all = .55 * light * power + warm;
  float peak = max(all.r, max(all.g, all.b));
  c = mix(c, all / max(peak, .001) * vec3(1., .96, .9), edge * min(.88, max(0., peak - .06) * 1.05));
  if (what == 64) { // paper lanterns
    c = mix(c, base.rgb * 1.35 + .16, power);
    glow.rgb = base.rgb * base.rgb * power * .95;
  } else if (what == 128) { // lamp glass
    c = mix(c, vec3(1., .86, .48), power);
    glow.rgb = vec3(1., .62, .2) * power;
  } else if (what == 192) { // fire
    c = base.rgb * 1.12;
    glow.rgb = base.rgb * base.rgb * vec3(1., .72, .5) * (.5 + .5 * power);
  }
  // Air: the farther away, the more of it.
  float air = far * 1.1;
  c = mix(c, haze, clamp(air, 0., 1.));
  result = vec4(min(c, 1.), 1.);
}
