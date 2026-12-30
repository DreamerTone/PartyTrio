// The few WebGL 2 helpers everything else is built on.
function makeGl(gl) {
  gl.disable(gl.DITHER)
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE)
  function shader(type, source) {
    const s = gl.createShader(type)
    gl.shaderSource(s, source)
    gl.compileShader(s)
    return s
  }
  function program(vs, fs, samplers = []) {
    const p = gl.createProgram(), f = shader(gl.FRAGMENT_SHADER, fs), v = shader(gl.VERTEX_SHADER, vs)
    gl.attachShader(p, v)
    gl.attachShader(p, f)
    gl.linkProgram(p)
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getShaderInfoLog(v) || gl.getShaderInfoLog(f) || gl.getProgramInfoLog(p))
    gl.useProgram(p)
    const places = {}
    const at = name => places[name] ??= gl.getUniformLocation(p, name)
    samplers.forEach((name, i) => gl.uniform1i(at(name), i))
    return { p, at }
  }
  function texture(width, height, data, filter = gl.NEAREST, wrap = gl.CLAMP_TO_EDGE) {
    const t = gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D, t)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, data)
    return t
  }
  function target(count, filter = gl.LINEAR) {
    const fbo = gl.createFramebuffer(), t = { width: 1, height: 1, fbo }
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo)
    t.textures = Array.from({ length: count }, () => texture(1, 1, null, filter))
    gl.drawBuffers(t.textures.map((image, i) => {
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, image, 0)
      return gl.COLOR_ATTACHMENT0 + i
    }))
    return t
  }
  function fit(t, width, height) {
    if (t.width === width && t.height === height) return
    Object.assign(t, { width, height })
    for (const image of t.textures) {
      gl.bindTexture(gl.TEXTURE_2D, image)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)
    }
  }
  // Many rectangles at once. Every one is a row of `parts` groups of four numbers.
  function quads(parts) {
    const vao = gl.createVertexArray(), buffer = gl.createBuffer(), row = parts * 16
    gl.bindVertexArray(vao)
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
    for (let i = 0; i < parts; i++) {
      gl.enableVertexAttribArray(i)
      gl.vertexAttribPointer(i, 4, gl.FLOAT, false, row, i * 16)
      gl.vertexAttribDivisor(i, 1)
    }
    gl.bindVertexArray(null)
    return {
      fill(data, count) {
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
        gl.bufferData(gl.ARRAY_BUFFER, data, gl.STREAM_DRAW, 0, count * parts * 4)
      },
      draw(first, count) {
        gl.bindVertexArray(vao)
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
        for (let i = 0; i < parts; i++) gl.vertexAttribPointer(i, 4, gl.FLOAT, false, row, first * row + i * 16)
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count)
        gl.bindVertexArray(null)
      }
    }
  }
  function pass({ p }, t, inputs) {
    gl.useProgram(p)
    gl.bindFramebuffer(gl.FRAMEBUFFER, t.fbo)
    gl.viewport(0, 0, t.width, t.height)
    inputs.forEach((image, i) => {
      gl.activeTexture(gl.TEXTURE0 + i)
      gl.bindTexture(gl.TEXTURE_2D, image)
    })
  }
  return { program, texture, target, fit, quads, pass }
}
