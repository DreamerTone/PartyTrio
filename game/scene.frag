#version 300 es
precision highp float;
precision highp sampler2D;

#include "lighting.glsl"
uniform highp sampler2DArray artwork;
uniform sampler2D waves, columns, weather, noiseMap, actors, actorGlow;
uniform vec3 stripSize, scroll, wheel;
uniform float wind, rain, swell, horizon, line, feet;
uniform vec2 moon, beacon, boards, posts[6], ledge[3];
uniform int gullCount, margin;
bool wing;
uniform vec3 shadow[3]; // x, y, height above the surface
uniform bool cloth;
uniform bool reducedWater, sparseDust;
uniform float swing[18];
uniform vec2 title;
uniform vec2 boat;
uniform vec3 flock[3];

layout(location=0) out vec4 paint;
layout(location=1) out vec4 emission;

vec4 field(vec2 p) { return texture(noiseMap, p / 128.); }
float sq(float v) { return v * v; }

const int daySea = 0, dayPier = 1, daySkyLight = 2, dayPierLight = 3;
const int nightSea = 4, nightPier = 5, nightSkyLight = 6, nightPierLight = 7;
const int stormSea = 8, stormPier = 9, stormSkyLight = 10, stormPierLight = 11;
vec4 painted(int layer, ivec2 pos) {
  return texelFetch(artwork, ivec3(pos, layer), 0);
}

vec3 stormWood(ivec2 pos) {
  vec3 wood = painted(stormPier, pos).rgb;
  // Three cyan highlights remain in the storm PNG between the stalls.
  // Borrow unlit grain from the same plank only on those bright pixels,
  // before projecting lights. The floor edges and dark seams stay intact.
  if (float(pos.y) <= boards.x + 1. || float(pos.y) >= boards.y) return wood;
  int x = pos.x;
  bool highlight = (x >= 170 && x < 204) || (x >= 283 && x < 306)
                || (x >= 383 && x < 407);
  if (highlight && wood.b - wood.r > .26) {
    int offset = x < 204 ? 45 : -47;
    return painted(stormPier, pos + ivec2(offset, 0)).rgb;
  }
  return wood;
}

