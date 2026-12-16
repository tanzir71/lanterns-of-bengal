import { DoubleSide, ShaderMaterial, type Texture } from 'three'

export function sprites(map: Texture, cutout: boolean, pages:Texture[]=[]) {
  // Static sampler names keep WebGL2 implementations without dynamic sampler
  // indexing on the same draw path. The instance order still controls alpha.
  const maps=[map,...pages]
  const declarations=maps.map((_,i)=>'uniform sampler2D sheet'+i+';').join('\n')
  const selectors=maps.map((_,i)=>'if (page < '+(i+.5)+') return samplePage(sheet'+i+', dx, dy);').join('\n')
  return new ShaderMaterial({
    uniforms: Object.fromEntries(maps.map((value,i)=>['sheet'+i,{value}])) ,
    transparent: !cutout, depthWrite: cutout, depthTest: true, side: DoubleSide, forceSinglePass: true,
    premultipliedAlpha: !cutout, alphaTest: cutout ? .5 : 0,
    vertexShader: `
      attribute vec4 pose, extent, rect, colour;
      attribute float kind, period, sheet;
      attribute vec2 flow;
      varying float vanish;
      varying float page;
      varying vec2 lookup;
      varying vec4 tileBounds;
      varying vec4 tint;
      void main() {
        vec2 p = (uv - extent.zw) * extent.xy;
        p.x += uv.y * flow.x;
        vanish = flow.y;
        float c = cos(pose.w), s = sin(pose.w);
        p = mat2(c, -s, s, c) * p;
        vec4 mv = viewMatrix * vec4(pose.xyz, 1.);
        if (kind > 3.5) mv += viewMatrix * vec4(0., p.y, -p.x, 0.);
        else if (kind > 2.5) mv.xy += p;
        else {
          vec3 delta = kind < .5 ? vec3(p, 0.) : vec3(p.x, 0., -p.y);
          mv += viewMatrix * vec4(delta, 0.);
        }
        gl_Position = projectionMatrix * mv;
        tileBounds = period > 0. ? rect : vec4(0.);
        lookup = period > 0. ? uv * abs(extent.xy) / period : rect.xy + uv * rect.zw;
        tint = colour;
        page = sheet;
      }`,
    fragmentShader: `
      ${declarations}
      varying float vanish;
      varying float page;
      varying vec2 lookup;
      varying vec4 tileBounds;
      varying vec4 tint;
      vec4 samplePage(sampler2D atlas, vec2 dx, vec2 dy) {
        // Differentiate the continuous coordinates before wrapping a repeated
        // texture, so a seam does not select a much blurrier mip level.
        vec2 coord = lookup;
        if (tileBounds.z > 0.) {
          vec2 edge = .5 / vec2(textureSize(atlas, 0));
          coord = tileBounds.xy + clamp(fract(lookup) * tileBounds.zw, edge, tileBounds.zw - edge);
        }
        return textureGrad(atlas,coord,dx,dy);
      }
      vec4 spriteTexel() {
        vec2 scale = tileBounds.z > 0. ? tileBounds.zw : vec2(1.);
        vec2 dx = dFdx(lookup) * scale, dy = dFdy(lookup) * scale;
        ${selectors}
        return vec4(0.);
      }
      void main() {
        vec4 src = spriteTexel();
        float a = src.a * tint.a;
        if (vanish > 0.) {
          vec2 cell = floor(lookup * 720.);
          float grain = fract(52.982 * fract(dot(cell, vec2(.06711,.00584))));
          a *= smoothstep(vanish - .18, vanish + .03, grain);
        }
        if (a < ${cutout ? '0.5' : '0.003'}) discard;
        vec3 col = sRGBTransferEOTF(vec4(src.rgb / max(src.a, .001), 1.)).rgb;
        col *= sRGBTransferEOTF(vec4(tint.rgb, 1.)).rgb;
        vec3 encoded = linearToOutputTexel(vec4(col, 1.)).rgb;
        gl_FragColor = ${cutout ? 'vec4(encoded, 1.)' : 'vec4(encoded * a, a)'};
      }`,
  })
}
