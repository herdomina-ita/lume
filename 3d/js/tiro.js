// Tiri in stile Baldur's Gate 3: dadi grandi al centro dello schermo.
// tira(o)      → il d20 per prove, tiri salvezza e attacchi
// tiraDanni(o) → i dadi dei danni o delle cure (d4, d6, d8, d10, d12, d20)
import * as THREE from 'three';

export const SKIN = {
  osso: {n: 'Osso', corpo: 0xe9dcc0, num: '#5e0d0d', rough: .38, metal: 0},
  oro: {n: 'Oro', corpo: 0xd6a53a, num: '#2a1405', rough: .25, metal: .75},
  ossidiana: {n: 'Ossidiana', corpo: 0x17131d, num: '#e2b860', rough: .12, metal: .35},
  cristallo: {n: 'Cristallo', corpo: 0xbfe0ff, num: '#ffffff', rough: .05, metal: 0, vetro: 1},
  sangue: {n: 'Sangue', corpo: 0x7a0a10, num: '#f6e7c4', rough: .3, metal: .1},
  smeraldo: {n: 'Smeraldo', corpo: 0x0f5a3a, num: '#f0d27a', rough: .2, metal: .2}
};
const DANNO = {n: 'Danno', corpo: 0x8e1616, num: '#f6e7c4', rough: .32, metal: .1};
const CURA = {n: 'Cura', corpo: 0xe8f0e0, num: '#1d5a2a', rough: .35, metal: 0};
let skin = 'osso';
export function impostaSkin(k) { if (SKIN[k]) skin = k; }