vec3 wetWood(vec3 c, vec2 p) {
  if (night == 0.) return c;

  // The wood grain is fixed. Only the water caught in it moves.
  vec4 grain = field(vec2(p.x * .135, p.y * 2. + .5));
  vec4 ripple = field(vec2(p.x * .095 - time * .71, p.y * 1.4 + time * .38));
  float plank = smoothstep(.065, .32, dot(c, vec3(.25, .5, .25)));
  float facet = .42 * grain.r + .40 * ripple.g + .18 * grain.b;
  float dashes = smoothstep(.33, .70, facet);
  float puddle = storm * smoothstep(.27, .77, ripple.r);
  float wet = (.15 + .85 * plank) * (.24 + 1.15 * dashes + .44 * puddle);
  float depth = (p.y - boards.x) / (boards.y - boards.x);
  float deck = smoothstep(.12, .27, depth) * (1. - .34 * smoothstep(.87, 1., depth));
  float jitter = round((grain.a - .5) * 6. + (ripple.b - .5) * (5. + 4. * storm));

  vec3 reflection = vec3(0.), strings = vec3(0.), gold = vec3(0.);
  for (int i = 0; i <= fry; i++) {
    vec4 source = lights[i];
    bool bulb = lightColors[i].a > .5;
    float radius = i == fry ? 39. : source.z * (bulb ? .30 : .50) * (1. + .14 * storm);
    float dx = p.x + .5 - source.x;
    if (abs(dx) >= radius || p.y < source.y || source.w <= 0.) continue;
    float power = source.w * (1. - .82 * dip);
    if (i == fries || i == fish) power *= voltage(i == fries);
    if (bulb) {
      float height = max(0., boards.x - source.y);
      power *= (.92 + 2. * bulbFlicker(i)) * (.13 + .32 * (1. - smoothstep(70., 200., height)));
    }

    // Broad color with a narrow specular core. Break the core into short
    // horizontal facets without letting the footprint wander off the light.
    float edge = 1. - smoothstep(.55, 1., abs(dx) / radius);
    float x = (dx + jitter * (bulb ? .6 : 1.)) / radius;
    float pool = exp(-3.2 * sq(x));
    float core = exp(-sq(x * (4.3 + 3.2 * grain.g)));
    vec3 hue = lightColors[i].rgb;
    if (i == fry) {
      if (wing) continue;
      // The low, moving light also catches water in the darker grain.
      float reach = 1. - smoothstep(70., 245., feet - source.y);
      gold = hue * (1.06 * pool + .26 * core) + vec3(.40, .32, .16) * core * dashes;
      gold *= source.w * edge * reach * (.73 + .27 * plank) * (.69 + .45 * dashes + .13 * puddle);
      continue;
    }
    vec3 streak = hue * hue * (.93 * pool + .93 * core);
    streak += core * smoothstep(.55, .80, facet) * .89;
    if (bulb) strings += power * edge * streak;
    else reflection += power * edge * streak;
  }

  // A line of bulbs crosses the fries sign. Keep its hot pink visible
  // through the overlap, letting the gold show through as the sign dips.
  float peak = max(reflection.r, max(reflection.g, reflection.b));
  reflection += strings * (1. - .87 * smoothstep(.12, 1., peak));
  c += (1. - c) * reflection * wet * deck * (night + .31 * storm);
  c += (1. - c) * min(vec3(1.), gold * night * (.7 + .3 * deck));
  // The lightning is the only broad source above the open deck.
  c += (1. - c) * vec3(.48, .68, 1.) * flash * (.16 + .43 * wet);
  // Short, inverted fragments of the lit sprite break at the same grain
  // and plank seams as the reflected signs. Jumping lifts it out of view.
  if (!wing && p.y >= feet) {
    float z = p.y - feet;
    vec2 q = vec2(p.x + jitter, feet - 1. - floor(z * 4.5));
    vec4 mirror = texelFetch(actors, ivec2(q), 0);
    float amount = night * mirror.a * wet * (.53 - .019 * z);
    c = mix(c, mirror.rgb * vec3(.78, .84, .98), amount);
  }
  return c;
}

vec3 pier(vec2 p, vec3 c, inout vec3 lamp) {
  if (p.y >= boards.x && p.y < boards.y) return wetWood(c, p);
  if (p.y >= boards.y) return c;

  bool left = p.x < wheel.x;
  vec2 signDist = abs(p - lights[left ? fries : fish].xy);
  vec2 extent = left ? vec2(20., 26.) : vec2(26., 13.);
  if (all(lessThanEqual(signDist, extent + 3.))) {
    float v = voltage(left);
    float tube = smoothstep(.02, .2, max(lamp.r, lamp.b));
    float spill = 1. - smoothstep(.45, 1.1, length(signDist / extent));
    // The timber still catches light from the other stalls during a blink.
    c *= 1. + (v - 1.) * max(tube * .64, spill * .25);
    lamp *= v;
  } else if (lamp.r > 0.) {
    for (int i = 0; i < lightCount; i++) {
      if (lightColors[i].a < .5) continue;
      vec2 d = p - lights[i].xy;
      if (dot(d,d) < 49.) {
        float flicker = bulbFlicker(i);
        lamp *= .92 + flicker * 2.;
        c *= .99 + flicker * .48;
        break;
      }
    }
  }
  return c;
}

