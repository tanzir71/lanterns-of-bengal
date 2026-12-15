// Test fixture: a cycle rickshaw, 2.4 m long, 1.1 m wide, about 1.9 m tall with the hood up.
// Front wheel steers at +x; two rear wheels carry the passenger seat; hood over the seat.
import { PAL, part, at } from './_kit.mjs';

function wheel(THREE, name, r, z) {
  const g = new THREE.Group();
  g.name = name;
  g.add(part(THREE, `${name}-tyre`, new THREE.TorusGeometry(r - 0.025, 0.025, 6, 20), PAL.rubber, 0.006, true));
  for (let k = 0; k < 6; k++) {
    const s = part(THREE, `${name}-spoke${k}`, new THREE.BoxGeometry(2 * r - 0.06, 0.012, 0.012), PAL.tinGrey, 0);
    s.rotation.z = (k * Math.PI) / 6;
    g.add(s);
  }
  g.add(part(THREE, `${name}-hub`, new THREE.CylinderGeometry(0.04, 0.04, 0.08, 10).rotateX(Math.PI / 2), PAL.tinGrey, 0.008));
  g.userData.z = z;
  return g;
}

export default function build(THREE) {
  const root = new THREE.Group();
  const r = 0.33;
  root.add(at(wheel(THREE, 'wheel-front', r, 0), 0.87, r, 0));
  root.add(at(wheel(THREE, 'wheel-rear-left', r, -0.47), -0.62, r, -0.47));
  root.add(at(wheel(THREE, 'wheel-rear-right', r, 0.47), -0.62, r, 0.47));
  root.add(at(part(THREE, 'axle', new THREE.CylinderGeometry(0.02, 0.02, 1.0, 8).rotateX(Math.PI / 2), PAL.rubber, 0), -0.62, r, 0));
  root.add(at(part(THREE, 'frame', new THREE.BoxGeometry(1.55, 0.05, 0.05), PAL.rickshawTeal, 0.01), 0.12, 0.52, 0, 0, 0, 0.12));
  root.add(at(part(THREE, 'fork', new THREE.BoxGeometry(0.04, 0.62, 0.04), PAL.rickshawTeal, 0.008), 0.86, 0.66, 0, 0, 0, 0.08));
  root.add(at(part(THREE, 'handlebar', new THREE.BoxGeometry(0.06, 0.04, 0.55), PAL.rubber, 0.008), 0.84, 0.99, 0));
  root.add(at(part(THREE, 'saddle', new THREE.BoxGeometry(0.26, 0.07, 0.18), PAL.rubber, 0.01), 0.36, 0.98, 0));
  root.add(at(part(THREE, 'saddle-post', new THREE.BoxGeometry(0.04, 0.42, 0.04), PAL.rickshawTeal, 0.008), 0.36, 0.76, 0));
  root.add(at(part(THREE, 'footboard', new THREE.BoxGeometry(0.42, 0.04, 0.9), PAL.wood, 0.012), -0.2, 0.44, 0));
  root.add(at(part(THREE, 'seat-box', new THREE.BoxGeometry(0.62, 0.34, 1.02), PAL.rickshawRed, 0.015), -0.62, 0.62, 0));
  root.add(at(part(THREE, 'seat-cushion', new THREE.BoxGeometry(0.56, 0.1, 0.96), PAL.rickshawTeal, 0.012), -0.6, 0.84, 0));
  root.add(at(part(THREE, 'backrest', new THREE.BoxGeometry(0.1, 0.5, 0.96), PAL.rickshawTeal, 0.012), -0.9, 1.1, 0));
  // Folding hood: a half cylinder shell over the seat, open to the front.
  const hood = new THREE.CylinderGeometry(0.52, 0.52, 1.06, 14, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI / 2);
  root.add(at(part(THREE, 'hood', hood, PAL.rickshawRed, 0.015), -0.66, 1.33, 0, 0, 0, -0.25));
  root.add(at(part(THREE, 'mudguard', new THREE.BoxGeometry(0.5, 0.03, 0.2), PAL.rickshawRed, 0.008), 0.87, 0.67, 0));
  return root;
}

// Named pose for animation-frame bakes: "roll" turns the wheels through one spoke period as t
// goes from 0 to 1 (12 spoke lines 30 degrees apart), so the frames loop.
export function pose(object, name, t) {
  if (name !== 'roll') throw new Error(`unknown pose ${name}`);
  for (const id of ['wheel-front', 'wheel-rear-left', 'wheel-rear-right']) object.getObjectByName(id).rotation.z = (-t * Math.PI) / 6;
}
