const triangle = `#version 300 es
out vec2 uv;
void main() {
  uv = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(uv * 2.0 - 1.0, 0., 1.);
}`

// Average the four emission texels before any blur, so even a lone light
// in the distance contributes regardless of its position on the pixel grid.
const reduce = `#version 300 es
precision highp float;
in vec2 uv;
uniform sampler2D light;
out vec4 result;
void main() {
  result = texture(light, uv);
}`

const blur = `#version 300 es
precision highp float;
in vec2 uv;
uniform sampler2D light;
uniform vec2 stepSize;
out vec4 result;
void main() {
  vec2 x = vec2(stepSize.x, 0.), y = vec2(0., stepSize.y);
  result = .16 * texture(light, uv)
         + .12 * (texture(light, uv+x) + texture(light, uv-x)
                + texture(light, uv+y) + texture(light, uv-y))
         + .09 * (texture(light, uv+x+y) + texture(light, uv-x+y)
                + texture(light, uv+x-y) + texture(light, uv-x-y));
}`

const finish = `#version 300 es
precision highp float;
in vec2 uv;
uniform sampler2D art, closeLight, nearLight, midLight, farLight;
uniform vec2 shake;
out vec4 result;
void main() {
  vec2 size = vec2(textureSize(art, 0));
  vec2 pos = clamp(vec2(uv.x, 1. - uv.y) + shake / size, .5 / size, 1. - .5 / size);
  ivec2 pixel = ivec2(pos * vec2(textureSize(art, 0)));
  vec3 c = texelFetch(art, pixel, 0).rgb;
  vec3 glow = .59 * texture(closeLight, pos).rgb
            + 1.09 * texture(nearLight, pos).rgb
            + 1.18 * texture(midLight, pos).rgb
            + 1.30 * texture(farLight, pos).rgb;
  // Compress all channels together so strong falloff keeps the tube's hue.
  float peak = max(glow.r, max(glow.g, glow.b));
  c += (1. - c) * glow / (1. + peak);
  vec2 edge = uv - .5;
  c *= 1. - .14 * smoothstep(.14, .48, dot(edge,edge));
  result = vec4(c, 1.);
}`

