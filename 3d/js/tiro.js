// Tiro in stile Baldur's Gate 3: un grande d20 al centro, CD sopra, bonus sotto.
// Uso: const r = await tira({titolo, sotto, cd, cdNome, bonus: [[testo, valore]], valori: [d20, (d20)], scelto, extra: [[testo, valore]], tipo: 'prova'|'att'|'ts', critMin});
import * as THREE from 'three';

export const SKIN = {
  osso: {n: 'Osso', corpo: 0xe9dcc0, num: '#5e0d0d', rough: .38, metal: 0},
  oro: {n: 'Oro', corpo: 0xd6a53a, num: '#2a1405', rough: .25, metal: .75},
  ossidiana: {n: 'Ossidiana', corpo: 0x17131d, num: '#e2b860', rough: .12, metal: .35},
  cristallo: {n: 'Cristallo', corpo: 0xbfe0ff, num: '#ffffff', rough: .05, metal: 0, vetro: 1},
  sangue: {n: 'Sangue', corpo: 0x7a0a10, num: '#f6e7c4', rough: .3, metal: .1},
  smeraldo: {n: 'Smeraldo', corpo: 0x0f5a3a, num: '#f0d27a', rough: .2, metal: .2}
};
let skin = 'osso';
export function impostaSkin(k) { if (SKIN[k]) skin = k; }

/* ---------- geometria del d20 ---------- */
let G = null;
function geometria() {
  if (G) return G;
  const geo = new THREE.IcosahedronGeometry(1, 0), p = geo.attributes.position, V = [], T = [];
  const chiave = v => v.toArray().map(x => x.toFixed(4)).join();
  const idx = new Map();
  for (let i = 0; i < p.count; i++) { const v = new THREE.Vector3(p.getX(i), p.getY(i), p.getZ(i)), k = chiave(v); if (!idx.has(k)) { idx.set(k, V.length); V.push(v); } }
  for (let i = 0; i < p.count; i += 3) T.push([0, 1, 2].map(k => idx.get(chiave(new THREE.Vector3(p.getX(i + k), p.getY(i + k), p.getZ(i + k))))));
  const facce = T.map(t => { const [a, b, c] = t.map(i => V[i]); const n = new THREE.Vector3().crossVectors(b.clone().sub(a), c.clone().sub(a)).normalize();
    const cen = a.clone().add(b).add(c).divideScalar(3); return {t, n, cen, su: a.clone().sub(cen).normalize()}; });
  let k = 1; for (const f of facce) { if (f.v) continue; const o = facce.find(g => !g.v && g !== f && g.n.dot(f.n) < -.999); f.v = k; if (o) o.v = 21 - k; k++; }
  G = {V, T, facce}; return G;
}
function texNum(txt, col) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  x.fillStyle = col; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `bold ${txt.length > 1 ? 58 : 70}px Georgia, serif`; x.fillText(txt, 64, 72);
  if (txt === '6' || txt === '9') x.fillRect(46, 106, 36, 6);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function creaD20(k) {
  const {V, T, facce} = geometria(), S = SKIN[k];
  const pos = []; for (const t of T) for (const i of t) pos.push(V[i].x, V[i].y, V[i].z);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  const mat = S.vetro ? new THREE.MeshPhysicalMaterial({color: S.corpo, roughness: S.rough, metalness: 0, transmission: .85, thickness: .8, ior: 1.5, flatShading: true, transparent: true, opacity: .9})
    : new THREE.MeshStandardMaterial({color: S.corpo, roughness: S.rough, metalness: S.metal, flatShading: true});
  const m = new THREE.Mesh(g, mat);
  const bordi = new THREE.LineSegments(new THREE.EdgesGeometry(g), new THREE.LineBasicMaterial({color: S.vetro ? 0xffffff : 0x000000, transparent: true, opacity: S.vetro ? .6 : .25})); m.add(bordi);
  for (const f of facce) {
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(.62, .62), new THREE.MeshBasicMaterial({map: texNum(String(f.v), S.num), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2}));
    const z = f.n, y = f.su.clone().sub(z.clone().multiplyScalar(f.su.dot(z))).normalize(), x = new THREE.Vector3().crossVectors(y, z);
    pl.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); pl.position.copy(f.cen).addScaledVector(z, .01); m.add(pl);
  }
  return m;
}
// rotazione che porta la faccia col valore v verso la telecamera, dritta
function quatPer(v) {
  const f = geometria().facce.find(x => x.v === v), z = f.n, y = f.su.clone().sub(z.clone().multiplyScalar(f.su.dot(z))).normalize(), x = new THREE.Vector3().crossVectors(y, z);
  const M = new THREE.Matrix4().makeBasis(x, y, z); return new THREE.Quaternion().setFromRotationMatrix(M).invert();
}

