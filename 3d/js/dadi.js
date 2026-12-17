// Dadi 3D con fisica vera (three.js + cannon-es)
import * as THREE from 'three';
import * as CANNON from '../vendor/cannon-es.js';
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';

const COLORI = {
  osso: {corpo: 0xe9dcc0, num: '#6a0f0f', rough: .38},
  oro: {corpo: 0xd9a93a, num: '#2a1405', rough: .3, metal: .5},
  scuro: {corpo: 0x2b2427, num: '#e8d8b0', rough: .45},
  rosso: {corpo: 0x8e1616, num: '#f6e7c4', rough: .35},
  blu: {corpo: 0x1d3a8a, num: '#f0f0ff', rough: .35},
  ossidiana: {corpo: 0x17131d, num: '#e2b860', rough: .12, metal: .35},
  cristallo: {corpo: 0xbfe0ff, num: '#1a2a40', rough: .05},
  sangue: {corpo: 0x7a0a10, num: '#f6e7c4', rough: .3},
  smeraldo: {corpo: 0x0f5a3a, num: '#f0d27a', rough: .2}
};

function texNumero(txt, col, sotto) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  x.fillStyle = col; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = `bold ${txt.length > 1 ? 62 : 76}px Cardo, Georgia, serif`; x.fillText(txt, 64, 68);
  if (sotto) x.fillRect(42, 104, 44, 7);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

// --- geometrie: liste di vertici e facce (poligoni)
function daGeometria(geo) {
  const g = mergeVertices(geo.deleteAttribute('normal').deleteAttribute('uv') || geo, 1e-4);
  const p = g.attributes.position, idx = g.index.array, V = [];
  for (let i = 0; i < p.count; i++) V.push(new THREE.Vector3(p.getX(i), p.getY(i), p.getZ(i)));
  const T = []; for (let i = 0; i < idx.length; i += 3) T.push([idx[i], idx[i + 1], idx[i + 2]]);
  return {V, T};
}
function d10() {
  const h = 1.0, r = .95; let z = .1;
  // trova l'altezza dell'anello che rende planari gli aquiloni
  const piano = zz => { const T = new THREE.Vector3(0, h, 0), U0 = new THREE.Vector3(r, zz, 0), L0 = new THREE.Vector3(r * Math.cos(Math.PI / 5), -zz, r * Math.sin(Math.PI / 5)), U1 = new THREE.Vector3(r * Math.cos(2 * Math.PI / 5), zz, r * Math.sin(2 * Math.PI / 5));
    const n = new THREE.Vector3().crossVectors(U0.clone().sub(T), U1.clone().sub(T)).normalize(); return n.dot(L0.clone().sub(T)); };
  let a = 0.001, b = .9; for (let i = 0; i < 60; i++) { const m = (a + b) / 2; if (Math.sign(piano(m)) === Math.sign(piano(a))) a = m; else b = m; } z = (a + b) / 2;
  const V = [new THREE.Vector3(0, h, 0), new THREE.Vector3(0, -h, 0)];
  for (let k = 0; k < 5; k++) V.push(new THREE.Vector3(r * Math.cos(k * 2 * Math.PI / 5), z, r * Math.sin(k * 2 * Math.PI / 5)));
  for (let k = 0; k < 5; k++) V.push(new THREE.Vector3(r * Math.cos(k * 2 * Math.PI / 5 + Math.PI / 5), -z, r * Math.sin(k * 2 * Math.PI / 5 + Math.PI / 5)));
  const F = [];
  for (let k = 0; k < 5; k++) { const U = 2 + k, U1 = 2 + (k + 1) % 5, L = 7 + k, Lp = 7 + (k + 4) % 5;
    F.push([0, U1, L, U]); F.push([1, Lp, U, L]); }
  return {V, F};
}
function facceDaTriangoli(V, T) {
  const gr = [];
  for (const t of T) { const [a, b, c] = t.map(i => V[i]); const n = new THREE.Vector3().crossVectors(b.clone().sub(a), c.clone().sub(a)).normalize();
    let g = gr.find(x => x.n.dot(n) > .999); if (!g) { g = {n, tri: [], vi: new Set()}; gr.push(g); } g.tri.push(t); t.forEach(i => g.vi.add(i)); }
  return gr.map(g => ({n: g.n, tri: g.tri, vi: [...g.vi]}));
}