function renderer(gl, images) {
  const [w, h] = layout.canvas
  gl.disable(gl.DITHER)
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE)

  function shader(type, source) {
    const s = gl.createShader(type)
    gl.shaderSource(s, source)
    gl.compileShader(s)
    return s
  }

  const vertex = shader(gl.VERTEX_SHADER, triangle)
  function program(source, samplers) {
    const p = gl.createProgram()
    const fragment = shader(gl.FRAGMENT_SHADER, source)
    gl.attachShader(p, vertex)
    gl.attachShader(p, fragment)
    gl.linkProgram(p)
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      throw Error(gl.getShaderInfoLog(fragment) || gl.getProgramInfoLog(p))
    }
    gl.useProgram(p)
    const uniform = name => gl.getUniformLocation(p, name)
    samplers.forEach((name, i) => gl.uniform1i(uniform(name), i))
    return { p, uniform }
  }

  function texture(width, height, data, filter, wrap = gl.CLAMP_TO_EDGE) {
    const t = gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D, t)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, data)
    return t
  }

  function target(width, height, count = 1) {
    const fbo = gl.createFramebuffer()
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo)
    const textures = Array.from({ length: count }, () => texture(width, height, null, gl.LINEAR))
    gl.drawBuffers(textures.map((t, i) => {
      const slot = gl.COLOR_ATTACHMENT0 + i
      gl.framebufferTexture2D(gl.FRAMEBUFFER, slot, gl.TEXTURE_2D, t, 0)
      return slot
    }))
    return { width, height, fbo, textures }
  }

  // 12 painted layers + waves + column heights + weather + noise = 16 units.
  // Integer fetches keep neighboring strips out of the wave samples.
  const sources = images.slice(0, 12).map(img => texture(w, h, img, gl.NEAREST))
  const { width, small, medium, big } = layout.waves
  sources.push(texture(width, small + medium + big, null, gl.NEAREST))
  let y = 0
  for (const strip of images.slice(12)) {
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, y, gl.RGBA, gl.UNSIGNED_BYTE, strip)
    y += strip.height
  }
  sources.push(texture(w, 1, null, gl.NEAREST), texture(w, h, null, gl.NEAREST))

  // Fixed noise field. Adjacent ripples and motes stay coherent across frames.
  let seed = 4207
  const noise = new Uint8Array(128 * 128 * 4)
  for (let i = 0; i < noise.length; i++) {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    noise[i] = seed >>> 24
  }
  sources.push(texture(128, 128, noise, gl.LINEAR, gl.REPEAT))

  const scene = target(w, h, 2)
  const half = target(Math.ceil(w / 2), Math.ceil(h / 2))
  const levels = [2, 4, 8, 16].map(k => target(Math.ceil(w / k), Math.ceil(h / k)))
  const output = { width: w, height: h, fbo: null }
  const down = program(reduce, ['light'])
  const soft = program(blur, ['light'])
  const step = soft.uniform('stepSize')
  const combine = program(finish, ['art', 'closeLight', 'nearLight', 'midLight', 'farLight'])
  const shake = combine.uniform('shake')
  const lighting = [scene.textures[0], ...levels.map(level => level.textures[0])]
  const draw = program(sceneShader, [
    'daySea', 'dayPier', 'daySkyLight', 'dayPierLight',
    'nightSea', 'nightPier', 'nightSkyLight', 'nightPierLight',
    'stormSea', 'stormPier', 'stormSkyLight', 'stormPierLight',
    'waves', 'columns', 'weather', 'noiseMap'
  ])
  const u = draw.uniform
  const { sun, moon, wheel, lighthouse, floor, lights } = layout
  gl.uniform3f(u('sun'), sun.x, sun.y, sun.r)
  gl.uniform2f(u('moon'), moon.x, moon.y)
  gl.uniform3f(u('wheel'), wheel.x, wheel.y, wheel.r)
  gl.uniform2f(u('beacon'), lighthouse.x, lighthouse.y)
  gl.uniform1f(u('horizon'), layout.horizon)
  gl.uniform1f(u('line'), layout.waterline)
  gl.uniform2f(u('boards'), floor.back, floor.front)
  gl.uniform2fv(u('posts[0]'), layout.posts.flat())
  // Keep a few slots free for moving lights. Updating a light's position or
  // power changes its reflection on the next frame without a new texture.
  const positions = new Float32Array(24 * 4)
  const colors = new Float32Array(positions.length)
  const lightPos = u('lights[0]'), lightColor = u('lightColors[0]'), lightCount = u('lightCount')
  gl.uniform1i(u('fries'), lights.findIndex(l => l.kind === 'neon-fries'))
  gl.uniform1i(u('fish'), lights.findIndex(l => l.kind === 'neon-fish'))
  function updateLights() {
    for (let i = 0; i < lights.length; i++) {
      const { x, y, radius, color, kind, power = 1 } = lights[i]
      const rgb = parseInt(color.slice(1), 16)
      const j = i * 4
      positions[j] = x
      positions[j + 1] = y
      positions[j + 2] = radius
      positions[j + 3] = power
      colors[j] = (rgb >> 16) / 255
      colors[j + 1] = ((rgb >> 8) & 255) / 255
      colors[j + 2] = (rgb & 255) / 255
      colors[j + 3] = +(kind === 'bulb')
    }
    gl.uniform1i(lightCount, lights.length)
    gl.uniform4fv(lightPos, positions)
    gl.uniform4fv(lightColor, colors)
  }

  gl.uniform3f(u('stripSize'), small, medium, big)
  const clock = u('time'), blend = u('night'), storm = u('storm')
  const scroll = u('scroll'), wind = u('wind'), rain = u('rain'), swell = u('swell')
  const flash = u('flash'), strike = u('strike'), dip = u('dip'), sputter = u('sputter')

  function pass(program, dest, inputs) {
    gl.useProgram(program.p)
    gl.bindFramebuffer(gl.FRAMEBUFFER, dest.fbo)
    gl.viewport(0, 0, dest.width, dest.height)
    for (let i = 0; i < inputs.length; i++) {
      gl.activeTexture(gl.TEXTURE0 + i)
      gl.bindTexture(gl.TEXTURE_2D, inputs[i])
    }
  }

  const paint = () => gl.drawArrays(gl.TRIANGLES, 0, 3)
  const emission = [scene.textures[1]]
  return (time, mood, fx) => {
    pass(draw, scene, sources)
    updateLights()
    gl.uniform1f(clock, time)
    gl.uniform1f(blend, mood.night + mood.storm)
    gl.uniform1f(storm, mood.storm)
    gl.uniform1f(wind, mood.wind)
    gl.uniform1f(rain, mood.rain)
    gl.uniform1f(swell, mood.swell)
    gl.uniform1f(flash, fx.flash * mood.storm)
    gl.uniform1f(dip, fx.dip * mood.storm)
    gl.uniform1f(sputter, fx.sputter)
    if (mood.wind || mood.storm) {
      gl.uniform3fv(scroll, fx.scroll)
      gl.uniform2fv(strike, fx.strike)
      gl.activeTexture(gl.TEXTURE0 + 13)
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, w, 1, gl.RGBA, gl.UNSIGNED_BYTE, fx.heights)
      gl.activeTexture(gl.TEXTURE0 + 14)
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, fx.mask)
    }
    paint()
    pass(down, half, emission)
    paint()
    let src = half
    for (const level of levels) {
      pass(soft, level, src.textures)
      const radius = src === half ? 1.33 : 1.5
      gl.uniform2f(step, radius / src.width, radius / src.height)
      paint()
      src = level
    }
    pass(combine, output, lighting)
    gl.uniform2fv(shake, fx.shake)
    paint()
  }
}
