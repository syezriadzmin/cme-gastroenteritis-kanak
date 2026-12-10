import * as THREE from "three";
export const COL = { teal: 0x0b5d5e, sun: 0xffc93c, cor: 0xe8553f, lime: 0x8fd14f, skin: 0xd8946c };

export function noise3(x, y, z) { return Math.sin(x * 3.1 + y * 1.7) * Math.cos(y * 2.3 + z * 2.9) * Math.sin(z * 1.9 + x * 2.2); }

export function makeGerm(color, r = 1) {
  const g = new THREE.Group();
  const geo = new THREE.IcosahedronGeometry(r, 5);
  const p = geo.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = 1 + 0.09 * noise3(v.x, v.y, v.z); v.multiplyScalar(n); p.setXYZ(i, v.x, v.y, v.z); }
  geo.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.45, metalness: 0.05, emissive: color, emissiveIntensity: 0.12 });
  const body = new THREE.Mesh(geo, mat); g.add(body);
  // spikes with knobbed tips
  const n = 22, stalk = new THREE.CylinderGeometry(0.05 * r, 0.08 * r, 0.42 * r, 8), tip = new THREE.SphereGeometry(0.12 * r, 12, 10);
  const sm = new THREE.InstancedMesh(stalk, mat, n), tm = new THREE.InstancedMesh(tip, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3, emissive: color, emissiveIntensity: 0.25 }), n);
  const up = new THREE.Vector3(0, 1, 0), m = new THREE.Matrix4(), q = new THREE.Quaternion();
  for (let i = 0; i < n; i++) {
    const t = Math.acos(1 - 2 * (i + 0.5) / n), ph = Math.PI * (1 + Math.sqrt(5)) * i;
    const d = new THREE.Vector3(Math.sin(t) * Math.cos(ph), Math.cos(t), Math.sin(t) * Math.sin(ph));
    q.setFromUnitVectors(up, d);
    m.compose(d.clone().multiplyScalar(r * 1.12), q, new THREE.Vector3(1, 1, 1)); sm.setMatrixAt(i, m);
    m.compose(d.clone().multiplyScalar(r * 1.36), q, new THREE.Vector3(1, 1, 1)); tm.setMatrixAt(i, m);
  }
  g.add(sm, tm);
  // cheeky face
  const eyeW = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 }), eyeB = new THREE.MeshStandardMaterial({ color: 0x14202a, roughness: 0.3 });
  [-1, 1].forEach(s => {
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.2 * r, 16, 12), eyeW); e.position.set(0.28 * s * r, 0.18 * r, 0.9 * r); g.add(e);
    const pu = new THREE.Mesh(new THREE.SphereGeometry(0.1 * r, 12, 10), eyeB); pu.position.set(0.3 * s * r, 0.16 * r, 1.07 * r); g.add(pu);
  });
  const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.16 * r, 0.035 * r, 8, 20, Math.PI), eyeB); mouth.position.set(0, -0.12 * r, 0.98 * r); mouth.rotation.z = Math.PI; g.add(mouth);
  g.userData = { body, base: r };
  return g;
}

export function makeHand() {
  const g = new THREE.Group();
  const skin = new THREE.MeshPhysicalMaterial({ color: COL.skin, roughness: 0.55, sheen: 0.6, sheenColor: new THREE.Color(0xffd9c4), clearcoat: 0.15 });
  const palm = new THREE.Mesh(new THREE.CapsuleGeometry(0.62, 0.55, 8, 24), skin); palm.scale.set(1.15, 1, 0.42); g.add(palm);
  const fingers = [[-0.52, 0.95, 0.36, 0.58, 0.18], [-0.18, 1.1, 0.39, 0.72, 0.04], [0.17, 1.08, 0.38, 0.7, -0.05], [0.5, 0.95, 0.34, 0.56, -0.16]];
  fingers.forEach(([x, y, w, l, rz]) => {
    const f = new THREE.Mesh(new THREE.CapsuleGeometry(w * 0.42, l, 8, 16), skin); f.position.set(x, y + l * 0.32, 0); f.rotation.z = rz; g.add(f);
    const nail = new THREE.Mesh(new THREE.SphereGeometry(w * 0.3, 12, 8), new THREE.MeshStandardMaterial({ color: 0xffe6db, roughness: 0.2 }));
    nail.scale.set(1, 1.2, 0.35); nail.position.set(x - Math.sin(rz) * l * 0.8, y + l * 0.78, w * 0.32); g.add(nail);
  });
  const th = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.55, 8, 16), skin); th.position.set(-0.85, 0.05, 0.08); th.rotation.z = 0.85; g.add(th);
  const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.6, 0.5, 32), new THREE.MeshStandardMaterial({ color: COL.teal, roughness: 0.6 })); cuff.scale.z = 0.5; cuff.position.y = -1.05; g.add(cuff);
  return g;
}

export function bubbleMat() {
  return new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, transmission: 0.92, thickness: 0.05, ior: 1.2, iridescence: 1, iridescenceIOR: 1.35, iridescenceThicknessRange: [150, 500], transparent: true, opacity: 0.55, envMapIntensity: 1 });
}

