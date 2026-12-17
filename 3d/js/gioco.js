// Il Lume di Pietrafonda · Prologo 3D
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import {Dadi} from './dadi.js?v=3';
import {tira, tiraDanni as tiraDanniG, impostaSkin, SKIN} from './tiro.js?v=2';

const VERSIONE = 'Prologo 3D · rev 4';
const $ = s => document.querySelector(s);
const rnd = n => 1 + Math.floor(Math.random() * n);
const attendi = ms => new Promise(r => setTimeout(r, ms));
const MOD = v => Math.floor((v - 10) / 2);
const segno = n => (n >= 0 ? '+' : '') + n;

/* ---------------- impostazioni ---------------- */
const IMP = Object.assign({qualita: 'alta', dadiNemici: '3d', skin: 'osso', tiroAuto: false}, JSON.parse(localStorage.getItem('lume3d.imp') || '{}'));
impostaSkin(IMP.skin);
const salvaImp = () => localStorage.setItem('lume3d.imp', JSON.stringify(IMP));

/* ---------------- renderer ---------------- */
const cv = $('#mondo');
const R = new THREE.WebGLRenderer({canvas: cv, antialias: false, powerPreference: 'high-performance'});
R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.05; R.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene(); scene.background = new THREE.Color(0);
const cam = new THREE.PerspectiveCamera(21, 1, 1, 400);
let zoom = 1;
function dimensioni() {
  const w = innerWidth, h = innerHeight;
  R.setPixelRatio(Math.min(devicePixelRatio, 2) * (IMP.qualita === 'alta' ? .55 : .38));
  R.setSize(w, h, false); cv.style.width = w + 'px'; cv.style.height = h + 'px';
  cam.aspect = w / h; cam.fov = w < h ? 30 : 21; cam.updateProjectionMatrix();
}
addEventListener('resize', dimensioni); dimensioni();
const dadi = new Dadi(document.body);

/* ---------------- caricamento ---------------- */
const L = new GLTFLoader(); L.setMeshoptDecoder(MeshoptDecoder);
const CACHE = {};
const gltf = u => CACHE[u] || (CACHE[u] = L.loadAsync(u));
const A = 'assets/';
const BODY = /Arm(Left|Right)|_Body|Head|Leg(Left|Right)|Eyes|Jaw|Skull|Cloak/;
function ombre(o, rec = true) { o.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = rec; } }); return o; }
async function obj(file, x, z, {ry = 0, s = 1, y = 0, gruppo} = {}) {
  const o = (await gltf(A + file)).scene.clone(true); o.position.set(x, y, z); o.rotation.y = ry; o.scale.setScalar(s); (gruppo || MAPPA.g).add(ombre(o)); return o;
}

/* ---------------- eroi ---------------- */
const ABIL = {Atletica: 'for', Acrobazia: 'des', Furtività: 'des', 'Rapidità di mano': 'des', Arcano: 'int', Storia: 'int', Indagare: 'int', Religione: 'int', Natura: 'int', Percezione: 'sag', Intuizione: 'sag', Sopravvivenza: 'sag', Medicina: 'sag', Persuasione: 'car', Intimidire: 'car', Inganno: 'car'};
const EROI = {
  Guerriero: {nome: 'Borin Pietrascudo', sott: 'Nano · Guerriero', mod: 'Knight', keep: ['1H_Sword', 'Round_Shield', 'Knight_Cape', 'Knight_Helmet'], ritr: 'c_Guerriero',
    car: {for: 16, des: 12, cos: 16, int: 10, sag: 13, car: 8}, comp: ['Atletica', 'Intimidire', 'Percezione', 'Sopravvivenza'], ca: 18, pf: 13, vel: 5,
    att: [{n: 'Spada lunga', ic: '⚔', b: 5, d: [[1, 8]], m: 3, t: 'tagliente', port: 1, anim: '1H_Melee_Attack_Slice_Diagonal'}, {n: 'Giavellotto', ic: '🗡', b: 5, d: [[1, 6]], m: 3, t: 'perforante', port: 6, usi: 2, anim: 'Use_Item'}],
    risorsa: {k: 'vento', n: 'Secondo vento', max: 1}},
  Mago: {nome: 'Elianor dei Salici', sott: 'Elfo · Mago', mod: 'Mage', keep: ['2H_Staff', 'Mage_Hat', 'Mage_Cape'], ritr: 'c_Mago',
    car: {for: 8, des: 14, cos: 13, int: 16, sag: 12, car: 10}, comp: ['Arcano', 'Storia', 'Indagare', 'Percezione', 'Intuizione'], ca: 15, pf: 8, vel: 6,
    att: [{n: 'Dardo di fuoco', ic: '🔥', b: 5, d: [[1, 10]], m: 0, t: 'fuoco', port: 8, anim: 'Spellcast_Shoot', magia: 1}, {n: 'Bastone', ic: '🪄', b: 1, d: [[1, 6]], m: -1, t: 'contundente', port: 1, anim: '2H_Melee_Attack_Chop'}],
    risorsa: {k: 'slot', n: 'Slot di 1° livello', max: 2}, nota: 'Armatura magica già lanciata (CA 15)'},
  Ladro: {nome: 'Pippo Lestomano', sott: 'Halfling · Ladro', mod: 'Rogue_Hooded', keep: ['Knife', 'Knife_Offhand', 'Rogue_Cape'], ritr: 'c_Ladro',
    car: {for: 8, des: 16, cos: 14, int: 12, sag: 12, car: 12}, comp: ['Furtività', 'Rapidità di mano', 'Acrobazia', 'Percezione', 'Inganno', 'Indagare'], maestria: ['Furtività', 'Rapidità di mano'], ca: 14, pf: 10, vel: 5,
    att: [{n: 'Stocco', ic: '🗡', b: 5, d: [[1, 8]], m: 3, t: 'perforante', port: 1, anim: 'Dualwield_Melee_Attack_Stab', furtivo: 1}, {n: 'Arco corto', ic: '🏹', b: 5, d: [[1, 6]], m: 3, t: 'perforante', port: 8, anim: 'Use_Item', furtivo: 1}],
    risorsa: {k: 'furtivo', n: 'Attacco furtivo', max: 1}},
  Barbaro: {nome: 'Thorga Zannarossa', sott: 'Mezzorca · Barbara', mod: 'Barbarian', keep: ['2H_Axe', 'Barbarian_Cape'], ritr: 'c_Barbaro',
    car: {for: 16, des: 12, cos: 16, int: 8, sag: 12, car: 10}, comp: ['Atletica', 'Intimidire', 'Sopravvivenza', 'Percezione'], ca: 14, pf: 15, vel: 6,
    att: [{n: 'Ascia bipenne', ic: '🪓', b: 5, d: [[1, 12]], m: 3, t: 'tagliente', port: 1, anim: '2H_Melee_Attack_Chop', ira: 1}, {n: 'Giavellotto', ic: '🗡', b: 5, d: [[1, 6]], m: 3, t: 'perforante', port: 6, usi: 2, anim: 'Use_Item'}],
    risorsa: {k: 'ira', n: 'Ira', max: 2}}
};
function modAbil(cl, a) { const E = EROI[cl]; let m = MOD(E.car[ABIL[a]]); if (E.comp.includes(a)) m += 2; if ((E.maestria || []).includes(a)) m += 2; return m; }

/* ---------------- stato ---------------- */
let S = null;
function nuovoStato(cl) {
  const E = EROI[cl];
  return {cl, pf: E.pf, pfMax: E.pf, ris: E.risorsa.max, pozioni: 1, acqua: 0, oro: 4, giav: 2, f: {}, mappa: 'paese', ira: 0, nascosto: 0};
}

/* ---------------- attori ---------------- */
class Attore {
  constructor(o, mix, az, cfg = {}) { this.o = o; this.mix = mix; this.az = az; this.cur = null; this.path = []; this.vel = 5; this.idle = cfg.idle || 'Idle'; this.anim(this.idle); }
  anim(n, {once = false, dopo = null, fade = .18} = {}) {
    const a = this.az[n]; if (!a) return; const prec = this.cur;
    if (prec === a && !once) return;
    a.reset(); a.enabled = true; a.setEffectiveWeight(1); a.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat); a.clampWhenFinished = once;
    if (prec && prec !== a) a.crossFadeFrom(prec, fade, false); a.play(); this.cur = a;
    if (once) return new Promise(res => { let fatto = false; const fin = () => { if (fatto) return; fatto = true; this.mix.removeEventListener('finished', f); if (dopo !== false && this.cur === a) this.anim(dopo || this.idle); res(); };
      const f = e => { if (e.action === a) fin(); }; this.mix.addEventListener('finished', f); setTimeout(fin, a.getClip().duration * 1000 + 350); });
  }
  guarda(x, z) { this.angoloT = Math.atan2(x - this.o.position.x, z - this.o.position.z); }
  vai(punti, corsa = false) {
    if (this.fine) { const f0 = this.fine; this.fine = null; f0(); }
    this.path = punti.slice(); this.corsa = corsa;
    return new Promise(r => { this.fine = r; if (!this.path.length) { this.fine = null; r(); } });
  }
  ferma() { this.path = []; this.anim(this.idle); if (this.fine) { const f = this.fine; this.fine = null; f(); } }
  update(dt) {
    this.mix.update(dt);
    if (this.path.length) {
      const p = this.o.position, t = this.path[0], dx = t.x - p.x, dz = t.z - p.z, d = Math.hypot(dx, dz);
      const v = (this.corsa ? 6.2 : 4.2) * this.vmul;
      this.anim(this.corsa ? this.corsaAnim : this.passoAnim);
      if (d < v * dt + .01) { p.x = t.x; p.z = t.z; this.path.shift(); if (!this.path.length) { this.anim(this.idle); if (this.fine) { const f = this.fine; this.fine = null; f(); } } }
      else { p.x += dx / d * v * dt; p.z += dz / d * v * dt; this.angoloT = Math.atan2(dx, dz); }
    }
    if (this.angoloT !== undefined) { let da = this.angoloT - this.o.rotation.y; da = Math.atan2(Math.sin(da), Math.cos(da)); this.o.rotation.y += da * Math.min(1, dt * 12); }
  }
}
async function creaAttore(file, {keep = [], tinta = null, arma = [], s = 1, idle = 'Idle', passo = 'Walking_A', corsa = 'Running_A', vmul = 1} = {}) {
  const g = await gltf(A + file), o = SkeletonUtils.clone(g.scene);
  o.traverse(m => { if (m.isMesh) { if (!BODY.test(m.name) && !keep.includes(m.name)) m.visible = false; m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false;
    if (tinta) { m.material = m.material.clone(); tinta(m.material); } } });
  for (const [f, bone] of arma) { const w = (await gltf(A + f)).scene.clone(true); let b; o.traverse(x => { if (x.name === bone) b = x; }); if (b) { b.add(ombre(w)); } }
  o.scale.setScalar(s);
  const mix = new THREE.AnimationMixer(o), az = {}; for (const c of g.animations) az[c.name] = mix.clipAction(c);
  const at = new Attore(o, mix, az, {idle}); at.passoAnim = passo; at.corsaAnim = corsa; at.vmul = vmul; return at;
}

