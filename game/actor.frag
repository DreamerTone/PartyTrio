#version 300 es
precision highp float;
precision highp sampler2D;

#include "lighting.glsl"
uniform sampler2D sheet, normals, frySheet, arrow, hitSheet;
uniform ivec2 origin, anchor;
uniform ivec3 pose; // foot x, foot y, facing
uniform ivec3 status; // quarter turns, hit flash, recovery flicker
uniform float silhouette;
flat in vec2 speck;
layout(location=0) out vec4 result;
layout(location=1) out vec4 glow;

// Five bands of incident light. Use the same normal for the ink and rim.
float facing(vec3 normal, vec3 d) {
  float cosine = dot(normal, d) * inversesqrt(max(dot(d,d), 1.));
  return .25 * floor(4. * clamp(cosine, 0., 1.) + .5);
}

vec3 lit(vec3 base, vec2 normal, float edge) {
  vec2 p = gl_FragCoord.xy;
  vec3 n = vec3(normal, sqrt(max(0., 1. - dot(normal, normal))));
  float up = facing(n, vec3(0., -1., 0.));
  vec3 sky = mix(vec3(1., .89, .81), vec3(.84, .80, 1.), night);
  sky += storm * vec3(-.07, .075, -.03);
  vec3 light = vec3(1., .69, .32) * (1. - night) * facing(n, vec3(sun.xy - p, 0.));
  light += flash * vec3(.65, .86, 1.) * (1.9 * facing(n, vec3(strike - p, 0.)) + .21);

  for (int i = 0; i < lightCount; ++i) {
    vec4 source = lights[i];
    vec2 d = source.xy - p;
    float r2 = dot(d,d) / (source.z * source.z);
    if (r2 >= 1.96 || source.w <= 0.) continue;
    float strength = source.w * (1. - smoothstep(.04, 1.96, r2));
    if (i == fry) {
      float warmth = (1. - smoothstep(.02, 1., r2)) * mix(.65, 1.68, night);
      light += lightColors[i].rgb * facing(n, vec3(d, 15.)) * warmth * source.w;
      continue;
    }
    if (i > fry) {
      light += lightColors[i].rgb * facing(n, vec3(d, 34.)) * strength;
      continue;
    }
    if (i == fries || i == fish) strength *= voltage(i == fries);
    bool bulb = lightColors[i].a > .5;
    if (bulb) strength *= (.92 + 2. * bulbFlicker(i)) * .56;
    strength *= (1. - .82 * dip) * mix(.44, 1., night);
    // Allow for the depth between the back wall and the running lane.
    float incidence = facing(n, vec3(d, .34 * source.z));
    light += lightColors[i].rgb * incidence * strength * (bulb ? 1.4 : 1.85);
  }

  // Preserve the drawn shadows. Only outer ink facing a source gets a rim.
  vec3 c = base * (sky * (1. + .09 * up) + .47 * light);
  c += .18 * light * smoothstep(.13, .6, base.b);
  float peak = max(light.r, max(light.g, light.b));
  vec3 rim = light / max(peak, .001);
  return mix(c, rim, edge * min(.94, peak * 1.25));
}

// The inverse transform is exact on texel centers, even when mirrored.
vec2 rotateQuarter(vec2 v, int r) {
  if (r == 1) return vec2(-v.y, v.x);
  if (r == 2) return -v;
  if (r == 3) return vec2(v.y, -v.x);
  return v;
}

void main() {
  glow = vec4(0.);
  if (speck.x == 9.) {
    // Amber rim keeps the gold trail distinct over the sunset path.
    result = vec4(.64, .21, .015, .9);
    return;
  }
  if (speck.x == 8.) {
    result = vec4(1., 1., .85, 1.);
    glow = vec4(1., .9, .32, 1.);
    return;
  }
  if (speck.x >= 6.) {
    result = speck.x == 7. ? vec4(.13, .04, .12, .94) : vec4(1., .87, .29, speck.y);
    return;
  }
  if (speck.x == 5.) {
    result = vec4(1., .79, .27, speck.y);
    glow = vec4(vec3(1., .52, .065) * speck.y, 1.);
    return;
  }
  if (speck.x == 0. && pose.z == 0) {
    ivec2 uv = origin + ivec2(gl_FragCoord.xy) - pose.xy + 42;
    result = texelFetch(frySheet, uv, 0);
    if (result.a == 0.) discard;
    // Let the brightest crust feed the bloom. Keep the darker flecks legible.
    float hot = smoothstep(.21, .90, result.g);
    float heat = max(0., lights[fry].w - 1.);
    vec3 gold = vec3(1., .63 + .27 * heat, .085 + .24 * heat);
    if (status.x < 255) {
      result.a *= float(status.x) / 255.;
      glow = vec4(gold * result.a * (.3 + hot), 0.);
    } else {
      result.rgb += (1. - result.rgb) * gold * hot * heat;
      glow = vec4(gold * (.16 + .78 * hot) * (mix(.47, 1., night) + heat), .5);
    }
    return;
  }
  if (speck.x == 0. && pose.z == 3) {
    ivec2 uv = origin + ivec2(gl_FragCoord.xy) - pose.xy + 32;
    result = texelFetch(hitSheet, uv, 0);
    if (result.a == 0.) discard;
    glow = vec4(result.rgb * result.a, 1.);
    return;
  }
  if (speck.x == 0. && pose.z == 4) {
    result = texelFetch(hitSheet, origin + ivec2(gl_FragCoord.xy) - pose.xy, 0);
    if (result.a == 0.) discard;
    result.a *= float(status.x) / 255.;
    return;
  }
  if (speck.x == 0. && pose.z == 2) {
    result = texelFetch(arrow, ivec2(gl_FragCoord.xy) - pose.xy, 0);
    if (result.a == 0.) discard;
    return;
  }
  vec4 ink;
  vec2 normal;
  float edge = 0.;
  if (speck.x > 0.) {
    // Dust, spray, trails and loose feathers share the gull's lighting.
    vec3 tint = speck.x == 1. ? vec3(1., .78, .54) :
                speck.x == 2. ? vec3(.74, .91, 1.) : vec3(1.);
    ink = vec4(tint, speck.y);
    normal = vec2(0., -.85);
  } else {
    ivec2 local = ivec2(gl_FragCoord.xy) - pose.xy;
    if (status.x != 0) {
      vec2 pivot = vec2(0., -31.);
      local = ivec2(rotateQuarter(vec2(local) - pivot, 4 - status.x) + pivot);
    }
    local.x *= pose.z;
    if (status.x != 0 && (any(lessThan(anchor + local, ivec2(0))) ||
        any(greaterThanEqual(anchor + local, ivec2(112, 104))))) discard;
    ivec2 uv = origin + anchor + local;
    ink = texelFetch(sheet, uv, 0);
    if (ink.a == 0.) discard;
    // The light buffer's spare channel identifies each shadow caster.
    glow.a = silhouette;
    if (status.y != 0) {
      result = vec4(1.);
      return;
    }
    if (status.z != 0) ink.a *= .48;
    vec3 map = texelFetch(normals, uv, 0).rgb;
    normal = (map.rg * 255. - 128.) / 127.;
    normal.x *= float(pose.z);
    normal = rotateQuarter(normal, status.x);
    edge = map.b;
  }
  result = vec4(lit(ink.rgb, normal, edge), ink.a);
}