vec3 sky(vec2 p, inout vec3 lamp) {
  vec3 warm = painted(daySea, ivec2(p)).rgb;
  vec3 cool = painted(nightSea, ivec2(p)).rgb;
  vec3 gold = painted(daySkyLight, ivec2(p)).rgb;
  vec3 neon = painted(nightSkyLight, ivec2(p)).rgb;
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
    c += storm * (painted(stormSea, ivec2(p)).rgb - cool);
    lamp += storm * (painted(stormSkyLight, ivec2(p)).rgb - neon);
    lamp *= 1. - .46 * dip;
  }

  vec2 rim = p + .5 - wheel.xy;
  float r = length(rim);
  if (r > wheel.z - 7. && r < wheel.z + 2. && max(lamp.r, lamp.b) > 0.) {
    float angle = 3. * atan(rim.y, rim.x);
    float chase = .5 + .5 * mix(cos(angle - time * 3.6), cos(angle - rhythm.z), night - storm);
    chase = sq(chase);
    c *= .72 + .59 * chase;
    lamp *= .38 + 1.1 * chase;
  }

  if (!wing && night < 1. && p.y >= 45. && p.y < 103.) {
    for (int i = 0; i < 3; i++) {
      vec2 d = vec2(abs(p.x - flock[i].x), p.y - flock[i].y);
      if (d.x > 2. || d.y != (d.x == 2. ? flock[i].z : 0.)) continue;
      // Five distant specks, with the outermost pair beating in the wind.
      c = mix(c, painted(dayPier, ivec2(55 + int(d.x), 327)).rgb, .79 * (1. - night));
      lamp *= night;
    }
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
    vec3 source = mix(painted(daySkyLight, ivec2(beacon)).rgb,
                      painted(nightSkyLight, ivec2(beacon)).rgb, night);
    if (storm > 0.) source += storm * (painted(stormSkyLight, ivec2(beacon)).rgb
                                     - painted(nightSkyLight, ivec2(beacon)).rgb);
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

vec3 sea(vec2 p, inout vec3 lamp) {
  float depth = p.y - horizon;
  float size = smoothstep(0., 240., depth);
  vec4 swell = field(vec2(p.x * .023 - .46 * time, depth * .29 + time * .33));
  // Keep the painted texels at full resolution. On slower devices use
  // the broad wave field for both scales of chop and reflection.
  vec4 chop = reducedWater ? swell.brga : field(vec2(p.x * .064 + time * .74, depth * .83 - .52 * time));
  float wave = sin(p.x * .054 + depth * 1.17 - time * 1.4 + 3. * swell.r);
  float drift = (wave * .52 + swell.g - .5 + (chop.b - .5) * .83);
  float offset = round(drift * (.88 + 2.7 * size + 1.24 * wind) * smoothstep(0., 12., depth));
  vec2 q = vec2(clamp(p.x + offset, 0., float(textureSize(artwork, 0).x - 1)), p.y);
  vec3 gold = painted(daySea, ivec2(q)).rgb;
  vec3 blue = painted(nightSea, ivec2(q)).rgb;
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
    vec3 rough = painted(stormSea, ivec2(q)).rgb;
    rough *= 1. + .29 * crest;
    rough += (1. - rough) * vec3(.45, .76, 1.) * flash * smoothstep(.06, .67, rough.g);
    c += storm * (rough - blue);
  }
  vec2 ship = p - boat;
  if (abs(ship.x) <= 9. && ship.y <= 27.) {
    // At horizon scale the dark taper and single lit pixel on the painted
    // lamp bracket read as a hull and cabin. Keep its original 1:1 texels.
    vec3 cabin = painted(stormPier, ivec2(479, 191)).rgb;
    if (abs(ship.x) <= 8. && ship.y >= -3. && ship.y <= 0.) {
      vec4 hull = painted(stormPier, ivec2(479, 193) + ivec2(ship));
      c = mix(c, hull.rgb, hull.a);
      if (ship.x == 0. && ship.y == -2.) lamp = cabin;
    } else if (ship.y > 0.) {
      float width = 1. + ship.y * .075;
      float dx = ship.x + round((crest * 3. + drift) * width);
      float beam = exp(-sq(dx / width)) * smoothstep(.26, .68, chop.r);
      c += (1. - c) * cabin * beam * (1. - smoothstep(1., 27., ship.y));
    }
  }
  if (!wing && abs(p.x - title.x) < 105. && depth < 110.) {
    // Reflect the live tube mask so dark letters leave gaps in the water.
    vec2 uv = vec2(p.x + round(drift * 8. + crest * 13.),
                   title.y + 105. - floor(depth * .92 + crest * 16.));
    if (uv.y >= max(0., title.y + 25.) && uv.y <= title.y + 102.) {
      vec3 tube = texelFetch(actorGlow, ivec2(uv), 0).rgb;
      c += (1. - c) * tube * (.33 + .62 * chop.r) * smoothstep(-99., -16., title.y);
    }
  }
  if (p.y < line || storm == 1.) return c;

  // Mirror the posts and braces. Near their feet the ripples are tight;
  // deeper rows break up into longer shards of the deck and lamplight.
  float z = p.y - line;
  float jitter = (reducedWater ? swell.r : field(vec2(p.x * .38 - time * .84, p.y + time * .5)).b) - .5;
  float dx = (jitter * 5. + drift * 3. + (chop.r - .5) * 6.) * (1. + z * .057);
  float x = clamp(round(p.x + dx), 0., float(textureSize(artwork, 0).x - 1));
  float y = line - 1. - floor(max(0., z * 2. + (jitter + crest) * (3. + z * .5)));
  ivec2 mirror = ivec2(x, y);
  vec4 wood = mix(painted(dayPier, mirror), painted(nightPier, mirror), night);
  float shadow = 1. - smoothstep(0., 42., z);
  // Keep open water continuous across the feet of the posts. The wood
  // breaks into local reflections instead of shading the entire foreground.
  float edge = smoothstep(-.5, 5., z + 2. * drift + 2. * jitter);
  float reflectedWood = wood.a * (.16 + .36 * shadow) * edge * (1. - storm);
  c = mix(c, wood.rgb * .68, reflectedWood);
  // Only the actual lamp pixels can add light to the mirrored water.
  float beam = field(vec2(p.x * .05 + time * .32, p.y * .98 + time * .3)).a;
  float ly = floor(224. - z * 2.6 + 33. * crest + 14. * jitter);
  ivec2 lampPixel = ivec2(x, ly);
  vec3 reflected = mix(painted(dayPierLight, lampPixel).rgb,
                       painted(nightPierLight, lampPixel).rgb, night);
  bool left = x < wheel.x;
  vec2 toSign = abs(vec2(x, ly) - lights[left ? fries : fish].xy);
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
  if (sparseDust && seed.r < .5) return 0.;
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
  float curl = reducedWater ? fog.g : field(q * 2.8 + vec2(time * .49, time * .23)).g;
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
  float open = 1. - painted(stormPier, pos - ivec2(0, 2)).a;
  int side = pos.x < int(strike.x) ? 1 : -1;
  open = max(open, 1. - painted(stormPier, pos + ivec2(side, -1)).a);
  float wet = smoothstep(.16, .77, c.b);
  float light = .62 * open + .34 * wet;
  return c + (1. - c) * vec3(.46, .76, 1.) * light * flash;
}

