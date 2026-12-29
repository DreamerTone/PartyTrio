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
out vec4 result;
void main() {
  vec2 pos = vec2(uv.x, 1. - uv.y);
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

  const sources = images.map(img => texture(w, h, img, gl.NEAREST))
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
  const lighting = [scene.textures[0], ...levels.map(level => level.textures[0])]
  const draw = program(sceneShader, [
    'daySea', 'dayPier', 'daySkyLight', 'dayPierLight',
    'nightSea', 'nightPier', 'nightSkyLight', 'nightPierLight', 'noiseMap'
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
  for (const [name, kind] of [['leftSign', 'neon-fries'], ['rightSign', 'neon-fish']]) {
    const { x, y } = lights.find(l => l.kind === kind)
    gl.uniform2f(u(name), x, y)
  }
  gl.uniform2fv(u('bulbs[0]'), lights.filter(l => l.kind === 'bulb').flatMap(l => [l.x, l.y]))
  const clock = u('time'), blend = u('night')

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
  return (time, night) => {
    pass(draw, scene, sources)
    gl.uniform1f(clock, time)
    gl.uniform1f(blend, night)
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
    paint()
  }
}
