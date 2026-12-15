// Test fixture: a tin-roofed village house, 5 m long, 4 m deep, 3.5 m to the ridge, on an earth plinth.
import { PAL, part, at } from './_kit.mjs';

export default function build(THREE) {
  const root = new THREE.Group();
  root.add(at(part(THREE, 'plinth', new THREE.BoxGeometry(5.0, 0.35, 3.9), PAL.mud, 0.03, true), 0, 0.175, 0));
  root.add(at(part(THREE, 'walls', new THREE.BoxGeometry(4.5, 2.1, 3.4), PAL.tinBlue, 0.03), 0, 1.4, 0));
  root.add(at(part(THREE, 'door', new THREE.BoxGeometry(0.9, 1.75, 0.05), PAL.wood, 0.025), -0.9, 1.225, 1.72));
  root.add(at(part(THREE, 'window', new THREE.BoxGeometry(0.8, 0.6, 0.05), PAL.rubber, 0.025), 1.1, 1.55, 1.72));
  for (let k = 0; k < 4; k++) root.add(at(part(THREE, `window-bar${k}`, new THREE.BoxGeometry(0.03, 0.6, 0.06), PAL.tinGrey, 0), 0.8 + k * 0.2, 1.55, 1.74));
  // Gable roof: two sloped corrugated sheets meeting at the ridge, overhanging the walls.
  const pitch = 0.42, half = 2.0, run = half / Math.cos(pitch);
  for (const side of [-1, 1]) {
    const sheet = new THREE.Group();
    sheet.name = side > 0 ? 'roof-front' : 'roof-back';
    sheet.add(part(THREE, `${sheet.name}-sheet`, new THREE.BoxGeometry(5.0, 0.05, run), PAL.tinGrey, 0.03));
    for (let k = 0; k < 9; k++) sheet.add(at(part(THREE, `${sheet.name}-rib${k}`, new THREE.BoxGeometry(0.05, 0.04, run), PAL.tinRust, 0), -2.2 + k * 0.55, 0.04, 0));
    sheet.position.set(0, 2.45 + Math.sin(pitch) * run / 2, side * (Math.cos(pitch) * run) / 2);
    sheet.rotation.x = side * pitch;
    root.add(sheet);
  }
  const gable = new THREE.Shape([new THREE.Vector2(-1.7, 0), new THREE.Vector2(1.7, 0), new THREE.Vector2(0, 0.8)]);
  for (const x of [-2.25, 2.25]) root.add(at(part(THREE, `gable${x < 0 ? '-left' : '-right'}`, new THREE.ShapeGeometry(gable).rotateY(Math.PI / 2), PAL.tinBlue, 0), x, 2.45, 0));
  return root;
}