function costruisci(f) {
  let V, T, facce;
  if (f === 10) { const k = d10(); V = k.V; T = []; facce = [];
    for (const q of k.F) { T.push([q[0], q[1], q[2]], [q[0], q[2], q[3]]); const [a, b, c] = [V[q[0]], V[q[1]], V[q[2]]];
      facce.push({n: new THREE.Vector3().crossVectors(b.clone().sub(a), c.clone().sub(a)).normalize(), tri: [[q[0], q[1], q[2]], [q[0], q[2], q[3]]], vi: q.slice(), apice: q[0]}); }
  } else {
    const geo = {4: () => new THREE.TetrahedronGeometry(1.25), 6: () => new THREE.BoxGeometry(1.45, 1.45, 1.45), 8: () => new THREE.OctahedronGeometry(1.15), 12: () => new THREE.DodecahedronGeometry(1.1), 20: () => new THREE.IcosahedronGeometry(1.2)}[f]();
    ({V, T} = daGeometria(geo)); facce = facceDaTriangoli(V, T);
  }
  // valori: facce opposte sommano f+1 (d10: 0-9, sommano 9)
  let k = 1; for (const a of facce) { if (a.v !== undefined) continue; const o = facce.find(b => b !== a && b.v === undefined && b.n.dot(a.n) < -.999);
    if (f === 10) { a.v = k - 1; if (o) o.v = 9 - (k - 1); } else { a.v = k; if (o) o.v = f + 1 - k; } k++; }
  return {V, T, facce};
}
const CACHE = {};
function modello(f) { return CACHE[f] || (CACHE[f] = costruisci(f)); }

function creaMesh(f, col) {
  const {V, T, facce} = modello(f), C = COLORI[col] || COLORI.osso;
  const pos = []; for (const t of T) for (const i of t) pos.push(V[i].x, V[i].y, V[i].z);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({color: C.corpo, roughness: C.rough, metalness: C.metal || 0, flatShading: true}));
  m.castShadow = true;
  const etichetta = (txt, centro, n, su, size) => {
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({map: texNumero(txt, C.num, txt === '6' || txt === '9'), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2}));
    const z = n.clone(), y = su.clone().sub(z.clone().multiplyScalar(su.dot(z))).normalize(), x = new THREE.Vector3().crossVectors(y, z);
    pl.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); pl.position.copy(centro).addScaledVector(n, .012); m.add(pl);
  };
  if (f === 4) {
    const vv = V.map((_, i) => i + 1);
    for (const a of facce) { const c = a.vi.reduce((s, i) => s.add(V[i]), new THREE.Vector3()).divideScalar(3);
      for (const i of a.vi) etichetta(String(vv[i]), c.clone().lerp(V[i], .55), a.n, V[i].clone().sub(c), .5); }
    m.userData.vval = vv;
  } else {
    for (const a of facce) { const c = a.vi.reduce((s, i) => s.add(V[i]), new THREE.Vector3()).divideScalar(a.vi.length);
      const su = f === 10 ? V[a.apice].clone().sub(c) : V[a.vi[0]].clone().sub(c);
      const raggio = Math.min(...a.vi.map(i => V[i].distanceTo(c)));
      etichetta(f === 10 ? String(a.v) : String(a.v), c, a.n, su, f === 6 ? 1.0 : f === 20 ? raggio * 1.05 : f === 10 ? raggio * 1.15 : raggio * 1.25); }
  }
  return m;
}
function corpo(f, mat) {
  const {V, T} = modello(f);
  let facce = T;
  if (f === 10) facce = (() => { const k = d10(); return k.F; })();
  const sh = new CANNON.ConvexPolyhedron({vertices: V.map(v => new CANNON.Vec3(v.x, v.y, v.z)), faces: facce.map(x => x.slice())});
  const b = new CANNON.Body({mass: 1, shape: sh, material: mat, allowSleep: true, sleepSpeedLimit: .15, sleepTimeLimit: .35, linearDamping: .12, angularDamping: .12});
  return b;
}
function lettura(f, mesh) {
  const {V, facce} = modello(f);
  if (f === 4) { let best = -1e9, v = 1; V.forEach((p, i) => { const y = p.clone().applyQuaternion(mesh.quaternion).y; if (y > best) { best = y; v = mesh.userData.vval[i]; } }); return v; }
  let best = -2, v = 1; for (const a of facce) { const y = a.n.clone().applyQuaternion(mesh.quaternion).y; if (y > best) { best = y; v = a.v; } }
  return f === 10 ? (v === 0 ? 10 : v) : v;
}

