const triangle = `#version 300 es
out vec2 uv;
void main() {
  uv = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(uv * 2.0 - 1.0, 0., 1.);
}`

// Each linear sample averages a 2x2 block. In the smaller glow buffers
// cover all four blocks so even a lone distant lamp still contributes.
const reduce = `#version 300 es
precision highp float;
in vec2 uv;
uniform sampler2D light;
uniform bool compact;
out vec4 result;
void main() {
  if (!compact) {
    result = texture(light, uv);
    return;
  }
  vec2 d = 1. / vec2(textureSize(light, 0));
  vec2 e = vec2(d.x, -d.y);
  result = .25 * (texture(light, uv+d) + texture(light, uv-d)
                + texture(light, uv+e) + texture(light, uv-e));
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
uniform sampler2D art, closeLight, nearLight, midLight, farLight, signs;
uniform vec2 shake;
uniform float dim;
uniform ivec4 turn; // top left on canvas, frame in atlas
uniform ivec3 codeBoard;
out vec4 result;
vec3 notice(vec3 c, ivec2 p) {
  if (p.x < -7 || p.x >= 139 || p.y < -7 || p.y >= 99) return c;
  vec4 paint = vec4(0.);
  if (p.x >= 0 && p.x < 132 && p.y >= 0 && p.y < 92)
    paint = texelFetch(signs, turn.zw + p, 0);
  vec3 glow = vec3(0.);
  for (int i = -6; i <= 6; i += 2) {
    for (int j = -6; j <= 6; j += 2) {
      ivec2 q = p + ivec2(i, j);
      if (q.x < 0 || q.x >= 132 || q.y < 0 || q.y >= 92) continue;
      glow += texelFetch(signs, turn.zw + q + ivec2(264, 0), 0).rgb
        * exp(-float(i*i + j*j) / 19.) * .1;
    }
  }
  c = mix(c, paint.rgb, paint.a);
  return c + (1. - c) * glow;
}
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
  edge.x *= size.x / 640.;
  float outside = max(0., abs(edge.x) * 640. - 320.);
  edge.x = clamp(edge.x, -.5, .5);
  c *= 1. - .14 * smoothstep(.14, .48, dot(edge,edge));
  c *= 1. - (2. / 3.) * smoothstep(0., 110., outside);
  // Paper and ink stay readable even through lightning, spray and bloom.
  if (codeBoard.z >= 0) {
    ivec2 p = ivec2(gl_FragCoord.x, size.y - gl_FragCoord.y) - codeBoard.xy;
    if (p.x >= 0 && p.y >= 0 && p.x < 135 && p.y < 175) {
      vec4 ink = texelFetch(signs, ivec2(0, codeBoard.z) + p, 0);
      c = mix(c, ink.rgb, ink.a);
    }
  }
  if (turn.y > -99) c = notice(c * dim, ivec2(gl_FragCoord.x, size.y - gl_FragCoord.y) - turn.xy);
  result = vec4(c, 1.);
}`

// One-pixel points for effects, then a viewport-sized triangle for the sprite.
// Like the scene pass the target runs top to bottom until the final flip.
const actorVertex = `#version 300 es
layout(location=0) in vec4 particle;
uniform vec2 size;
flat out vec2 speck;
void main() {
  speck = particle.zw;
  gl_PointSize = 1.;
  vec2 uv = particle.z > 0. ? (particle.xy + .5) / size
                           : vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(uv * 2. - 1., 0., 1.);
}`