// Move the paint and the light mask together. Only the short hanging part
// swings. The cable above each bulb stays pinned to the pier.
ivec2 pierPixel(vec2 p) {
  ivec2 q = ivec2(p);
  if (cloth && p.x >= 429. && p.x <= 591. && p.y >= 156. && p.y <= 189.) {
    q.y -= int(round(texelFetch(columns, ivec2(q.x, 0), 0).a * 255.)) - 1;
  }
  if (wind > 0. && p.y >= 58. && p.y <= 205. && (p.x < 145. || p.x > 449.)) {
    for (int i = 0; i < fry; i++) {
      if (swing[i] == 0.) continue;
      vec2 d = p + .5 - lights[i].xy;
      d.x += swing[i];
      if (abs(d.x) > 8. || d.y < -8. || d.y > 7.) continue;
      float pivot = smoothstep(-8., -4., d.y) * (1. - smoothstep(5., 8., abs(d.x)));
      q.x = clamp(q.x - int(round(swing[i] * pivot)), 0, textureSize(artwork, 0).x - 1);
      break;
    }
  }
  return q;
}

// Project the four visible silhouettes away from the bolt. The cast is
// compressed in depth to fit the narrow strip between feet and deck edge.
float hardShadow(vec2 p) {
  for (int i = 0; i < 4; i++) {
    vec2 base = lights[fry].xy + vec2(0., 32.);
    if (i < 3) base = shadow[i].xy - vec2(0., shadow[i].z);
    float height = (p.y - feet) * 5.5;
    vec2 q = vec2(p.x - round((base.x - strike.x) * (feet - base.y + height) * .002),
                  base.y - floor(height));
    if (abs(q.x - base.x) > 60. || q.y < 0. || q.x < 0. || q.x >= 640.) continue;
    float id = texelFetch(actorGlow, ivec2(q), 0).a;
    if (abs(id - float(i + 1) / 8.) < .01) return 1.;
  }
  return 0.;
}

