// Paints one frame in five steps, all at art size: the pictures with their
// relief, then the light on them, then dust and sparks, then the glow, and at
// the end everything together on the canvas.
const everywhere = `#version 300 es
out vec2 uv;
void main() {
  uv = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(uv * 2. - 1., 0., 1.);
}`

const blurShader = `#version 300 es
precision highp float;
in vec2 uv;
uniform sampler2D light;
uniform vec2 far;
out vec4 result;
void main() {
  vec2 x = vec2(far.x, 0.), y = vec2(0., far.y);
  // Exactly 2:1 puts uv halfway between source pixels. The original
  // separable kernel has weights .27, .23, .23, .27 on each axis there.
  // Four hardware bilinear reads reproduce all sixteen contributions.
  if (far.x < 0.) {
    vec2 d = -far;
    result = .25 * (texture(light, uv+d) + texture(light, uv-d)
      + texture(light, uv+vec2(d.x,-d.y)) + texture(light, uv+vec2(-d.x,d.y)));
    return;
  }
  result = .16 * texture(light, uv)
         + .12 * (texture(light, uv+x) + texture(light, uv-x) + texture(light, uv+y) + texture(light, uv-y))
         + .09 * (texture(light, uv+x+y) + texture(light, uv-x+y) + texture(light, uv+x-y) + texture(light, uv-x-y));
}`

const finishShader = `#version 300 es
precision highp float;
in vec2 uv;
uniform sampler2D scene, glow1, glow2, glow3, glow4;
uniform sampler2D low1, low2, low3, low4;
uniform float fade;
uniform vec2 shake, size, inverseSize;
uniform float aspect;
uniform float dark, red;
out vec4 result;
void main() {
  vec2 pixel = clamp(vec2(gl_FragCoord.x, size.y - gl_FragCoord.y) + shake, vec2(.5), size - .5);
  vec2 at = pixel * inverseSize;
  vec3 c = texelFetch(scene, ivec2(pixel), 0).rgb;
  vec3 g = .55 * texture(glow1, at).rgb + .95 * texture(glow2, at).rgb + 1.05 * texture(glow3, at).rgb + 1.15 * texture(glow4, at).rgb;
  if (fade > 0.) {
    vec3 low = .55 * texture(low1, at).rgb + .95 * texture(low2, at).rgb + 1.05 * texture(low3, at).rgb + 1.15 * texture(low4, at).rgb;
    g = mix(g, low, fade);
  }
  float peak = max(g.r, max(g.g, g.b));
  c += (1. - c) * g / (1. + peak);
  vec2 edge = uv - .5;
  edge.x = clamp(edge.x * aspect, -.62, .62);
  float rim = smoothstep(.12, .5, dot(edge, edge));
  c *= 1. - (.10 + .22 * dark) * rim;
  c = mix(c, vec3(.75, .06, .05), red * rim * .7);
  result = vec4(c, 1.);
}`