/* ---------------- mappe ---------------- */
let MAPPA = null; const ATTORI = [];
let eroe = null;
const NAV = {c: .5, min: -26, n: 104, bloc: null};
function navCostruisci(ostacoli, limite) {
  NAV.bloc = new Uint8Array(NAV.n * NAV.n);
  for (let i = 0; i < NAV.n; i++) for (let j = 0; j < NAV.n; j++) {
    const x = NAV.min + (i + .5) * NAV.c, z = NAV.min + (j + .5) * NAV.c;
    let b = !limite(x, z);
    if (!b) for (const o of ostacoli) { if (o.r ? Math.hypot(x - o.x, z - o.z) < o.r + .35 : Math.abs(x - o.x) < o.w / 2 + .35 && Math.abs(z - o.z) < o.d / 2 + .35) { b = true; break; } }
    NAV.bloc[i * NAV.n + j] = b ? 1 : 0;
  }
}
const nCella = (x, z) => [Math.floor((x - NAV.min) / NAV.c), Math.floor((z - NAV.min) / NAV.c)];
const nLibera = (i, j) => i >= 0 && j >= 0 && i < NAV.n && j < NAV.n && !NAV.bloc[i * NAV.n + j];
function nVicinaLibera(x, z) {
  let [i, j] = nCella(x, z); if (nLibera(i, j)) return [i, j];
  for (let r = 1; r < 14; r++) for (let a = -r; a <= r; a++) for (const [di, dj] of [[a, -r], [a, r], [-r, a], [r, a]]) if (nLibera(i + di, j + dj)) return [i + di, j + dj];
  return null;
}
function percorso(x0, z0, x1, z1) {
  const a = nVicinaLibera(x0, z0), b = nVicinaLibera(x1, z1); if (!a || !b) return null;
  const N = NAV.n, K = (i, j) => i * N + j, g = new Float32Array(N * N).fill(1e9), da = new Int32Array(N * N).fill(-1), chiuso = new Uint8Array(N * N);
  const aperti = [[0, a[0], a[1]]]; g[K(...a)] = 0;
  const h = (i, j) => { const dx = Math.abs(i - b[0]), dz = Math.abs(j - b[1]); return Math.max(dx, dz) + .414 * Math.min(dx, dz); };
  let trovato = false, giri = 0;
  while (aperti.length && giri++ < 40000) {
    let bi = 0; for (let k = 1; k < aperti.length; k++) if (aperti[k][0] < aperti[bi][0]) bi = k;
    const [, i, j] = aperti.splice(bi, 1)[0], k0 = K(i, j); if (chiuso[k0]) continue; chiuso[k0] = 1;
    if (i === b[0] && j === b[1]) { trovato = true; break; }
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const ni = i + di, nj = j + dj; if (!nLibera(ni, nj)) continue;
      if (di && dj && (!nLibera(i + di, j) || !nLibera(i, j + dj))) continue;
      const k1 = K(ni, nj), ng = g[k0] + (di && dj ? 1.414 : 1);
      if (ng < g[k1]) { g[k1] = ng; da[k1] = k0; aperti.push([ng + h(ni, nj), ni, nj]); }
    }
  }
  if (!trovato) return null;
  const celle = []; for (let k = K(...b); k !== -1; k = da[k]) celle.unshift([Math.floor(k / N), k % N]);
  const P = celle.map(([i, j]) => new THREE.Vector3(NAV.min + (i + .5) * NAV.c, 0, NAV.min + (j + .5) * NAV.c));
  // semplifica: salta i punti in linea di vista
  const vista = (p, q) => { const d = p.distanceTo(q), n = Math.ceil(d / (NAV.c * .5)); for (let s = 1; s < n; s++) { const t = p.clone().lerp(q, s / n), [i, j] = nCella(t.x, t.z); if (!nLibera(i, j)) return false; } return true; };
  const out = [P[0]]; let k = 0;
  while (k < P.length - 1) { let m = P.length - 1; while (m > k + 1 && !vista(P[k], P[m])) m--; out.push(P[m]); k = m; }
  out.shift(); return out;
}

function texPietra(base, vari, malta, n, seed) {
  let sd = seed; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d');
  x.fillStyle = malta; x.fillRect(0, 0, 512, 512); const cs = 512 / n;
  for (let row = 0; row < n; row++) { let px = (row % 2) * cs * .5 - cs; while (px < 512) { const w = cs * (.7 + r() * .7), v = (r() - .5) * vari;
    x.fillStyle = `hsl(${base[0] + (r() - .5) * 10},${base[1]}%,${base[2] + v}%)`; const pad = 2 + r() * 2; x.beginPath(); x.roundRect(px + pad, row * cs + pad, w - pad * 2, cs - pad * 2, 5); x.fill(); px += w; } }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
}
function bagliore(col, x, y, z, s, gruppo) {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.3, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({map: new THREE.CanvasTexture(c), color: col, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false}));
  sp.position.set(x, y, z); sp.scale.setScalar(s); (gruppo || MAPPA.g).add(sp); return sp;
}
function luce(col, int, x, y, z, dist) { const l = new THREE.PointLight(col, int, dist, 2); l.position.set(x, y, z); MAPPA.g.add(l); return l; }

let luna, luceEroe;
function luciBase(hemi, lunaInt) {
  MAPPA.g.add(new THREE.HemisphereLight(0x7c8fbf, 0x2a1d14, hemi));
  luna = new THREE.DirectionalLight(0xa9bcff, lunaInt); luna.castShadow = true; luna.shadow.mapSize.set(1024, 1024);
  Object.assign(luna.shadow.camera, {left: -18, right: 18, top: 18, bottom: -18, near: 1, far: 90}); luna.shadow.bias = -.0006; luna.shadow.normalBias = .03;
  MAPPA.g.add(luna); MAPPA.g.add(luna.target);
  luceEroe = new THREE.PointLight(0xffe0b0, 55, 16, 2); MAPPA.g.add(luceEroe);
}

