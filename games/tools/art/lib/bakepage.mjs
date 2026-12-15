// The page the bake tool opens in headless Chromium. three is mapped to the installed package; the
// module under test is imported from the tool's own server. Everything is rendered unlit with an
// orthographic camera at a fixed texel density (never fitted to the model), 4x supersampled, onto a
// transparent clear, and read back as raw premultiplied RGBA.
export const BAKE_HTML = `<!DOCTYPE html>
<html><head><meta charset="utf-8"><title>bake</title>
<script type="importmap">{"imports":{"three":"/three/three.module.js","three/addons/":"/three-addons/"}}</script>
</head><body style="margin:0;background:#000">
<canvas id="c"></canvas>
<script type="module">
import * as THREE from 'three';
const ALLOWED = new Set(['MeshBasicMaterial', 'LineBasicMaterial']);

function inspect(root, required) {
  const report = { triangles: 0, meshes: 0, materials: [], lights: [], badTextures: [], nanPositions: 0, degenerate: 0, names: [], floating: [], missingParts: [] };
  const mats = new Set(), boxes = [];
  root.traverse((o) => {
    if (o.isLight) report.lights.push(o.type);
    if (o.name) report.names.push(o.name); // a part may be a named group of meshes (a wheel)
    if (!o.isMesh && !o.isLine && !o.isPoints) return;
    if (o.isMesh) report.meshes++;
    const list = Array.isArray(o.material) ? o.material : [o.material];
    for (const m of list) {
      mats.add(m.type + (m.isNodeMaterial ? ' (node)' : ''));
      for (const k of ['map', 'alphaMap', 'aoMap', 'lightMap', 'envMap', 'specularMap']) {
        const t = m[k];
        if (t && !(t.isCanvasTexture || t.isDataTexture)) report.badTextures.push(k + ' on ' + (o.name || m.type));
      }
    }
    const g = o.geometry, pos = g.attributes.position;
    for (let i = 0; i < pos.array.length; i++) if (!Number.isFinite(pos.array[i])) { report.nanPositions++; }
    if (o.isMesh) {
      const idx = g.index, tri = idx ? idx.count / 3 : pos.count / 3;
      report.triangles += tri;
      const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
      for (let t = 0; t < tri; t++) {
        const i0 = idx ? idx.getX(t * 3) : t * 3, i1 = idx ? idx.getX(t * 3 + 1) : t * 3 + 1, i2 = idx ? idx.getX(t * 3 + 2) : t * 3 + 2;
        a.fromBufferAttribute(pos, i0); b.fromBufferAttribute(pos, i1); c.fromBufferAttribute(pos, i2);
        if (b.sub(a).cross(c.sub(a)).lengthSq() < 1e-14) report.degenerate++;
      }
    }
    boxes.push({ name: o.name || '(unnamed ' + o.type + ')', box: new THREE.Box3().setFromObject(o, true) });
  });
  report.materials = [...mats].sort();
  // Floating parts: a part must reach the ground through a chain of touching bounding boxes.
  const eps = 0.01, n = boxes.length, reach = new Array(n).fill(false), queue = [];
  boxes.forEach((p, i) => { if (p.box.min.y <= eps) { reach[i] = true; queue.push(i); } });
  while (queue.length) {
    const i = queue.shift();
    const bi = boxes[i].box.clone().expandByScalar(eps);
    for (let j = 0; j < n; j++) if (!reach[j] && bi.intersectsBox(boxes[j].box)) { reach[j] = true; queue.push(j); }
  }
  boxes.forEach((p, i) => { if (!reach[i]) report.floating.push(p.name); });
  for (const r of required || []) if (!report.names.includes(r)) report.missingParts.push(r);
  report.disallowedMaterials = report.materials.filter((m) => !ALLOWED.has(m));
  return report;
}

window.__bake = async (spec) => {
  const mod = await import(spec.moduleUrl);
  const build = mod.default;
  if (typeof build !== 'function') throw new Error('module has no default export build(THREE, opts)');
  const out = [];
  const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('c'), alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  // Build every view first: frames of one animation (same camera, heading and pose name) share
  // the union of their bounding boxes, so they share one canvas size and one pivot.
  const built = spec.views.map((v) => {
    const obj = build(THREE, { seed: spec.seed });
    if (v.pose) { if (typeof mod.pose !== 'function') throw new Error('view asks for pose ' + v.pose + ' but the module exports no pose()'); mod.pose(obj, v.pose, v.t || 0); }
    const root = new THREE.Group();
    root.add(obj);
    if (v.heading) root.rotation.y = -v.heading * Math.PI / 180;
    root.updateMatrixWorld(true);
    return { v, root, box: new THREE.Box3().setFromObject(root, true), group: v.camera + '|' + (v.heading || 0) + '|' + (v.pose || v.slug) };
  });
  const unions = new Map();
  for (const b of built) { if (!unions.has(b.group)) unions.set(b.group, b.box.clone()); else unions.get(b.group).union(b.box); }
  for (const { v, root, box: ownBox, group } of built) {
    const scene = new THREE.Scene();
    scene.add(root);
    const info = inspect(root, spec.parts);
    const box = unions.get(group);
    const tpm = spec.texelsPerMetre, ss = spec.supersample, m = spec.marginTexels;
    // Image axes: side = world x right, world y up; top = world z right, world x up.
    const u0 = v.camera === 'top' ? box.min.z : box.min.x, u1 = v.camera === 'top' ? box.max.z : box.max.x;
    const w0 = v.camera === 'top' ? box.min.x : box.min.y, w1 = v.camera === 'top' ? box.max.x : box.max.y;
    const L = Math.floor(u0 * tpm) - m, R = Math.ceil(u1 * tpm) + m, B = Math.floor(w0 * tpm) - m, T = Math.ceil(w1 * tpm) + m;
    const W = R - L, H = T - B;
    if (W * ss > 8192 || H * ss > 8192) throw new Error('view ' + v.slug + ' would be ' + W + 'x' + H + ' texels; too large');
    const cam = new THREE.OrthographicCamera(L / tpm, R / tpm, T / tpm, B / tpm, 0.01, 1000);
    if (v.camera === 'top') { cam.up.set(1, 0, 0); cam.position.set(0, box.max.y + 50, 0); }
    else { cam.up.set(0, 1, 0); cam.position.set(0, 0, box.max.z + 50); }
    cam.lookAt(cam.position.x, v.camera === 'top' ? 0 : cam.position.y, v.camera === 'top' ? cam.position.z : 0);
    cam.updateProjectionMatrix();
    renderer.setSize(W * ss, H * ss, false);
    renderer.clear();
    renderer.render(scene, cam);
    const gl = renderer.getContext();
    const px = new Uint8Array(W * ss * H * ss * 4);
    gl.readPixels(0, 0, W * ss, H * ss, gl.RGBA, gl.UNSIGNED_BYTE, px);
    let s = '';
    for (let i = 0; i < px.length; i += 0x8000) s += String.fromCharCode.apply(null, px.subarray(i, i + 0x8000));
    out.push({ slug: v.slug, width: W * ss, height: H * ss, pixels: btoa(s), pivot: { x: -L, y: T }, bbox: { min: ownBox.min.toArray(), max: ownBox.max.toArray() }, info, gl: renderer.getContext().getParameter(renderer.getContext().VERSION) });
    renderer.renderLists.dispose();
  }
  renderer.dispose();
  return out;
};
window.__ready = true;
</script></body></html>`;
