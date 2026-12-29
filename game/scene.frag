#version 300 es
precision highp float;
precision highp sampler2D;

uniform sampler2D daySea, dayPier, daySkyLight, dayPierLight;
uniform sampler2D nightSea, nightPier, nightSkyLight, nightPierLight;
uniform sampler2D noiseMap;
uniform vec3 sun, wheel;
uniform vec2 moon, beacon, boards, posts[6], bulbs[15], leftSign, rightSign;
uniform float time, night, horizon, line;

layout(location=0) out vec4 paint;
layout(location=1) out vec4 emission;

vec4 field(vec2 p) { return texture(noiseMap, p / 128.); }
float sq(float v) { return v * v; }
float pulse(float t, float at, float width) {
  return 1. - smoothstep(width * .48, width, abs(t - at));
}

// Separate circuits. A short sputter and a slower relight, well apart.
float voltage(bool left) {
  float t = left ? mod(time + 2., 13.7) : mod(time + 5., 17.3);
  float hum = .023 * sin(48. * time) + .017 * sin(73. * time + (left ? 1. : 3.));
  float dropout = .65 * pulse(t, .20, .078) + .96 * pulse(t, .5, .16);
  return 1. + night * (hum - dropout);
}

vec3 wetWood(vec3 c, vec2 p) {
  float pink = smoothstep(.08, .48, min(c.r, c.b) - c.g);
  float blue = smoothstep(.08, .45, min(c.g, c.b) - c.r);
  float ripple = field(vec2(p.x * .108 - time * .94, p.y * .73 + time * .28)).r;
  float light = pink + blue;
  // A specular core may contain almost no pigment.
  float core = smoothstep(.65, .97, min(c.r, min(c.g, c.b)));
  // The center streaks come from the shore. Follow the nearby signs only.
  float local = max(pink, core) * (1. - smoothstep(55., 110., abs(p.x - leftSign.x)))
              + max(blue, core) * (1. - smoothstep(60., 105., abs(p.x - rightSign.x)));
  float flicker = (voltage(p.x < wheel.x) - 1.) * local;
  float shine = (ripple - .5) * (.07 + .32 * light);
  return c * (1. + .59 * flicker + night * shine);
}

vec3 pier(vec2 p, vec3 c, inout vec3 lamp) {
  if (p.y >= boards.x && p.y < boards.y) return wetWood(c, p);
  if (p.y >= boards.y) return c;

  bool left = p.x < wheel.x;
  vec2 signDist = abs(p - (left ? leftSign : rightSign));
  vec2 extent = left ? vec2(20., 26.) : vec2(26., 13.);
  if (all(lessThanEqual(signDist, extent + 3.))) {
    float v = voltage(left);
    float tube = smoothstep(.02, .2, max(lamp.r, lamp.b));
    float spill = 1. - smoothstep(.45, 1.1, length(signDist / extent));
    // The timber still catches light from the other stalls during a blink.
    c *= 1. + (v - 1.) * max(tube * .64, spill * .25);
    lamp *= v;
  } else if (lamp.r > 0.) {
    for (int i = 0; i < 15; i++) {
      vec2 d = p - bulbs[i];
      if (dot(d,d) < 49.) {
        float phase = float(i) * 8.71;
        float flicker = .043 * sin(time * 5.6 + phase) + .028 * sin(time * 14.1 + phase * 2.7);
        lamp *= .92 + flicker * 2.;
        c *= .99 + flicker * .48;
        break;
      }
    }
  }
  return c;
}