function renderer(gl, images, sprites, frySheet, hitSheet, marker, signs) {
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
  function program(source, samplers, vs = vertex) {
    const p = gl.createProgram()
    const fragment = shader(gl.FRAGMENT_SHADER, source)
    gl.attachShader(p, vs)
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

  // All twelve paintings have the same dimensions and texel grid.
  const array = gl.TEXTURE_2D_ARRAY
  const art = gl.createTexture()
  gl.bindTexture(array, art)
  gl.texParameteri(array, gl.TEXTURE_MIN_FILTER, gl.NEAREST)
  gl.texParameteri(array, gl.TEXTURE_MAG_FILTER, gl.NEAREST)
  gl.texStorage3D(array, 1, gl.RGBA8, w, h, 12)
  images.slice(0, 12).forEach((img, i) => {
    gl.texSubImage3D(array, 0, 0, 0, i, w, h, 1, gl.RGBA, gl.UNSIGNED_BYTE, img)
  })
  const sources = [art]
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

  const actors = target(w, h, 2)
  sources.push(...actors.textures)
  const sprite = img => texture(img.width, img.height, img, gl.NEAREST)
  const fryTexture = sprite(frySheet), arrow = sprite(marker), star = sprite(hitSheet)
  const sheets = sprites.map(([paint, normal]) => [sprite(paint), sprite(normal), fryTexture, arrow, star])
  // Stack the interface strips once. Signs have their own emission mask
  // immediately to the right of the paint. The other sprites never bloom.
  const atlas = [texture(signs.boxes[0].width, Object.values(signs).reduce((sum, [img]) => sum + img.height, 26),
    null, gl.NEAREST)]
  const tiles = {}
  let row = 0
  for (const [name, [img, mask]] of Object.entries(signs)) {
    tiles[name] = { row, width: img.width, height: img.height, mask: mask ? img.width : 0 }
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, row, gl.RGBA, gl.UNSIGNED_BYTE, img)
    if (mask) gl.texSubImage2D(gl.TEXTURE_2D, 0, img.width, row, gl.RGBA, gl.UNSIGNED_BYTE, mask)
    row += img.height + (name === 'code-board' ? 26 : 0)
  }
  const ui = program(uiShader, ['sheet'])
  const dest = ui.uniform('dest'), source = ui.uniform('source'), mask = ui.uniform('maskOffset')
  const power = ui.uniform('power'), ignition = ui.uniform('ignition')
  const titlePulse = ui.uniform('titlePulse')
  const rhythm = new Float32Array(3)
  function dance(beat) {
    // Peak on the beat with a short pickup and a longer decay.
    for (let i = 0; i < 2; i++) {
      const t = (beat + i) % 2
      rhythm[i] = 1 - smooth(0, .8, t) + smooth(1.91, 2, t)
    }
    rhythm[2] = Math.floor(beat * 2) % 8 * Math.PI / 4
  }
  function tile(name, x, y, level = 1, age = 2, frame = 0) {
    const t = tiles[name]
    const box = name === 'boxes'
    const sx = frame % 19 * 48, sy = t.row + Math.floor(frame / 19) * 64
    gl.viewport(x, y, box ? 48 : t.width, box ? 64 : t.height)
    gl.uniform2i(dest, x, y)
    gl.uniform2i(source, sx, sy)
    gl.uniform1i(mask, t.mask)
    gl.uniform1f(power, level)
    gl.uniform1f(ignition, age)
    const swell = name === 'title' ? .22 : 0
    gl.uniform2f(titlePulse, swell * rhythm[0], swell * rhythm[1])
    paint()
  }
  const scene = target(w, h, 2)
  const reduced = target(Math.ceil(w / 2), Math.ceil(h / 2))
  let glowScale = 1
  const levels = [2, 4, 8, 16].map(k => target(Math.ceil(w / k), Math.ceil(h / k)))
  const output = { width: w, height: h, fbo: null }
  const down = program(reduce, ['light'])
  const compact = down.uniform('compact')
  const soft = program(blur, ['light'])
  const step = soft.uniform('stepSize')
  const combine = program(finish, ['art', 'closeLight', 'nearLight', 'midLight', 'farLight', 'signs'])
  const shake = combine.uniform('shake')
  const turn = combine.uniform('turn'), dim = combine.uniform('dim')
  const codeBoard = combine.uniform('codeBoard')
  let printed
  const lighting = [scene.textures[0], ...levels.map(level => level.textures[0]), ...atlas]
  // Extend the scene and its glow buffers together. Sprite coordinates,
  // simulation, weather masks and the source art stay exactly 640 wide.
  function fit(target, width, height) {
    if (target.width === width && target.height === height) return
    target.width = width
    target.height = height
    for (const t of target.textures) {
      gl.bindTexture(gl.TEXTURE_2D, t)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, width, target.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)
    }
  }
  const { sun, moon, wheel, lighthouse, floor, lights } = layout
  const draw = program(sceneShader, ['artwork', 'waves', 'columns', 'weather', 'noiseMap', 'actors', 'actorGlow'])
  const u = draw.uniform
  const margin = u('margin'), reducedWater = u('reducedWater'), sparseDust = u('sparseDust')
  const sceneLight = lightUniforms(u)
  const shadows = new Float32Array(3 * 3), ledges = new Float32Array(3 * 2)
  const shadow = u('shadow[0]'), ledge = u('ledge[0]'), gullCount = u('gullCount')
  gl.uniform1f(u('feet'), floor.feet)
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
  const swing = new Float32Array(lights.length)
  const offsets = u('swing[0]'), cloth = u('cloth'), title = u('title')
  const boat = u('boat'), flock = u('flock[0]')
  const birds = new Float32Array(9)
  function bay(time) {
    // Cross the visible channel, alternating direction each trip.
    const lap = Math.floor((time + 7) / 64)
    const along = ((time + 7) % 64) * 13
    const x = lap % 2 ? 660 - along : along + 72
    gl.uniform2f(boat, Math.round(x), layout.horizon + 4 + Math.round(.72 * Math.sin(time * 3)))
    for (let i = 0; i < 3; i++) {
      const t = (time + 4) % 26 - i * .48
      birds[3*i] = Math.round(674 - t * 46)
      birds[3*i+1] = Math.round(74 + 14 * Math.sin(t * .51) + (i === 1 ? -8 : i * 4) + 3 * Math.cos(2 * t))
      birds[3*i+2] = Math.round(Math.sin(t * 8))
    }
    gl.uniform3fv(flock, birds)
  }
  let lightCount
  function lightUniforms(location) {
    gl.uniform3f(location('sun'), sun.x, sun.y, sun.r)
    gl.uniform1i(location('fries'), lights.findIndex(l => l.kind === 'neon-fries'))
    gl.uniform1i(location('fish'), lights.findIndex(l => l.kind === 'neon-fish'))
    const clock = location('time'), blend = location('night'), storm = location('storm')
    const beat = location('rhythm')
    const flash = location('flash'), strike = location('strike')
    const dip = location('dip'), sputter = location('sputter')
    const fry = location('fry')
    const count = location('lightCount'), pos = location('lights[0]'), rgb = location('lightColors[0]')
    return (time, mood, fx) => {
      gl.uniform1i(fry, lights.length)
      gl.uniform1i(count, lightCount)
      gl.uniform4fv(pos, positions)
      gl.uniform4fv(rgb, colors)
      gl.uniform1f(clock, time)
      gl.uniform3fv(beat, rhythm)
      gl.uniform1f(blend, mood.night + mood.storm)
      gl.uniform1f(storm, mood.storm)
      gl.uniform1f(flash, fx.flash * mood.storm)
      gl.uniform2fv(strike, fx.strike)
      gl.uniform1f(dip, fx.dip * mood.storm)
      gl.uniform1f(sputter, fx.sputter)
    }
  }
  function addLight(x, y, radius, strength, r, g, b) {
    const j = lightCount++ * 4
    positions[j] = x
    positions[j + 1] = y
    positions[j + 2] = radius
    positions[j + 3] = strength
    colors[j] = r
    colors[j + 1] = g
    colors[j + 2] = b
  }
  for (let i = 0; i < lights.length; i++) {
    const j = i * 4, rgb = parseInt(lights[i].color.slice(1), 16)
    colors[j] = (rgb >> 16) / 255
    colors[j + 1] = ((rgb >> 8) & 255) / 255
    colors[j + 2] = (rgb & 255) / 255
    colors[j + 3] = +(lights[i].kind === 'bulb')
  }
  function updateLights({ fry, hits, time }, sign, clock, fx) {
    for (let i = 0; i < lights.length; i++) {
      const { x, y, radius, kind, power = 1 } = lights[i]
      const j = i * 4
      swing[i] = kind === 'bulb' ? Math.round(fx.gust * (2.3 * Math.sin(5 * clock - x * .032) - .65)) : 0
      positions[j] = x + swing[i]
      positions[j + 1] = y
      positions[j + 2] = radius
      positions[j + 3] = power
    }
    // Keep the moving light independent of the pier's electrical circuits.
    lightCount = lights.length
    addLight(fry.x, fry.y, 130, fry.visible ? 1 + .65 * fry.heat : 0, 1, .71, .24)
    for (const hit of hits) {
      const t = time - hit.start
      addLight(hit.x, hit.y, 89, 1.7 * (1 - smooth(.043, .15, t)), 1, .64, .29)
    }
    if (sign) {
      // The two rows follow the same ignition sequence as the neon tubes.
      const power = (first, end) => {
        let lit = 0
        for (let i = first; i < end; i++) {
          const t = sign.ignition - i * .107
          if (t >= 0 && (t <= .044 || t >= .089)) lit++
        }
        return lit / (end - first) * (1 + .22 * rhythm[first === 0 ? 0 : 1])
      }
      addLight(sign.x, sign.y + 44, 202, .48 * power(0, 3) * smooth(-58, 0, sign.y), 1, .55, .03)
      addLight(sign.x, sign.y + 84, 194, .94 * power(3, 8) * smooth(-100, -40, sign.y), 1, .04, .39)
    }
  }

  gl.uniform3f(u('stripSize'), small, medium, big)
  const scroll = u('scroll'), wind = u('wind'), rain = u('rain'), swell = u('swell')

  const actor = program(actorShader, ['sheet', 'normals', 'frySheet', 'arrow', 'hitSheet'], shader(gl.VERTEX_SHADER, actorVertex))
  const actorLight = lightUniforms(actor.uniform)
  const origin = actor.uniform('origin'), pose = actor.uniform('pose'), status = actor.uniform('status')
  const silhouette = actor.uniform('silhouette')
  const { cell: [cw, ch], anchor: [ax, ay], columns } = gullArt
  gl.uniform2i(actor.uniform('anchor'), ax, ay)
  gl.uniform2f(actor.uniform('size'), w, h)
  const points = gl.createVertexArray()
  const buffer = gl.createBuffer()
  gl.bindVertexArray(points)
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0)
  gl.bindVertexArray(null)

  function drawPoints({ pixels, count }) {
    if (count) {
      gl.viewport(0, 0, w, h)
      gl.bindVertexArray(points)
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
      gl.bufferData(gl.ARRAY_BUFFER, pixels, gl.STREAM_DRAW, 0, count * 4)
      gl.drawArrays(gl.POINTS, 0, count)
      gl.bindVertexArray(null)
    }
  }

  function drawFry({ x, y, turn }, opacity = 1) {
    gl.viewport(x - 42, y - 42, 84, 84)
    gl.uniform2i(origin, turn % 8 * 84, Math.floor(turn / 8) * 84)
    gl.uniform3i(pose, x, y, 0)
    gl.uniform3i(status, Math.round(255 * opacity), 0, 0)
    paint()
  }

  function drawHit({ x, y, start }, time) {
    gl.viewport(x - 32, y - 32, 64, 64)
    gl.uniform2i(origin, 64 * Math.min(4, Math.floor((time - start) / .03)), 0)
    gl.uniform3i(pose, x, y, 3)
    paint()
  }

  const mothLamps = [5, 10]
  function moths(time, night) {
    if (night <= 0) return
    // Use the tiny gold flecks on the final frame as fluttering motes.
    for (const i of mothLamps) {
      const t = time * 4.4 + i
      const x = Math.round(lights[i].x + 17 * Math.sin(t) + 3 * Math.cos(t * 2.6))
      const y = Math.round(lights[i].y + 7 * Math.sin(2 * t) - 4 * Math.cos(.7 * t))
      gl.viewport(x, y, 4, 3)
      if (Math.sin(t * 11) > 0) gl.uniform2i(origin, 264, 25)
      else gl.uniform2i(origin, 293, 8)
      gl.uniform3i(pose, x, y, 4)
      gl.uniform3i(status, Math.round(night * 232), 0, 0)
      paint()
    }
  }

  function drawGull({ x, y, frame, sheet, facing, rotation, white, dim }) {
    if (rotation) gl.viewport(x - cw / 2, y - 31 - ch / 2, cw, ch)
    else gl.viewport(x - (facing > 0 ? ax : cw - 1 - ax), y - ay, cw, ch)
    gl.uniform3i(status, rotation, +white, +dim)
    gl.uniform1f(silhouette, (sheet + 1) / 8)
    gl.uniform2i(origin, frame % columns * cw, Math.floor(frame / columns) * ch)
    gl.uniform3i(pose, x, y, facing)
    paint()
  }

  function drawMarker(g) {
    const x = g.x - 5, y = Math.max(2, g.y - 84 + g.bob)
    gl.viewport(x, y, marker.width, marker.height)
    gl.uniform3i(pose, x, y, 2)
    paint()
  }

  function pass(program, dest, inputs) {
    gl.useProgram(program.p)
    gl.bindFramebuffer(gl.FRAMEBUFFER, dest.fbo)
    gl.viewport(0, 0, dest.width, dest.height)
    for (let i = 0; i < inputs.length; i++) {
      gl.activeTexture(gl.TEXTURE0 + i)
      gl.bindTexture(inputs[i] === art ? array : gl.TEXTURE_2D, inputs[i])
    }
  }

  const paint = () => gl.drawArrays(gl.TRIANGLES, 0, 3)
  const emission = [scene.textures[1]]
  return (time, mood, fx, fight, board, quality = 0) => {
    const scale = quality >= 1 ? 2 : 1
    if (output.width !== gl.drawingBufferWidth || glowScale !== scale) {
      output.width = gl.drawingBufferWidth
      glowScale = scale
      fit(scene, output.width, h)
      fit(reduced, Math.ceil(output.width / (2 * scale)), Math.ceil(h / (2 * scale)))
      for (let i = 0; i < levels.length; i++) {
        const factor = (2 << i) * scale
        fit(levels[i], Math.ceil(output.width / factor), Math.ceil(h / factor))
      }
    }
    const side = (output.width - w) / 2
    const { gulls, fry, kick, hits } = fight
    dance(fight.beat)
    const dx = kick ? -kick : fx.shake[0], dy = fx.shake[1]
    pass(ui, actors, atlas)
    gl.clear(gl.COLOR_BUFFER_BIT)
    board.draw(tile, dx, dy)
    updateLights(fight, board.title, time, fx)
    pass(actor, actors, sheets[0])
    actorLight(time, mood, fx)
    moths(time, mood.night)
    drawPoints(board)
    for (const gull of gulls) drawPoints(gull)
    drawPoints(fry)
    for (const copy of fry.echoes) drawFry(copy, .52 * (1 - (fight.time - copy.start) / .132))
    if (fry.visible) drawFry(fry)
    let sheet = 0
    // Red is player zero and always gets the front layer.
    for (let i = gulls.length - 1; i >= 0; i--) {
      const gull = gulls[i]
      if (sheet !== gull.sheet) {
        sheet = gull.sheet
        gl.activeTexture(gl.TEXTURE0)
        gl.bindTexture(gl.TEXTURE_2D, sheets[sheet][0])
        gl.activeTexture(gl.TEXTURE1)
        gl.bindTexture(gl.TEXTURE_2D, sheets[sheet][1])
      }
      drawGull(gull)
      shadows[i * 3] = gull.x
      shadows[i * 3 + 1] = gull.surface.y
      shadows[i * 3 + 2] = gull.surface.y - gull.y
      ledges.set(gull.surface.x, i * 2)
    }
    for (const gull of gulls) if (gull.marker) drawMarker(gull)
    for (const hit of hits) drawHit(hit, fight.time)
    pass(draw, scene, sources)
    gl.uniform1i(margin, side)
    gl.uniform1i(reducedWater, quality >= 2)
    gl.uniform1i(sparseDust, quality >= 3)
    sceneLight(time, mood, fx)
    bay(time)
    gl.uniform1i(gullCount, gulls.length)
    gl.uniform3fv(shadow, shadows)
    gl.uniform2fv(ledge, ledges)
    gl.uniform1f(wind, mood.wind)
    gl.uniform1f(rain, mood.rain)
    gl.uniform1f(swell, mood.swell)
    gl.uniform1fv(offsets, swing)
    gl.uniform1i(cloth, fight.springs.length > 0)
    gl.uniform2f(title, board.title?.x ?? -500, board.title?.y ?? 0)
    if (mood.wind || mood.storm || fight.springs.length) {
      gl.uniform3fv(scroll, fx.scroll)
      gl.activeTexture(gl.TEXTURE0 + 2)
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, w, 1, gl.RGBA, gl.UNSIGNED_BYTE, fx.heights)
    }
    if (mood.wind || mood.storm) {
      gl.activeTexture(gl.TEXTURE0 + 3)
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, fx.mask)
    }
    paint()
    pass(down, reduced, emission)
    gl.uniform1i(compact, scale === 2)
    paint()
    let src = reduced
    for (const level of levels) {
      pass(soft, level, src.textures)
      const radius = (src === reduced ? 1.33 : 1.5) / scale
      gl.uniform2f(step, radius / src.width, radius / src.height)
      paint()
      src = level
    }
    pass(combine, output, lighting)
    const code = board.code
    if (code) {
      const row = tiles['code-board'].row
      if (printed !== code.image) {
        gl.activeTexture(gl.TEXTURE0 + lighting.length - 1)
        gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, row, gl.RGBA, gl.UNSIGNED_BYTE, code.image)
        printed = code.image
      }
      gl.uniform3i(codeBoard, side + code.x, code.y, row)
    } else gl.uniform3i(codeBoard, 0, 0, -1)
    const notice = board.turn
    if (notice) {
      gl.uniform4i(turn, side + notice.x, notice.y, 132 * notice.frame, tiles.turn.row)
      gl.uniform1f(dim, notice.dim)
    } else gl.uniform4i(turn, 0, -100, 0, 0)
    gl.uniform2f(shake, dx, dy)
    paint()
  }
}
