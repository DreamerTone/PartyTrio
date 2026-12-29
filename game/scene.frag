#version 300 es
precision highp float;
precision highp sampler2D;

uniform sampler2D daySea, dayPier, daySkyLight, dayPierLight;
uniform sampler2D nightSea, nightPier, nightSkyLight, nightPierLight;
uniform sampler2D stormSea, stormPier, stormSkyLight, stormPierLight;
uniform sampler2D waves, columns, weather, noiseMap;
uniform vec3 stripSize, scroll;
uniform vec2 strike;
uniform float storm, wind, rain, swell, flash, dip, sputter;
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
  float buzz = sin(time * 11. + (left ? 0. : 2.7)) + .32 * sin(time * 37.);
  float fault = sputter * smoothstep(.32, 1., buzz);
  return (1. + night * (hum - dropout)) * (1. - .88 * fault) * (1. - .84 * dip);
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
  if (storm > 0. && (p.x < 162. || p.x > 500.)) {
    // Broken reflections on the wet boards. Sample the glass in the
    // storm glow map, following the same circuits as the signs above.
    bool windowLight = p.x > 90. && p.x < 162.;
    vec2 sign = p.x < 90. ? leftSign : rightSign;
    float center = windowLight ? 130. : sign.x;
    ivec2 tube = windowLight ? ivec2(129, 202) :
                 (p.x < 90. ? ivec2(36, 212) : ivec2(525, 202));
    vec3 pigment = texelFetch(stormPierLight, tube, 0).rgb;
    float v = windowLight ? .48 * (1. - dip) : voltage(p.x < 90.);
    float x = p.x - center + (ripple - .5) * 13.;
    float lobes = exp(-sq(x / (windowLight ? 7. : 10.)));
    float grain = field(vec2(p.x * .33, p.y * 1.4 + .6 * time)).b;
    c += (1. - c) * pigment * lobes * v * storm * (.18 + .48 * grain);
  }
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
  vec3 c = mix(warm, cool, night);
  lamp = mix(gold, neon, night);
  if (storm > 0.) {
    c += storm * (texelFetch(stormSea, ivec2(p), 0).rgb - cool);
    lamp += storm * (texelFetch(stormSkyLight, ivec2(p), 0).rgb - neon);
    lamp *= 1. - .46 * dip;
  }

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
    if (storm > 0.) source += storm * (texelFetch(stormSkyLight, ivec2(beacon), 0).rgb
                                     - texelFetch(nightSkyLight, ivec2(beacon), 0).rgb);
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
  float offset = round(drift * (.88 + 2.7 * size + 1.24 * wind) * smoothstep(0., 12., depth));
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
  if (storm > 0.) {
    vec3 rough = texelFetch(stormSea, ivec2(q), 0).rgb;
    rough *= 1. + .29 * crest;
    rough += (1. - rough) * vec3(.45, .76, 1.) * flash * smoothstep(.06, .67, rough.g);
    c += storm * (rough - blue);
  }
  if (p.y < line || storm == 1.) return c;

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
  // Keep open water continuous across the feet of the posts. The wood
  // breaks into local reflections instead of shading the entire foreground.
  float edge = smoothstep(-.5, 5., z + 2. * drift + 2. * jitter);
  float reflectedWood = wood.a * (.16 + .36 * shadow) * edge * (1. - storm);
  c = mix(c, wood.rgb * .68, reflectedWood);
  // Occasional facets catch the high lights beyond the edge of the deck.
  float beam = field(vec2(p.x * .05 + time * .32, p.y * .98 + time * .3)).a;
  float ry = floor(boards.x + 2. + 29. * chop.r);
  vec3 shine = texelFetch(nightPier, ivec2(x, ry), 0).rgb;
  c += wetWood(shine, vec2(x, ry)) * (night - storm) * (.19 * smoothstep(.54, .96, beam)) * smoothstep(4., 35., z);

  float ly = floor(224. - z * 2.6 + 33. * crest + 14. * jitter);
  ivec2 lampPixel = ivec2(x, ly);
  vec3 reflected = mix(texelFetch(dayPierLight, lampPixel, 0).rgb,
                       texelFetch(nightPierLight, lampPixel, 0).rgb, night);
  bool left = x < wheel.x;
  vec2 toSign = abs(vec2(x, ly) - (left ? leftSign : rightSign));
  if (toSign.x < 27. && toSign.y <= (left ? 26. : 13.)) reflected *= voltage(left);
  c += (1. - c) * reflected * (1. - storm) * (.09 + .36 * beam) * smoothstep(1., 11., z);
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

// Each strip has its own integer origin per column. Wrap only the source
// coordinate, so motion, mist and illumination stay continuous at x=530.
vec3 roller(vec3 c, vec2 p, float top, float shift, float start, float height) {
  float y = p.y - top;
  if (y < 0. || y >= height) return c;
  float width = float(textureSize(waves, 0).x);
  float x = mod(p.x + shift + width, width);
  vec4 wave = texelFetch(waves, ivec2(x, start + y), 0);
  if (wave.a == 0.) return c;
  vec4 foam = field(vec2(.083 * p.x + 2.6 * time, .43 * p.y - .95 * time));
  float detail = smoothstep(.16, .93, wave.g);
  vec3 crest = wave.rgb * (1. + (foam.b - .5) * (.14 + .28 * detail));
  crest += (1. - crest) * vec3(.56, .84, 1.) * flash * (.11 + 1.38 * detail);
  float weight = smoothstep(0., .9, swell);
  // A trough in front can expose the tail of the middle strip.
  if (height == stripSize.y) weight *= 1. - smoothstep(height - 15., height - 1., y);
  return mix(c, crest, weight);
}

