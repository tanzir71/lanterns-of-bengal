// Test fixture: a banana plant about 3 m tall: a tapered pseudostem, eight arching leaves, a bunch.
import { PAL, part, at, rng } from './_kit.mjs';

function leaf(THREE, name, len, wid, rand) {
  // A leaf blade bent down along its length: a strip of quads with a midrib colour step.
  const seg = 6, pos = [], idx = [];
  for (let i = 0; i <= seg; i++) {
    const t = i / seg, x = t * len, droop = -0.55 * t * t * len, w = wid * Math.max(0.08, Math.sin(Math.PI * Math.min(0.97, t * 1.1 + 0.05))) * (0.9 + 0.2 * rand());
    pos.push(x, droop + w * 0.15, -w / 2, x, droop, 0, x, droop + w * 0.15, w / 2);
    if (i < seg) { const a = i * 3; idx.push(a, a + 3, a + 1, a + 1, a + 3, a + 4, a + 1, a + 4, a + 2, a + 2, a + 4, a + 5); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  const m = part(THREE, name, g, PAL.leaf, 0);
  m.children[0].material.side = THREE.DoubleSide;
  return m;
}

export default function build(THREE, opts = {}) {
  const rand = rng(opts.seed ?? 1);
  const root = new THREE.Group();
  root.add(at(part(THREE, 'stem', new THREE.CylinderGeometry(0.09, 0.15, 2.65, 10), PAL.stem, 0.02, true), 0, 1.325, 0));
  root.add(at(part(THREE, 'stem-base', new THREE.CylinderGeometry(0.16, 0.2, 0.25, 10), PAL.leafDark, 0.02, true), 0, 0.125, 0));
  for (let k = 0; k < 8; k++) {
    const yaw = (k / 8) * Math.PI * 2 + rand() * 0.3, len = 1.05 + rand() * 0.25;
    const l = leaf(THREE, `leaf${k}`, len, 0.42, rand);
    l.position.set(0, 2.55 + rand() * 0.1, 0);
    l.rotation.set(1.1, yaw, 0.35 + rand() * 0.35, 'YZX');
    root.add(l);
  }
  root.add(at(part(THREE, 'bunch', new THREE.SphereGeometry(0.16, 8, 6).scale(1, 1.5, 1), PAL.leafDark, 0.015), 0.2, 2.2, 0.05));
  return root;
}