vec3 sky(vec2 p, inout vec3 lamp) {
  vec3 warm = texelFetch(daySea, ivec2(p), 0).rgb;
  vec3 cool = texelFetch(nightSea, ivec2(p), 0).rgb;
  vec3 gold = texelFetch(daySkyLight, ivec2(p), 0).rgb;
  vec3 neon = texelFetch(nightSkyLight, ivec2(p), 0).rgb;
  // Match the large solar disc's intensity to the much sparser pin lights.
  if (distance(p, sun.xy) < sun.z + 2.) gold *= .117;
  if (p.y < wheel.y - wheel.z && distance(p, moon) > 16. && neon.b > 0.) {
    float seed = field(floor(p * .25) + .5).g;
    float wave = .5 + .5 * sin(time * (1.4 + seed * 2.1) + 57. * seed);
    float twinkle = .44 + .56 * wave;
    cool *= twinkle;
    neon *= twinkle;
  }
  lamp = mix(gold, neon, night);
  vec3 c = mix(warm, cool, night);

  vec2 rim = p + .5 - wheel.xy;
  float r = length(rim);
  if (r > wheel.z - 7. && r < wheel.z + 2. && max(lamp.r, lamp.b) > 0.) {
    float chase = .5 + .5 * cos(3. * atan(rim.y, rim.x) - time * 3.6);
    chase = sq(chase);
    c *= .72 + .59 * chase;
    lamp *= .38 + 1.1 * chase;
  }

  // The light fans out from the lantern, narrowing as it turns away.
  if (abs(p.y - beacon.y) < 50. && abs(p.x - beacon.x) < 175.) {
    float a = time * .63;
    float reach = cos(a);
    vec2 d = p + .5 - beacon;
    float along = -d.x * sign(reach);
    float farEnd = 170. * abs(reach);
    float width = 1.3 + max(along, 0.) * .072;
    float axis = d.y + along * (.085 + .15 * sin(a));
    float cone = 1. - smoothstep(.18, 1., abs(axis) / width);
    float air = smoothstep(0., 4., along) * (1. - smoothstep(.1, 1., along / max(1., farEnd)));
    vec3 source = mix(texelFetch(daySkyLight, ivec2(beacon), 0).rgb,
                      texelFetch(nightSkyLight, ivec2(beacon), 0).rgb, night);
    c += (1. - c) * source * (mix(.13, .34, night) * abs(reach) * air * cone);
  }
  return c;
}

// Short glints on the painted sun path. Their centers lie on the art grid.
float glint(vec2 p) {
  vec2 tile = vec2(13., 8.);
  vec4 random = field(floor(p / tile) + .5);
  vec2 center = floor(random.xy * (tile - 4.)) + 2.;
  vec2 d = abs(mod(p, tile) - center);
  float shape = float(d.x + d.y == 0.) + .53 * float(d.y == 0. && d.x == 1.)
              + .35 * float(d.x == 0. && d.y == 1.);
  float t = fract(time * (.28 + .22 * random.w) + random.z);
  return shape * pulse(t, .5, .096);
}

vec3 sea(vec2 p) {
  float depth = p.y - horizon;
  float size = smoothstep(0., 240., depth);
  vec4 swell = field(vec2(p.x * .023 - .46 * time, depth * .29 + time * .33));
  vec4 chop = field(vec2(p.x * .064 + time * .74, depth * .83 - .52 * time));
  float wave = sin(p.x * .054 + depth * 1.17 - time * 1.4 + 3. * swell.r);
  float drift = (wave * .52 + swell.g - .5 + (chop.b - .5) * .83);
  float offset = round(drift * (.88 + 2.7 * size) * smoothstep(0., 12., depth));
  vec2 q = vec2(clamp(p.x + offset, 0., float(textureSize(daySea, 0).x - 1)), p.y);
  vec3 gold = texelFetch(daySea, ivec2(q), 0).rgb;
  vec3 blue = texelFetch(nightSea, ivec2(q), 0).rgb;
  float crest = chop.g + swell.a - 1.;
  float glitter = smoothstep(.14, .68, max(blue.r, blue.g));
  blue *= 1. + crest * (.22 + .58 * glitter);
  gold *= 1. + crest * .24;
  float path = 1. - smoothstep(.28, 1.4, abs(p.x - sun.x) / sun.z);
  if (path > 0. && night < 1.) {
    float sheen = glint(p) * path * smoothstep(.3, .89, gold.g);
    gold += vec3(.26, .48, .84) * sheen;
  }
  vec3 c = mix(gold, blue, night);
  if (p.y < line) return c;

  // Mirror the posts and braces. Near their feet the ripples are tight;
  // deeper rows break up into longer shards of the deck and lamplight.
  float z = p.y - line;
  float jitter = field(vec2(p.x * .38 - time * .84, p.y + time * .5)).b - .5;
  float dx = (jitter * 5. + drift * 3. + (chop.r - .5) * 6.) * (1. + z * .057);
  float x = clamp(round(p.x + dx), 0., float(textureSize(daySea, 0).x - 1));
  float y = line - 1. - floor(max(0., z * 2. + (jitter + crest) * (3. + z * .5)));
  ivec2 mirror = ivec2(x, y);
  vec4 wood = mix(texelFetch(dayPier, mirror, 0), texelFetch(nightPier, mirror, 0), night);
  float shadow = 1. - smoothstep(0., 42., z);
  c *= mix(.79, .54, shadow);
  c = mix(c, wood.rgb * .57, wood.a * (.26 + .54 * shadow));
  // Occasional facets catch the high lights beyond the edge of the deck.
  float beam = field(vec2(p.x * .05 + time * .32, p.y * .98 + time * .3)).a;
  float ry = floor(boards.x + 2. + 29. * chop.r);
  vec3 shine = texelFetch(nightPier, ivec2(x, ry), 0).rgb;
  c += wetWood(shine, vec2(x, ry)) * night * (.19 * smoothstep(.54, .96, beam)) * smoothstep(4., 35., z);

  float ly = floor(224. - z * 2.6 + 33. * crest + 14. * jitter);
  ivec2 lampPixel = ivec2(x, ly);
  vec3 reflected = mix(texelFetch(dayPierLight, lampPixel, 0).rgb,
                       texelFetch(nightPierLight, lampPixel, 0).rgb, night);
  bool left = x < wheel.x;
  vec2 toSign = abs(vec2(x, ly) - (left ? leftSign : rightSign));
  if (toSign.x < 27. && toSign.y <= (left ? 26. : 13.)) reflected *= voltage(left);
  c += (1. - c) * reflected * (.09 + .36 * beam) * smoothstep(1., 11., z);
  return c;
}