/* ---------- geometrie ---------- */
const chiave = v => v.toArray().map(x => x.toFixed(4)).join();
function daGeo(geo) {
  const p = geo.attributes.position, V = [], T = [], idx = new Map(), ix = geo.index;
  const vi = i => { const v = new THREE.Vector3(p.getX(i), p.getY(i), p.getZ(i)), k = chiave(v); if (!idx.has(k)) { idx.set(k, V.length); V.push(v); } return idx.get(k); };
  const n = ix ? ix.count : p.count; for (let i = 0; i < n; i += 3) T.push([0, 1, 2].map(k => vi(ix ? ix.getX(i + k) : i + k)));
  return {V, T};
}
function d10() {
  const h = 1, r = .95;
  const piano = zz => { const T = new THREE.Vector3(0, h, 0), U0 = new THREE.Vector3(r, zz, 0), L0 = new THREE.Vector3(r * Math.cos(Math.PI / 5), -zz, r * Math.sin(Math.PI / 5)), U1 = new THREE.Vector3(r * Math.cos(2 * Math.PI / 5), zz, r * Math.sin(2 * Math.PI / 5));
    return new THREE.Vector3().crossVectors(U0.clone().sub(T), U1.clone().sub(T)).normalize().dot(L0.clone().sub(T)); };
  let a = .001, b = .9; for (let i = 0; i < 60; i++) { const m = (a + b) / 2; if (Math.sign(piano(m)) === Math.sign(piano(a))) a = m; else b = m; }
  const z = (a + b) / 2, V = [new THREE.Vector3(0, h, 0), new THREE.Vector3(0, -h, 0)];
  for (let k = 0; k < 5; k++) V.push(new THREE.Vector3(r * Math.cos(k * 2 * Math.PI / 5), z, r * Math.sin(k * 2 * Math.PI / 5)));
  for (let k = 0; k < 5; k++) V.push(new THREE.Vector3(r * Math.cos(k * 2 * Math.PI / 5 + Math.PI / 5), -z, r * Math.sin(k * 2 * Math.PI / 5 + Math.PI / 5)));
  const T = [], F = [];
  for (let k = 0; k < 5; k++) { const U = 2 + k, U1 = 2 + (k + 1) % 5, L = 7 + k, Lp = 7 + (k + 4) % 5; F.push([0, U1, L, U]); F.push([1, Lp, U, L]); }
  for (const q of F) T.push([q[0], q[1], q[2]], [q[0], q[2], q[3]]);
  return {V, T, F};
}
const MOD = {};
function modello(f) {
  if (MOD[f]) return MOD[f];
  let V, T, facce;
  if (f === 10) {
    const k = d10(); V = k.V; T = k.T;
    facce = k.F.map(q => { const [a, b, c] = [V[q[0]], V[q[1]], V[q[2]]], n = new THREE.Vector3().crossVectors(b.clone().sub(a), c.clone().sub(a)).normalize();
      const cen = q.reduce((s, i) => s.add(V[i]), new THREE.Vector3()).divideScalar(4); return {n, cen, vi: q, su: V[q[0]].clone().sub(cen).normalize()}; });
  } else {
    const geo = {4: () => new THREE.TetrahedronGeometry(1.15), 6: () => new THREE.BoxGeometry(1.35, 1.35, 1.35), 8: () => new THREE.OctahedronGeometry(1.1), 12: () => new THREE.DodecahedronGeometry(1.05), 20: () => new THREE.IcosahedronGeometry(1.05)}[f]();
    ({V, T} = daGeo(geo));
    const gr = [];
    for (const t of T) { const [a, b, c] = t.map(i => V[i]), n = new THREE.Vector3().crossVectors(b.clone().sub(a), c.clone().sub(a)).normalize();
      let g = gr.find(x => x.n.dot(n) > .999); if (!g) { g = {n, vs: new Set()}; gr.push(g); } t.forEach(i => g.vs.add(i)); }
    facce = gr.map(g => { const vi = [...g.vs], cen = vi.reduce((s, i) => s.add(V[i]), new THREE.Vector3()).divideScalar(vi.length);
      let su;
      if (vi.length === 4) { const ord = vi.slice().sort((p, q) => V[p].distanceTo(V[vi[0]]) - V[q].distanceTo(V[vi[0]])); su = V[ord[0]].clone().add(V[ord[1]]).multiplyScalar(.5).sub(cen).normalize(); }
      else su = V[vi[0]].clone().sub(cen).normalize();
      return {n: g.n, cen, vi, su}; });
  }
  let k = 1;
  for (const a of facce) { if (a.v !== undefined) continue; const o = facce.find(b => b !== a && b.v === undefined && b.n.dot(a.n) < -.999);
    if (f === 10) { a.v = k - 1; if (o) o.v = 9 - (k - 1); } else { a.v = k; if (o) o.v = f + 1 - k; } k++; }
  MOD[f] = {V, T, facce}; return MOD[f];
}
function texNum(txt, col) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  x.fillStyle = col; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `bold ${txt.length > 1 ? 58 : 70}px Georgia, serif`; x.fillText(txt, 64, 72);
  if (txt === '6' || txt === '9') x.fillRect(46, 106, 36, 6);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function creaDado(f, S) {
  const {V, T, facce} = modello(f);
  const pos = []; for (const t of T) for (const i of t) pos.push(V[i].x, V[i].y, V[i].z);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  const mat = S.vetro ? new THREE.MeshPhysicalMaterial({color: S.corpo, roughness: S.rough, metalness: 0, transmission: .85, thickness: .8, ior: 1.5, flatShading: true, transparent: true, opacity: .9})
    : new THREE.MeshStandardMaterial({color: S.corpo, roughness: S.rough, metalness: S.metal, flatShading: true});
  const m = new THREE.Mesh(g, mat);
  m.add(new THREE.LineSegments(new THREE.EdgesGeometry(g, 10), new THREE.LineBasicMaterial({color: S.vetro ? 0xffffff : 0x000000, transparent: true, opacity: S.vetro ? .6 : .25})));
  const etich = (txt, cen, n, su, size) => {
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({map: texNum(txt, S.num), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2}));
    const z = n, y = su.clone().sub(z.clone().multiplyScalar(su.dot(z))).normalize(), x = new THREE.Vector3().crossVectors(y, z);
    pl.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); pl.position.copy(cen).addScaledVector(z, .01); m.add(pl);
  };
  if (f === 4) { for (const a of facce) for (const i of a.vi) etich(String(i + 1), a.cen.clone().lerp(V[i], .5), a.n, V[i].clone().sub(a.cen), .58); }
  else for (const a of facce) { const rag = Math.min(...a.vi.map(i => V[i].distanceTo(a.cen))); etich(String(a.v), a.cen, a.n, a.su, f === 6 ? .9 : f === 20 ? .6 : f === 10 ? rag * 1.15 : rag * 1.2); }
  return m;
}
// rotazione che mostra il valore v alla telecamera
function quatPer(f, v) {
  const {V, facce} = modello(f);
  let z, su;
  if (f === 4) { // il vertice col valore in alto, una faccia che lo contiene verso chi guarda
    const i = Math.max(0, Math.min(3, v - 1)), yv = V[i].clone().normalize(), fa = facce.find(x => x.vi.includes(i));
    const zv = fa.n.clone().sub(yv.clone().multiplyScalar(fa.n.dot(yv))).normalize(), xv = new THREE.Vector3().crossVectors(yv, zv);
    return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(xv, yv, zv)).invert().premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), .35));
  }
  else { const fa = facce.find(x => x.v === (f === 10 ? v % 10 : v)) || facce[0]; z = fa.n.clone(); su = fa.su.clone(); }
  const y = su.clone().sub(z.clone().multiplyScalar(su.dot(z))).normalize(), x = new THREE.Vector3().crossVectors(y, z);
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)).invert();
}

