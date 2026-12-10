// Lapisan 3D untuk video HyperFrames. Setiap babak memanggil V3D.setup(canvas, jenis, tempoh) -> render(t).
// render(t) ialah fungsi tulen masa babak (t saat), tanpa rawak dan tanpa jam sendiri.
import * as THREE from "three";
import { COL, makeGerm, makeHand, bubbleMat } from "./models.js";

const hash = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const ease = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
const GC = [COL.lime, COL.cor, COL.sun, 0x9b7bff];

function base(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(canvas.width, canvas.height, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(32, canvas.width / canvas.height, 0.1, 100); cam.position.set(0, 0.3, 12);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x0b5d5e, 1.7));
  const key = new THREE.DirectionalLight(0xfff2dd, 2.6); key.position.set(4, 6, 7); scene.add(key);
  const rim = new THREE.DirectionalLight(0x7fd3e6, 1.6); rim.position.set(-6, 2, -4); scene.add(rim);
  const pm = new THREE.PMREMGenerator(renderer), env = new THREE.Scene();
  env.add(new THREE.Mesh(new THREE.SphereGeometry(10, 16, 12), new THREE.MeshBasicMaterial({ color: 0x5fb7b3, side: THREE.BackSide })));
  const l = new THREE.Mesh(new THREE.SphereGeometry(2, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffffff })); l.position.set(5, 6, 5); env.add(l);
  scene.environment = pm.fromScene(env, 0.04).texture;
  // soft contact shadow
  const sh = new THREE.Mesh(new THREE.CircleGeometry(1.8, 48), new THREE.MeshBasicMaterial({ color: 0x002222, transparent: true, opacity: 0.22 }));
  sh.rotation.x = -Math.PI / 2; sh.position.y = -2.55; sh.scale.set(1.4, 0.6, 1); scene.add(sh);
  return { renderer, scene, cam, sh };
}

function bubbles(scene, n, seed, area = [3.4, 3, 1.6]) {
  const geo = new THREE.SphereGeometry(1, 32, 24), mat = bubbleMat(), arr = [];
  for (let i = 0; i < n; i++) { const b = new THREE.Mesh(geo, mat); scene.add(b); arr.push(b); }
  return (t, rate = 1, vis = 1) => arr.forEach((b, i) => {
    const h = hash(i + seed), h2 = hash(i * 3 + seed), spd = (0.45 + h * 0.5) * rate, span = area[1] * 2 + 1.5;
    const y = ((t * spd + h2 * span) % span) - area[1] - 0.75;
    b.position.set((h * 2 - 1) * area[0] + Math.sin(t * 1.3 + i) * 0.25, y, (h2 - 0.5) * area[2]);
    b.scale.setScalar((0.1 + hash(i + 9 + seed) * 0.26) * vis);
  });
}

function germSet(scene, n, r0 = 0.32) {
  const gs = [];
  for (let i = 0; i < n; i++) { const g = makeGerm(GC[i % GC.length], r0 + (i % 3) * 0.06); scene.add(g); gs.push(g); }
  return gs;
}
function wobble(g, t, i) {
  g.rotation.y = Math.sin(t * 0.9 + i) * 0.6; g.rotation.z = Math.sin(t * 1.4 + i) * 0.22;
  g.userData.body.scale.set(1 + Math.sin(t * 3.2 + i) * 0.05, 1 - Math.sin(t * 3.2 + i) * 0.05, 1);
}
// points on palm/fingers (hand local space)
const HANDPTS = [[-0.3, 0.2, 0.32], [0.35, -0.2, 0.32], [-0.2, 1.35, 0.25], [0.18, 1.5, 0.25], [0.55, 1.2, 0.22], [0.1, -0.45, 0.32], [-0.6, 1.1, 0.22]];

function makeBottle() {
    const b = new THREE.Group();
    const glass = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.1, transmission: 0.6, thickness: 0.3, transparent: true, opacity: 0.85 });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 1.5, 32), glass); b.add(body);
    const milk = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.9, 32), new THREE.MeshStandardMaterial({ color: 0xfffaf0, roughness: 0.4 })); milk.position.y = -0.28; b.add(milk);
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.25, 32), new THREE.MeshStandardMaterial({ color: COL.sun, roughness: 0.4 })); ring.position.y = 0.85; b.add(ring);
    const teat = new THREE.Mesh(new THREE.SphereGeometry(0.28, 24, 16), new THREE.MeshStandardMaterial({ color: 0xf3c38f, roughness: 0.5 })); teat.scale.y = 1.5; teat.position.y = 1.2; b.add(teat);
    return b;
}