/* ---- interazioni ---- */
const INTER = [];
function inter(def) { def.lab = document.createElement('div'); def.lab.className = 'lab'; $('#etich').appendChild(def.lab); INTER.push(def); return def; }
function pulisciMappa() {
  if (MAPPA) { scene.remove(MAPPA.g); MAPPA.g.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
  for (const i of INTER) i.lab.remove(); INTER.length = 0; ATTORI.length = 0; $('#etich').innerHTML = '';
  MAPPA = {g: new THREE.Group(), nome: ''}; scene.add(MAPPA.g);
}

async function mappaPaese() {
  pulisciMappa(); MAPPA.nome = 'paese'; const g = MAPPA.g;
  luciBase(.27, .38);
  const tex = texPietra([30, 10, 30], 12, '#1d1712', 11, 7); tex.repeat.set(18, 18);
  const suolo = new THREE.Mesh(new THREE.PlaneGeometry(140, 140), new THREE.MeshStandardMaterial({map: tex, roughness: .95})); suolo.rotation.x = -Math.PI / 2; suolo.receiveShadow = true; g.add(suolo); MAPPA.suolo = suolo;
  const pc = new THREE.Mesh(new THREE.CircleGeometry(9, 48), new THREE.MeshStandardMaterial({map: texPietra([35, 12, 40], 10, '#2a221a', 9, 3), roughness: .9}));
  pc.material.map.repeat.set(2, 2); pc.rotation.x = -Math.PI / 2; pc.position.y = .02; pc.receiveShadow = true; g.add(pc);
  const B = 'b/';
  const os = [];
  MAPPA.edifici = [];
  const ed = async (f, x, z, s, ry, r) => { const o = await obj(B + f, x, z, {s, ry}); os.push({x, z, r}); o.traverse(m => { if (m.isMesh) m.material = m.material.clone(); }); o.updateMatrixWorld(true); MAPPA.edifici.push({o, box: new THREE.Box3().setFromObject(o), trasp: false}); };
  await ed('yellow/building_church_yellow.gltf', 0, -13.5, 5, 0, 3.1);
  await ed('red/building_tavern_red.gltf', -13, -9, 4.6, Math.PI / 4, 3.2);
  await ed('blue/building_home_A_blue.gltf', 12.5, -10.5, 4.6, -Math.PI / 5, 2.3);
  await ed('green/building_home_B_green.gltf', -16, 3, 4.6, Math.PI / 2, 2.6);
  await ed('yellow/building_blacksmith_yellow.gltf', 16, 2, 4.6, -Math.PI / 2, 3);
  await ed('red/building_home_A_red.gltf', -7, -21, 4.6, 0, 2.4);
  await ed('blue/building_home_B_blue.gltf', 8, -21, 4.6, 0, 2.6);
  await ed('yellow/building_well_yellow.gltf', 7.5, -3.5, 2.6, 0, 1.1);
  for (const [f, x, z, s, r] of [['trees_A_large', -24, -16, 6, 4], ['trees_B_large', 24, -16, 6, 4], ['tree_single_A', -9, -10, 4.5, 1.2], ['tree_single_B', 10, 11, 4.5, 1.2], ['trees_A_medium', -22, 14, 6, 3.5], ['trees_B_medium', 23, 13, 6, 3.5], ['rock_single_A', -11, 11, 3, 1.2], ['trees_A_medium', -2, -27, 6, 4], ['trees_B_large', -26, 2, 6, 3]])
    { await obj('n/' + f + '.gltf', x, z, {s, ry: x}); os.push({x, z, r}); }
  for (const [x, z, ry] of [[-9.5, -4.5, 1], [-10.4, -5.8, 0]]) { await obj('d/barrel_large.gltf.glb', x, z, {ry, s: .45}); os.push({x, z, r: .7}); }
  await obj('d/crates_stacked.gltf.glb', -9.6, -2.6, {ry: .4, s: .5}); os.push({x: -9.6, z: -2.6, r: .8});
  await obj('d/keg_decorated.gltf.glb', 10.4, 5.4, {ry: 1, s: .5}); os.push({x: 10.4, z: 5.4, r: .6});
  const lamp = async (x, z) => {
    const palo = new THREE.Mesh(new THREE.CylinderGeometry(.12, .16, 3.2, 6), new THREE.MeshStandardMaterial({color: 0x2a2018, roughness: .8})); palo.position.set(x, 1.6, z); palo.castShadow = true; g.add(palo);
    await obj('d/torch_lit.gltf.glb', x, z, {y: 3.1, s: .8}); luce(0xff9a45, 55, x, 4.6, z, 17); bagliore(0xff9a45, x, 4.5, z, 3); os.push({x, z, r: .4});
  };
  for (const [x, z] of [[-7, 2.5], [4.5, 3], [-5.5, -9], [5.5, -9], [-3, -18], [7.6, -17.2]]) await lamp(x, z);
  // il Lume
  luce(0xffd27a, 80, 0, 3.6, -9.6, 20); bagliore(0xffd8a0, 0, 3.5, -9.9, 4.5); bagliore(0xfff1c8, 0, 3.5, -9.9, 1.3);
  const lan = new THREE.Mesh(new THREE.CylinderGeometry(.28, .22, .6, 6), new THREE.MeshStandardMaterial({color: 0xffe2a0, emissive: 0xffc060, emissiveIntensity: 3})); lan.position.set(0, 3.5, -10); g.add(lan);
  // cerchio di sale spezzato
  const sale = new THREE.Mesh(new THREE.RingGeometry(2.6, 2.85, 48, 1, .5, 5.2), new THREE.MeshBasicMaterial({color: 0xe8e4da, transparent: true, opacity: .8})); sale.rotation.x = -Math.PI / 2; sale.position.set(.8, .05, -6.9); g.add(sale);
  // botola delle cripte
  await obj('d/floor_tile_big_grate.gltf.glb', 5.4, -15.8, {s: .55, y: .02});
  MAPPA.botola = new THREE.Mesh(new THREE.BoxGeometry(2.2, .08, 2.2), new THREE.MeshStandardMaterial({color: 0x1a1410, roughness: 1})); MAPPA.botola.position.set(5.4, .06, -15.8); g.add(MAPPA.botola);
  // personaggi
  const ilde = await creaAttore('m/Mage.glb', {keep: ['Spellbook_open', 'Mage_Cape'], tinta: m => m.color.setHex(0xd8d0e8)});
  ilde.o.position.set(-2.6, 0, -8); ilde.o.rotation.y = .4; g.add(ilde.o); ATTORI.push(ilde); os.push({x: -2.6, z: -8, r: .6});
  const gasp = await creaAttore('m/Barbarian.glb', {keep: ['Mug'], tinta: m => m.color.multiplyScalar(.85)});
  gasp.o.position.set(-7.6, 0, -4.8); gasp.o.rotation.y = .9; g.add(gasp.o); ATTORI.push(gasp); os.push({x: -7.6, z: -4.8, r: .6});
  navCostruisci(os, (x, z) => Math.abs(x) < 22 && z > -24 && z < 13);
  // interazioni
  inter({id: 'ilde', nome: 'Madre Ilde', x: -2.6, z: -8, att: ilde, quest: () => !S.f.ilde, fn: parlaIlde});
  inter({id: 'gaspare', nome: 'Gaspare', x: -7.6, z: -4.8, att: gasp, quest: () => S.f.ilde && !S.f.gaspare, fn: parlaGaspare});
  inter({id: 'lume', nome: 'Il Lume di San Vigilio', cls: 'g', x: 0, z: -10.2, y: 4.6, raggio: 3.2, quest: () => S.f.ilde && !S.f.lume, fn: esaminaLume});
  inter({id: 'cerchio', nome: 'Cerchio di sale spezzato', x: .8, z: -6.9, y: .8, raggio: 2.6, quest: () => S.f.ilde && !S.f.cerchio, fn: esaminaCerchio});
  inter({id: 'barili', nome: 'Barili', x: -10, z: -5.1, y: 1.2, fn: async () => bottino('barili', 'Fra i barili trovi una <b>pozione di guarigione</b>.', () => S.pozioni++)});
  inter({id: 'casse', nome: 'Casse', x: -9.6, z: -2.6, y: 1.2, fn: async () => bottino('casse', 'Nelle casse ci sono <b>6 monete d\'oro</b> dimenticate.', () => S.oro += 6)});
  inter({id: 'pozzo', nome: 'Pozzo', x: 7.5, z: -3.5, y: 2.4, raggio: 2.2, fn: esaminaPozzo});
  inter({id: 'botola', nome: 'Botola delle cripte', cls: 'g', x: 5.4, z: -15.8, y: .5, raggio: 2.2, vis: () => S.f.ilde, quest: () => S.f.ilde && (S.f.tracce || S.f.chiave), fn: botola});
}

async function mappaCripta() {
  pulisciMappa(); MAPPA.nome = 'cripta'; const g = MAPPA.g;
  luciBase(.16, .06);
  const os = [];
  for (let i = -3; i <= 3; i++) for (let j = -3; j <= 2; j++) await obj((i * 7 + j * 3) % 5 === 0 ? 'd/floor_tile_large_rocks.gltf.glb' : 'd/floor_tile_large.gltf.glb', i * 4, j * 4 - 2, {ry: ((i + j) & 3) * Math.PI / 2});
  for (let i = -3; i <= 3; i++) await obj(i % 3 === 0 ? 'd/wall_arched.gltf.glb' : 'd/wall.gltf.glb', i * 4, -16.5);
  for (let j = -3; j <= 2; j++) { await obj('d/wall.gltf.glb', -14.5, j * 4 - 2, {ry: Math.PI / 2}); await obj('d/wall.gltf.glb', 14.5, j * 4 - 2, {ry: -Math.PI / 2}); }
  await obj('d/stairs.gltf.glb', 0, 12, {ry: Math.PI});
  for (const [x, z] of [[-9, -5], [9, -5]]) { await obj('d/pillar_decorated.gltf.glb', x, z); os.push({x, z, w: 1.8, d: 1.8}); }
  const pietra = new THREE.MeshStandardMaterial({color: 0x5a5048, roughness: .95});
  for (const x of [-9, 9]) { const sa = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.1, 3.6), pietra); sa.position.set(x, .7, 2); g.add(ombre(sa));
    const co = new THREE.Mesh(new THREE.BoxGeometry(1.9, .25, 3.8), new THREE.MeshStandardMaterial({color: 0x6a6058, roughness: .9})); co.position.set(x, 1.35, 2); co.rotation.y = x > 0 ? .08 : -.05; g.add(ombre(co)); os.push({x, z: 2, w: 2, d: 4}); }
  await obj('d/table_long_decorated_A.gltf.glb', 0, -12.6); os.push({x: 0, z: -12.6, w: 4, d: 1.6});
  for (const x of [-2.4, 2.4]) await obj('d/candle_triple.gltf.glb', x, -13.6);
  await obj('d/rubble_large.gltf.glb', -11.5, -12); os.push({x: -11.5, z: -12, r: 1.4});
  await obj('d/chest_gold.glb', 11.2, -12, {ry: -.4}); os.push({x: 11.2, z: -12, r: 1});
  await obj('d/barrel_small_stack.gltf.glb', -12, 6); os.push({x: -12, z: 6, r: 1});
  await obj('d/banner_red.gltf.glb', -4, -15.9); await obj('d/banner_red.gltf.glb', 4, -15.9);
  for (const x of [-8, 8]) { await obj('d/torch_mounted.gltf.glb', x, -15.6, {y: 1}); luce(0xff8a3c, 45, x, 3.4, -14.8, 18); bagliore(0xff8a3c, x, 3.3, -15, 2.4); }
  luce(0xffc070, 22, 0, 2.2, -12.2, 9); bagliore(0xffc070, 0, 2.2, -13.4, 2.4);
  MAPPA.ost = os;
  navCostruisci(os, (x, z) => Math.abs(x) < 13.6 && z > -14.6 && z < 10.6);
  // nemici
  MAPPA.nemici = [];
  const nem = async (k, x, z, ry) => { const N = NEMICI[k]; const a = await creaAttore(N.mod, {arma: N.arma, idle: 'Skeleton_Inactive_Standing_Pose', passo: 'Walking_D_Skeletons', corsa: 'Walking_D_Skeletons', vmul: .9});
    a.o.position.set(x, 0, z); a.o.rotation.y = ry; g.add(a.o); ATTORI.push(a);
    const e = {k, nome: N.nome, a, pf: N.pf, pfMax: N.pf, ca: N.ca, N, vivo: true}; MAPPA.nemici.push(e);
    e.lab = document.createElement('div'); e.lab.className = 'lab r'; $('#etich').appendChild(e.lab);
    e.hb = document.createElement('div'); e.hb.className = 'hb'; e.hb.innerHTML = '<i></i>'; $('#etich').appendChild(e.hb); return e; };
  await nem('scheletro', -3, -7, .3); await nem('minore', 3, -9, -.3);
  inter({id: 'altare', nome: 'Altare dell\'abate', cls: 'g', x: 0, z: -12.6, y: 1.8, raggio: 2.4, vis: () => S.f.vittoria, quest: () => S.f.vittoria, fn: altare});
  inter({id: 'tesoro', nome: 'Forziere', cls: 'g', x: 11.2, z: -12, y: 1.4, raggio: 2, vis: () => S.f.vittoria, fn: async () => bottino('forziere', 'Nel forziere dei monaci: <b>15 monete d\'oro</b> e una <b>pozione di guarigione</b>.', () => { S.oro += 15; S.pozioni++; })});
}
const NEMICI = {
  scheletro: {nome: 'Monaco scheletrico', mod: 'm/Skeleton_Warrior.glb', arma: [['w/Skeleton_Blade.gltf', 'handslotr'], ['w/Skeleton_Shield_Small_A.gltf', 'handslotl']], pf: 11, ca: 13, ini: 2, vel: 6, att: {n: 'Spada corta', b: 4, d: [[1, 6]], m: 1, t: 'perforante'}},
  minore: {nome: 'Scheletro minore', mod: 'm/Skeleton_Minion.glb', arma: [['w/Skeleton_Axe.gltf', 'handslotr']], pf: 6, ca: 12, ini: 1, vel: 5, att: {n: 'Ascia scheggiata', b: 3, d: [[1, 4]], m: 0, t: 'tagliente'}}
};