/* ---------- scena e interfaccia ---------- */
const st = {};
function css() {
  if (document.getElementById('bg3css')) return;
  const s = document.createElement('style'); s.id = 'bg3css';
  s.textContent = `
#bg3{position:fixed;inset:0;z-index:9000;display:flex;flex-direction:column;align-items:center;justify-content:center;background:radial-gradient(ellipse at 50% 46%,rgba(34,24,14,.96),rgba(0,0,0,.985) 72%);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);font-family:Cardo,Georgia,serif;color:#e8dcc0;opacity:0;transition:opacity .25s;user-select:none;-webkit-user-select:none;touch-action:none;text-align:center;padding:16px}
#bg3.on{opacity:1}
#bg3 .b3t1{font-size:clamp(17px,3.6vmin,26px);letter-spacing:.18em;text-transform:uppercase;color:#d9b866;text-shadow:0 0 14px rgba(217,184,102,.35)}
#bg3 .b3t2{font-size:clamp(14px,2.6vmin,18px);color:#a8977a;margin-top:2px;font-style:italic}
#bg3 .b3cd{margin:14px 0 0;min-width:170px;padding:8px 20px 10px;border:1px solid #8a6a3c;background:linear-gradient(#2a2016,#140e09);box-shadow:0 0 0 3px #0a0705,0 0 0 4px #5a4528,0 8px 30px #000;position:relative}
#bg3 .b3cd:before,#bg3 .b3cd:after{content:'◆';position:absolute;top:50%;transform:translateY(-50%);color:#b8904c;font-size:12px}
#bg3 .b3cd:before{left:-8px}#bg3 .b3cd:after{right:-8px}
#bg3 .b3cd small{display:block;font-size:12px;letter-spacing:.2em;color:#a8977a;text-transform:uppercase}
#bg3 .b3cd b{display:block;font-size:clamp(34px,7vmin,52px);font-weight:400;color:#f3e6c4;line-height:1.05}
#bg3 .b3cd.dn b{font-size:clamp(24px,5vmin,38px)}
#bg3 canvas{display:block;margin:-6px auto -10px;cursor:pointer}
#bg3 .b3bon{display:flex;flex-wrap:wrap;gap:6px 14px;justify-content:center;font-size:clamp(14px,2.6vmin,17px);max-width:560px;min-height:24px}
#bg3 .b3bon span{padding:1px 10px;border:1px solid #3a2e20;background:rgba(0,0,0,.45)}
#bg3 .b3bon span i{font-style:normal;color:#8fd38a}#bg3 .b3bon span i.neg{color:#e8705a}
#bg3 .b3vant{font-size:13px;letter-spacing:.2em;text-transform:uppercase;margin-top:6px}
#bg3 .b3vant.v{color:#8fd38a}#bg3 .b3vant.s{color:#e8705a}
#bg3 .b3tot{font-size:clamp(20px,4.6vmin,32px);margin-top:8px;min-height:40px;opacity:0;transition:opacity .3s;max-width:92vw}
#bg3 .b3tot.on{opacity:1}
#bg3 .b3es{font-size:clamp(30px,7.5vmin,58px);letter-spacing:.14em;text-transform:uppercase;margin-top:2px;min-height:64px;opacity:0;transform:scale(1.4);transition:all .35s cubic-bezier(.2,1.6,.4,1)}
#bg3 .b3es.on{opacity:1;transform:scale(1)}
#bg3 .b3es.ok{color:#f0d070;text-shadow:0 0 22px rgba(240,200,90,.55)}
#bg3 .b3es.ko{color:#d84a3a;text-shadow:0 0 22px rgba(216,74,58,.45)}
#bg3 .b3es.cu{color:#9be38f;text-shadow:0 0 22px rgba(120,220,120,.45)}
#bg3 .b3hint{font-size:14px;color:#8a7d66;margin-top:6px;letter-spacing:.06em;min-height:20px}`;
  document.head.appendChild(s);
}
function prepara() {
  if (st.R) return;
  css();
  const R = new THREE.WebGLRenderer({antialias: true, alpha: true}); R.setPixelRatio(Math.min(devicePixelRatio, 2)); R.outputColorSpace = THREE.SRGBColorSpace;
  R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.1;
  const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, .1, 50); cam.position.set(0, 0, 7.2);
  sc.add(new THREE.HemisphereLight(0xfff2dc, 0x2a2018, 1.3));
  const k1 = new THREE.DirectionalLight(0xffe8c0, 2.6); k1.position.set(-3, 4, 6); sc.add(k1);
  const k2 = new THREE.DirectionalLight(0x8aa0ff, .9); k2.position.set(4, -2, 3); sc.add(k2);
  const alone = new THREE.PointLight(0xffc860, 0, 9, 2); alone.position.set(0, 0, 2.5); sc.add(alone);
  const pm = new THREE.PMREMGenerator(R), env = new THREE.Scene(); env.background = new THREE.Color(0x3a2c1c);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 8), new THREE.MeshBasicMaterial({color: 0xfff0d0})); lamp.position.set(-3, 4, 4); lamp.scale.setScalar(2); env.add(lamp);
  sc.environment = pm.fromScene(env, .04).texture;
  Object.assign(st, {R, sc, cam, alone});
}
const pausa = ms => new Promise(r => setTimeout(r, ms));
const easeOut = t => 1 - Math.pow(1 - t, 3);
const MAXD = 8;