/* ---------- scena e interfaccia ---------- */
const stato = {};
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
#bg3 canvas{display:block;margin:-6px auto -10px;cursor:pointer}
#bg3 .b3bon{display:flex;flex-wrap:wrap;gap:6px 14px;justify-content:center;font-size:clamp(14px,2.6vmin,17px);max-width:560px;min-height:24px}
#bg3 .b3bon span{padding:1px 10px;border:1px solid #3a2e20;background:rgba(0,0,0,.45)}
#bg3 .b3bon span i{font-style:normal;color:#8fd38a}#bg3 .b3bon span i.neg{color:#e8705a}
#bg3 .b3vant{font-size:13px;letter-spacing:.2em;text-transform:uppercase;margin-top:6px}
#bg3 .b3vant.v{color:#8fd38a}#bg3 .b3vant.s{color:#e8705a}
#bg3 .b3tot{font-size:clamp(22px,5vmin,34px);margin-top:8px;min-height:40px;opacity:0;transition:opacity .3s}
#bg3 .b3tot.on{opacity:1}
#bg3 .b3es{font-size:clamp(30px,7.5vmin,58px);letter-spacing:.14em;text-transform:uppercase;margin-top:2px;min-height:64px;opacity:0;transform:scale(1.4);transition:all .35s cubic-bezier(.2,1.6,.4,1)}
#bg3 .b3es.on{opacity:1;transform:scale(1)}
#bg3 .b3es.ok{color:#f0d070;text-shadow:0 0 22px rgba(240,200,90,.55)}
#bg3 .b3es.ko{color:#d84a3a;text-shadow:0 0 22px rgba(216,74,58,.45)}
#bg3 .b3hint{font-size:14px;color:#8a7d66;margin-top:6px;letter-spacing:.06em;min-height:20px}
#bg3 .lancia{margin-top:6px;font-family:Cardo,Georgia,serif;font-size:19px;letter-spacing:.14em;text-transform:uppercase;color:#1d140c;background:linear-gradient(#e9c46a,#b8904c);border:0;padding:9px 34px;cursor:pointer}`;
  document.head.appendChild(s);
}
function prepara() {
  if (stato.R) return;
  css();
  const R = new THREE.WebGLRenderer({antialias: true, alpha: true}); R.setPixelRatio(Math.min(devicePixelRatio, 2)); R.outputColorSpace = THREE.SRGBColorSpace;
  R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.1;
  const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, .1, 50); cam.position.set(0, 0, 7.2);
  sc.add(new THREE.HemisphereLight(0xfff2dc, 0x2a2018, 1.3));
  const k1 = new THREE.DirectionalLight(0xffe8c0, 2.6); k1.position.set(-3, 4, 6); sc.add(k1);
  const k2 = new THREE.DirectionalLight(0x8aa0ff, .9); k2.position.set(4, -2, 3); sc.add(k2);
  const alone = new THREE.PointLight(0xffc860, 0, 8, 2); alone.position.set(0, 0, 2.5); sc.add(alone);
  // ambiente per i riflessi del metallo e del vetro
  const pm = new THREE.PMREMGenerator(R), env = new THREE.Scene(); env.background = new THREE.Color(0x3a2c1c);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 8), new THREE.MeshBasicMaterial({color: 0xfff0d0})); lamp.position.set(-3, 4, 4); lamp.scale.setScalar(2); env.add(lamp);
  sc.environment = pm.fromScene(env, .04).texture;
  Object.assign(stato, {R, sc, cam, alone});
}
const pausa = ms => new Promise(r => setTimeout(r, ms));
const easeOut = t => 1 - Math.pow(1 - t, 3);

