// Draws pictures onto the screen, very many at once. One unit is one pixel of
// the paintings. World things go through the light, screen things on top of it.
function makePaint(gl) {
  const programs = {}, sheets = {}, most = 600, stride = 20, data = new Float32Array(most * stride)
  const corners = gl.createBuffer(), instances = gl.createBuffer(), arrays = gl.createVertexArray(), plain = gl.createVertexArray()
  let count = 0, sheet = null, view = [0, 0, 1536, 1024], base = view, width = 0, height = 0, scene, pane, haze, glows, small, lit = 0, moment = 0, night = { before: [1, 1, 1], behind: [1, 1, 1] }, eye = null, outer = [2, 2]
  function program(name, vert, frag) {
    const p = gl.createProgram()
    for (const [type, source] of [[gl.VERTEX_SHADER, vert], [gl.FRAGMENT_SHADER, frag]]) {
      const shader = gl.createShader(type)
      gl.shaderSource(shader, shaders[source])
      gl.compileShader(shader)
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS) && !gl.isContextLost()) throw Error(source + ': ' + gl.getShaderInfoLog(shader))
      gl.attachShader(p, shader)
    }
    gl.linkProgram(p)
    const at = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0
    for (let i = 0; i < n; i++) {
      const { name } = gl.getActiveUniform(p, i)
      at[name] = gl.getUniformLocation(p, name)
    }
    programs[name] = { p, at }
  }
  program('sprite', 'sprite.vert', 'sprite.frag')
  program('wet', 'full.vert', 'wet.frag')
  program('light', 'full.vert', 'light.frag')
  program('soft', 'full.vert', 'soft.frag')
  program('lay', 'full.vert', 'lay.frag')
  program('bright', 'full.vert', 'bright.frag')
  program('blur', 'full.vert', 'blur.frag')
  program('last', 'full.vert', 'last.frag')
  gl.bindBuffer(gl.ARRAY_BUFFER, corners)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW)
  for (const array of [arrays, plain]) {
    gl.bindVertexArray(array)
    gl.bindBuffer(gl.ARRAY_BUFFER, corners)
    gl.enableVertexAttribArray(0)
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
  }
  gl.bindVertexArray(arrays)
  gl.bindBuffer(gl.ARRAY_BUFFER, instances)
  gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW)
  for (let i = 0; i < 5; i++) {
    gl.enableVertexAttribArray(i + 1)
    gl.vertexAttribPointer(i + 1, 4, gl.FLOAT, false, stride * 4, i * 16)
    gl.vertexAttribDivisor(i + 1, 1)
  }

  function target(w, h) {
    const texture = gl.createTexture(), frame = gl.createFramebuffer()
    gl.bindTexture(gl.TEXTURE_2D, texture)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)
    for (const [key, value] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, key, value)
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0)
    return { texture, frame, w, h, free() { gl.deleteTexture(texture); gl.deleteFramebuffer(frame) } }
  }
  // Two pictures painted in one go.
  function pair(w, h) {
    const parts = [target(w, h), target(w, h)], frame = gl.createFramebuffer()
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame)
    parts.forEach((t, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t.texture, 0))
    gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1])
    return { parts, frame, w, h, free() { for (const t of parts) t.free(); gl.deleteFramebuffer(frame) } }
  }
  // Until a sheet's relief is there, everything on it is flat.
  const flat = gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D, flat)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([128, 128, 128, 255]))
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST)
  // The world and the signs are painted small, in true pixels. Only the very
  // last step goes to the size of the screen.
  function resize(w, h, outW, outH) {
    outer = [outW, outH]
    if (w === width && h === height) return
    if (scene) for (const t of [scene, pane, haze, small, ...glows]) t.free()
    width = w
    height = h
    // The world, and what shines in it.
    scene = pair(w, h)
    pane = target(w, h)
    const part = n => [Math.max(2, Math.ceil(w / n)), Math.max(2, Math.ceil(h / n))]
    glows = [target(...part(2)), target(...part(2)), target(...part(6)), target(...part(6))]
    small = pair(...part(5))
    haze = pair(...part(2))
  }
  function addSheet(name, image, { smooth = true, pixels = false } = {}) {
    sheets[name] && gl.deleteTexture(sheets[name].texture)
    const texture = gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D, texture)
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image)
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
    if (smooth && !pixels) gl.generateMipmap(gl.TEXTURE_2D)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, pixels ? gl.NEAREST : smooth ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, pixels ? gl.NEAREST : gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    sheets[name] = { texture, w: image.width, h: image.height, pixels }
  }
  const dropSheet = name => { if (sheets[name]) gl.deleteTexture(sheets[name].texture); delete sheets[name] }

  function use(name) {
    const { p, at } = programs[name]
    gl.useProgram(p)
    return at
  }
  function bind(unit, texture, at) {
    gl.activeTexture(gl.TEXTURE0 + unit)
    gl.bindTexture(gl.TEXTURE_2D, texture)
    if (at) gl.uniform1i(at, unit)
  }
  function whole() {
    gl.bindVertexArray(plain)
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
  }
  function flush() {
    if (!count) return
    const at = use('sprite')
    gl.uniform4f(at.view, ...view)
    bind(0, sheets[sheet].texture, at.sheet)
    bind(1, sheets[sheet + '-relief']?.texture || flat, at.relief)
    shone(at)
    gl.uniform2f(at.size, width, height)
    gl.bindVertexArray(arrays)
    gl.bindBuffer(gl.ARRAY_BUFFER, instances)
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, data.subarray(0, count * stride))
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count)
    count = 0
  }
  // a, b is where the picture's own right side points, c, d its down side.
  function quad(name, sx, sy, sw, sh, a, b, c, d, x, y, o) {
    const from = sheets[name]
    if (!from) return
    if (name !== sheet || count === most) flush()
    sheet = name
    // Whatever stands straight stands exactly on the pixels.
    if (!b && !c) {
      x = view[0] + Math.round((x - view[0]) / grid) * grid
      y = view[1] + Math.round((y - view[1]) / grid) * grid
      if (from.pixels) {
        if (Math.abs(Math.abs(a) - grid) < .14) a = Math.sign(a) * grid
        if (Math.abs(Math.abs(d) - grid) < .14) d = Math.sign(d) * grid
      }
    }
    const i = count++ * stride, tint = o?.tint, wash = o?.wash
    data[i] = a * sw; data[i + 1] = b * sw; data[i + 2] = c * sh; data[i + 3] = d * sh
    data[i + 4] = x; data[i + 5] = y; data[i + 6] = o?.alpha ?? 1; data[i + 7] = o?.add ? 1 : 0
    data[i + 8] = sx / from.w; data[i + 9] = sy / from.h; data[i + 10] = sw / from.w; data[i + 11] = sh / from.h
    data[i + 12] = tint ? tint[0] : 1; data[i + 13] = tint ? tint[1] : 1; data[i + 14] = tint ? tint[2] : 1; data[i + 15] = o?.lamp ? .75 : !lit || o?.add || o?.plain ? 0 : lit < 1 ? o?.mirror ? 3 : o?.dull ? .6 : lit : 1 + (o?.gloss || 0)
    data[i + 16] = wash ? wash[0] : 0; data[i + 17] = wash ? wash[1] : 0; data[i + 18] = wash ? wash[2] : 0; data[i + 19] = wash ? wash[3] : 0
  }

  function begin(rect) {
    view = base = rect
    gl.bindFramebuffer(gl.FRAMEBUFFER, scene.frame)
    gl.viewport(0, 0, width, height)
  }
  const shone = at => {
    bind(3, small.parts[0].texture, at.times)
    bind(4, small.parts[1].texture, at.way)
    gl.uniform3f(at.before, ...night.before)
    gl.uniform3f(at.behind, ...night.behind)
    gl.uniform1f(at.time, moment)
  }
  const inScene = () => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, scene.frame)
    gl.viewport(0, 0, width, height)
  }
  // From here on everything stands in this light, until the glass.
  function shed(light, time) {
    flush()
    moment = time
    night = light
    const at = use('light')
    gl.disable(gl.BLEND)
    gl.bindFramebuffer(gl.FRAMEBUFFER, small.frame)
    gl.viewport(0, 0, small.w, small.h)
    gl.uniform4f(at.view, ...view)
    gl.uniform1i(at.count, light.count)
    gl.uniform4fv(at['lamps[0]'], light.lamps)
    gl.uniform4fv(at['glow[0]'], light.glow)
    gl.uniform4f(at.bolt, ...light.bolt)
    whole()
    inScene()
  }
  function numbers(at, o) {
    gl.uniform4f(at.view, ...view)
    for (const key in o) {
      const v = o[key], where = at[key] || at[key + '[0]']
      if (!where) continue
      if (typeof v === 'number') gl.uniform1f(where, v)
      else if (Array.isArray(v[0])) gl.uniform3fv(where, v.flat())
      else gl['uniform' + v.length + 'fv'](where, v)
    }
  }
  // Wet stone and wet wood show every lamp as one long streak of light.
  function wet(o) {
    flush()
    const mask = sheets[o.mask]
    if (!mask) return
    const at = use('wet')
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
    gl.uniform4f(at.view, ...view)
    gl.uniform1f(at.time, o.time)
    gl.uniform1f(at.rough, o.rough)
    gl.uniform1i(at.count, o.count)
    gl.uniform4fv(at['poles[0]'], o.poles)
    gl.uniform4fv(at['hues[0]'], o.hues)
    gl.uniform1f(at.table, o.table ? 1 : 0)
    bind(0, mask.texture, at.mask)
    if (o.table) whole()
    else above(o.edge, whole)
  }
  // Everything painted so far is behind the table: soft, darker, a little pale.
  function far(o) {
    flush()
    const mask = sheets[o.mask]
    if (!mask) return
    const pass = (name, from) => {
      const at = use(name)
      from.forEach((texture, i) => bind(i, texture, at[['scene', 'shine', 'mask'][i]]))
      gl.uniform4f(at.view, ...view)
      return at
    }
    let at = pass('soft', [scene.parts[0].texture, scene.parts[1].texture, mask.texture])
    gl.disable(gl.BLEND)
    gl.bindFramebuffer(gl.FRAMEBUFFER, haze.frame)
    gl.viewport(0, 0, haze.w, haze.h)
    gl.uniform2f(at.one, 1 / width, 1 / height)
    gl.uniform1f(at.reach, o.soft)
    whole()
    at = pass('lay', [haze.parts[0].texture, haze.parts[1].texture, mask.texture])
    inScene()
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
    gl.uniform3f(at.behind, ...night.behind)
    gl.uniform3f(at.haze, ...o.haze)
    gl.uniform1f(at.dim, o.dim)
    gl.uniform1f(at.fog, o.fog)
    above(o.edge, whole)
  }
  // What's behind the table can slide down a little, below the table's edge.
  function slide(by) {
    flush()
    view = by ? [base[0], base[1] - by, base[2], base[3]] : base
  }
  function above(edge, work) {
    const high = Math.max(0, Math.min(height, Math.round((edge - base[1]) / base[3] * height)))
    gl.enable(gl.SCISSOR_TEST)
    gl.scissor(0, height - high, width, high)
    work()
    gl.disable(gl.SCISSOR_TEST)
  }
  // Out there it's farther away and darker than at our table.
  const back = work => {
    const was = lit
    flush()
    lit = .5
    work()
    flush()
    lit = was
  }
  const front = () => { flush(); lit = 1 }
  // Whatever shines glows a little into the dark.
  function glow() {
    const pass = (name, to, from, way) => {
      const at = use(name)
      gl.bindFramebuffer(gl.FRAMEBUFFER, to.frame)
      gl.viewport(0, 0, to.w, to.h)
      bind(0, from.texture, at.scene)
      if (way) gl.uniform2f(at.way, way[0] / from.w, way[1] / from.h)
      whole()
    }
    pass('bright', glows[0], scene.parts[1])
    pass('blur', glows[1], glows[0], [1, 0])
    pass('blur', glows[0], glows[1], [0, 1])
    pass('blur', glows[3], glows[0], [1.6, 0])
    pass('blur', glows[2], glows[3], [0, 1])
    pass('blur', glows[3], glows[2], [1, 0])
    pass('blur', glows[2], glows[3], [0, 1])
  }
  // What the last step needs to know about the world.
  function light(o) {
    flush()
    eye = { ...o, view }
  }
  // From here on it's signs and letters. They lie on top and get no light.
  function onGlass(rect) {
    flush()
    lit = 0
    view = rect
    gl.bindFramebuffer(gl.FRAMEBUFFER, pane.frame)
    gl.viewport(0, 0, width, height)
    gl.clearColor(0, 0, 0, 0)
    gl.clear(gl.COLOR_BUFFER_BIT)
  }
  // Last of all the eye goes to one spot, and everything gets as big as the screen.
  function finish() {
    flush()
    gl.disable(gl.BLEND)
    glow()
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    gl.viewport(0, 0, ...outer)
    const at = use('last'), { focus, flash, lens, view: v } = eye
    bind(0, scene.parts[0].texture, at.scene)
    bind(1, glows[0].texture, at.near)
    bind(2, glows[2].texture, at.far)
    bind(3, pane.texture, at.pane)
    gl.uniform2f(at.art, width, height)
    gl.uniform2f(at.size, ...outer)
    const z = lens || v
    gl.uniform4f(at.lens, (z[0] - v[0]) / v[2], (z[1] - v[1]) / v[3], z[2] / v[2], z[3] / v[3])
    gl.uniform4f(at.focus, (focus.x - z[0]) / z[2], (focus.y - z[1]) / z[3], focus.size / z[3], focus.dark)
    gl.uniform4f(at.flash, ...flash)
    gl.uniform1f(at.bloom, eye.bloom || 0)
    whole()
  }
  return { shed, slide, wet, far, back, front, resize, addSheet, dropSheet, begin, quad, light, onGlass, finish, flush, has: name => !!sheets[name] }
}