// motore comune: mostra i dadi, li lancia e aspetta il tocco finale
async function scena({testa, sotto, dadi, auto, risultato}) {
  prepara();
  const {R, sc, cam, alone} = st;
  const el = document.createElement('div'); el.id = 'bg3';
  el.innerHTML = testa + `<div class="cv"></div>${sotto || ''}<div class="b3tot"></div><div class="b3es"></div><div class="b3hint">${auto ? '' : 'Tocca i dadi per lanciare'}</div>`;
  document.body.appendChild(el);
  const lato = Math.round(Math.min(innerWidth * .78, innerHeight * .42, 460)), alto = Math.round(lato * (dadi.length > 4 ? .8 : .72));
  R.setSize(lato, alto, false); R.domElement.style.width = lato + 'px'; R.domElement.style.height = alto + 'px';
  cam.aspect = lato / alto; cam.updateProjectionMatrix(); el.querySelector('.cv').replaceWith(R.domElement);
  requestAnimationFrame(() => el.classList.add('on'));
  for (const c of [...sc.children]) if (c.userData.dado) sc.remove(c);
  const n = dadi.length, righe = n > 4 ? 2 : 1, perRiga = Math.ceil(n / righe), wVis = 2 * Math.tan(cam.fov * Math.PI / 360) * 7.2 * cam.aspect;
  const passo = n === 1 ? 0 : Math.min(n === 2 ? 2.4 : n <= 4 ? 1.85 : 1.5, wVis * .94 / perRiga), sz = n === 1 ? 1.35 : Math.min(n === 2 ? 1.05 : n <= 4 ? .78 : .62, passo * .42);
  const mesh = dadi.map((d, i) => { const m = creaDado(d.f, d.skin); m.userData.dado = 1; m.scale.setScalar(sz);
    const r = Math.floor(i / perRiga), c = i % perRiga, nr = r === righe - 1 ? n - perRiga * (righe - 1) : perRiga;
    m.position.set((c - (nr - 1) / 2) * passo, righe === 2 ? (r ? -.95 : .95) : 0, 0); m.userData.base = m.position.clone();
    m.quaternion.setFromEuler(new THREE.Euler(Math.random() * 6, Math.random() * 6, 0)); sc.add(m); return m; });
  alone.intensity = 0;
  let vivo = true, fase = 'attesa';
  const t0 = performance.now(), asse = mesh.map(() => new THREE.Vector3(Math.random() - .5, Math.random() - .5, Math.random() - .5).normalize());
  const loop = () => { if (!vivo) return; requestAnimationFrame(loop);
    if (fase === 'attesa') { const t = (performance.now() - t0) / 1000; mesh.forEach((m, i) => { m.rotateOnWorldAxis(asse[i], .012); m.position.y = m.userData.base.y + Math.sin(t * 2 + i) * .06; }); }
    R.render(sc, cam); };
  loop();
  if (!auto) await new Promise(r => { const via = () => { el.removeEventListener('pointerdown', via); r(); }; el.addEventListener('pointerdown', via); });
  el.querySelector('.b3hint').textContent = '';
  fase = 'lancio';
  const durata = 1500, da = mesh.map(m => m.quaternion.clone()), a = dadi.map(d => quatPer(d.f, d.v));
  const giri = mesh.map(() => ({ax: new THREE.Vector3(Math.random() - .5, Math.random() - .5, Math.random() - .5).normalize(), w: 22 + Math.random() * 10, ph: Math.random()}));
  const tl = performance.now();
  await new Promise(res => { const f = () => { const t = Math.min(1, (performance.now() - tl) / durata);
    mesh.forEach((m, i) => { const ang = giri[i].w * (1 - t) * (1 - t) * .5, spin = new THREE.Quaternion().setFromAxisAngle(giri[i].ax, ang * 2);
      m.quaternion.copy(spin.multiply(da[i].clone().slerp(a[i], easeOut(t))));
      m.position.y = m.userData.base.y + Math.abs(Math.sin((t + giri[i].ph * .2) * Math.PI * 3)) * (1 - t) * (n > 4 ? .5 : 1.1); m.position.z = Math.sin(t * Math.PI) * .8; });
    if (t < 1) requestAnimationFrame(f); else res(); }; f(); });
  mesh.forEach((m, i) => { m.quaternion.copy(a[i]); m.position.copy(m.userData.base); });
  fase = 'fermo';
  dadi.forEach((d, i) => { if (d.spento) { mesh[i].traverse(x => { if (x.material) { x.material = x.material.clone(); x.material.transparent = true; x.material.opacity = .35; } }); mesh[i].scale.multiplyScalar(.8); } });
  alone.color.setHex(risultato.colore);
  const tg = performance.now(); (function glow() { const t = (performance.now() - tg) / 600; alone.intensity = Math.max(0, 14 * Math.sin(Math.min(1, t) * Math.PI)) + (t < 1 ? 0 : 3); if (t < 1.2 && vivo) requestAnimationFrame(glow); })();
  el.querySelector('.b3tot').innerHTML = risultato.tot; el.querySelector('.b3tot').classList.add('on');
  await pausa(250);
  if (risultato.es) { const es = el.querySelector('.b3es'); es.textContent = risultato.es; es.className = 'b3es on ' + risultato.cls; }
  el.querySelector('.b3hint').textContent = 'Tocca per continuare';
  // il risultato resta a schermo finché non si tocca
  await new Promise(r => setTimeout(() => el.addEventListener('pointerdown', r, {once: true}), 300));
  el.classList.remove('on'); await pausa(220); vivo = false; el.remove();
}