export async function tira(o) {
  prepara();
  const {R, sc, cam, alone} = stato;
  const el = document.createElement('div'); el.id = 'bg3';
  const bon = (o.bonus || []).filter(b => b[1]).map(([t, v]) => `<span>${t} <i class="${v < 0 ? 'neg' : ''}">${v > 0 ? '+' : '−'}${Math.abs(v)}</i></span>`).join('');
  const due = (o.valori || []).length > 1;
  el.innerHTML = `<div class="b3t1">${o.titolo || 'Tiro'}</div>${o.sotto ? `<div class="b3t2">${o.sotto}</div>` : ''}
${o.cd != null ? `<div class="b3cd"><small>${o.cdNome || 'Classe Difficoltà'}</small><b>${o.cd}</b></div>` : ''}
<div class="cv"></div><div class="b3bon">${bon}</div>${due ? `<div class="b3vant ${o.svantaggio ? 's' : 'v'}">${o.svantaggio ? 'Svantaggio' : 'Vantaggio'} · si tirano due dadi</div>` : ''}
<div class="b3tot"></div><div class="b3es"></div><div class="b3hint">${o.auto ? '' : 'Tocca il dado per lanciare'}</div>`;
  document.body.appendChild(el);
  const lato = Math.round(Math.min(innerWidth * .7, innerHeight * .44, 420));
  R.setSize(lato, lato, false); R.domElement.style.width = R.domElement.style.height = lato + 'px'; cam.aspect = 1; cam.updateProjectionMatrix(); el.querySelector('.cv').replaceWith(R.domElement);
  requestAnimationFrame(() => el.classList.add('on'));
  // dadi
  for (const c of [...sc.children]) if (c.userData.dado) sc.remove(c);
  const n = due ? 2 : 1, dadi = [];
  for (let i = 0; i < n; i++) { const m = creaD20(skin); m.userData.dado = 1; m.scale.setScalar(due ? .92 : 1.25); m.position.x = due ? (i ? 1.25 : -1.25) : 0; m.quaternion.setFromEuler(new THREE.Euler(Math.random() * 6, Math.random() * 6, 0)); sc.add(m); dadi.push(m); }
  alone.intensity = 0;
  let vivo = true, fase = 'attesa', t0 = performance.now();
  const asse = dadi.map(() => new THREE.Vector3(Math.random() - .5, Math.random() - .5, Math.random() - .5).normalize());
  const loop = () => { if (!vivo) return; requestAnimationFrame(loop);
    if (fase === 'attesa') { const t = (performance.now() - t0) / 1000; dadi.forEach((m, i) => { m.rotateOnWorldAxis(asse[i], .012); m.position.y = Math.sin(t * 2 + i) * .06; }); }
    R.render(sc, cam); };
  loop();
  // attesa del tocco
  if (!o.auto) await new Promise(r => { const via = () => { el.removeEventListener('pointerdown', via); r(); }; el.addEventListener('pointerdown', via); });
  el.querySelector('.b3hint').textContent = '';
  // lancio: rotolano e si fermano sulla faccia giusta
  fase = 'lancio';
  const durata = 1500, partenza = dadi.map(m => m.quaternion.clone()), arrivo = (o.valori || [rnd20()]).map(quatPer);
  const giri = dadi.map(() => ({a: new THREE.Vector3(Math.random() - .5, Math.random() - .5, Math.random() - .5).normalize(), w: 22 + Math.random() * 10}));
  const tl = performance.now();
  await new Promise(res => { const f = () => { const t = Math.min(1, (performance.now() - tl) / durata);
    dadi.forEach((m, i) => { const ang = giri[i].w * (1 - t) * (1 - t) * .5, spin = new THREE.Quaternion().setFromAxisAngle(giri[i].a, ang * 2);
      const q = partenza[i].clone().slerp(arrivo[i], easeOut(t)); m.quaternion.copy(spin.multiply(q));
      m.position.y = Math.abs(Math.sin(t * Math.PI * 3)) * (1 - t) * 1.1; m.position.z = Math.sin(t * Math.PI) * .8; });
    if (t < 1) requestAnimationFrame(f); else res(); }; f(); });
  dadi.forEach((m, i) => { m.quaternion.copy(arrivo[i]); m.position.y = 0; m.position.z = 0; });
  fase = 'fermo';
  // il dado scartato si spegne
  if (due) { const sc0 = o.valori.indexOf(o.scelto); dadi.forEach((m, i) => { if (i !== sc0) { m.traverse(x => { if (x.material) { x.material = x.material.clone(); x.material.transparent = true; x.material.opacity = .35; } }); m.scale.setScalar(.75); } }); }
  // bagliore e risultato
  const ok = o.ok, crit = o.crit, fail1 = o.tipo === 'att' && o.scelto === 1;
  alone.color.setHex(o.cd == null ? 0xffd890 : ok ? 0xffc860 : 0xff4030);
  const tg = performance.now(); (function glow() { const t = (performance.now() - tg) / 600; alone.intensity = Math.max(0, 14 * Math.sin(Math.min(1, t) * Math.PI)) + (t < 1 ? 0 : 3); if (t < 1.2 && vivo) requestAnimationFrame(glow); })();
  const extra = (o.extra || []).map(([t, v]) => ` ${v >= 0 ? '+' : '−'} ${Math.abs(v)} <small style="font-size:.55em;color:#a8977a">${t}</small>`).join('');
  const bt = (o.bonus || []).reduce((a, b) => a + b[1], 0);
  el.querySelector('.b3tot').innerHTML = `<b style="color:#fff">${o.scelto}</b> ${bt >= 0 ? '+' : '−'} ${Math.abs(bt)}${extra} = <b style="color:#f3e6c4;font-size:1.25em">${o.totale}</b>`;
  el.querySelector('.b3tot').classList.add('on');
  await pausa(250);
  const es = el.querySelector('.b3es');
  if (o.cd != null || o.tipo === 'att') {
    es.textContent = crit ? 'Critico!' : fail1 ? 'Fallimento critico' : o.tipo === 'att' ? (ok ? 'Colpito' : 'Mancato') : (ok ? 'Riuscito' : 'Fallito');
    es.className = 'b3es on ' + (ok ? 'ok' : 'ko');
  }
  el.querySelector('.b3hint').textContent = 'Tocca per continuare';
  await new Promise(r => { let fatto = false; const via = () => { if (fatto) return; fatto = true; r(); }; setTimeout(() => el.addEventListener('pointerdown', via), 250); if (o.auto) setTimeout(via, 1900); });
  el.classList.remove('on'); await pausa(220); vivo = false; el.remove();
  return o;
}
const rnd20 = () => 1 + Math.floor(Math.random() * 20);