function makeRenderer(gl, paint, relief) {
  const { program, texture, target, fit, quads, pass } = makeGl(gl)
  const all = [paint, relief].map(img => texture(img.width, img.height, img))
  // A fixed field of noise for clouds of dust, stars and the moon's seas.
  let seed = 4207
  const grain = new Uint8Array(128 * 128 * 4)
  const soft = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
  for (let c = 0; c < 4; c++) for (const [cells, share] of [[8, .5], [16, .3], [32, .2]]) {
    const grid = Float32Array.from({ length: cells * cells }, soft), step = 128 / cells
    for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) {
      const gx = Math.floor(x / step), gy = Math.floor(y / step), fx = smooth(0, 1, x / step - gx), fy = smooth(0, 1, y / step - gy)
      const v = (i, j) => grid[(gx + i) % cells + (gy + j) % cells * cells]
      const mix = (v(0, 0) * (1 - fx) + v(1, 0) * fx) * (1 - fy) + (v(0, 1) * (1 - fx) + v(1, 1) * fx) * fy
      grain[(x + y * 128) * 4 + c] += 255 * share * mix
    }
  }
  const noise = texture(128, 128, grain, gl.LINEAR, gl.REPEAT)
  const sprite = program(shaders['sprite.vert'], shaders['sprite.frag'], ['atlas', 'relief'])
  const shade = program(shaders['sprite.vert'], shaders['shade.frag'])
  const light = program(everywhere, shaders['light.frag'], ['paint', 'facts', 'noiseMap'])
  const air = program(shaders['air.vert'], shaders['air.frag'], ['noiseMap'])
  const blur = program(everywhere, blurShader, ['light'])
  const finish = program(everywhere, finishShader, ['scene', 'glow1', 'glow2', 'glow3', 'glow4', 'low1', 'low2', 'low3', 'low4'])
  const pictures = quads(4), specks = quads(3)
  const painted = target(2, gl.NEAREST), scene = target(2)
  const full = Array.from({ length: 4 }, () => target(1)), half = Array.from({ length: 4 }, () => target(1))
  const screen = { width: 1, height: 1, fbo: null }
  const fill = () => gl.drawArrays(gl.TRIANGLES, 0, 3)

  // Each bit says which lamps reach a column or row. Intersecting the
  // two in the fragment shader skips every lamp outside the current tile.
  const lit = new Uint32Array(64)
  function lights(f) {
    lit.fill(0)
    const dx = Math.ceil(f.width / 32), dy = Math.ceil(f.height / 32)
    for (let i = 0; i < f.lampCount; i++) {
      const x = f.lamps[i * 4] + f.margin, y = f.lamps[i * 4 + 1] + f.rise, r = f.lamps[i * 4 + 2]
      const right = Math.min(31, Math.floor((x + r) / dx)), bottom = Math.min(31, Math.floor((y + r) / dy))
      for (let j = Math.max(0, Math.floor((x - r) / dx)); j <= right; j++) lit[j * 2] |= 1 << i
      for (let j = Math.max(0, Math.floor((y - r) / dy)); j <= bottom; j++) lit[j * 2 + 1] |= 1 << i
    }
    gl.uniform2ui(light.at('tile'), dx, dy)
    gl.uniform2uiv(light.at('lit[0]'), lit)
  }
  function glow(levels, size, width, height) {
    let from = scene.textures[1], w = width, h = height
    for (const t of levels) {
      fit(t, Math.ceil(width / size), Math.ceil(height / size))
      size *= 2
      pass(blur, t, [from])
      const radius = w === 2 * t.width && h === 2 * t.height ? -1.04 : 1.4
      gl.uniform2f(blur.at('far'), radius / w, radius / h)
      fill()
      from = t.textures[0]
      w = t.width
      h = t.height
    }
  }

  let printed
  return (f, quality = 0, board) => {
    if (board && board !== printed) {
      const [x, y] = atlas['ui/board']
      gl.bindTexture(gl.TEXTURE_2D, all[0])
      gl.texSubImage2D(gl.TEXTURE_2D, 0, x, y, gl.RGBA, gl.UNSIGNED_BYTE, board)
      printed = board
    }
    const width = screen.width = gl.drawingBufferWidth, height = screen.height = gl.drawingBufferHeight, fade = smooth(0, 1, quality)
    fit(painted, width, height)
    fit(scene, width, height)

    pictures.fill(f.sprites, f.count)
    pass(sprite, painted, all)
    gl.clearColor(0, 0, 0, 0)
    gl.clear(gl.COLOR_BUFFER_BIT)
    for (const shader of [shade, sprite]) {
      gl.useProgram(shader.p)
      gl.uniform2f(shader.at('size'), width, height)
    }
    gl.blendFunc(gl.DST_COLOR, gl.ZERO)
    for (const { type, first, count } of f.runs) {
      if (!count) continue
      const now = type === 'shade' ? shade : sprite
      gl.useProgram(now.p)
      if (type === 'shade') gl.enable(gl.BLEND)
      else gl.disable(gl.BLEND)
      pictures.draw(first, count)
    }
    gl.disable(gl.BLEND)

    pass(light, scene, [...painted.textures, noise])
    const u = light.at, { sky } = f
    gl.uniform2f(u('corner'), f.margin, f.rise)
    gl.uniform1f(u('time'), f.time % 1000)
    gl.uniform1f(u('stars'), sky.stars)
    gl.uniform1f(u('power'), sky.lamps)
    gl.uniform1f(u('storm'), sky.storm)
    gl.uniform1f(u('flash'), sky.flash)
    gl.uniform3fv(u('sky[0]'), sky.colors)
    for (const name of ['haze', 'ambient', 'sunlight', 'cloudLit', 'cloudShade']) gl.uniform3fv(u(name), sky[name])
    gl.uniform4fv(u('sun'), sky.sun)
    gl.uniform4fv(u('moon'), sky.moon)
    lights(f)
    gl.uniform4fv(u('lamps[0]'), f.lamps)
    gl.uniform4fv(u('lampColors[0]'), f.lampColors)
    fill()

    if (f.airCount) {
      pass(air, scene, [noise])
      gl.uniform2f(air.at('size'), width, height)
      gl.enable(gl.BLEND)
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
      specks.fill(f.air, f.airCount)
      specks.draw(0, f.airCount)
      gl.disable(gl.BLEND)
    }

    // Only draw both resolutions during the short crossfade.
    if (fade < 1) glow(full, 2, width, height)
    if (fade > 0) glow(half, 4, width, height)
    const levels = fade === 1 ? half : full
    pass(finish, screen, [scene.textures[0], ...levels.map(t => t.textures[0]), ...half.map(t => t.textures[0])])
    gl.uniform1f(finish.at('fade'), fade === 1 ? 0 : fade)
    gl.uniform2f(finish.at('size'), width, height)
    gl.uniform2f(finish.at('inverseSize'), 1 / width, 1 / height)
    gl.uniform1f(finish.at('aspect'), width / height / 1.5)
    gl.uniform2f(finish.at('shake'), f.shakeX, f.shakeY)
    gl.uniform1f(finish.at('dark'), sky.lamps)
    gl.uniform1f(finish.at('red'), f.red)
    fill()
  }
}