// d20: {titolo, sotto, cd, cdNome, bonus: [[testo, v]], valori: [d20, d20?], scelto, extra: [[testo, v]], totale, ok, crit, tipo, svantaggio, auto}
export async function tira(o) {
  const due = (o.valori || []).length > 1, sk = SKIN[skin];
  const bon = (o.bonus || []).filter(b => b[1]).map(([t, v]) => `<span>${t} <i class="${v < 0 ? 'neg' : ''}">${v > 0 ? '+' : '−'}${Math.abs(v)}</i></span>`).join('');
  const testa = `<div class="b3t1">${o.titolo || 'Tiro'}</div>${o.sotto ? `<div class="b3t2">${o.sotto}</div>` : ''}${o.cd != null ? `<div class="b3cd"><small>${o.cdNome || 'Classe Difficoltà'}</small><b>${o.cd}</b></div>` : ''}`;
  const sotto = `<div class="b3bon">${bon}</div>${due ? `<div class="b3vant ${o.svantaggio ? 's' : 'v'}">${o.svantaggio ? 'Svantaggio' : 'Vantaggio'} · si tirano due dadi</div>` : ''}`;
  const valori = o.valori && o.valori.length ? o.valori : [o.scelto];
  let sc = valori.indexOf(o.scelto); if (sc < 0) sc = 0;
  const dadi = valori.map((v, i) => ({f: 20, v, skin: sk, spento: due && i !== sc}));
  const bt = (o.bonus || []).reduce((a, b) => a + b[1], 0);
  const extra = (o.extra || []).map(([t, v]) => ` ${v >= 0 ? '+' : '−'} ${Math.abs(v)} <small style="font-size:.55em;color:#a8977a">${t}</small>`).join('');
  const fail1 = o.tipo === 'att' && o.scelto === 1;
  await scena({testa, sotto, dadi, auto: o.auto, risultato: {
    tot: `<b style="color:#fff">${o.scelto}</b> ${bt >= 0 ? '+' : '−'} ${Math.abs(bt)}${extra} = <b style="color:#f3e6c4;font-size:1.25em">${o.totale}</b>`,
    es: o.cd != null || o.tipo === 'att' ? (o.crit ? 'Critico!' : fail1 ? 'Fallimento critico' : o.tipo === 'att' ? (o.ok ? 'Colpito' : 'Mancato') : (o.ok ? 'Riuscito' : 'Fallito')) : '',
    cls: o.ok ? 'ok' : 'ko', colore: o.cd == null && o.tipo !== 'att' ? 0xffd890 : o.ok ? 0xffc860 : 0xff4030}});
  return o;
}
// danni/cure: {titolo, sotto, gruppi: [{f, valori: [..], lbl}], mod, totale, cura, crit, tipo (danno), auto}
export async function tiraDanni(o) {
  const tutti = []; for (const g of o.gruppi) for (const v of g.valori) tutti.push({f: g.f, v});
  const vis = tutti.slice(0, MAXD), resto = tutti.length - vis.length;
  const pelle = o.cura ? CURA : DANNO;
  const dadi = vis.map(d => ({f: d.f, v: d.v, skin: pelle}));
  const formula = o.gruppi.map(g => `${g.valori.length}d${g.f}${g.lbl ? ' ' + g.lbl : ''}`).join(' + ') + (o.mod ? ` ${o.mod > 0 ? '+' : '−'} ${Math.abs(o.mod)}` : '');
  const testa = `<div class="b3t1">${o.titolo || (o.cura ? 'Cura' : 'Danni')}</div>${o.sotto ? `<div class="b3t2">${o.sotto}</div>` : ''}<div class="b3cd dn"><small>${o.crit ? 'Critico · dadi raddoppiati' : 'Si tira'}</small><b>${formula}</b></div>`;
  const sotto = resto > 0 ? `<div class="b3bon"><span>e altri ${resto} dadi</span></div>` : '<div class="b3bon"></div>';
  const vals = tutti.map(d => d.v);
  await scena({testa, sotto, dadi, auto: o.auto, risultato: {
    tot: `${vals.length > 12 ? vals.slice(0, 12).join(' + ') + ' + …' : vals.join(' + ')}${o.mod ? ` ${o.mod > 0 ? '+' : '−'} ${Math.abs(o.mod)}` : ''} = <b style="color:#f3e6c4;font-size:1.3em">${o.totale}</b>${o.tipo && !o.cura ? ` <small style="font-size:.55em;color:#a8977a">${o.tipo}</small>` : ''}`,
    es: o.cura ? `+${o.totale} PF` : `${o.totale} danni`, cls: o.cura ? 'cu' : 'ko', colore: o.cura ? 0x80ff90 : 0xff5030}});
  return o;
}
