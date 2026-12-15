import { AdditiveBlending, DoubleSide, ShaderMaterial, type Texture } from 'three'

export function poolMaterial() {
  return new ShaderMaterial({
    depthWrite: false, depthTest: false, transparent: true,
    blending: AdditiveBlending, side: DoubleSide, forceSinglePass: true,
    vertexShader: `
      attribute vec4 pose, colour, shape;
      varying vec2 coord;
      varying vec4 rgb;
      varying float cone;
      void main() {
        coord = uv * 2. - 1.;
        rgb = colour; cone = shape.y;
        vec2 p = coord * pose.w;
        float c=cos(shape.x), s=sin(shape.x);
        p = mat2(c,-s,s,c) * p;
        vec3 delta = shape.z > .5 ? vec3(p.x, 0., -p.y) : vec3(p, 0.);
        gl_Position = projectionMatrix * viewMatrix * vec4(pose.xyz + delta,1.);
      }`,
    fragmentShader: `
      varying vec2 coord;
      varying vec4 rgb;
      varying float cone;
      void main() {
        float r = length(coord);
        float light = 1. - smoothstep(.02, 1., r);
        if (cone > 0.) light *= smoothstep(cone - .15, cone, coord.y / max(.001,r));
        gl_FragColor = vec4(rgb.rgb * rgb.a * light, 1.);
      }`,
  })
}
export function compositeMaterial(scene: Texture, light: Texture) {
  return new ShaderMaterial({
    uniforms: { base: { value: scene }, lamps: { value: light } },
    depthTest: false, depthWrite: false,
    vertexShader: `varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }`,
    fragmentShader: `
      uniform sampler2D base, lamps;
      varying vec2 v;
      void main() {
        vec3 colour = texture2D(base, v).rgb * texture2D(lamps, v).rgb;
        gl_FragColor = linearToOutputTexel(vec4(colour, 1.));
      }`,
  })
}
