import { DoubleSide, ShaderMaterial, type Texture } from 'three'

export function sprites(map: Texture, cutout: boolean) {
  return new ShaderMaterial({
    uniforms: { atlas: { value: map } },
    transparent: !cutout, depthWrite: cutout, depthTest: true, side: DoubleSide, forceSinglePass: true,
    premultipliedAlpha: !cutout, alphaTest: cutout ? .5 : 0,
    vertexShader: `
      attribute vec4 pose, extent, rect, colour;
      attribute float kind, period;
      varying vec2 lookup;
      varying vec4 tileBounds;
      varying vec4 tint;
      void main() {
        vec2 p = (uv - extent.zw) * extent.xy;
        float c = cos(pose.w), s = sin(pose.w);
        p = mat2(c, -s, s, c) * p;
        vec4 mv = viewMatrix * vec4(pose.xyz, 1.);
        if (kind > 2.5) mv.xy += p;
        else {
          vec3 delta = kind < .5 ? vec3(p, 0.) : vec3(p.x, 0., -p.y);
          mv += viewMatrix * vec4(delta, 0.);
        }
        gl_Position = projectionMatrix * mv;
        tileBounds = period > 0. ? rect : vec4(0.);
        lookup = period > 0. ? uv * abs(extent.xy) / period : rect.xy + uv * rect.zw;
        tint = colour;
      }`,
    fragmentShader: `
      uniform sampler2D atlas;
      varying vec2 lookup;
      varying vec4 tileBounds;
      varying vec4 tint;
      void main() {
        // Repeat only inside this image. Keep bilinear samples off the empty gutter.
        vec2 coord = lookup;
        if (tileBounds.z > 0.) {
          vec2 edge = .5 / vec2(textureSize(atlas, 0));
          coord = tileBounds.xy + clamp(fract(lookup) * tileBounds.zw, edge, tileBounds.zw - edge);
        }
        vec4 src = texture2D(atlas, coord);
        float a = src.a * tint.a;
        if (a < ${cutout ? '0.5' : '0.003'}) discard;
        vec3 col = sRGBTransferEOTF(vec4(src.rgb / max(src.a, .001), 1.)).rgb;
        col *= sRGBTransferEOTF(vec4(tint.rgb, 1.)).rgb;
        vec3 encoded = linearToOutputTexel(vec4(col, 1.)).rgb;
        gl_FragColor = ${cutout ? 'vec4(encoded, 1.)' : 'vec4(encoded * a, a)'};
      }`,
  })
}