/* ---------------- UI ---------------- */
function toast(t, ms = 1800) { const d = $('#toast'); d.innerHTML = t; d.style.opacity = 1; clearTimeout(d._t); d._t = setTimeout(() => d.style.opacity = 0, ms); }
function hud() {
  const E = EROI[S.cl];
  $('#ritr').innerHTML = `<i style="background-image:url(assets/r/${E.ritr}.webp)"></i><div>${E.nome}<small>${E.sott} · Liv. 1 · CA ${E.ca}</small><div id="buff">${S.f.benedizione ? '<span>✦ Benedizione del Lume</span>' : ''}${S.ira ? '<span>Ira</span>' : ''}${S.nascosto ? '<span>Nascosto</span>' : ''}</div></div>`;
  const v = $('.orb.v'), m = $('.orb.m');
  v.querySelector('i').style.height = (Math.max(0, S.pf) / S.pfMax * 100) + '%'; v.querySelector('b').innerHTML = `${Math.max(0, S.pf)}/${S.pfMax}<small>VITA</small>`;
  const r = E.risorsa; m.querySelector('i').style.height = (S.ris / r.max * 100) + '%'; m.querySelector('b').innerHTML = `${S.ris}/${r.max}<small>${r.n.toUpperCase()}</small>`;
  obiettivi(); barra();
}
function obiettivi() {
  const f = S.f, L = [];
  if (MAPPA && MAPPA.nome === 'cripta') { L.push([f.vittoria, 'Sconfiggi i monaci di ossa']); if (f.vittoria) L.push([f.altare, 'Esamina l\'altare dell\'abate']); }
  else { L.push([f.ilde, 'Parla con Madre Ilde davanti alla cappella']);
    if (f.ilde) { L.push([f.cerchio, 'Esamina il cerchio di sale spezzato']); L.push([f.gaspare, 'Interroga Gaspare, davanti al Corvo Zoppo']); L.push([f.botola, 'Trova la via per le cripte']); } }
  $('#obb').innerHTML = `<h4>La notte del sale</h4>${L.map(([ok, t]) => `<p class="${ok ? 'ok' : ''}">${t}</p>`).join('')}`;
}
let CB = null; // stato del combattimento
function barra() {
  const E = EROI[S.cl], b = [];
  if (CB && CB.turnoEroe) {
    const T = CB.t;
    E.att.forEach((a, i) => { const usi = a.usi ? S.giav : null; b.push(`<div class="bt ${CB.sel === i ? 'sel' : ''} ${!T.azione || usi === 0 ? 'off' : ''}" data-a="att" data-i="${i}"><span>${a.ic}</span>${a.n}${usi !== null ? `<em>${usi}</em>` : ''}</div>`); });
    if (S.cl === 'Mago') b.push(`<div class="bt ${CB.sel === 'dardo' ? 'sel' : ''} ${!T.azione || !S.ris ? 'off' : ''}" data-a="att" data-i="dardo"><span>✨</span>Dardo incantato<em>${S.ris}</em></div>`);
    if (S.cl === 'Guerriero') b.push(`<div class="bt ${!T.bonus || !S.ris ? 'off' : ''}" data-a="vento"><span>💨</span>Secondo vento<em>${S.ris}</em></div>`);
    if (S.cl === 'Barbaro') b.push(`<div class="bt ${!T.bonus || !S.ris || S.ira ? 'off' : ''}" data-a="ira"><span>😡</span>Ira<em>${S.ris}</em></div>`);
    if (S.cl === 'Ladro') b.push(`<div class="bt ${!T.bonus || S.nascosto ? 'off' : ''}" data-a="nascondi"><span>👤</span>Nascondersi</div>`);
    if (S.acqua) b.push(`<div class="bt ${CB.sel === 'acqua' ? 'sel' : ''} ${!T.azione ? 'off' : ''}" data-a="att" data-i="acqua"><span>💧</span>Acqua santa<em>${S.acqua}</em></div>`);
    b.push(`<div class="bt ${!T.azione || !S.pozioni ? 'off' : ''}" data-a="pozione"><span>🧪</span>Pozione<em>${S.pozioni}</em></div>`);
    b.push(`<div class="bt fine" data-a="fine"><span>⏎</span>Fine turno</div>`);
    $('#stato').style.display = ''; $('#stato').innerHTML = `<span class="pip" style="background:${T.azione ? '#e9c46a' : '#333'}"></span>Azione <span class="pip" style="background:${T.bonus ? '#5fae4e' : '#333'}"></span>Azione bonus <span class="pip" style="background:#4f86d8"></span>Movimento <b>${T.mov}</b> caselle`;
  } else if (CB) { $('#stato').style.display = ''; $('#stato').innerHTML = 'Turno dei nemici…'; }
  else {
    $('#stato').style.display = 'none';
    b.push(`<div class="bt ${!S.pozioni || S.pf >= S.pfMax ? 'off' : ''}" data-a="pozione"><span>🧪</span>Pozione<em>${S.pozioni}</em></div>`);
    if (S.acqua) b.push(`<div class="bt off"><span>💧</span>Acqua santa<em>${S.acqua}</em></div>`);
    b.push(`<div class="bt off"><span>🪙</span>Oro<em>${S.oro}</em></div>`);
    b.push(`<div class="bt" data-a="diario"><span>📖</span>Diario</div>`);
  }
  $('#barra').innerHTML = b.join('');
}

// dialoghi: restituisce l'indice scelto
function dialogo({titolo, sotto = '', testo = '', opzioni = [{t: 'Continua'}]}) {
  const d = $('#dlg'); d.style.display = 'block'; occupato++;
  d.innerHTML = `<h4>${titolo}</h4>${sotto ? `<div class="sub">${sotto}</div>` : ''}${testo.split('\n\n').map(p => `<p>${p}</p>`).join('')}${opzioni.map((o, i) => `<div class="op" data-i="${i}">${o.t}${o.nota ? `<small class="${o.grigio ? 'n' : ''}">${o.nota}</small>` : ''}</div>`).join('')}`;
  d.scrollTop = 0;
  return new Promise(res => { d.onclick = e => { const o = e.target.closest('.op'); if (!o) return; d.style.display = 'none'; d.onclick = null; occupato--; res(+o.dataset.i); }; });
}
function esito(html, {auto = 0} = {}) {
  const d = $('#esito'); d.innerHTML = html + `<div class="tap">tocca per continuare</div>`; d.style.display = 'block';
  return new Promise(res => { let fatto = false; const chiudi = () => { if (fatto) return; fatto = true; d.style.display = 'none'; d.onclick = null; dadi.pulisci(); res(); };
    d.onclick = chiudi; $('#dadiCv').onclick = chiudi; });
}
let occupato = 0;

/* ---------------- tiri ---------------- */
async function prova(abil, cd, perche = '') {
  const m = modAbil(S.cl, abil);
  occupato++; const d = rnd(20), tot = d + m, ok = tot >= cd;
  await tira({titolo: `Prova di ${abil}`, sotto: perche || EROI[S.cl].nome, cd, bonus: [[abil, m]], valori: [d], scelto: d, totale: tot, ok, tipo: 'prova', auto: IMP.tiroAuto});
  occupato--; return ok;
}
async function tiraDanni(dadiL, mod, col = 'rosso', crit = false, info = {}) {
  if (col !== 'scuro') { // tiri dell'eroe: dadi grandi al centro, come il d20
    const gruppi = dadiL.map(([n, f]) => ({f, valori: Array.from({length: n * (crit ? 2 : 1)}, () => rnd(f))}));
    const v = gruppi.flatMap(g => g.valori), tot = Math.max(1, v.reduce((a, b) => a + b, 0) + mod);
    occupato++; await tiraDanniG({titolo: info.titolo || (info.cura ? 'Cura' : 'Danni'), sotto: EROI[S.cl].nome, gruppi, mod, totale: tot, cura: !!info.cura, crit, tipo: info.tipo, auto: IMP.tiroAuto}); occupato--;
    return {v, tot, grande: true};
  }
  const spec = []; for (const [n, f] of dadiL) for (let k = 0; k < n * (crit ? 2 : 1); k++) spec.push({f, col});
  const v = await dadi.lancia(spec); return {v, tot: Math.max(1, v.reduce((a, b) => a + b, 0) + mod)};
}