export class Dadi {
  constructor(host) {
    this.cv = document.createElement('canvas'); this.cv.id = 'dadiCv'; host.appendChild(this.cv);
    this.R = new THREE.WebGLRenderer({canvas: this.cv, antialias: true, alpha: true});
    this.R.setPixelRatio(Math.min(devicePixelRatio, 2)); this.R.shadowMap.enabled = true; this.R.outputColorSpace = THREE.SRGBColorSpace;
    this.S = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(32, 1, .5, 100);
    this.S.add(new THREE.HemisphereLight(0xfff4e0, 0x403028, 1.4));
    const d = new THREE.DirectionalLight(0xfff0d8, 2.2); d.position.set(-4, 14, 6); d.castShadow = true; d.shadow.mapSize.set(1024, 1024);
    Object.assign(d.shadow.camera, {left: -12, right: 12, top: 12, bottom: -12}); this.S.add(d);
    const pav = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShadowMaterial({opacity: .55})); pav.rotation.x = -Math.PI / 2; pav.receiveShadow = true; this.S.add(pav);
    this.W = new CANNON.World({gravity: new CANNON.Vec3(0, -42, 0)}); this.W.allowSleep = true;
    this.mD = new CANNON.Material('d'); this.mP = new CANNON.Material('p');
    this.W.addContactMaterial(new CANNON.ContactMaterial(this.mD, this.mP, {friction: .28, restitution: .42}));
    this.W.addContactMaterial(new CANNON.ContactMaterial(this.mD, this.mD, {friction: .2, restitution: .3}));
    const pb = new CANNON.Body({mass: 0, shape: new CANNON.Plane(), material: this.mP}); pb.quaternion.setFromEuler(-Math.PI / 2, 0, 0); this.W.addBody(pb);
    this.pareti = []; this.dadi = []; this.veloce = false;
    this.cv.addEventListener('pointerdown', () => { this.veloce = true; });
    addEventListener('resize', () => this.dim()); this.dim();
  }
  dim() {
    const w = innerWidth, h = innerHeight; this.R.setSize(w, h); this.cam.aspect = w / h; this.cam.updateProjectionMatrix();
    const tn = Math.tan(this.cam.fov * Math.PI / 360), asp = this.cam.aspect; let H = 24; if (tn * H * asp < 7.5) H = 7.5 / (tn * asp);
    this.cam.position.set(0, H, H / 3); this.cam.lookAt(0, 0, .6);
    const hh = tn * H * .82, hw = hh * asp;
    this.hw = Math.min(hw, 11); this.hh = Math.min(hh, 9);
    for (const b of this.pareti) this.W.removeBody(b); this.pareti = [];
    const muro = (x, z, sx, sz) => { const b = new CANNON.Body({mass: 0, shape: new CANNON.Box(new CANNON.Vec3(sx, 10, sz)), material: this.mP}); b.position.set(x, 5, z); this.W.addBody(b); this.pareti.push(b); };
    muro(this.hw + 1, 0, 1, 40); muro(-this.hw - 1, 0, 1, 40); muro(0, this.hh + 1, 40, 1); muro(0, -this.hh - 1, 40, 1);
  }
  pulisci() { for (const d of this.dadi) { this.S.remove(d.m); this.W.removeBody(d.b); } this.dadi = []; this.R.render(this.S, this.cam); this.cv.classList.remove('on'); }
  // spec: [{f:20, col:'osso'}] → Promise<[valori]>
  lancia(spec) {
    this.pulisci(); this.cv.classList.add('on'); this.veloce = false;
    spec.forEach((s, i) => {
      const m = creaMesh(s.f, s.col), b = corpo(s.f, this.mD);
      const lato = Math.random() < .5 ? 1 : -1;
      b.position.set(lato * (this.hw - 1.2), 3.5 + i * 1.3, this.hh * .6 - i * 1.4 + Math.random());
      b.velocity.set(-lato * (14 + Math.random() * 7), 2 + Math.random() * 3, -(6 + Math.random() * 7));
      b.angularVelocity.set((Math.random() - .5) * 40, (Math.random() - .5) * 40, (Math.random() - .5) * 40);
      b.quaternion.setFromEuler(Math.random() * 6, Math.random() * 6, Math.random() * 6);
      this.W.addBody(b); this.S.add(m); this.dadi.push({m, b, f: s.f});
    });
    return new Promise(res => {
      let t0 = performance.now(), fermi = 0, ult = t0;
      const ciclo = now => {
        const dt = Math.min(.05, (now - ult) / 1000); ult = now;
        const passi = this.veloce ? 6 : 1;
        for (let k = 0; k < passi; k++) this.W.step(1 / 60, dt, 4);
        for (const d of this.dadi) { d.m.position.copy(d.b.position); d.m.quaternion.copy(d.b.quaternion); }
        this.R.render(this.S, this.cam);
        const tutti = this.dadi.every(d => d.b.sleepState === CANNON.Body.SLEEPING || (d.b.velocity.length() < .08 && d.b.angularVelocity.length() < .08));
        fermi = tutti ? fermi + 1 : 0;
        if (fermi > 8 || now - t0 > 7000) {
          const val = this.dadi.map(d => lettura(d.f, d.m));
          // un d4 appoggiato su uno spigolo o un dado incastrato: si legge comunque la faccia più in alto
          return res(val);
        }
        requestAnimationFrame(ciclo);
      };
      requestAnimationFrame(ciclo);
    });
  }
}