vec3 foam(vec3 c, vec2 p) {
  for (int i = 0; i < 6; i++) {
    vec2 post = posts[i];
    float outside = max(post.x - p.x, p.x - post.y);
    if (outside > 10.) continue;
    float phase = p.x * .37 + time * 2.;
    float wash = sin(phase) * .63 + sin(time * 1.7 - p.x * .16) * .6;
    vec4 bubbles = field(vec2(p.x * .54 + .42 * time, p.y * .91 + time * .35));
    float gap = abs(p.y - line + .6 + wash + (bubbles.g - .5) * 2.);
    float edge = smoothstep(-2., 9., outside);
    float froth = (1. - smoothstep(.42, 1.15, gap)) * smoothstep(.12 + edge * .18, .54, bubbles.r);
    float fleck = smoothstep(.70, .86, bubbles.b) * (1. - smoothstep(1., 3.4, gap));
    vec3 tint = mix(vec3(1., .86, .69), vec3(.78, .84, 1.), night);
    return mix(c, tint, max(froth, fleck) * (1. - edge) * .99);
  }
  return c;
}

float dust(vec2 p) {
  vec2 tile = vec2(32., 25.);
  vec4 seed = field(floor(p / tile) + .5);
  float age = fract(time * (.09 + .1 * seed.g) + seed.r);
  vec2 mote = vec2(3. + age * 22. + seed.b * 4.,
                   7. + seed.a * 14. - age * 6. + 2. * sin(time * .87 + seed.b * 20.));
  float speck = float(all(equal(mod(p, tile), floor(mote))));
  return speck * sq(sin(age * 3.141593)) * (.44 + .32 * sin(time * 2. + seed.a * 20.));
}

void main() {
  vec2 p = floor(gl_FragCoord.xy);
  vec3 lamp = vec3(0.);
  vec4 plank = texelFetch(dayPier, ivec2(p), 0);
  vec3 c;
  if (plank.a > .5 && p.y < line) {
    lamp = mix(texelFetch(dayPierLight, ivec2(p), 0).rgb,
               texelFetch(nightPierLight, ivec2(p), 0).rgb, night);
    c = mix(plank.rgb, texelFetch(nightPier, ivec2(p), 0).rgb, night);
    c = pier(p, c, lamp);
  } else if (p.y < horizon) {
    c = sky(p, lamp);
  } else {
    c = sea(p);
  }
  if (abs(p.y - line) <= 4.) c = foam(c, p);
  if (night < 1. && p.y < boards.x) {
    float warm = smoothstep(horizon - 74., horizon + 14., p.y);
    c += (1. - c) * vec3(1., .77, .33) * dust(p) * warm * (1. - night);
  }
  paint = vec4(c, 1.);
  emission = vec4(lamp, 1.);
}