/* ---------------- esplorazione ---------------- */
async function parlaIlde() {
  if (!S.f.ilde) {
    await dialogo({titolo: 'Madre Ilde', sotto: 'Sacerdotessa di San Vigilio', testo: `«Siete arrivati, finalmente. Il Lume arde sopra questa porta da duecento anni, e da duecento anni nessuno ha mai spezzato il cerchio di sale che lo protegge.\n\nStanotte qualcuno l'ha fatto. E dalla cripta dei monaci, sotto la cappella, sale un freddo che non sentivo da quando ero bambina.»`,
      opzioni: [{t: 'Chi può essere stato?'}]});
    await dialogo({titolo: 'Madre Ilde', testo: `«Non lo so. Gaspare, il sagrestano, stanotte era di guardia. Ora sta al Corvo Zoppo e beve, e non vuole dire niente a nessuno.\n\nGuardate il cerchio, parlate con lui. E se dovete scendere nelle cripte… che il Lume vi protegga.»`,
      opzioni: [{t: 'Lo scopriremo', nota: 'Madre Ilde ti affida una fiala di acqua santa.'}]});
    S.f.ilde = 1; S.acqua++; toast('Ricevi: Acqua santa'); hud(); return;
  }
  const o = await dialogo({titolo: 'Madre Ilde', sotto: 'Sacerdotessa di San Vigilio', testo: S.f.botola ? '«La botola è aperta? Allora andate. E tornate vivi.»' : '«La vecchia botola delle cripte è dietro la cappella. I monaci la chiudevano a chiave, e la chiave la tiene Gaspare.»',
    opzioni: [{t: 'Raccontami del Lume'}, {t: 'Congeda'}]});
  if (o === 0) await dialogo({titolo: 'Madre Ilde', testo: '«San Vigilio lo accese quando la peste dei morti arrivò dal nord. Finché arde, i morti di Pietrafonda dormono. È tutto quello che so. Il resto, i monaci l\'hanno portato nella tomba.»'});
}
async function parlaGaspare() {
  if (S.f.gaspare === 1) return dialogo({titolo: 'Gaspare', sotto: 'Il sagrestano', testo: '«Vi ho dato la chiave. Io laggiù non ci torno. Mai più.»'});
  if (S.f.gaspare === 2) return dialogo({titolo: 'Gaspare', sotto: 'Il sagrestano', testo: 'Gaspare ti volta le spalle e fissa il boccale vuoto. Non dirà altro.'});
  const o = await dialogo({titolo: 'Gaspare', sotto: 'Il sagrestano', testo: 'Ha le mani che tremano, il boccale vuoto e gli occhi rossi. Quando ti vede, sobbalza.\n\n«Non ho visto niente, d\'accordo? Niente!»',
    opzioni: [{t: 'Calmarlo con le buone', nota: `Persuasione CD 12 · ${segno(modAbil(S.cl, 'Persuasione'))}`}, {t: 'Spaventarlo', nota: `Intimidire CD 12 · ${segno(modAbil(S.cl, 'Intimidire'))}`}, {t: 'Capire cosa nasconde', nota: `Intuizione CD 13 · ${segno(modAbil(S.cl, 'Intuizione'))}`}, {t: 'Lasciarlo stare'}]});
  if (o === 3) return;
  const ok = await prova(['Persuasione', 'Intimidire', 'Intuizione'][o], [12, 12, 13][o]);
  if (ok) {
    await dialogo({titolo: 'Gaspare', sotto: 'Il sagrestano', testo: `${o === 2 ? 'Gli dici quello che hai capito: non è colpevole, è terrorizzato. Gaspare crolla.\n\n' : ''}«Stanotte ho visto la botola delle cripte aperta, dietro la cappella. E ne sono usciti… dei monaci. Ma non avevano la faccia. Solo ossa.\n\nSono scappato e con la lanterna ho rovesciato il sale. Non volevo! Tenete, è la chiave della botola. Io laggiù non torno.»`,
      opzioni: [{t: 'Prendi la chiave'}]});
    S.f.gaspare = 1; S.f.chiave = 1; toast('Ricevi: Chiave della cripta');
  } else { await dialogo({titolo: 'Gaspare', sotto: 'Il sagrestano', testo: 'Gaspare sbatte il boccale sul barile. «Lasciatemi in pace!» Non dirà più una parola.'}); S.f.gaspare = 2; }
  hud();
}
async function esaminaLume() {
  if (S.f.lume) return dialogo({titolo: 'Il Lume di San Vigilio', testo: S.f.benedizione ? 'La fiamma bianca sembra piegarsi verso di te, come se ti riconoscesse.' : 'La fiamma bianca arde immobile. Non ti dice niente.'});
  const o = await dialogo({titolo: 'Il Lume di San Vigilio', testo: 'Una lanterna d\'ottone sopra la porta della cappella. La fiamma è bianca e non scalda, e non trema nemmeno quando soffia il vento.',
    opzioni: [{t: 'Pregare davanti al Lume', nota: `Religione CD 12 · ${segno(modAbil(S.cl, 'Religione'))}`}, {t: 'Studiare la fiamma', nota: `Arcano CD 13 · ${segno(modAbil(S.cl, 'Arcano'))}`}, {t: 'Lasciar perdere'}]});
  if (o === 2) return;
  S.f.lume = 1; const ok = await prova(o === 0 ? 'Religione' : 'Arcano', o === 0 ? 12 : 13);
  if (ok) { S.f.benedizione = 1; await dialogo({titolo: 'Benedizione del Lume', testo: 'La fiamma si allunga verso di te e per un istante senti un calore che non viene dal fuoco.\n\n<b>Benedizione del Lume:</b> nel prossimo scontro aggiungi 1d4 ai tuoi tiri per colpire.'}); }
  else await dialogo({titolo: 'Il Lume di San Vigilio', testo: 'La fiamma resta muta. Forse non è il momento.'});
  hud();
}
async function esaminaCerchio() {
  if (S.f.cerchio) return dialogo({titolo: 'Cerchio di sale', testo: S.f.tracce ? 'Le impronte di piedi nudi, mescolate a polvere d\'ossa, girano attorno alla cappella e spariscono sul retro.' : 'Sale, fango e nient\'altro.'});
  const o = await dialogo({titolo: 'Cerchio di sale spezzato', testo: 'Un cerchio di sale grosso, largo come un carro, attorno all\'ingresso della cappella. In un punto è stato spazzato via, come da un calcio.',
    opzioni: [{t: 'Cercare indizi', nota: `Indagare CD 12 · ${segno(modAbil(S.cl, 'Indagare'))}`}, {t: 'Seguire le tracce', nota: `Sopravvivenza CD 12 · ${segno(modAbil(S.cl, 'Sopravvivenza'))}`}, {t: 'Lasciar perdere'}]});
  if (o === 2) return;
  S.f.cerchio = 1; const ok = await prova(o === 0 ? 'Indagare' : 'Sopravvivenza', 12);
  if (ok) { S.f.tracce = 1; await dialogo({titolo: 'Tracce', testo: 'Il sale non è stato spezzato apposta: qualcuno l\'ha rovesciato correndo, e c\'è l\'olio di una lanterna.\n\nMa ci sono anche altre impronte: piedi nudi, magri, con polvere d\'ossa al posto del fango. Girano dietro la cappella, verso la vecchia <b>botola delle cripte</b>.'}); }
  else await dialogo({titolo: 'Cerchio di sale', testo: 'Sale, fango, il segno di uno stivale. Non capisci altro.'});
  hud();
}
async function esaminaPozzo() {
  if (S.f.pozzo) return dialogo({titolo: 'Pozzo', testo: 'Acqua nera, ferma. Niente altro.'});
  const o = await dialogo({titolo: 'Pozzo', testo: 'Il vecchio pozzo della piazza. Sul bordo, qualcuno ha inciso il simbolo di San Vigilio.', opzioni: [{t: 'Guardare dentro', nota: `Percezione CD 13 · ${segno(modAbil(S.cl, 'Percezione'))}`}, {t: 'Lasciar perdere'}]});
  if (o) return; S.f.pozzo = 1;
  if (await prova('Percezione', 13)) { S.acqua++; await dialogo({titolo: 'Pozzo', testo: 'Appesa a un chiodo, appena sotto il bordo, c\'è una fiala di vetro legata con lo spago: <b>acqua santa</b> benedetta da San Vigilio.'}); toast('Ricevi: Acqua santa'); }
  else await dialogo({titolo: 'Pozzo', testo: 'Acqua nera, ferma. Ti sembra di vedere qualcosa luccicare, ma è troppo buio.'});
  hud();
}
async function bottino(k, testo, fx) {
  if (S.f[k]) return dialogo({titolo: k === 'barili' ? 'Barili' : k === 'casse' ? 'Casse' : 'Forziere', testo: 'Vuoto.'});
  S.f[k] = 1; eroe.anim('PickUp', {once: true}); fx(); await dialogo({titolo: k === 'barili' ? 'Barili' : k === 'casse' ? 'Casse' : 'Forziere', testo}); hud();
}
async function botola() {
  if (S.f.botola) return scendi();
  const ops = [];
  if (S.f.chiave) ops.push({t: 'Aprire con la chiave di Gaspare', k: 'chiave'});
  ops.push({t: 'Forzare la botola', nota: `Atletica CD 14 · ${segno(modAbil(S.cl, 'Atletica'))}${S.f.chiave ? '' : ' · fa rumore'}`, k: 'forza'});
  if (S.cl === 'Ladro') ops.push({t: 'Scassinare la serratura', nota: `Rapidità di mano CD 13 · ${segno(modAbil(S.cl, 'Rapidità di mano'))}`, k: 'scasso'});
  ops.push({t: 'Andarsene', k: 'no'});
  const o = await dialogo({titolo: 'Botola delle cripte', testo: 'Una grata di ferro nel selciato, chiusa da un lucchetto arrugginito. Dal basso sale un\'aria gelida che sa di cera e di terra.', opzioni: ops});
  const k = ops[o].k; if (k === 'no') return;
  let ok = k === 'chiave';
  if (k === 'forza') { ok = await prova('Atletica', 14); S.f.rumore = 1; }
  if (k === 'scasso') ok = await prova('Rapidità di mano', 13);
  if (!ok) { await dialogo({titolo: 'Botola delle cripte', testo: k === 'forza' ? 'La grata cigola e sbatte con un rumore che rimbomba fino in fondo alle scale. Non cede.' : 'Il lucchetto non si apre. Puoi riprovare.'}); return; }
  S.f.botola = 1; MAPPA.botola.visible = false; hud();
  await dialogo({titolo: 'Botola delle cripte', testo: 'La grata si apre. Una scala di pietra scende nel buio.', opzioni: [{t: 'Scendere nelle cripte'}, {t: 'Non ancora'}]}).then(i => i === 0 && scendi());
}
async function scendi() {
  const n = $('#nero'); n.style.opacity = 1; occupato++; await attendi(650);
  await mappaCripta(); eroe.o.position.set(0, 0, 8); eroe.o.rotation.y = Math.PI; eroe.angoloT = Math.PI; MAPPA.g.add(eroe.o); ATTORI.push(eroe);
  S.mappa = 'cripta'; hud(); camSegui(true); n.style.opacity = 0; occupato--; toast('Le cripte dei monaci');
  S.snapshot = JSON.stringify({pf: S.pf, ris: S.ris, pozioni: S.pozioni, acqua: S.acqua, giav: S.giav});
}
async function altare() {
  S.f.altare = 1; hud();
  await dialogo({titolo: 'Altare dell\'abate', testo: 'Sull\'altare c\'è un sigillo di cera nera, spezzato in due. Sopra, il simbolo di una fiamma rovesciata.\n\nSotto la cera, inciso nella pietra, leggi:\n\n<i>«Finché il Lume arde, i morti dormono. Quando si spegnerà, l\'abate tornerà a chiamarli.»</i>\n\nQualcuno ha spezzato il sigillo dall\'interno. E i monaci non si sono svegliati da soli.', opzioni: [{t: 'Risalire'}]});
  fineProlo();
}