const KINDS = {
  // P1: tangan, buih dan kuman berlegar
  intro(S, D) {
    const hand = makeHand(); hand.scale.setScalar(1.35); S.scene.add(hand);
    const gs = germSet(S.scene, 6), bub = bubbles(S.scene, 14, 3);
    return t => {
      const k = ease(t / 1.2);
      hand.position.set(0, -0.4 - (1 - k) * 3, 0); hand.rotation.y = Math.sin(t * 0.55) * 0.6; hand.rotation.z = Math.sin(t * 0.4) * 0.06;
      gs.forEach((g, i) => { const a = i / gs.length * Math.PI * 2 + t * 0.35; g.position.set(Math.cos(a) * 2.0, Math.sin(a * 1.3) * 1.2 + 0.4, Math.sin(a) * 1.2); g.scale.setScalar(ease((t - 0.4 - i * 0.15) / 0.6)); wobble(g, t, i); });
      bub(t, 1, k);
    };
  },
  // A2: kuman melompat ke tangan
  transfer(S, D) {
    const hand = makeHand(); hand.scale.setScalar(1.35); hand.position.y = -0.4; S.scene.add(hand);
    const gs = germSet(S.scene, 6, 0.24), tmp = new THREE.Vector3();
    return t => {
      hand.rotation.y = Math.sin(t * 0.5) * 0.45; hand.updateMatrixWorld();
      gs.forEach((g, i) => {
        const p0 = new THREE.Vector3(3.4 + hash(i) * 1.2, -1.6 + hash(i + 4) * 3.4, 0.5);
        const p1 = tmp.set(...HANDPTS[i]).applyMatrix4(hand.matrixWorld);
        const s = 1.2 + i * (D - 4) / gs.length / 1.6, k = ease((t - s) / 1.1);
        g.position.lerpVectors(p0, p1, k); g.position.y += Math.sin(k * Math.PI) * 1.2;
        g.scale.setScalar(0.85 + Math.sin(k * Math.PI) * 0.25); wobble(g, t, i);
      });
    };
  },
  // A3: buih sabun menanggalkan kuman
  wash(S, D) {
    const hand = makeHand(); hand.scale.setScalar(1.35); hand.position.y = -0.4; S.scene.add(hand);
    const gs = germSet(S.scene, 7, 0.24), bub = bubbles(S.scene, 22, 7, [2.4, 3, 1.4]), tmp = new THREE.Vector3();
    const spark = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), new THREE.MeshStandardMaterial({ color: COL.sun, emissive: COL.sun, emissiveIntensity: 0.9 }));
    const sparks = [0, 1, 2].map(i => { const m = spark.clone(); S.scene.add(m); return m; });
    return t => {
      hand.rotation.y = Math.sin(t * 0.8) * 0.5; hand.updateMatrixWorld();
      const foam = ease((t - 0.8) / 2);
      bub(t, 1.1, foam);
      gs.forEach((g, i) => {
        const off = 2.6 + i * (D - 6) / gs.length, k = ease((t - off) / 0.9);
        tmp.set(...HANDPTS[i % HANDPTS.length]).applyMatrix4(hand.matrixWorld);
        g.position.copy(tmp); g.position.x += k * 2.2 * (i % 2 ? 1 : -1); g.position.y -= k * 1.6;
        g.scale.setScalar(Math.max(0.001, 1 - k) * (1 + k * 0.4)); wobble(g, t, i);
      });
      const clean = ease((t - (D - 3)) / 1);
      sparks.forEach((m, i) => { m.position.set([-0.9, 0.7, 0.1][i], [1.9, 1.5, 0.4][i], 1); m.scale.setScalar(clean * (0.8 + 0.3 * Math.sin(t * 6 + i))); m.rotation.y = t * 2 + i; });
    };
  },
  // D3: kuman membiak pada suhu bilik
  multiply(S, D) {
    const N = 32, gs = germSet(S.scene, N, 0.26);
    const pos = [new THREE.Vector3(0, 0, 0)];
    for (let i = 1; i < N; i++) { const a = i * 2.399, r = 0.75 * Math.sqrt(i); pos.push(new THREE.Vector3(Math.cos(a) * r * 1.1, Math.sin(a) * r * 0.72, (hash(i) - 0.5) * 1.2)); }
    const per = Math.max(1.4, (D - 3) / 5.5);
    return t => {
      const gen = (t - 1) / per; // generations elapsed
      gs.forEach((g, i) => {
        const born = i === 0 ? -1 : Math.floor(Math.log2(i)), parent = i === 0 ? 0 : i - (1 << born);
        const k = i === 0 ? ease((t - 0.2) / 0.6) : ease((gen - born) / 0.6);
        g.position.lerpVectors(pos[parent], pos[i], k); g.scale.setScalar(k > 0 ? 0.35 + 0.65 * k : 0.001); wobble(g, t, i);
      });
      S.cam.position.z = 8 + Math.min(4, Math.max(0, gen) * 0.8);
    };
  },

  // B2 / C2: kuman hinggap pada botol dan puting
  bottle(S, D) {
    const bottle = makeBottle(); bottle.scale.setScalar(1.5); bottle.position.y = -0.5; S.scene.add(bottle);
    const gs = germSet(S.scene, 6, 0.22), tmp = new THREE.Vector3();
    const PTS = [[0, 1.25, 0.25], [0.3, 0.9, 0.38], [-0.4, 0.2, 0.36], [0.42, -0.3, 0.3], [-0.3, -0.6, 0.38], [0.1, 0.4, 0.46]];
    return t => {
      bottle.rotation.y = Math.sin(t * 0.5) * 0.5; bottle.updateMatrixWorld();
      gs.forEach((g, i) => {
        const p0 = new THREE.Vector3((i % 2 ? 1 : -1) * (3 + hash(i) * 0.8), -1.5 + hash(i + 2) * 3.5, 0.6);
        const p1 = tmp.set(...PTS[i]).applyMatrix4(bottle.matrixWorld);
        const s = 1 + i * (D - 4) / gs.length / 1.5, k = ease((t - s) / 1.2);
        g.position.lerpVectors(p0, p1, k); g.position.y += Math.sin(k * Math.PI) * 0.9; wobble(g, t, i);
      });
    };
  },
  // E6: kuman berpindah antara botol, mainan dan sudu
  spread(S, D) {
    const objs = [];
    const bottle = makeBottle();
    const toy = new THREE.Group();
    [0xe8553f, 0xffc93c, 0x3fa7d6].forEach((c, i) => { const s = new THREE.Mesh(new THREE.SphereGeometry(0.6, 32, 24, i * 2.094, 2.094), new THREE.MeshStandardMaterial({ color: c, roughness: 0.35 })); toy.add(s); });
    const spoon = new THREE.Group(); const steel = new THREE.MeshStandardMaterial({ color: 0xdfe6ea, metalness: 0.8, roughness: 0.3 });
    const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.38, 24, 16), steel); bowl.scale.set(1, 0.35, 1.3); spoon.add(bowl);
    const handle = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 1.3, 4, 12), steel); handle.rotation.x = Math.PI / 2; handle.position.z = -1; spoon.add(handle); spoon.rotation.set(0.6, 0.6, 0);
    const hand = makeHand(); hand.scale.setScalar(0.75);
    [[bottle, -1.6, 1.0], [toy, 1.6, 1.1], [spoon, 1.5, -1.5], [hand, -1.5, -1.5]].forEach(([o, x, y]) => { o.position.set(x, y, 0); S.scene.add(o); objs.push(o); });
    const gs = germSet(S.scene, 5, 0.2);
    const hop = 1.6;
    return t => {
      objs.forEach((o, i) => { o.rotation.y = Math.sin(t * 0.6 + i) * 0.5 + (o === spoon ? 0.6 : 0); o.scale.setScalar((o === hand ? 0.75 : 1) * ease((t - i * 0.25) / 0.6)); });
      gs.forEach((g, i) => {
        const tt = Math.max(0, t - 1.2 - i * 0.6), step = Math.floor(tt / hop), f = ease((tt % hop) / (hop * 0.6));
        const a = objs[(step + i) % 4].position, b = objs[(step + i + 1) % 4].position;
        g.position.lerpVectors(a, b, f); g.position.y += Math.sin(f * Math.PI) * 1.1 + 0.6; g.position.z = 0.8;
        g.scale.setScalar(ease((t - 1 - i * 0.6) / 0.4)); wobble(g, t, i);
      });
    };
  }
};

export function setup(canvas, kind, D) {
  const S = base(canvas), f = KINDS[kind](S, D);
  return t => { f(t); S.renderer.render(S.scene, S.cam); };
}
window.V3D = { setup };