vec3 mist(vec3 c, vec2 p, float base) {
  float z = (p.y - base) / 12.;
  if (abs(z) > 2.4) return c;
  vec2 q = vec2(p.x * .014 + time * .81, z * .49);
  vec4 fog = field(q);
  float curl = field(q * 2.8 + vec2(time * .49, time * .23)).g;
  float veil = (1. - smoothstep(.05, 1.48, abs(z + (curl - .5) * 1.32)))
             * smoothstep(.25, .94, fog.r * .75 + curl * .25);
  return mix(c, vec3(.56, .79, .91), wind * veil * (.33 + .16 * flash));
}

vec3 cloudLight(vec3 c, vec2 p, float bolt, inout vec3 lamp) {
  vec2 d = (p - strike) / vec2(116., 55.);
  float core = exp(-dot(d, d));
  float folds = smoothstep(.045, .46, c.b);
  float scattered = core * (.29 + .86 * folds) + .36 * sq(core);
  vec3 ice = vec3(.56, .63, 1.);
  c += (1. - c) * ice * flash * (scattered + .14 * folds);
  // Only the channel itself feeds the bloom chain.
  lamp += flash * bolt * vec3(.68, .79, 1.);
  return mix(c, vec3(.91, .98, 1.), min(1., 1.82 * bolt * flash));
}

vec3 rimLight(vec3 c, ivec2 pos) {
  float open = 1. - texelFetch(stormPier, pos - ivec2(0, 2), 0).a;
  int side = pos.x < int(strike.x) ? 1 : -1;
  open = max(open, 1. - texelFetch(stormPier, pos + ivec2(side, -1), 0).a);
  float wet = smoothstep(.16, .77, c.b);
  float light = .62 * open + .34 * wet;
  return c + (1. - c) * vec3(.46, .76, 1.) * light * flash;
}

void main() {
  vec2 p = floor(gl_FragCoord.xy);
  ivec2 pos = ivec2(p);
  vec4 plank = texelFetch(dayPier, pos, 0);
  bool solid = plank.a > .5;
  vec3 lamp = vec3(0.);
  vec3 c;
  vec4 drops = vec4(0.);
  vec3 top = vec3(0.);
  if (wind > 0.) drops = texelFetch(weather, pos, 0);
  if (swell > 0. && p.y > 210.) {
    top = 200. + round(texelFetch(columns, ivec2(pos.x, 0), 0).rgb * 255.);
  }
  if (solid && p.y < line) {
    vec3 cool = texelFetch(nightPier, pos, 0).rgb;
    vec3 neon = texelFetch(nightPierLight, pos, 0).rgb;
    c = mix(plank.rgb, cool, night);
    lamp = mix(texelFetch(dayPierLight, pos, 0).rgb, neon, night);
    if (storm > 0.) {
      c += storm * (texelFetch(stormPier, pos, 0).rgb - cool);
      lamp += storm * (texelFetch(stormPierLight, pos, 0).rgb - neon);
      float bulb = smoothstep(.04, .77, lamp.r);
      c *= 1. - .56 * dip * bulb;
      lamp *= 1. - .82 * dip;
    }
    c = pier(p, c, lamp);
    if (flash > 0.) c = rimLight(c, pos);
  } else {
    if (p.y < horizon) {
      c = sky(p, lamp);
      if (flash > 0.) c = cloudLight(c, p, drops.a, lamp);
    } else {
      c = sea(p);
      if (swell > 0. && p.y > 210.) {
        if (p.y < boards.x) c = roller(c, p, top.x, scroll.x, 0., stripSize.x);
        else c = roller(c, p, top.y, scroll.y, stripSize.x, stripSize.y);
      }
      if (wind > 0.) {
        c = mist(c, p, 229.);
        c = mist(c, p, 348.);
      }
      if (solid && storm > 0.) c = mix(c, texelFetch(stormPier, pos, 0).rgb, storm);
    }
    if (rain > 0.) c = mix(c, vec3(.67, .83, .97), drops.r * rain);
  }
  if (abs(p.y - line) <= 4. && storm < 1.) c = mix(foam(c, p), c, storm);
  if (swell > 0. && p.y > 230.) {
    c = roller(c, p, top.z, scroll.z, stripSize.x + stripSize.y, stripSize.z);
  }
  if (night < 1. && p.y < boards.x) {
    float warm = smoothstep(horizon - 74., horizon + 14., p.y);
    c += (1. - c) * vec3(1., .77, .33) * dust(p) * warm * (1. - night);
  }
  if (rain > 0.) {
    vec3 tint = mix(vec3(.63, .82, .97), vec3(.89, .96, 1.), flash);
    c = mix(c, tint, drops.g * smoothstep(0., .43, rain));
    c = mix(c, vec3(.81, .97, 1.), drops.b * smoothstep(0., .49, rain));
  }
  paint = vec4(c, 1.);
  emission = vec4(lamp, 1.);
}