/* ---------------- combattimento ---------------- */
const Q = 2, QX = -13, QZ = -13, QI = 14, QJ = 12;
const qc = (i, j) => [QX + i * Q, QZ + j * Q];
const qDa = (x, z) => [Math.round((x - QX) / Q), Math.round((z - QZ) / Q)];
const dist = (a, b) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
let quadri = [];
const texQuadro = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.fillStyle = 'rgba(90,150,255,.22)'; x.fillRect(0, 0, 64, 64); x.strokeStyle = 'rgba(150,200,255,.95)'; x.lineWidth = 4; x.strokeRect(4, 4, 56, 56); return new THREE.CanvasTexture(c); })();
function qBloccato(i, j, esclusi = []) {
  if (i < 0 || j < 0 || i >= QI || j >= QJ) return true;
  const [x, z] = qc(i, j);
  for (const o of MAPPA.ost) { if (o.r ? Math.hypot(x - o.x, z - o.z) < o.r + .6 : Math.abs(x - o.x) < o.w / 2 + .6 && Math.abs(z - o.z) < o.d / 2 + .6) return true; }
  for (const c of CB.attori) if (c.vivo && !esclusi.includes(c) && c.q[0] === i && c.q[1] === j) return true;
  return false;
}
function raggiungibili(c, passi) {
  const vis = new Map(), coda = [[c.q[0], c.q[1], 0]]; vis.set(c.q.join(), {d: 0, da: null});
  while (coda.length) { const [i, j, d] = coda.shift(); if (d >= passi) continue;
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const ni = i + di, nj = j + dj, k = ni + ',' + nj;
      if (vis.has(k) || qBloccato(ni, nj, [c])) continue; vis.set(k, {d: d + 1, da: i + ',' + j}); coda.push([ni, nj, d + 1]); } }
  return vis;
}
function mostraQuadri(mappa) {
  for (const m of quadri) MAPPA.g.remove(m); quadri = [];
  if (!mappa) return;
  for (const [k, v] of mappa) { if (!v.d) continue; const [i, j] = k.split(',').map(Number), [x, z] = qc(i, j);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.86, 1.86), new THREE.MeshBasicMaterial({map: texQuadro, transparent: true, depthWrite: false, fog: false})); m.rotation.x = -Math.PI / 2; m.position.set(x, .24, z); m.userData.q = [i, j]; MAPPA.g.add(m); quadri.push(m); }
}
let anelli = [];
function aggiornaAnelli() {
  for (const a of anelli) MAPPA.g.remove(a); anelli = [];
  if (!CB) return;
  for (const c of CB.attori) { if (!c.vivo) continue;
    const col = c.eroe ? (CB.attivo === c ? 0xe9c46a : 0x5fae4e) : (CB.attivo === c ? 0xff7050 : 0xb02a20);
    const r = new THREE.Mesh(new THREE.RingGeometry(.82, .98, 40), new THREE.MeshBasicMaterial({color: col, transparent: true, opacity: .9, depthWrite: false})); r.rotation.x = -Math.PI / 2; r.position.set(c.a.o.position.x, .22, c.a.o.position.z); MAPPA.g.add(r); anelli.push(r); }
}
async function iniziaCombattimento(sorpresa) {
  occupato++;
  const he = {eroe: true, nome: EROI[S.cl].nome.split(' ')[0], a: eroe, vivo: true};
  CB = {attori: [he, ...MAPPA.nemici], round: 1, sorpresa, t: {}};
  for (const c of CB.attori) { c.q = qDa(c.a.o.position.x, c.a.o.position.z); }
  // sposta sulle caselle libere
  for (const c of CB.attori) { let [i, j] = c.q; if (qBloccato(i, j, [c])) { outer: for (let r = 1; r < 5; r++) for (let a = -r; a <= r; a++) for (const [di, dj] of [[a, -r], [a, r], [-r, a], [r, a]]) if (!qBloccato(i + di, j + dj, [c])) { i += di; j += dj; break outer; } }
    c.q = [i, j]; const [x, z] = qc(i, j); c.a.o.position.set(x, 0, z); }
  await Promise.all(MAPPA.nemici.map(e => { e.a.idle = 'Idle_Combat'; e.a.guarda(eroe.o.position.x, eroe.o.position.z); return e.a.anim('Skeletons_Awaken_Standing', {once: true, dopo: 'Idle_Combat'}) || null; }));
  $('#mname').style.display = 'block'; $('#ini').style.display = 'flex';
  // iniziativa
  const dm = MOD(EROI[S.cl].car.des);
  const [d] = await dadi.lancia([{f: 20, col: IMP.skin}]);
  he.ini = d + dm;
  for (const e of MAPPA.nemici) e.ini = rnd(20) + e.N.ini;
  await esito(`<div class="t">Iniziativa</div><div class="n">${d} ${dm >= 0 ? '+' : '−'} ${Math.abs(dm)} = ${he.ini}</div><div class="c">${MAPPA.nemici.map(e => `${e.nome}: ${e.ini}`).join(' · ')}</div>${sorpresa ? '<div class="r ok">I nemici sono sorpresi: saltano il primo round!</div>' : ''}`, {auto: 2800});
  CB.ordine = CB.attori.slice().sort((a, b) => b.ini - a.ini || (a.eroe ? -1 : 1));
  occupato--;
  ciclo();
}
function iniziativaUI() {
  $('#ini').innerHTML = `<b>Round ${CB.round}</b>` + CB.ordine.map(c => c.eroe ? `<div class="${CB.attivo === c ? 'now' : ''}" style="background-image:url(assets/r/${EROI[S.cl].ritr}.webp)">${c.ini}</div>` : `<div class="en ${CB.attivo === c ? 'now' : ''} ${c.vivo ? '' : 'morto'}" title="${c.nome}">☠</div>`).join('');
  const bers = CB.bersaglio && CB.bersaglio.vivo ? CB.bersaglio : MAPPA.nemici.find(e => e.vivo);
  if (bers) { const p = bers.pf / bers.pfMax; $('#mname').style.background = `linear-gradient(90deg,rgba(130,8,8,.88) 0 ${p * 100}%,rgba(40,4,4,.82) ${p * 100}%)`;
    $('#mname').innerHTML = `${bers.nome}<small>Non morto · CA ${bers.ca} · ${bers.pf}/${bers.pfMax} PF</small>`; }
}
async function ciclo() {
  while (CB) {
    for (const c of CB.ordine) {
      if (!CB) return; if (!c.vivo) continue;
      CB.attivo = c; iniziativaUI(); aggiornaAnelli();
      if (c.eroe) await turnoEroe(c);
      else if (!(CB.sorpresa && CB.round === 1)) await turnoNemico(c);
      else { toast(`${c.nome} è sorpreso`, 1000); await attendi(900); }
      if (await controllaFine()) return;
    }
    CB.round++;
  }
}
function turnoEroe(c) {
  return new Promise(res => {
    const E = EROI[S.cl];
    CB.t = {azione: 1, bonus: 1, mov: E.vel, furtivoUsato: 0}; CB.turnoEroe = true; CB.sel = CB.sel ?? 0; CB.fineTurno = res;
    if (S.ira) S.iraRound = (S.iraRound || 0) + 1;
    mostraQuadri(raggiungibili(c, CB.t.mov)); hud();
    toast('Il tuo turno', 900);
  });
}
function chiudiTurnoEroe() { if (!CB || !CB.turnoEroe) return; CB.turnoEroe = false; mostraQuadri(null); hud(); const f = CB.fineTurno; CB.fineTurno = null; f && f(); }
async function muoviEroeA(i, j) {
  const he = CB.attori[0], mappa = raggiungibili(he, CB.t.mov), k = i + ',' + j, v = mappa.get(k); if (!v || !v.d) return;
  const pass = []; let cur = k; while (cur && mappa.get(cur).da) { pass.unshift(cur); cur = mappa.get(cur).da; }
  occupato++; mostraQuadri(null);
  await eroe.vai(pass.map(s => { const [a, b] = s.split(',').map(Number), [x, z] = qc(a, b); return new THREE.Vector3(x, 0, z); }));
  he.q = [i, j]; CB.t.mov -= v.d; occupato--; aggiornaAnelli();
  if (CB && CB.turnoEroe) { mostraQuadri(raggiungibili(he, CB.t.mov)); hud(); autoFine(); }
}
function autoFine() { /* il turno finisce solo con «Fine turno» */ }
async function attaccoEroe(bers) {
  const E = EROI[S.cl], he = CB.attori[0], sel = CB.sel;
  let A;
  if (sel === 'dardo') A = {n: 'Dardo incantato', dardo: 1, port: 24};
  else if (sel === 'acqua') A = {n: 'Acqua santa', ic: '💧', b: MOD(E.car.des) + 2, d: [[2, 6]], m: 0, t: 'radioso', port: 4, anim: 'Use_Item', acqua: 1};
  else A = E.att[sel];
  const dq = dist(he.q, bers.q);
  if (dq > A.port) return toast(A.port === 1 ? 'Troppo lontano: avvicinati' : 'Fuori portata', 1300);
  if (A.usi && S.giav <= 0) return toast('Non hai più giavellotti');
  occupato++; CB.t.azione = 0; CB.bersaglio = bers; iniziativaUI();
  eroe.guarda(bers.a.o.position.x, bers.a.o.position.z); await attendi(200);
  if (A.dardo) {
    S.ris--; await eroe.anim('Spellcast_Shoot', {once: true}); dardoVisivo(bers);
    const r = await tiraDanni([[3, 4]], 3, 'blu', false, {titolo: 'Dardo incantato', tipo: 'forza'});
    if (!r.grande) await esito(`<div class="t">Dardo incantato → ${bers.nome}</div><div class="n">${r.v.join(' + ')} + 3 = ${r.tot}</div><div class="r ok">Tre dardi colpiscono sempre!</div>`, {auto: 2400});
    await infliggi(bers, r.tot); occupato--; hud(); return;
  }
  if (A.usi) S.giav--; if (A.acqua) S.acqua--;
  const anim = eroe.anim(A.anim || '1H_Melee_Attack_Slice_Diagonal', {once: true});
  if (A.magia) setTimeout(() => dardoVisivo(bers, 0xff7a2a), 350);
  await anim;
  const vant = S.nascosto, v = vant ? [rnd(20), rnd(20)] : [rnd(20)];
  const d20 = Math.max(...v), b4 = S.f.benedizione ? rnd(4) : 0;
  const tot = d20 + A.b + b4, crit = d20 === 20, colpo = crit || (d20 !== 1 && tot >= bers.ca);
  const furtivo = A.furtivo && vant && !CB.t.furtivoUsato && colpo;
  await tira({titolo: `${A.n} → ${bers.nome}`, sotto: EROI[S.cl].nome, cd: bers.ca, cdNome: 'Classe Armatura', bonus: [['Attacco', A.b]], valori: v, scelto: d20, extra: b4 ? [['Benedizione del Lume', b4]] : [], totale: tot, ok: colpo, crit, tipo: 'att', auto: IMP.tiroAuto});
  if (S.nascosto) { S.nascosto = 0; }
  if (colpo) {
    const dl = A.d.slice(); if (furtivo) { dl.push([1, 6]); CB.t.furtivoUsato = 1; }
    const mod = A.m + (A.ira && S.ira ? 2 : 0);
    const r = await tiraDanni(dl, mod, A.acqua ? 'oro' : 'rosso', crit, {titolo: `Danni · ${A.n}`, tipo: A.t});
    if (!r.grande) await esito(`<div class="t">Danni${furtivo ? ' · attacco furtivo' : ''}${A.ira && S.ira ? ' · ira' : ''}</div><div class="n">${r.v.join(' + ')}${mod ? ` ${mod > 0 ? '+' : '−'} ${Math.abs(mod)}` : ''} = ${r.tot}</div><div class="c">${A.t}</div>`, {auto: 1800});
    await infliggi(bers, r.tot);
  } else { bers.a.anim('Hit_A', {once: true}); }
  occupato--; hud();
}
function dardoVisivo(bers, col = 0x8aa0ff) {
  const s = new THREE.Mesh(new THREE.SphereGeometry(.22, 10, 8), new THREE.MeshBasicMaterial({color: 0xffffff})); const l = new THREE.PointLight(col, 40, 8, 2); s.add(l); s.add(bagliore(col, 0, 0, 0, 2.2, s));
  const p0 = eroe.o.position.clone().setY(1.6), p1 = bers.a.o.position.clone().setY(1.4); s.position.copy(p0); MAPPA.g.add(s);
  let t = 0; const f = () => { t += .06; s.position.lerpVectors(p0, p1, Math.min(1, t)); if (t < 1) requestAnimationFrame(f); else MAPPA.g.remove(s); }; f();
}
function numeroVolante(x, y, z, txt, col = '#ffd36b') {
  const d = document.createElement('div'); d.className = 'lab'; d.style.background = 'none'; d.style.fontSize = '30px'; d.style.color = col; d.style.textShadow = '0 2px 0 #000,0 0 10px #000'; d.textContent = txt;
  $('#etich').appendChild(d); const p = new THREE.Vector3(x, y, z); let t = 0;
  const f = () => { t += .016; p.y += .03; const v = p.clone().project(cam); d.style.left = (v.x + 1) / 2 * innerWidth + 'px'; d.style.top = (1 - v.y) / 2 * innerHeight + 'px'; d.style.opacity = 1 - t; if (t < 1) requestAnimationFrame(f); else d.remove(); }; f();
}
async function infliggi(bers, n) {
  bers.pf = Math.max(0, bers.pf - n); numeroVolante(bers.a.o.position.x, 2.8, bers.a.o.position.z, '-' + n);
  if (bers.pf <= 0) { bers.vivo = false; bers.a.idle = 'Death_C_Skeletons'; await bers.a.anim('Death_C_Skeletons', {once: true, dopo: false}); toast(`${bers.nome} cade in pezzi`, 1300); }
  else await bers.a.anim('Hit_A', {once: true});
  iniziativaUI(); aggiornaAnelli();
}
async function turnoNemico(e) {
  const he = CB.attori[0]; await attendi(350);
  if (dist(e.q, he.q) > 1) {
    const m = raggiungibili(e, e.N.vel); let best = null, bd = 1e9;
    for (const [k, v] of m) { const q = k.split(',').map(Number), d = dist(q, he.q); if (d < bd || (d === bd && v.d < best.v.d)) { bd = d; best = {k, v, q}; } }
    if (best && best.v.d) { const pass = []; let cur = best.k; while (cur && m.get(cur).da) { pass.unshift(cur); cur = m.get(cur).da; }
      await e.a.vai(pass.map(s => { const [a, b] = s.split(',').map(Number), [x, z] = qc(a, b); return new THREE.Vector3(x, 0, z); })); e.q = best.q; aggiornaAnelli(); }
  }
  if (dist(e.q, he.q) > 1) return;
  e.a.guarda(eroe.o.position.x, eroe.o.position.z); await attendi(150);
  await e.a.anim('1H_Melee_Attack_Chop', {once: true});
  const At = e.N.att, svant = S.nascosto;
  let d20;
  if (IMP.dadiNemici === '3d') { const v = await dadi.lancia(svant ? [{f: 20, col: 'scuro'}, {f: 20, col: 'scuro'}] : [{f: 20, col: 'scuro'}]); d20 = svant ? Math.min(...v) : v[0]; }
  else d20 = svant ? Math.min(rnd(20), rnd(20)) : rnd(20);
  const ca = EROI[S.cl].ca, tot = d20 + At.b, crit = d20 === 20, colpo = crit || (d20 !== 1 && tot >= ca);
  let danno = 0, dv = [];
  if (colpo) { if (IMP.dadiNemici === '3d') { await attendi(500); const r = await tiraDanni(At.d, At.m, 'scuro', crit); danno = r.tot; dv = r.v; }
    else { for (const [n, f] of At.d) for (let k = 0; k < n * (crit ? 2 : 1); k++) dv.push(rnd(f)); danno = dv.reduce((a, b) => a + b, 0) + At.m; }
    if (S.ira && ['tagliente', 'perforante', 'contundente'].includes(At.t)) danno = Math.floor(danno / 2); }
  await esito(`<div class="t">${e.nome} · ${At.n}${svant ? ' · svantaggio' : ''}</div><div class="n">${d20} + ${At.b} = ${tot}</div><div class="c">contro la tua CA ${ca}</div><div class="r ${colpo ? 'ko' : 'ok'}">${colpo ? `${crit ? 'Critico! ' : ''}Ti colpisce: ${danno} danni${S.ira ? ' (dimezzati dall\'ira)' : ''}` : 'Ti manca!'}</div>`, {auto: IMP.dadiNemici === '3d' ? 2200 : 1500});
  if (colpo) { S.pf -= danno; numeroVolante(eroe.o.position.x, 2.8, eroe.o.position.z, '-' + danno, '#ff6050'); hud();
    if (S.pf <= 0) { S.pf = 0; eroe.idle = 'Death_A'; await eroe.anim('Death_A', {once: true, dopo: false}); } else await eroe.anim('Hit_A', {once: true}); }
}
async function controllaFine() {
  if (S.pf <= 0) { const c = CB; CB = null; mostraQuadri(null); aggiornaAnelli(); $('#mname').style.display = 'none'; $('#ini').style.display = 'none'; hud(); await sconfitta(); return true; }
  if (MAPPA.nemici.every(e => !e.vivo)) {
    CB = null; mostraQuadri(null); aggiornaAnelli(); $('#mname').style.display = 'none'; $('#ini').style.display = 'none';
    S.f.vittoria = 1; S.ira = 0; S.nascosto = 0; for (const e of MAPPA.nemici) { e.lab.remove(); e.hb.remove(); }
    eroe.anim('Cheer', {once: true}); toast('Vittoria!', 2200); hud(); return true;
  }
  return false;
}
async function sconfitta() {
  const o = await dialogo({titolo: 'Sei caduto', testo: 'Il freddo della cripta ti entra nelle ossa e tutto diventa buio.\n\nMa la storia non finisce così: puoi riprovare lo scontro da quando sei sceso nelle cripte.', opzioni: [{t: 'Riprova'}]});
  const sn = JSON.parse(S.snapshot); Object.assign(S, sn, {pf: S.pfMax, ira: 0, nascosto: 0});
  await scendi(); eroe.idle = S.cl === 'Barbaro' ? '2H_Melee_Idle' : 'Idle'; eroe.anim(eroe.idle); S.f.incontro = 0;
}
/* azioni dalla barra */
async function azioneBarra(a, i) {
  if (occupato && !(CB && CB.turnoEroe)) return;
  if (a === 'pozione') {
    if (!S.pozioni) return;
    if (CB) { if (!CB.t.azione) return; CB.t.azione = 0; }
    occupato++; S.pozioni--; await eroe.anim('Use_Item', {once: true});
    const r = await tiraDanni([[2, 4]], 2, 'rosso', false, {cura: 1, titolo: 'Pozione di guarigione'}); const prima = S.pf; S.pf = Math.min(S.pfMax, S.pf + r.tot);
    if (!r.grande) await esito(`<div class="t">Pozione di guarigione</div><div class="n">${r.v.join(' + ')} + 2 = ${r.tot}</div><div class="r ok">+${S.pf - prima} PF</div>`, {auto: 1800}); occupato--; hud(); return;
  }
  if (a === 'diario') return dialogo({titolo: 'Diario', testo: `<b>Pietrafonda, notte.</b> Il cerchio di sale attorno al Lume è stato spezzato. Madre Ilde teme qualcosa nelle cripte dei monaci.\n\n${S.f.tracce ? 'Impronte di piedi nudi e polvere d\'ossa portano alla botola dietro la cappella.\n\n' : ''}${S.f.gaspare === 1 ? 'Gaspare ha visto dei monaci di ossa uscire dalla botola. Ti ha dato la chiave.\n\n' : ''}${S.f.benedizione ? 'Il Lume ti ha benedetto.\n\n' : ''}Oro: ${S.oro} · Pozioni: ${S.pozioni} · Acqua santa: ${S.acqua}`});
  if (!CB || !CB.turnoEroe || occupato) return;
  if (a === 'att') { CB.sel = isNaN(+i) ? i : +i; hud(); toast('Scegli un nemico', 900); return; }
  if (a === 'fine') return chiudiTurnoEroe();
  if (a === 'vento') { if (!CB.t.bonus || !S.ris) return; CB.t.bonus = 0; S.ris--; occupato++; const r = await tiraDanni([[1, 10]], 1, 'oro', false, {cura: 1, titolo: 'Secondo vento'}); const p = S.pf; S.pf = Math.min(S.pfMax, S.pf + r.tot);
    if (!r.grande) await esito(`<div class="t">Secondo vento</div><div class="n">${r.v[0]} + 1 = ${r.tot}</div><div class="r ok">+${S.pf - p} PF</div>`, {auto: 1700}); occupato--; hud(); return; }
  if (a === 'ira') { if (!CB.t.bonus || !S.ris) return; CB.t.bonus = 0; S.ris--; S.ira = 1; eroe.anim('Cheer', {once: true}); toast('IRA! +2 ai danni, dimezzi i danni fisici', 1800); hud(); return; }
  if (a === 'nascondi') { if (!CB.t.bonus) return; CB.t.bonus = 0; occupato++; const ok = await prova('Furtività', 10, 'contro la vista dei morti'); occupato--; if (ok) { S.nascosto = 1; toast('Sei nascosto: vantaggio al prossimo attacco'); } hud(); return; }
}
$('#barra').addEventListener('click', e => { const b = e.target.closest('.bt'); if (b && b.dataset.a) azioneBarra(b.dataset.a, b.dataset.i); });

