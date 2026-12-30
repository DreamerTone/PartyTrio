#version 300 es
// One picture from the atlas on whole art pixels. The canvas runs from top to
// bottom until the very last pass turns it over.
layout(location=0) in vec4 spot; // left, top, width, height
layout(location=1) in vec4 cut;  // the same in the atlas
layout(location=2) in vec4 bend; // how it is bent, see sprite.frag
layout(location=3) in vec4 look; // mirrored, distance, white, faded
uniform vec2 size;
flat out vec4 vSpot, vCut, vBend, vLook;
flat out ivec3 direct;
void main() {
  vec2 corner = vec2(gl_VertexID & 1, gl_VertexID >> 1);
  // The shack, body and most small pictures are unmodified atlas cuts.
  // Compute their source offset once per vertex instead of per pixel.
  direct = ivec3(ivec2(cut.xy - spot.xy),
    int(bend.x == 0. && look.x == 0. && look.z == 0. && look.w == 0.));
  vSpot = spot;
  vCut = cut;
  vBend = bend;
  vLook = look;
  gl_Position = vec4((spot.xy + corner * spot.zw) / size * 2. - 1., 0., 1.);
}
