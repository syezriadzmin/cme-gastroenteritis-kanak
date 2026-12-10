// Animasi 3D portal CME: tangan, buih sabun dan kuman (Three.js).
// Bina: tools/3d/build.sh -> js/kuman3d.js (satu fail, three dipangkas).
import * as THREE from "three";

const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const COL = { teal: 0x0b5d5e, sun: 0xffc93c, cor: 0xe8553f, lime: 0x8fd14f, skin: 0xd8946c };

function noise3(x, y, z) { return Math.sin(x * 3.1 + y * 1.7) * Math.cos(y * 2.3 + z * 2.9) * Math.sin(z * 1.9 + x * 2.2); }

function makeGerm(color, r = 1) {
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

function makeHand() {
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

function bubbleMat() {
  return new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, transmission: 0.92, thickness: 0.05, ior: 1.2, iridescence: 1, iridescenceIOR: 1.35, iridescenceThicknessRange: [150, 500], transparent: true, opacity: 0.55, envMapIntensity: 1 });
}

/**
 * mount(el, mode)  mode: "hero" (tangan + buih + kuman) | "germs" (kuman sahaja, kecil) | "win" (buih meraikan)
 */
export function mount(el, mode = "hero") {
  let ok = true;
  try { const c = document.createElement("canvas"); ok = !!(c.getContext("webgl2") || c.getContext("webgl")); } catch (e) { ok = false; }
  if (!ok) return null;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  el.appendChild(renderer.domElement);
  renderer.domElement.style.cssText = "width:100%;height:100%;display:block;touch-action:pan-y";
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(35, 2, 0.1, 100); cam.position.set(0, 0.3, 9);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x0b5d5e, 1.6));
  const key = new THREE.DirectionalLight(0xffffff, 2.4); key.position.set(3, 5, 6); scene.add(key);
  const rim = new THREE.DirectionalLight(0xffc93c, 1.4); rim.position.set(-5, 2, -3); scene.add(rim);
  // simple env for bubble reflections
  const pm = new THREE.PMREMGenerator(renderer); const envScene = new THREE.Scene();
  envScene.add(new THREE.Mesh(new THREE.SphereGeometry(10, 16, 12), new THREE.MeshBasicMaterial({ color: 0x7fd3e6, side: THREE.BackSide })));
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(2, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffffff })); lamp.position.set(5, 6, 5); envScene.add(lamp);
  scene.environment = pm.fromScene(envScene, 0.04).texture;

  const germs = [], bubbles = [], bm = bubbleMat(), bgeo = new THREE.SphereGeometry(1, 32, 24);
  let hand = null;
  const colors = [COL.lime, COL.cor, COL.sun, 0x9b7bff];
  const W = () => (cam.aspect * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * cam.position.z);
  if (mode === "hero") { hand = makeHand(); hand.scale.setScalar(1.25); hand.position.set(0, -0.35, 0); scene.add(hand); }
  const nG = mode === "win" ? 0 : mode === "germs" ? 5 : 7;
  for (let i = 0; i < nG; i++) {
    const gm = makeGerm(colors[i % colors.length], 0.32 + (i % 3) * 0.08);
    gm.userData.seed = i * 1.7 + 0.3; gm.userData.life = 1; gm.userData.home = new THREE.Vector3();
    scene.add(gm); germs.push(gm);
  }
  const nB = mode === "germs" ? 6 : mode === "win" ? 26 : 16;
  for (let i = 0; i < nB; i++) { const b = new THREE.Mesh(bgeo, bm); b.userData = { seed: i * 2.3, spd: 0.5 + (i % 5) * 0.12 }; resetBubble(b, true); scene.add(b); bubbles.push(b); }
  function resetBubble(b, initial) {
    const w = W(); const s = 0.12 + Math.random() * (mode === "win" ? 0.35 : 0.28);
    b.scale.setScalar(s); b.position.set((Math.random() * 2 - 1) * w * 0.95, initial ? (Math.random() * 2 - 1) * 3 : -3.6 - Math.random() * 2, (Math.random() - 0.5) * 2);
  }
  function placeGerms() {
    const w = W();
    germs.forEach((g, i) => {
      const a = i / germs.length * Math.PI * 2 + 0.4;
      const rx = mode === "hero" ? Math.min(w * 0.8, 3.6) : w * 0.8;
      g.userData.home.set(Math.cos(a) * rx, Math.sin(a) * 1.35 + 0.15, Math.sin(a * 2) * 0.6);
      g.position.copy(g.userData.home);
    });
  }
  // pointer: germs shy away; tap pops a germ
  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2(9, 9);
  const toNdc = e => { const r = renderer.domElement.getBoundingClientRect(); ptr.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); };
  renderer.domElement.addEventListener("pointermove", toNdc);
  renderer.domElement.addEventListener("pointerleave", () => ptr.set(9, 9));
  renderer.domElement.addEventListener("pointerdown", e => {
    toNdc(e); ray.setFromCamera(ptr, cam);
    const hit = ray.intersectObjects(germs.map(g => g.userData.body), false)[0];
    if (hit) { const g = germs.find(x => x.userData.body === hit.object); if (g && g.userData.life > 0.99) g.userData.life = 0.999; }
  });
  function resize() {
    const w = el.clientWidth || 300, h = el.clientHeight || 200;
    renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); placeGerms();
  }
  new ResizeObserver(resize).observe(el); resize();
  let visible = true, raf = 0, last = performance.now(), t = 0;
  new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible && !raf && !reduce) { last = performance.now(); loop(last); } }, { threshold: 0.01 }).observe(el);
  document.addEventListener("visibilitychange", () => { if (!document.hidden && visible && !raf && !reduce) { last = performance.now(); loop(last); } });
  const tmp = new THREE.Vector3();
  function step(dt) {
    t += dt;
    if (hand) { hand.rotation.y = Math.sin(t * 0.6) * 0.55; hand.rotation.z = Math.sin(t * 0.4) * 0.08; hand.position.y = -0.35 + Math.sin(t * 1.1) * 0.08; }
    ray.setFromCamera(ptr, cam);
    germs.forEach(g => {
      const u = g.userData, s = u.seed;
      if (u.life < 1) { u.life -= dt * 1.8; if (u.life <= 0) { u.life = 1; } }
      const sc = u.life < 1 ? Math.max(0.001, u.life) * (1 + (1 - u.life) * 0.6) : 1;
      g.scale.setScalar(sc);
      tmp.copy(u.home); tmp.x += Math.sin(t * 0.7 + s) * 0.35; tmp.y += Math.cos(t * 0.9 + s * 1.3) * 0.28;
      // shy from pointer
      const d = ray.ray.distanceToPoint(g.position); if (d < 1.2) { const away = g.position.clone().sub(ray.ray.closestPointToPoint(g.position, new THREE.Vector3())).normalize().multiplyScalar((1.2 - d) * 0.9); tmp.add(away); }
      g.position.lerp(tmp, Math.min(1, dt * 3));
      g.rotation.y = Math.sin(t * 0.8 + s) * 0.6; g.rotation.z = Math.sin(t * 1.3 + s) * 0.25;
      u.body.scale.set(1 + Math.sin(t * 3 + s) * 0.04, 1 - Math.sin(t * 3 + s) * 0.04, 1);
    });
    const top = 3.8;
    bubbles.forEach(b => {
      const u = b.userData; b.position.y += dt * u.spd * (mode === "win" ? 1.3 : 0.8); b.position.x += Math.sin(t * 1.4 + u.seed) * dt * 0.25;
      if (b.position.y > top) resetBubble(b, false);
      if (mode === "hero") germs.forEach(g => { if (g.userData.life > 0.99 && g.position.distanceTo(b.position) < b.scale.x + 0.35 && Math.random() < 0.02) g.userData.life = 0.999; });
    });
  }
  function loop(now) {
    if (!visible || document.hidden) { raf = 0; return; }
    const dt = Math.min(0.05, (now - last) / 1000); last = now; step(dt); renderer.render(scene, cam); raf = requestAnimationFrame(loop);
  }
  if (reduce) { step(0.016); renderer.render(scene, cam); } else loop(last);
  return { renderer };
}
window.Kuman3D = { mount };
document.dispatchEvent(new Event("kuman3d-ready"));