/* ---------------- input ---------------- */
const ray = new THREE.Raycaster(), ptr = new THREE.Vector2(), piano = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
let giu = null, dita = new Map(), pinch0 = 0, zoom0 = 1;
cv.addEventListener('pointerdown', e => { dita.set(e.pointerId, [e.clientX, e.clientY]); if (dita.size === 2) { const [a, b] = [...dita.values()]; pinch0 = Math.hypot(a[0] - b[0], a[1] - b[1]); zoom0 = zoom; giu = null; } else giu = [e.clientX, e.clientY, performance.now()]; });
cv.addEventListener('pointermove', e => { if (!dita.has(e.pointerId)) return; dita.set(e.pointerId, [e.clientX, e.clientY]); if (dita.size === 2 && pinch0) { const [a, b] = [...dita.values()]; zoom = Math.min(1.35, Math.max(.65, zoom0 * pinch0 / Math.hypot(a[0] - b[0], a[1] - b[1]))); } });
cv.addEventListener('pointerup', e => { dita.delete(e.pointerId); if (dita.size < 2) pinch0 = 0; if (!giu) return; const [x, y] = giu; giu = null; if (Math.hypot(e.clientX - x, e.clientY - y) < 12) tocco(e.clientX, e.clientY); });
cv.addEventListener('wheel', e => { zoom = Math.min(1.35, Math.max(.65, zoom * (e.deltaY > 0 ? 1.08 : .93))); }, {passive: true});
function ping(x, y) { const d = document.createElement('div'); d.className = 'ping'; d.style.left = x + 'px'; d.style.top = y + 'px'; $('#etich').appendChild(d); setTimeout(() => d.remove(), 600); }
function vicino(x, z, raggio) { const p = eroe.o.position; return Math.hypot(p.x - x, p.z - z) <= raggio; }
async function tocco(sx, sy) {
  if (!S || !eroe) return;
  ptr.set(sx / innerWidth * 2 - 1, -(sy / innerHeight) * 2 + 1); ray.setFromCamera(ptr, cam);
  const pt = new THREE.Vector3(); ray.ray.intersectPlane(piano, pt);
  // combattimento
  if (CB) {
    if (!CB.turnoEroe || occupato) return;
    // nemico?
    let bers = null, bd = 1e9;
    for (const e of MAPPA.nemici) { if (!e.vivo) continue; const p = e.a.o.position, d = ray.ray.distanceToPoint(new THREE.Vector3(p.x, 1.2, p.z)); if (d < 1.3 && d < bd) { bd = d; bers = e; } }
    if (bers) { if (!CB.t.azione) return toast('Hai già usato l\'azione', 1100); ping(sx, sy); return attaccoEroe(bers); }
    const [i, j] = qDa(pt.x, pt.z); ping(sx, sy); return muoviEroeA(i, j);
  }
  if (occupato) return;
  // interazione?
  let scelto = null, bd = 1e9;
  for (const it of INTER) { if (it.vis && !it.vis()) continue; const d = ray.ray.distanceToPoint(new THREE.Vector3(it.x, it.y || 1.4, it.z)); if (d < 1.4 && d < bd) { bd = d; scelto = it; } }
  ping(sx, sy);
  if (scelto) {
    const r = scelto.raggio || 1.9;
    if (!vicino(scelto.x, scelto.z, r + .2)) { const ang = Math.atan2(eroe.o.position.x - scelto.x, eroe.o.position.z - scelto.z); const p = percorso(eroe.o.position.x, eroe.o.position.z, scelto.x + Math.sin(ang) * r * .8, scelto.z + Math.cos(ang) * r * .8);
      if (!p) return; const id = ++mossaId; await eroe.vai(p, p.length && eroe.o.position.distanceTo(p[p.length - 1]) > 7); if (id !== mossaId) return; }
    eroe.guarda(scelto.x, scelto.z); if (scelto.att) scelto.att.guarda(eroe.o.position.x, eroe.o.position.z);
    await scelto.fn(); return;
  }
  const p = percorso(eroe.o.position.x, eroe.o.position.z, pt.x, pt.z); if (!p) return;
  mossaId++; eroe.vai(p, eroe.o.position.distanceTo(pt) > 7);
}
let mossaId = 0;

