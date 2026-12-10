// Animasi 3D portal CME: tangan, buih sabun dan kuman (Three.js).
// Bina: tools/3d/build.sh -> js/kuman3d.js (satu fail, three dipangkas).
import * as THREE from "three";

const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
import { COL, noise3, makeGerm, makeHand, bubbleMat } from "./models.js";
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
