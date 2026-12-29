// Keep a browser index paired with its gull until it disconnects. Never
// renumber the remaining players when somebody unplugs a controller.
function makeGamepads(inputs, fight, unlock) {
  const controls = inputs[0]
  const slots = [null, null, null]
  const pressed = b => b?.pressed || b?.value > .5 || b === 1 || b === true

  async function rumble(slot) {
    try {
      const motor = slot.pad.vibrationActuator || slot.pad.hapticActuators?.[0]
      if (motor?.playEffect) {
        await motor.playEffect('dual-rumble', { duration: 105, startDelay: 0, strongMagnitude: .68, weakMagnitude: .45 })
      } else await motor?.pulse?.(.65, 105)
    } catch { /* The pad may have disconnected during the hit. */ }
  }
  function leave(id) {
    slots[id] = null
    if (id === 0) {
      controls.pad.direction = 0
      controls.pad.held = false
      controls.rumble = null
    } else {
      inputs[id] = null
      fight.room.local(id, false)
    }
  }
  window.addEventListener('gamepaddisconnected', e => {
    const id = slots.findIndex(slot => slot?.index === e.gamepad.index)
    if (id >= 0) leave(id)
  })

  return () => {
    let pads
    try { pads = navigator.getGamepads?.() } catch { return }
    if (!pads) return
    for (let id = 0; id < 3; id++) {
      const slot = slots[id]
      if (slot && (!fight.room.available(id) ||
          !pads.some((p, i) => p && p.connected !== false && (p.index ?? i) === slot.index))) leave(id)
    }
    for (let i = 0; i < pads.length; i++) {
      const pad = pads[i]
      if (!pad || pad.connected === false) continue
      const index = pad.index ?? i
      const buttons = pad.buttons
      let id = slots.findIndex(slot => slot?.index === index)
      if (id < 0) {
        id = slots.findIndex((slot, i) => !slot && fight.room.available(i))
        if (id < 0 || (id > 0 && !buttons.some(pressed))) continue
        const slot = slots[id] = { index, direction: 0, buttons: 0 }
        if (id > 0) {
          inputs[id] = { direction: 0, held: false, pressed: false, action: false }
          fight.room.local(id, true)
        }
        inputs[id].rumble = () => rumble(slot)
      }
      const slot = slots[id]
      slot.pad = pad
      const axis = pad.axes?.[0] || 0
      const dir = +pressed(buttons[15]) - +pressed(buttons[14]) || (Math.abs(axis) > .33 ? Math.sign(axis) : 0)
      let mask = 0
      for (let i = 0; i < buttons.length; i++) if (pressed(buttons[i])) mask |= 1 << i
      const edges = mask & ~slot.buttons
      const moved = dir && dir !== slot.direction
      slot.direction = dir
      slot.buttons = mask
      const jump = edges & 1, bite = edges & ((1 << 2) | (1 << 3) | (1 << 7))
      if (edges || moved) {
        unlock()
        controls.use('pad')
        if (moved) controls.use('pad', 0)
        if (jump) controls.use('pad', 1)
        if (bite) controls.use('pad', 2)
      }
      const held = id === 0 ? controls.pad : inputs[id]
      held.direction = dir
      held.held = !!(mask & 1)
      if (!controls.playing) {
        if (jump || (edges & (1 << 9))) controls.playSign()
      } else {
        if (jump) inputs[id].pressed = true
        if (bite) inputs[id].action = true
      }
    }
  }
}