/* ---------------- telecamera ed etichette ---------------- */
const camT = new THREE.Vector3();
function camSegui(subito) {
  const p = eroe.o.position, off = new THREE.Vector3(15, 38, 29).multiplyScalar(zoom * (CB ? 1.12 : 1) * (innerWidth < innerHeight ? 1.25 : 1));
  const tgt = new THREE.Vector3(p.x, 0, p.z - (innerWidth < innerHeight ? 0 : 1.5));
  if (subito) camT.copy(tgt); else camT.lerp(tgt, .08);
  cam.position.copy(camT).add(off); cam.lookAt(camT);
  const d = off.length(); if (!scene.fog) scene.fog = new THREE.Fog(0, 1, 2); scene.fog.near = d - 6; scene.fog.far = d + (MAPPA && MAPPA.nome === 'cripta' ? 30 : 34);
  if (luna) { luna.position.set(p.x - 14, 30, p.z + 12); luna.target.position.set(p.x, 0, p.z); }
  if (luceEroe) luceEroe.position.set(p.x, 5.5, p.z + 1.5);
}
function trasparenze() {
  if (!MAPPA || !MAPPA.edifici) return;
  const p = eroe.o.position.clone().setY(1.2), dir = p.clone().sub(cam.position), L = dir.length(); dir.normalize(); const r = new THREE.Ray(cam.position, dir), hit = new THREE.Vector3();
  for (const e of MAPPA.edifici) { const t = !!r.intersectBox(e.box, hit) && hit.distanceTo(cam.position) < L - .8;
    if (t !== e.trasp) { e.trasp = t; e.o.traverse(m => { if (m.isMesh) { m.material.transparent = t; m.material.opacity = t ? .28 : 1; m.material.depthWrite = !t; m.castShadow = true; } }); } }
}
function etichette() {
  const W = innerWidth, H = innerHeight, v = new THREE.Vector3();
  for (const it of INTER) {
    const vis = (!it.vis || it.vis()) && vicino(it.x, it.z, 15) && !CB;
    if (!vis) { it.lab.style.display = 'none'; continue; }
    v.set(it.att ? it.att.o.position.x : it.x, it.att ? 3.1 : (it.y || 1.6) + .6, it.att ? it.att.o.position.z : it.z).project(cam);
    it.lab.style.display = ''; it.lab.className = 'lab ' + (it.cls || '') + (it.quest && it.quest() ? ' q' : ''); it.lab.textContent = it.nome;
    it.lab.style.left = (v.x + 1) / 2 * W + 'px'; it.lab.style.top = (1 - v.y) / 2 * H + 'px';
  }
  if (MAPPA && MAPPA.nemici) for (const e of MAPPA.nemici) {
    if (!e.vivo || !vicino(e.a.o.position.x, e.a.o.position.z, 16)) { e.lab.style.display = e.hb.style.display = 'none'; continue; }
    v.set(e.a.o.position.x, 3.2, e.a.o.position.z).project(cam);
    e.lab.style.display = e.hb.style.display = ''; e.lab.textContent = e.nome; e.lab.style.left = e.hb.style.left = (v.x + 1) / 2 * W + 'px'; e.lab.style.top = (1 - v.y) / 2 * H - 8 + 'px'; e.hb.style.top = (1 - v.y) / 2 * H + 'px';
    e.hb.firstChild.style.width = (e.pf / e.pfMax * 100) + '%';
  }
}

/* ---------------- ciclo ---------------- */
const orologio = new THREE.Clock();
function loop() {
  requestAnimationFrame(loop);
  const dt = Math.min(window.__DTMAX || .05, orologio.getDelta());
  for (const a of ATTORI) a.update(dt);
  if (eroe) {
    camSegui(false); etichette(); trasparenze();
    // incontro nella cripta
    if (MAPPA.nome === 'cripta' && !CB && !S.f.vittoria && !S.f.incontro && !occupato && eroe.o.position.z < -.5) { S.f.incontro = 1; eroe.ferma(); incontro(); }
  }
  R.render(scene, cam);
}
async function incontro() {
  const ops = [];
  if (!S.f.rumore) ops.push({t: 'Avvicinarti in silenzio', nota: `Furtività CD 12 · ${segno(modAbil(S.cl, 'Furtività'))} · se riesce, i nemici sono sorpresi`});
  ops.push({t: 'Attaccare!'});
  const o = await dialogo({titolo: 'I monaci di ossa', testo: S.f.rumore ? 'Davanti all\'altare, due monaci di ossa si voltano verso di te. Il rumore della grata li ha svegliati: ti stavano aspettando.' : 'Davanti all\'altare, due monaci di ossa restano immobili, le spade abbassate, come in preghiera. Non ti hanno ancora sentito.', opzioni: ops});
  let sorpresa = false;
  if (ops[o].t.startsWith('Avvicinarti')) { sorpresa = await prova('Furtività', 12); if (!sorpresa) toast('Una pietra scricchiola sotto il tuo piede…'); }
  iniziaCombattimento(sorpresa);
}
function fineProlo() {
  const d = document.createElement('div'); d.className = 'sc'; d.innerHTML = `<h1>Fine del prologo</h1><h2>La notte del sale</h2>
<p>Hai scoperto che i morti di Pietrafonda non si sono svegliati da soli: qualcuno ha spezzato il sigillo dell'abate, e vuole spegnere il Lume.</p>
<p style="color:#a8977a;font-size:16px">Monete d'oro: ${S.oro} · Pozioni: ${S.pozioni} · PF: ${S.pf}/${S.pfMax}</p>
<p style="color:#c7a95a">La Stagione 1 continua nella prossima versione.</p>
<button class="btg" onclick="localStorage.removeItem('lume3d.no');location.reload()">Ricomincia</button>`;
  document.body.appendChild(d);
}

/* ---------------- menu ---------------- */
$('#menuB').onclick = async () => {
  if (occupato && !(CB && CB.turnoEroe)) return;
  const ks = Object.keys(SKIN);
  const o = await dialogo({titolo: 'Menu', sotto: VERSIONE, opzioni: [{t: `Dadi dei nemici: ${IMP.dadiNemici === '3d' ? '3D' : 'rapidi'}`}, {t: `Grafica: ${IMP.qualita}`}, {t: 'Ricomincia dall\'inizio'}, {t: 'Chiudi'}, {t: `Aspetto dei dadi: ${SKIN[IMP.skin].n}`}, {t: `Il d20 si lancia: ${IMP.tiroAuto ? 'da solo' : 'al tocco'}`}]});
  if (o === 4) { IMP.skin = ks[(ks.indexOf(IMP.skin) + 1) % ks.length]; impostaSkin(IMP.skin); salvaImp(); toast('Dadi: ' + SKIN[IMP.skin].n); }
  if (o === 5) { IMP.tiroAuto = !IMP.tiroAuto; salvaImp(); toast(IMP.tiroAuto ? 'Il d20 si lancia da solo' : 'Tocca il d20 per lanciarlo'); }
  if (o === 0) { IMP.dadiNemici = IMP.dadiNemici === '3d' ? 'rapidi' : '3d'; salvaImp(); toast('Dadi dei nemici: ' + IMP.dadiNemici); }
  if (o === 1) { IMP.qualita = IMP.qualita === 'alta' ? 'bassa' : 'alta'; salvaImp(); dimensioni(); toast('Grafica ' + IMP.qualita); }
  if (o === 2) location.reload();
};

/* ---------------- avvio ---------------- */
async function precarica() {
  const lista = ['m/Knight.glb', 'm/Mage.glb', 'm/Rogue_Hooded.glb', 'm/Barbarian.glb', 'b/yellow/building_church_yellow.gltf', 'b/red/building_tavern_red.gltf', 'd/torch_lit.gltf.glb'];
  let n = 0; await Promise.all(lista.map(u => gltf(A + u).then(() => { n++; $('#bar0 i').style.width = (n / lista.length * 100) + '%'; })));
}
async function avvio() {
  try { await precarica(); } catch (e) { $('#car').textContent = 'Errore di caricamento: ' + e.message; return; }
  const intro = $('#intro'); let sel = 'Guerriero';
  const disegna = () => {
    intro.innerHTML = `<h1>Il Lume di Pietrafonda</h1><h2>Prologo · La notte del sale</h2>
<p>Pietrafonda, Valmora del Nord. Sopra la porta della cappella arde da duecento anni il Lume di San Vigilio. Stanotte qualcuno ha spezzato il cerchio di sale che lo protegge.</p>
<div class="eroi">${Object.entries(EROI).map(([k, E]) => `<div class="eroe ${k === sel ? 'sel' : ''}" data-k="${k}"><i style="background-image:url(assets/r/${E.ritr}.webp)"></i><b>${E.nome}</b><small>${E.sott}<br>PF ${E.pf} · CA ${E.ca}</small></div>`).join('')}</div>
<p style="font-size:15px;color:#a8977a;margin:0">Tocca il terreno per muoverti, tocca persone e oggetti per interagire. I dadi si lanciano in 3D: tocca i dadi per farli fermare prima.</p>
<button class="btg" id="via">Inizia</button><div style="font-size:12px;color:#5d5444;margin-top:8px">${VERSIONE}</div>`;
    intro.querySelectorAll('.eroe').forEach(el => el.onclick = () => { sel = el.dataset.k; disegna(); });
    $('#via').onclick = () => parti(sel);
  };
  disegna();
}
async function parti(cl) {
  const intro = $('#intro'); intro.innerHTML = '<h1>Il Lume di Pietrafonda</h1><h2>Pietrafonda, notte</h2><div id="car">Preparo il paese…</div>';
  S = nuovoStato(cl); const E = EROI[cl];
  await mappaPaese();
  eroe = await creaAttore('m/' + E.mod + '.glb', {keep: E.keep, idle: S.cl === 'Barbaro' ? '2H_Melee_Idle' : 'Idle'});
  eroe.o.position.set(2, 0, 7); eroe.o.rotation.y = Math.PI; eroe.angoloT = Math.PI; MAPPA.g.add(eroe.o); ATTORI.push(eroe);
  $('#pan').innerHTML = ''; hud(); camSegui(true);
  intro.remove(); orologio.getDelta();
  setTimeout(() => toast('Pietrafonda<br><small style="font-size:15px;color:#a8977a">Madre Ilde ti aspetta davanti alla cappella</small>', 3200), 400);
}
loop(); avvio();
window.__G = () => ({S, CB, MAPPA, eroe, INTER, occupato});
window.__T = {cripta: () => { S.f.ilde = S.f.botola = 1; scendi(); }, tp: (x, z) => { eroe.ferma(); eroe.o.position.set(x, 0, z); camSegui(true); }, tocco, proj: (x, y, z) => { const v = new THREE.Vector3(x, y, z).project(cam); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; }, parti};
