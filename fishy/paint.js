// Draws pictures onto the screen, very many at once. One unit is one pixel of
// the paintings. World things go through the light, screen things on top of it.
function makePaint(gl) {
  const programs = {}, sheets = {}, most = 600, stride = 20, data = new Float32Array(most * stride)
  const corners = gl.createBuffer(), instances = gl.createBuffer(), arrays = gl.createVertexArray(), plain = gl.createVertexArray()
  let count = 0, sheet = null, view = [0, 0, 1536, 1024], width = 0, height = 0, scene, glows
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
  program('plate', 'full.vert', 'plate.frag')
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
  function resize(w, h) {
    if (w === width && h === height) return
    if (scene) for (const t of [scene, ...glows]) t.free()
    width = w
    height = h
    scene = target(w, h)
    const small = n => [Math.max(2, Math.ceil(w / n)), Math.max(2, Math.ceil(h / n))]
    glows = [target(...small(4)), target(...small(4)), target(...small(12)), target(...small(12))]
  }
  function addSheet(name, image, { smooth = true } = {}) {
    sheets[name] && gl.deleteTexture(sheets[name].texture)
    const texture = gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D, texture)
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image)
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
    if (smooth) gl.generateMipmap(gl.TEXTURE_2D)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, smooth ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    sheets[name] = { texture, w: image.width, h: image.height }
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
    const i = count++ * stride, tint = o?.tint, wash = o?.wash
    data[i] = a * sw; data[i + 1] = b * sw; data[i + 2] = c * sh; data[i + 3] = d * sh
    data[i + 4] = x; data[i + 5] = y; data[i + 6] = o?.alpha ?? 1; data[i + 7] = o?.add ? 1 : 0
    data[i + 8] = sx / from.w; data[i + 9] = sy / from.h; data[i + 10] = sw / from.w; data[i + 11] = sh / from.h
    data[i + 12] = tint ? tint[0] : 1; data[i + 13] = tint ? tint[1] : 1; data[i + 14] = tint ? tint[2] : 1; data[i + 15] = 0
    data[i + 16] = wash ? wash[0] : 0; data[i + 17] = wash ? wash[1] : 0; data[i + 18] = wash ? wash[2] : 0; data[i + 19] = wash ? wash[3] : 0
  }

  function begin(rect) {
    view = rect
    gl.bindFramebuffer(gl.FRAMEBUFFER, scene.frame)
    gl.viewport(0, 0, width, height)
  }
  function plate(names, o) {
    flush()
    const at = use('plate')
    gl.disable(gl.BLEND)
    gl.uniform4f(at.view, ...view)
    for (const key of ['time', 'rain', 'change', 'shade', 'wind', 'breath']) gl.uniform1f(at[key], o[key] || 0)
    bind(0, sheets[names.plate].texture, at.plate)
    bind(1, (sheets[names.other] || sheets[names.plate]).texture, at.other)
    bind(2, sheets[names.life].texture, at.life)
    whole()
    glow()
  }
  // The lamps of the painting glow, also over whoever stands in front of them.
  function glow() {
    const pass = (name, to, from, way) => {
      const at = use(name)
      gl.bindFramebuffer(gl.FRAMEBUFFER, to.frame)
      gl.viewport(0, 0, to.w, to.h)
      bind(0, from.texture, at.scene)
      if (way) gl.uniform2f(at.way, way[0] / from.w, way[1] / from.h)
      whole()
    }
    pass('bright', glows[0], scene)
    pass('blur', glows[1], glows[0], [1, 0])
    pass('blur', glows[0], glows[1], [0, 1])
    pass('blur', glows[3], glows[0], [2.4, 0])
    pass('blur', glows[2], glows[3], [0, 1.2])
    pass('blur', glows[3], glows[2], [1.2, 0])
    pass('blur', glows[2], glows[3], [0, 1.2])
    gl.bindFramebuffer(gl.FRAMEBUFFER, scene.frame)
    gl.viewport(0, 0, width, height)
  }
  // Last of all the eye goes to one spot.
  function light(o) {
    flush()
    gl.disable(gl.BLEND)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    gl.viewport(0, 0, width, height)
    const at = use('last'), { focus, flash } = o
    bind(0, scene.texture, at.scene)
    bind(1, glows[0].texture, at.near)
    bind(2, glows[2].texture, at.far)
    gl.uniform2f(at.size, width, height)
    gl.uniform4f(at.focus, (focus.x - view[0]) / view[2], (focus.y - view[1]) / view[3], focus.size / view[3], focus.dark)
    gl.uniform4f(at.flash, ...flash)
    gl.uniform1f(at.bloom, o.bloom || 0)
    whole()
  }
  function onGlass(rect) {
    flush()
    view = rect
  }
  return { resize, addSheet, dropSheet, begin, plate, quad, light, onGlass, flush, has: name => !!sheets[name] }
}
