uniform vec2 strike;
uniform vec3 sun;
uniform vec3 rhythm; // beats 1/3, beats 2/4, eighth-note wheel angle
uniform float time, night, storm, flash, dip, sputter;
uniform int lightCount, fries, fish, fry;
uniform vec4 lights[24];      // world x, y, radius, power
uniform vec4 lightColors[24]; // RGB, bulb flag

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
  float swell = (left ? rhythm.x : rhythm.y) * (.03 * (1. - night) + (night - storm) / 3. + .11 * storm);
  return (1. + swell) * (1. + night * (hum - dropout)) * (1. - .88 * fault) * (1. - .84 * dip);
}

float bulbFlicker(int i) {
  float phase = float(i) * 8.71;
  float beat = ((i & 1) == 0 ? rhythm.x : rhythm.y);
  float swell = beat * (.015 * (1. - night) + (night - storm) / 6.);
  return swell + .043 * sin(time * 5.6 + phase) + .028 * sin(time * 14.1 + phase * 2.7);
}