void main() {
  vec2 p = floor(gl_FragCoord.xy);
  // Fold only the painting, its weather and the permanent lights. Keep
  // the actors, their reflections and their shadows in world space.
  float width = float(textureSize(artwork, 0).x);
  p.x -= float(margin);
  wing = p.x < 0. || p.x >= width;
  if (wing) p.x = width - .5 - abs(mod(p.x + .5, 2. * width) - width);
  ivec2 pos = ivec2(p);
  ivec2 wood = pierPixel(p);
  vec4 plank = painted(dayPier, wood);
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
    vec3 cool = painted(nightPier, wood).rgb;
    vec3 neon = painted(nightPierLight, wood).rgb;
    c = mix(plank.rgb, cool, night);
    lamp = mix(painted(dayPierLight, wood).rgb, neon, night);
    if (storm > 0.) {
      c += storm * (stormWood(wood) - cool);
      lamp += storm * (painted(stormPierLight, wood).rgb - neon);
      float bulb = smoothstep(.04, .77, lamp.r);
      c *= 1. - .56 * dip * bulb;
      lamp *= 1. - .82 * dip;
    }
    c = pier(p, c, lamp);
    vec4 source = lights[fry];
    vec2 offset = (p - source.xy) / source.z;
    float r2 = dot(offset, offset);
    if (!wing && r2 < 1. && source.w > 0. && p.y < boards.y) {
      float falloff = sq(1. - r2) / (1. + 4. * r2);
      float grain = smoothstep(.035, .47, dot(c, vec3(.3, .45, .25)));
      vec3 warmth = lightColors[fry].rgb * lightColors[fry].rgb;
      c += (1. - c) * warmth * falloff * (.17 + .55 * grain) * mix(.36, 1., night) * source.w;
    }
    for (int i = fry + 1; !wing && i < lightCount; i++) {
      vec2 d = (p - lights[i].xy) / lights[i].z;
      float strength = sq(max(0., 1. - dot(d, d))) * lights[i].w;
      c += (1. - c) * lightColors[i].rgb * .42 * strength;
    }
    if (flash > 0.) {
      c = rimLight(c, wood);
      if (!wing && p.y >= feet && p.y < boards.y) c *= 1. - .86 * flash * hardShadow(p);
    }
  } else {
    if (p.y < horizon) {
      c = sky(p, lamp);
      if (flash > 0.) c = cloudLight(c, p, drops.a, lamp);
    } else {
      c = sea(p, lamp);
      if (swell > 0. && p.y > 210.) {
        if (p.y < boards.x) c = roller(c, p, top.x, scroll.x, 0., stripSize.x);
        else c = roller(c, p, top.y, scroll.y, stripSize.x, stripSize.y);
      }
      if (wind > 0.) {
        c = mist(c, p, 229.);
        c = mist(c, p, 348.);
      }
      if (solid && storm > 0.) c = mix(c, painted(stormPier, pos).rgb, storm);
    }
    if (rain > 0.) c = mix(c, vec3(.67, .83, .97), drops.r * rain);
  }
  if (abs(p.y - line) <= 4. && storm < 1.) c = mix(foam(c, p), c, storm);
  for (int i = 0; !wing && i < gullCount; i++) {
    vec2 d = p - shadow[i].xy;
    if (solid && abs(d.y) < 6. && p.x >= ledge[i].x && p.x <= ledge[i].y) {
      float contact = 1. - smoothstep(0., 170., shadow[i].z);
      float radius = length(d / (vec2(24., 4.8) * (.4 + .6 * contact)));
      c *= 1. - (.14 + .5 * contact) * (1. - smoothstep(.12, 1., radius));
    }
  }
  if (!wing) {
    vec4 actor = texelFetch(actors, pos, 0);
    c = mix(c, actor.rgb, actor.a);
    lamp = lamp * (1. - actor.a) + texelFetch(actorGlow, pos, 0).rgb;
  }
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
