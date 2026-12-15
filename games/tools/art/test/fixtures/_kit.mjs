// Shared helpers for the code-made test fixtures: palette, seeded random, unlit parts with an
// inverted-hull outline (a dark back-face shell) so baked models carry the art's dark-brown line.
export const PAL = {
  outline: 0x3a2a20, rickshawRed: 0xb8432f, rickshawTeal: 0x2f7f7a, wood: 0x7a5a3c, rubber: 0x2a2624,
  tinGrey: 0x8a9196, tinBlue: 0x5f7d95, tinRust: 0x9a6040, mud: 0xa98a66, clay: 0xa8553a,
  leaf: 0x7da04a, leafDark: 0x5f7f36, stem: 0x9aa65a, cloth: 0xe8dfcc, sand: 0xcdb58a,
};

export function rng(seed) {
  let s = (seed >>> 0) || 1;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// A named mesh with flat unlit colour and an outline shell `line` metres thick. ground: the part
// stands on y = 0, so its shell is lifted to keep the outline from dipping below the ground line.
export function part(THREE, name, geometry, colour, line = 0.02, ground = false) {
  const g = new THREE.Group();
  g.name = name;
  const m = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color: colour }));
  m.name = name;
  g.add(m);
  if (line > 0) {
    geometry.computeBoundingBox();
    const b = geometry.boundingBox, s = new THREE.Vector3();
    b.getSize(s);
    const shell = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color: PAL.outline, side: THREE.BackSide }));
    shell.name = `${name}-line`;
    const c = new THREE.Vector3();
    b.getCenter(c);
    shell.scale.set(1 + (2 * line) / Math.max(s.x, 1e-3), 1 + (2 * line) / Math.max(s.y, 1e-3), 1 + (2 * line) / Math.max(s.z, 1e-3));
    shell.position.copy(c).multiplyScalar(1 - shell.scale.x).setY(c.y * (1 - shell.scale.y) + (ground ? line : 0)).setZ(c.z * (1 - shell.scale.z));
    g.add(shell);
  }
  return g;
}

export function at(obj, x, y, z, rx = 0, ry = 0, rz = 0) {
  obj.position.set(x, y, z);
  obj.rotation.set(rx, ry, rz);
  return obj;
}
