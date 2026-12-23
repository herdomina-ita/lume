'use strict';
/* =========================================================
   IL PRIMO VERSO · motore del gioco (3.5, senza Master)
   ========================================================= */
const REV = 3;
const FI = {'Anima Prescelta': 'Anima', 'Cavaliere': 'Cavaliere', 'Esploratore': 'Esploratore', 'Lama Maledetta': 'Lama', 'Mago Guerriero': 'MagoG'};
const IMG = {classe: c => 'img/c_' + (FI[c] || c) + '.webp', mostro: k => 'img/m_' + k + '.webp', cover: 'img/cover.webp'};
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const LS = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
  del(k) { try { localStorage.removeItem(k); } catch (e) {} }
};
const K = {sal: 'primoverso.partita', cp: 'primoverso.cp', imp: 'primoverso.imp', ch: 'primoverso.chiave'};
const IMP = Object.assign({fisici: false, veloce: false, grande: true, tiroAuto: false, trayAuto: false, skin: 'osso'}, LS.get(K.imp) || {});
const salvaImp = () => LS.set(K.imp, IMP);
let MOSTRI = {}, INCONTRI = {}, NODI = {}, MAPPE = {}, PARTI = [], OROLOGI = {};   // arrivano dalla storia
let S = null;
const UI = {schermo: 'home', modal: null, pending: null, busy: false, crea: null, nGiocatori: 1, diff: 'normale', slots: []};
const vivi = () => S.eroi.filter(h => !h.morto), inPiedi = () => S.eroi.filter(h => !h.morto && h.pf > 0), nEroi = () => S.eroi.length;
const caso = l => l[Math.floor(Math.random() * l.length)];
const fmt = s => String(s).replace(/\{([^{}|]*)\|([^{}]*)\}/g, (_, a, b) => { const [m, f] = b.split('|'); if (nEroi() > 1) return a; if (f === undefined) return b; const h = S.eroi[0]; return h && h.genere === 'f' ? f : m; });
function salva() { if (S) LS.set(K.sal, S); }
function checkpoint() { if (S) LS.set(K.cp, S); }
function log(t) { if (S && S.comb) { S.comb.log.push(t); if (S.comb.log.length > 60) S.comb.log.shift(); } }
function diario(t) { S.diario.push(t); if (S.diario.length > 200) S.diario.shift(); }
function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('on'), 2400); }

// ---------- riposi, livelli, danni alle caratteristiche ----------
function riprendiFiato() { // tra uno scontro e l'altro: bende, acqua, un'ora di quiete
  for (const h of vivi()) { if (h.pf <= 0) h.pf = 1; h.pf = Math.min(h.pfMax, h.pf + h.liv * 3 + Math.max(0, Math.floor(h.pfMax / 5))); }
  diario('<b>Un\'ora di pausa.</b> Bende strette, acqua, silenzio.');
}
function riposoLungo() {
  for (const h of S.eroi) {
    if (h.morto) { h.morto = false; diario(`Le Campanare hanno richiamato indietro ${esc(h.nome)}. Nessuno chiede il prezzo.`); }
    h.danno = {}; h.cond = {}; aggiornaMax(h); h.pf = h.pfMax;
  }
  diario('<b>Una notte di riposo.</b> Punti ferita, incantesimi e capacità tornano al massimo.');
}
const livelloGruppo = () => Math.max(1, ...S.eroi.map(h => h.liv));
function saliLivello(n) {
  const nuovi = []; riposoLungo();
  for (const h of S.eroi) while (h.liv < n) { const r = unLivello(h); nuovi.push({id: h.id, pf: r.g, nota: r.nota}); }
  if (!nuovi.length) return;
  S.fato++; S.avviso = {seq: (S.avviso ? S.avviso.seq : 0) + 1, tipo: 'livello', n, nuovi};
  diario(`<b>Livello ${n}!</b> Un punto Fato in più.`);
}
function danniFuori(h, v) { h.pf = Math.max(1, h.pf - v); }
function dannoCar(h, a, v) {
  const c0 = mod(h, 'cos'); h.danno[a] = (h.danno[a] || 0) + v;
  if (a === 'cos') { const d = (c0 - mod(h, 'cos')) * h.liv; if (d) { h.pfMax = Math.max(1, h.pfMax - d); h.pf -= d; } }
  trayRiga(`${esc(h.nome)} perde <b>${v}</b> ${v === 1 ? 'punto' : 'punti'} di ${ABN[a]} (ora ${Math.max(0, punteggio(h, a))}).`, 'n');
  if (punteggio(h, a) <= 0) { h.pf = Math.min(h.pf, a === 'sag' ? 0 : -10); trayRiga(`<b>${esc(h.nome)} crolla.</b>`, 'n'); }
}
// ---------- oggetti ----------
const LOOT = {arma: 'arma +1', res: 'mantello della resistenza', prot: 'anello di protezione', nat: 'amuleto dell\'armatura naturale', scudo: 'scudo +1', armatura: 'armatura +1', stivali: 'stivali elfici', attrezzi: 'attrezzi da scasso perfetti', perfetta: 'arma perfetta'};
function dai(k, v = 1) { // all'eroe che ne ha più bisogno
  const l = vivi().filter(h => (h.eq[k] || 0) < v && (k !== 'scudo' || CLASSI[h.classe].scudo) && (k !== 'armatura' || CLASSI[h.classe].arm !== 'niente') && (k !== 'arma' || !(CLASSI[h.classe].bab === 1)));
  const h = l.sort((a, b) => (a.eq[k] || 0) - (b.eq[k] || 0) || Object.keys(a.eq).length - Object.keys(b.eq).length)[0];
  if (!h) { S.borsa.oro += 300; diario(`Nessuno usa ${LOOT[k]}: rivenduto per 300 mo.`); return; }
  h.eq[k] = v; diario(`${esc(h.nome)} prende: <b>${LOOT[k]}${v > 1 ? ' +' + v : ''}</b>.`);
}
const armaDi = h => principale(h).k === 'senzarmi' ? 'un paio di fasce da combattimento' : principale(h).k === 'arcoLungo' ? 'un arco lungo' : ({m: 'un ', f: 'una '})[/^(Spada |Ascia|Mazza|Scimitarra)/.test(principale(h).n) ? 'f' : 'm'] + principale(h).n.toLowerCase();

/* =========================================================
   DADI e VASSOIO
   ========================================================= */
const D20SVG = '<svg viewBox="0 0 48 48" aria-hidden="true"><polygon points="24,2 44,13 44,35 24,46 4,35 4,13" fill="#c4521f" stroke="#ffd6aa" stroke-opacity=".6" stroke-width="1.5"/><polygon points="24,9 37,31 11,31" fill="none" stroke="#ffd6aa" stroke-opacity=".35"/></svg>';
const TR = {body: null, foot: null};
function trayApri(titolo) {
  const t = $('#tray'); t.hidden = false; t.onclick = null;
  t.innerHTML = `<div class="tr-h">${esc(titolo)}</div><div class="tr-b"></div><div class="tr-f"></div>`;
  TR.body = t.querySelector('.tr-b'); TR.foot = t.querySelector('.tr-f');
}
function trayRiga(html, cls = '') {
  if (!TR.body || $('#tray').hidden) trayApri('');
  const d = document.createElement('div'); d.className = 'tr-r ' + cls; d.innerHTML = html; TR.body.appendChild(d); TR.body.scrollTop = 1e6; return d;
}
function trayBottoni(btns) {
  return new Promise(res => {
    TR.foot.innerHTML = btns.map((b, i) => `<button class="btn sm ${b.pri ? 'pri' : 'ghost'}" data-i="${i}">${b.t}</button>`).join('');
    TR.foot.onclick = e => { const b = e.target.closest('button'); if (!b) return; e.stopPropagation(); TR.foot.innerHTML = ''; TR.foot.onclick = null; res(btns[+b.dataset.i].v); };
  });
}
async function trayChiudi() {
  const t = $('#tray'); if (t.hidden) return;
  let hint = null; if (!IMP.trayAuto) { hint = document.createElement('div'); hint.className = 'trayhint'; hint.textContent = 'Tocca per continuare'; t.appendChild(hint); }
  await new Promise(res => { let done = false; const fin = () => { if (done) return; done = true; t.onclick = null; res(); }; t.onclick = fin; if (IMP.trayAuto) setTimeout(fin, IMP.veloce ? 350 : 1500); });
  if (hint) hint.remove(); t.hidden = true;
}
async function anima(el, finale) { if (IMP.veloce) { el.textContent = finale; return; } const t0 = performance.now(); while (performance.now() - t0 < 420) { el.textContent = rnd(20); await sleep(45); } el.textContent = finale; }
function chiediD20(nota) {
  return new Promise(res => {
    const r = trayRiga(`<div class="fis"><p>${nota}</p><div class="g20">${Array.from({length: 20}, (_, i) => `<button data-v="${i + 1}">${i + 1}</button>`).join('')}</div><button class="btn sm ghost" data-v="0">Tira per me</button></div>`);
    r.onclick = e => { const b = e.target.closest('button'); if (!b) return; e.stopPropagation(); r.remove(); res(+b.dataset.v); };
  });
}
function chiediTotale(nota, min, max) {
  return new Promise(res => {
    const r = trayRiga(`<div class="fis"><p>${nota} <span class="muted">(${min}–${max})</span></p><div class="row"><input class="inp" type="number" inputmode="numeric" min="${min}" max="${max}" style="width:110px;font-size:18px;padding:8px"><button class="btn sm pri" data-v="ok">OK</button><button class="btn sm ghost" data-v="0">Tira per me</button></div></div>`);
    const inp = r.querySelector('input'); setTimeout(() => inp.focus(), 50);
    const fin = v => { r.remove(); res(v); };
    r.onclick = e => { e.stopPropagation(); const b = e.target.closest('button'); if (!b) return; if (b.dataset.v === '0') return fin(0); const v = parseInt(inp.value, 10); if (v >= min && v <= max) fin(v); else inp.style.outline = '2px solid #e27a62'; };
    inp.onkeydown = e => { if (e.key === 'Enter') r.querySelector('[data-v=ok]').click(); };
  });
}
const parseD = e => { const m = String(e).replace(/\s/g, '').match(/^(\d*)d(\d+)([+-]\d+)?$/); return m ? {n: +(m[1] || 1), f: +m[2], m: +(m[3] || 0)} : {n: 0, f: 0, m: parseInt(e, 10) || 0}; };
const tiraE = e => { const p = parseD(e); let v = p.m; for (let i = 0; i < p.n; i++) v += rnd(p.f); return v; };
// tiro di d20. h = eroe (o null: nemico). o: {lbl, bonus, cd, tipo:'att'|'ts'|'prova', cdLbl, fato, minaccia}
async function tiroD20(h, o) {
  for (;;) {
    let nat = 0;
    if (h && IMP.fisici) nat = await chiediD20(`<b>${esc(h.nome)}</b>: tira 1d20 per ${esc(o.lbl)}`);
    const fis = !!nat; if (!nat) nat = rnd(20);
    const tot = nat + o.bonus, auto = o.tipo === 'att' || o.tipo === 'ts';
    const ok = o.cd == null ? true : auto && nat === 20 ? true : auto && nat === 1 ? false : tot >= o.cd;
    const min = o.tipo === 'att' && ok && nat >= (o.minaccia || 20);
    if (window.TiroBG3 && IMP.grande && h && !fis) {
      try { await TiroBG3.tira({titolo: esc(o.lbl), sotto: esc(h.nome), cd: o.cd, cdNome: o.tipo === 'att' ? 'Classe Armatura' : 'Classe Difficoltà', bonus: [['Bonus', o.bonus]], valori: [nat], scelto: nat, extra: [], totale: tot, ok, crit: false, tipo: o.tipo, svantaggio: false, auto: !!IMP.tiroAuto}); } catch (e) { console.error(e); }
    }
    const r = trayRiga(`<span class="dado ${min ? 'c' : nat === 1 && auto ? 'f' : ''}">${D20SVG}<span class="dn">?</span></span><span><b>${esc(o.lbl)}</b> ${sg(o.bonus)} = <b>${tot}</b>${o.cd != null ? ` <span class="muted">contro ${esc(o.cdLbl || 'CD')} ${o.cd}</span>` : ''}</span><span class="es"></span>`);
    await anima(r.querySelector('.dn'), nat);
    const es = r.querySelector('.es');
    if (o.cd != null) { es.className = 'es ' + (ok ? 'ok' : 'ko'); es.textContent = min ? 'Minaccia!' : o.tipo === 'att' ? (ok ? 'Colpito' : 'Mancato') : (ok ? 'Successo' : 'Fallito'); }
    if (!ok && h && S.fato > 0 && o.fato !== false) {
      if (await trayBottoni([{t: `✦ Usa un punto Fato e ritira (${S.fato})`, v: 1, pri: 1}, {t: 'Accetta', v: 0}])) { S.fato--; trayRiga('✦ Il Fato concede un altro tiro…', 'n'); continue; }
    }
    return {nat, tot, ok, min};
  }
}
// danni: expr principale (moltiplicata dai critici), extra [[n, f, etichetta, tipo]] mai moltiplicati
async function tiroDanni(h, expr, o = {}) {
  const p = parseD(expr), mol = o.molt || 1, gruppi = [];
  if (p.n) gruppi.push({n: p.n * mol, f: p.f, t: o.tipo, lbl: ''});
  (o.extra || []).forEach(([n, f, lbl, t]) => gruppi.push({n, f, t: t || o.tipo, lbl}));
  const flat = ((o.mod || 0) + p.m) * mol, parti = [], descr = [], grafici = [];
  for (const g of gruppi) {
    let v = 0, dadi = [];
    if (h && IMP.fisici) v = await chiediTotale(`<b>${esc(h.nome)}</b>: tira ${g.n}d${g.f}${g.lbl ? ' (' + esc(g.lbl) + ')' : ''} e scrivi la somma`, g.n, g.n * g.f);
    if (!v) { dadi = Array.from({length: g.n}, () => rnd(g.f)); v = dadi.reduce((a, b) => a + b, 0); grafici.push({f: g.f, valori: dadi, lbl: g.lbl}); }
    parti.push({v, t: g.t}); descr.push(`${g.n}d${g.f}${g.lbl ? ' ' + g.lbl : ''}${dadi.length ? ' [' + dadi.join(', ') + ']' : ''}`);
  }
  if (!parti.length) parti.push({v: 0, t: o.tipo});
  parti[0].v = Math.max(o.cura ? 0 : 1, parti[0].v + flat);
  const tot = somma(parti);
  if (window.TiroBG3 && TiroBG3.tiraDanni && IMP.grande && grafici.length && h) { try { await TiroBG3.tiraDanni({titolo: o.cura ? 'Cura' : 'Danni', sotto: esc(h.nome), gruppi: grafici, mod: flat, totale: tot, cura: !!o.cura, crit: mol > 1, tipo: o.tipo, auto: !!IMP.tiroAuto}); } catch (e) { console.error(e); } }
  trayRiga(`<span class="dado">${D20SVG}<span class="dn">${tot}</span></span><span>${o.cura ? 'Cura' : 'Danni'}: ${esc(descr.join(' + '))}${flat ? ' ' + sg(flat) : ''} = <b>${tot}</b>${o.tipo && !o.cura ? ' <span class="muted">' + esc(o.tipo) + '</span>' : ''}</span>`);
  if (!IMP.veloce) await sleep(220);
  return parti;
}
const somma = parti => parti.reduce((a, b) => a + b.v, 0);

/* =========================================================
   COMBATTIMENTO (3.5)
   ========================================================= */
const mst = e => MOSTRI[e.tipo], nemiciVivi = () => S.comb.nemici.filter(e => e.pf > 0 && !e.cond.scacciato), nemPresenti = () => nemiciVivi().filter(e => !(e.arriva > S.comb.round));
const DM = () => ({facile: {pf: .75, att: -2, d: .75}, normale: {pf: 1, att: solo() ? -1 : 0, d: solo() ? .85 : 1}, dura: {pf: 1.25, att: 1, d: 1}})[S.diff];
const solo = () => nEroi() === 1;
function caE(e, o = {}) {
  const M = mst(e); let v = o.contatto ? M.ct : M.ca; const spr = o.spr || e.cond.stordito || e.cond.bloccato || e.cond.addormentato || !e.agito;
  if (spr) v -= Math.max(0, M.ca - M.cs); if (e.cond.prono && !o.dist) v -= 4; if (e.cond.prono && o.dist) v += 4; if (e.cond.intralciato) v -= 2; if (e.cond.stordito || e.cond.bloccato || e.cond.addormentato) v -= 2; if (e.riparo) v += 4;
  return v;
}
const indifeso = e => !e.agito || e.cond.stordito || e.cond.bloccato || e.cond.addormentato || e.cond.fintato || e.cond.frastornato;
function malus(e) { return (e.cond.maledetto ? -2 : 0) + (e.cond.scosso ? -2 : 0) + (S.comb.preghiera ? -1 : 0) + (e.cond.intralciato ? -2 : 0) + (e.cond.prono ? -4 : 0); }
const tsE = (e, k) => mst(e).ts[{temp: 0, rifl: 1, vol: 2}[k]] + (e.cond.maledetto ? -2 : 0) + (S.comb.preghiera ? -1 : 0);
function nuovoNemico(tipo, lettera, o = {}) {
  const M = MOSTRI[tipo], pf = Math.max(1, Math.round(M.pf * DM().pf * (nEroi() > 2 ? 1.25 : 1) * (solo() && M.solo ? M.solo : 1)));
  return Object.assign({id: tipo + (lettera || '') + Math.random().toString(36).slice(2, 5), tipo, nome: M.n + (lettera ? ' ' + lettera : ''), img: M.img, pf, pfMax: pf, cond: {}, agito: false}, o);
}
async function avviaCombattimento(sc) {
  const I = INCONTRI[sc.combat], lista = I.chi(nEroi(), S), nemici = [];
  for (const [tipo, q, o] of lista) for (let i = 0; i < q; i++) nemici.push(nuovoNemico(tipo, q > 1 ? 'ABCDEFG'[i] : '', o));
  S.comb = {key: sc.combat, vinto: sc.vinto, sorpresa: sc.sorpresa || null, nemici, ordine: [], idx: 0, round: 1, log: [], turno: {}, fine: null, uso: {}, png: I.png ? Object.assign({}, I.png(S)) : null};
  if (S.comb.png && !S.comb.png.n) S.comb.png = null;
  for (const h of vivi()) { const m = h.cond.armMag; h.cond = m ? {armMag: 1} : {}; h.agito = false; if (I.acqua) h.cond.acqua = 1; if (I.cond) Object.assign(h.cond, I.cond(S) || {}); }
  if (I.inizio) I.inizio(S.comb, S);
  UI.busy = true; render(); trayApri('Iniziativa');
  const ord = [];
  for (const h of vivi()) { const r = await tiroD20(h, {lbl: `Iniziativa · ${h.nome}`, bonus: iniziativa(h), tipo: 'prova', fato: false}); ord.push({k: 'e', id: h.id, v: r.tot + mod(h, 'des') / 100}); }
  const perTipo = {};
  for (const e of nemici) { if (!(e.tipo in perTipo)) perTipo[e.tipo] = rnd(20) + mst(e).init; ord.push({k: 'n', id: e.id, v: perTipo[e.tipo] - .001}); }
  trayRiga(`Nemici: ${Object.entries(perTipo).map(([t, v]) => MOSTRI[t].n + ' ' + v).join(', ')}`, 'n');
  await trayChiudi();
  ord.sort((a, b) => b.v - a.v); S.comb.ordine = ord;
  log(`<b>Lo scontro comincia!</b> Ordine: ${ord.map(nomeAttore).map(esc).join(', ')}.`);
  if (S.comb.sorpresa === 'eroi') log(fmt('{Li prendete|Li prendi} di sorpresa: nel primo round i nemici non agiscono.'));
  if (S.comb.sorpresa === 'nemici') log(fmt('{Siete colti|Sei colto|Sei colta} di sorpresa: nel primo round non {agite|agisci}.'));
  await inizioTurno();
}
const attoreDi = o => o ? (o.k === 'e' ? S.eroi.find(h => h.id === o.id) : S.comb.nemici.find(e => e.id === o.id)) : null;
const nomeAttore = o => (attoreDi(o) || {}).nome || '?';
const attore = () => S.comb.ordine[S.comb.idx];
async function inizioTurno() {
  for (;;) {
    const c = S.comb; if (!c || c.fine) { UI.busy = false; render(); return; }
    if (controllaFine()) { UI.busy = false; salva(); render(); return; }
    const o = attore(), a = attoreDi(o);
    c.turno = {std: true, mov: true, vel: true};
    let salta = !a;
    if (a && c.round === 1 && ((o.k === 'n' && c.sorpresa === 'eroi') || (o.k === 'e' && c.sorpresa === 'nemici'))) { salta = true; log(`${esc(a.nome)} è colto di sorpresa.`); }
    if (!salta && o.k === 'n') {
      if (a.pf > 0 && !a.cond.scacciato && !(a.arriva > c.round)) { UI.busy = true; render(); await sleep(IMP.veloce ? 80 : 400); await turnoNemico(a); a.agito = true; }
      salta = true;
    } else if (!salta) {
      if (a.morto) salta = true;
      else if (a.pf <= 0) { await morente(a); salta = true; }
      else {
        a.agito = true; if (c.png) c.png.coperto = 0;
        for (const k of ['schermaglia', 'riparo', 'difesa', 'posizione', 'bloccoScudo', 'fianco', 'invis']) delete a.cond[k];
        if (a.cond.prono) { delete a.cond.prono; c.turno.mov = false; log(`${esc(a.nome)} si rialza.`); }
        if (a.cond.ira) { a.cond.ira--; if (a.cond.ira <= 0) { finisciIra(a); log(`L'ira di ${esc(a.nome)} si spegne.`); } }
        const fermo = ['paralizzato', 'affascinato', 'stordito'].find(k => a.cond[k]);
        if (fermo) { a.cond[fermo]--; if (!a.cond[fermo]) delete a.cond[fermo]; log(`${esc(a.nome)} è ${fermo} e perde il turno.`); trayApri(`Turno di ${a.nome}`); trayRiga(`${esc(a.nome)} è <b>${fermo}</b> e perde il turno.`); await trayChiudi(); salta = true; }
        else {
          await alleati(a);
          if (controllaFine()) { UI.busy = false; salva(); render(); return; }
          if (S.comb.sfidato && !nemiciVivi().some(e => e.id === c.sfidato)) delete c.sfidato;
          UI.busy = false; salva(); render(); return; // tocca al giocatore
        }
      }
    }
    if (controllaFine()) { UI.busy = false; salva(); render(); return; }
    await avanti();
  }
}
async function avanti() {
  const c = S.comb, f = attoreDi(attore());
  if (f && f.dopoAcido) { const v = tiraE('2d4'); delete f.dopoAcido; f.pf -= v; log(`L'acido corrode ${esc(f.nome)}: ${v} danni.`); if (f.pf <= 0) cade(f); }
  c.idx++; if (c.idx >= c.ordine.length) { c.idx = 0; c.round++; log(`— Round ${c.round} —`); const I = INCONTRI[c.key]; if (I.round) await I.round(c, S); }
  UI.pending = null; salva();
}
async function fineTurno() { UI.busy = true; await avanti(); await inizioTurno(); }
function finisciIra(h) { const d = 2 * h.liv; delete h.cond.ira; h.pfMax -= d; h.pf = Math.max(1, h.pf - d); }
function controllaFine() {
  const c = S.comb; if (c.fine) return true;
  if (!nemiciVivi().length) { c.fine = 'vinto'; log('<b>Vittoria!</b>'); return true; }
  if (!inPiedi().length) { c.fine = 'perso'; log('<b>Buio.</b>'); return true; }
  return false;
}
async function chiudiCombattimento() {
  const c = S.comb; UI.busy = false; UI.pending = null;
  if (c.fine === 'vinto') {
    for (const h of vivi()) { if (h.cond.ira) finisciIra(h); if (h.pf <= 0) h.pf = 1; const m = h.cond.armMag; h.cond = m ? {armMag: 1} : {}; }
    S.stat.scontri++; diario(`<b>Scontro ${c.pace ? 'risolto' : 'vinto'}</b> in ${c.round} round.`);
    const I = INCONTRI[c.key]; S.comb = null; if (I.dopo) I.dopo(c, S);
    // la destinazione si rilegge dal nodo: una funzione non sopravvive al salvataggio
    const nd = NODI[S.nodo], sc = (typeof nd.scelte === 'function' ? nd.scelte(S) : nd.scelte).find(x => x.combat === c.key), v = sc ? sc.vinto : c.vinto;
    await vai(typeof v === 'function' ? v(S, c) : v);
  } else { S.comb = null; S.stat.morti++; await vai('sconfitta'); }
}
async function morente(h) { // da −1 a −9 si perde sangue
  if (h.cond.stabile || S.diff === 'facile') { log(`${esc(h.nome)} è a terra, privo di sensi.`); return; }
  if (rnd(10) === 1) { h.cond.stabile = 1; log(`${esc(h.nome)} si stabilizza da solo.`); return; }
  h.pf--; log(`${esc(h.nome)} perde sangue (${h.pf}).`);
  if (h.pf <= -10) { h.morto = true; log(`<b>${esc(h.nome)} è morto.</b>`); }
}
// ---------- danni ai nemici ----------
const FISICI = ['contundente', 'perforante', 'tagliente'];
async function danneggia(e, parti, h, o = {}) { // o: magico, rame, forza, arma
  const M = mst(e), note = []; let tot = 0, fis = 0;
  if (M.inc && !o.forza && !parti.every(p => p.t === 'positivo')) {
    if (o.arma && !o.magico) { trayRiga(`L'arma attraversa ${esc(e.nome)} come fumo: serve un'arma magica.`, 'n'); return 0; }
    if (rnd(2) === 1) { trayRiga(`Il colpo passa attraverso ${esc(e.nome)}: è incorporeo (50%).`, 'n'); return 0; }
  }
  for (const {v, t} of parti) { let x = v; if (M.imm && M.imm.includes(t)) { x = 0; note.push('immune a ' + t); } if (FISICI.includes(t) && o.arma) fis += x; else tot += x; }
  if (M.rd && fis > 0 && !o[M.rd.da]) { fis = Math.max(0, fis - M.rd.n); note.push(`riduzione del danno ${M.rd.n}`); }
  tot += fis;
  if (tot <= 0) { trayRiga(`${esc(e.nome)} non subisce danni${note.length ? ' (' + note.join(', ') + ')' : ''}.`, 'n'); return 0; }
  if (e.temp) { const t = Math.min(e.temp, tot); e.temp -= t; e.pf -= tot - t; } else e.pf -= tot;
  delete e.cond.addormentato;
  trayRiga(`<b>${tot}</b> danni a ${esc(e.nome)}${note.length ? ' <span class="muted">(' + [...new Set(note)].join(', ') + ')</span>' : ''}`);
  if (e.pf <= 0) { cade(e, h); if (M.fine) await M.fine(e, S.comb); }
  else { log(`${esc(e.nome)} subisce ${tot} danni.`); if (M.resa && e.pf <= M.resa) resa(e); else if (M.sangue && !e.cond.sangue && e.pf <= e.pfMax / 2) { e.cond.sangue = 1; await M.sangue(e, S.comb); } }
  return tot;
}
function cade(e, h) { e.pf = 0; S.stat.nemici++; trayRiga(`<b>${esc(e.nome)} ${mst(e).cade || 'è sconfitto'}!</b>`); log(`${h ? esc(h.nome) + ' abbatte' : 'Cade'} ${esc(e.nome)}.`); }
function resa(e) { const M = mst(e); S.comb.pace = 1; S.comb.arreso = e.tipo; trayRiga(`<b>${esc(M.resaT || e.nome + ' si arrende!')}</b>`); log(esc(M.resaT || e.nome + ' si arrende!')); S.comb.nemici.forEach(x => { if (x.pf > 0) x.cond.scacciato = 1; }); }
function pace(t) { S.comb.pace = 1; trayRiga(`<b>${esc(t)}</b>`); log(esc(t)); S.comb.nemici.forEach(x => { if (x.pf > 0) x.cond.scacciato = 1; }); }
// ---------- danni agli eroi ----------
function ferisciEroe(h, v) {
  if (h.cond.immagini > 0 && rnd(h.cond.immagini + 1) > 1) { h.cond.immagini--; trayRiga(`Colpita un'immagine speculare: ne restano ${h.cond.immagini}.`, 'n'); return false; }
  h.pf -= v; trayRiga(`${esc(h.nome)} subisce <b>${v}</b> danni (${h.pf}/${h.pfMax}).`);
  if (h.pf <= 0) { S.stat.cadute++; if (h.cond.ira) delete h.cond.ira; trayRiga(`<b>${esc(h.nome)} cade a terra!</b>`); log(`${esc(h.nome)} cade a terra!`); if (h.pf <= -10 && S.diff !== 'facile') { h.morto = true; log(`<b>${esc(h.nome)} è morto.</b>`); } else if (h.pf < -9) h.pf = -9; }
  return true;
}
function curaEroe(h, v) { if (h.morto) return 0; const p = h.pf; h.pf = Math.min(h.pfMax, h.pf + v); delete h.cond.stabile; if (p <= 0 && h.pf > 0) trayRiga(`${esc(h.nome)} si rialza!`, 'n'); return h.pf - p; }
async function tsEroe(h, k, cd, lbl, o = {}) { return (await tiroD20(h, {lbl: `TS ${TSN[k]}${lbl ? ' · ' + lbl : ''}`, bonus: ts(h, k, o), cd, tipo: 'ts'})).ok; }
const eluso = h => (h.classe === 'Ladro' || h.classe === 'Monaco') && h.liv >= 2 || h.classe === 'Esploratore' && h.liv >= 5;
// ---------- turno dei nemici ----------
function bersaglioDi(e) {
  const l = inPiedi().filter(h => !h.cond.invis), c = S.comb;
  if (!l.length) return inPiedi().length ? 'cerca' : null;
  if (e.cond.sfidatoDa) { const h = l.find(x => x.id === e.cond.sfidatoDa); if (h) return h; }
  return Math.random() < .4 ? [...l].sort((a, b) => a.pf - b.pf)[0] : caso(l);
}
async function turnoNemico(e) {
  const M = mst(e), c = S.comb;
  for (const k of ['stordito', 'frastornato', 'bloccato', 'addormentato', 'distratto']) if (e.cond[k]) {
    e.cond[k]--; if (e.cond[k] <= 0) delete e.cond[k];
    log(`${esc(e.nome)} è ${k} e non agisce.`); return;
  }
  if (e.cond.prono) { delete e.cond.prono; log(`${esc(e.nome)} si rialza.`); }
  if (e.cond.intralciato) { if (rnd(20) + (M.for || 0) >= 14) { delete e.cond.intralciato; log(`${esc(e.nome)} si libera.`); } else { e.cond.intralciato--; if (!e.cond.intralciato) delete e.cond.intralciato; if (!(M.att[0].dist)) { log(`${esc(e.nome)} resta impigliato.`); return; } } }
  if (M.agisce && await M.agisce(e, c, S)) { $('#tray').hidden || await trayChiudi(); return; }
  if (c.png && c.png.pf > 0 && !c.png.coperto && Math.random() < (M.png ?? c.png.prob ?? .3) && e.cond.sfidatoDa == null) {
    trayApri(`${e.nome} attacca ${c.png.n}`); const a = M.att[0], r = await tiroD20(null, {lbl: a.n, bonus: a.b + DM().att + malus(e), cd: c.png.ca, cdLbl: 'CA ' + c.png.n, tipo: 'att'});
    if (r.ok) { const v = Math.max(1, tiraE(a.d)); c.png.pf -= v; trayRiga(`${esc(c.png.n)} subisce <b>${v}</b> danni${c.png.pf <= 0 ? ' e ' + c.png.cade : ''}.`); log(`${esc(e.nome)} colpisce ${esc(c.png.n)}.`); } else log(`${esc(e.nome)} manca ${esc(c.png.n)}.`);
    await trayChiudi(); return;
  }
  const b = bersaglioDi(e); if (!b) return;
  if (b === 'cerca') { log(`${esc(e.nome)} cerca a vuoto.`); return; }
  const seq = M.pieno && c.round > 1 && !e.cond.mosso ? M.pieno : M.att.slice(0, 1);
  trayApri(`${e.nome} attacca ${b.nome}`); let colpi = 0;
  for (const a of seq) {
    if (b.pf <= 0) break;
    const spr = !b.agito || b.cond.paralizzato, bonus = a.b + DM().att + malus(e) + (b.cond.prono && !a.dist ? 4 : 0);
    const cb = ca(b, {contatto: a.cont, spr}) + (b.cond.bloccoScudo ? 0 : 0);
    const r = await tiroD20(null, {lbl: a.n, bonus, cd: cb, cdLbl: 'CA ' + b.nome, tipo: 'att', minaccia: (a.cr || [20])[0]});
    if (!r.ok) continue;
    let molt = 1; if (r.min && a.d !== '0') { const r2 = await tiroD20(null, {lbl: 'Conferma del critico', bonus, cd: cb, cdLbl: 'CA', tipo: 'att'}); if (r2.ok) molt = (a.cr || [20, 2])[1]; }
    colpi++;
    if (a.d !== '0') { const extra = a.furt && spr ? [[a.furt, 6, 'attacco furtivo']] : []; const p = await tiroDanni(null, solo() && a.ds || a.d, {molt, tipo: a.t, extra}); if (!ferisciEroe(b, Math.max(1, Math.round(somma(p) * DM().d)))) continue; }
    if (b.pf > 0 && a.eff) await a.eff(e, b, c);
  }
  log(`${esc(e.nome)} attacca ${esc(b.nome)}: ${colpi ? 'colpito' : 'manca'}.`);
  await trayChiudi();
}
// ---------- alleati automatici: lupo, falco, arma spirituale ----------
async function alleati(h) {
  const l = nemPresenti().filter(e => !e.alto); if (!l.length) return;
  if (h.classe === 'Druido' && !h.lupoVia) { const e = caso(l), L = h.liv; h.cond.fianco = 0; await colpoAlleato(h, e, 'Il lupo', 3 + Math.floor(L / 2), '1d6+' + (1 + Math.floor(L / 3)), 'perforante', {arma: 1, magico: magicaOra(h, {k: 'x'})}, 1); }
  if (h.cond.armaSp && nemPresenti().length) { h.cond.armaSp--; await colpoAlleato(h, caso(nemPresenti()), 'Arma spirituale', bab(h) + castMod(h), '1d8+' + Math.floor(h.liv / 3), 'forza', {forza: 1, magico: 1}); if (!h.cond.armaSp) delete h.cond.armaSp; }
}
async function colpoAlleato(h, e, nome, b, d, t, o, sbil) {
  if (!e || e.pf <= 0) return; const r = rnd(20), ok = r === 20 || (r > 1 && r + b >= caE(e)); trayApri(`${nome} attacca ${e.nome}`);
  trayRiga(`<b>${esc(nome)}</b> ${r}${sg(b)} = <b>${r + b}</b> <span class="muted">contro CA ${caE(e)}</span> → <b>${ok ? 'colpito' : 'mancato'}</b>`);
  if (ok) { await danneggia(e, [{v: Math.max(1, tiraE(d)), t}], h, o); if (sbil && e.pf > 0 && !mst(e).inc && rnd(20) + 1 > rnd(20) + (mst(e).for || 0)) { e.cond.prono = 1; trayRiga(`${esc(e.nome)} finisce a terra!`, 'n'); } }
  await trayChiudi();
}
// ---------- colpi degli eroi ----------
const magicaOra = (h, w) => !!(h.cond.olio || S.flag.armaBenedetta || h.cond.randello) || (w.k === 'x' ? h.liv >= 4 : bonusArma(h, w).magica);
const inMischiaAltri = h => inPiedi().some(x => x.id !== h.id) || (h.classe === 'Druido' && !h.lupoVia);
function preparaColpo(h, w, o = {}) {
  let b = attacco(h, w) + (o.b || 0) + (h.cond.olio ? 1 : 0), d = w.d, m = dannoFisso(h, w) + (o.m || 0) + (h.cond.olio ? 1 : 0); if (h.cond.olio && bonusArma(h, w).att) b--; if (h.cond.randello && !w.dist) { b++; m++; d = '2d6'; }
  return {b, d, m};
}
async function colpisci(h, e, w, o = {}) { // w: arma; o: b, m, nome
  const T = S.comb.turno, c = h.cond, M = mst(e); let {b, d, m} = preparaColpo(h, w, o);
  const fianco = !w.dist && inMischiaAltri(h), ind = indifeso(e) || c.invis; if (fianco) b += 2; if (c.invis) b += 2; if (o.carica) b += 2;
  const extra = [];
  if (c.punire && !w.dist) { delete c.punire; if (M.male) { b += Math.max(0, mod(h, 'car')); m += h.liv; } else trayRiga('Il colpo punitivo si spegne: non è un nemico malvagio.', 'n'); }
  if (S.comb.sfidato === e.id && h.classe === 'Cavaliere') { const v = h.liv >= 4 ? 2 : 1; b += v; m += v; }
  if (h.classe === 'Ranger' && (M.nm || (M.umano && h.liv >= 5))) m += M.nm && h.liv >= 5 ? 4 : 2;
  const cd = caE(e, {dist: w.dist, spr: ind}); trayApri(`${h.nome} → ${e.nome}: ${o.nome || w.n}`);
  const r = await tiroD20(h, {lbl: o.nome || w.n, bonus: b, cd, cdLbl: 'CA', tipo: 'att', minaccia: w.cr[0]});
  delete e.cond.fintato; delete c.posizione;
  if (!r.ok) { log(`${esc(h.nome)} manca ${esc(e.nome)}.`); if (c.pugno) delete c.pugno; await trayChiudi(); return false; }
  let molt = 1; const immCrit = M.nm || M.noCrit;
  if (r.min && !immCrit) { const r2 = await tiroD20(h, {lbl: 'Conferma del critico', bonus: b, cd, cdLbl: 'CA', tipo: 'att', fato: false}); if (r2.ok) { molt = w.cr[1]; S.stat.critici++; } }
  if (furtivoD(h) && (ind || fianco) && !immCrit) extra.push([furtivoD(h), 6, h.classe === 'Ninja' ? 'colpo improvviso' : 'attacco furtivo']);
  if (c.schermaglia && !immCrit) extra.push([h.liv >= 5 ? 2 : 1, 6, 'schermaglia']);
  if (h.eq.rame && !h.risuona && !w.dist && T.risuona) { h.risuona = 1; T.risuona = 0; extra.push([1, 6, 'risuona', 'sonoro']); }
  const p = await tiroDanni(h, d, {mod: m, molt, extra, tipo: w.t}), ba = bonusArma(h, w);
  await danneggia(e, p, h, {arma: 1, magico: magicaOra(h, w), rame: !!h.eq.rame});
  if (M.ruggine && !w.dist && w.k !== 'senzarmi' && w.k !== 'bastone' && !h.eq.armaRotta && !h.cond.randello) { if (ba.magica && rnd(20) + ts(h, 'rifl') >= 17) trayRiga('La magia protegge la lama dalla ruggine.', 'n'); else { h.eq.armaRotta = 1; trayRiga(`<b>L'arma di ${esc(h.nome)} si copre di ruggine!</b> −2 a colpire e danni.`, 'n'); } }
  if (c.pugno && e.pf > 0) { delete c.pugno; const cdp = 10 + Math.floor(h.liv / 2) + Math.max(0, mod(h, 'sag')); if (M.nm || M.noCrit) trayRiga(`${esc(e.nome)} non si può stordire.`, 'n'); else tiroTsE(e, 'temp', cdp) || (e.cond.stordito = 1, trayRiga(`${esc(e.nome)} è stordito!`, 'n')); } else delete c.pugno;
  await trayChiudi();
  if (e.pf <= 0 && !w.dist && ha(h, 'Incalzare') && !T.incalza && nemPresenti().filter(x => !x.alto).length) { T.incalza = 1; const n = nemPresenti().filter(x => !x.alto)[0]; await colpisci(h, n, w, {nome: 'Incalzare'}); }
  return true;
}
function tiroTsE(e, k, cd) { const n = rnd(20), t = n + tsE(e, k), ok = n === 20 || (n !== 1 && t >= cd); trayRiga(`${esc(e.nome)}: TS ${TSN[k]} ${n}${sg(tsE(e, k))} = ${t} contro CD ${cd} → <b>${ok ? 'resiste' : 'fallisce'}</b>`, 'n'); return ok; }
async function contatto(h, e, sp, liv) { // raggi e tocchi
  const w = {dist: 1}, b = bab(h) + mod(h, 'des') + taglia(h) + bonusTemp(h) + (ha(h, 'Tiro Ravvicinato') ? 1 : 0) + (h.cond.invis ? 2 : 0), M = mst(e);
  trayApri(`${h.nome} → ${e.nome}: ${sp.n}`);
  const cd = caE(e, {contatto: 1, dist: 1, spr: indifeso(e)}), r = await tiroD20(h, {lbl: `${sp.n} (contatto)`, bonus: b, cd, cdLbl: 'CA di contatto', tipo: 'att'});
  delete h.cond.posizione;
  if (r.ok) {
    let molt = 1; if (r.min && !M.nm && !M.noCrit) { const r2 = await tiroD20(h, {lbl: 'Conferma del critico', bonus: b, cd, cdLbl: 'CA', tipo: 'att', fato: false}); if (r2.ok) molt = 2; }
    const dadi = sp.dd ? sp.dd(h.liv, M) : sp.d;
    if (dadi) await danneggia(e, await tiroDanni(h, dadi, {molt, tipo: sp.t, mod: (h.classe === 'Mago Guerriero' ? Math.max(0, mod(h, 'int')) : 0) + (ha(h, 'Tiro Ravvicinato') ? 1 : 0)}), h, {magico: 1});
    if (e.pf > 0 && sp.eff === 'acido') e.dopoAcido = 1; if (e.pf > 0 && sp.eff === 'indebolito') { if (M.inc) trayRiga('Non ha un corpo da indebolire.', 'n'); else { e.cond.maledetto = 1; trayRiga(`${esc(e.nome)} vacilla: −2 a tutto.`, 'n'); } }
  }
  log(`${esc(h.nome)}: ${sp.n}${r.ok ? '' : ', a vuoto'}.`); await trayChiudi();
}
async function lancia(h, sp, bers) {
  const cd = cdInc(h, sp.liv), L = h.liv, guerra = h.classe === 'Mago Guerriero' ? Math.max(0, mod(h, 'int')) : 0;
  if (sp.liv > 0 || sp.tipo !== 'x') h.slot[sp.liv]--;
  if (sp.rip) h.cond['rip_' + sp.k] = 1;
  if (sp.tipo === 'contatto') { const n = sp.k === 'raggioRovente' ? 1 : 1; for (let i = 0; i < n; i++) await contatto(h, bers[0], sp); return; }
  if (sp.tipo === 'cura') { await curaCon(h, bers[0], sp.dd ? sp.dd(L) : sp.d, sp.n); return; }
  trayApri(`${h.nome}: ${sp.n}`);
  if (sp.tipo === 'auto') { const q = Math.min(5, 1 + Math.floor((L - 1) / 2)); const p = await tiroDanni(h, `${q}d4+${q + guerra}`, {tipo: 'forza'}); await danneggia(bers[0], p, h, {forza: 1, magico: 1}); }
  else if (sp.tipo === 'suse') {
    const chi = sp.gruppo ? inPiedi() : [h]; for (const x of chi) x.cond[sp.c] = sp.c === 'immagini' ? sp.val(L) : sp.c === 'armaSp' ? L : 1;
    if (sp.c === 'preghiera') S.comb.preghiera = 1; if (sp.c === 'toro' || sp.c) trayRiga(`<b>${esc(sp.n)}</b>: ${esc(sp.sub || '')}.`);
  } else if (sp.tipo === 'ts') {
    let tot = 0; if (sp.dd || sp.d) tot = somma(await tiroDanni(h, sp.dd ? sp.dd(L) : sp.d, {tipo: sp.t, mod: guerra}));
    let dv = sp.dvTot || 1e9;
    for (const e of sp.dvTot ? [...bers].sort((a, b) => mst(a).dv - mst(b).dv) : bers) {
      const M = mst(e); if (e.pf <= 0) continue;
      if (sp.mente && (M.nm || M.mente)) { trayRiga(`${esc(e.nome)}: la sua mente è vuota, non ha effetto.`, 'n'); continue; }
      if (sp.umano && !M.umano) { trayRiga(`${esc(e.nome)} non è un umanoide.`, 'n'); continue; }
      if (sp.dvMax && M.dv > sp.dvMax) { trayRiga(`${esc(e.nome)} è troppo forte.`, 'n'); continue; }
      if (M.dv > dv) { trayRiga(`${esc(e.nome)} resiste al torpore.`, 'n'); continue; } dv -= M.dv;
      if (sp.eff === 'intralciato' && M.inc) { trayRiga(`${esc(e.nome)} ci passa attraverso.`, 'n'); continue; }
      const ok = tiroTsE(e, sp.ts, cd);
      if (tot) { const v = ok && sp.meta ? Math.floor(tot / 2) : ok && !sp.sempreD ? 0 : tot; if (v) await danneggia(e, [{v, t: sp.t}], h, {magico: 1}); }
      if (!ok && sp.eff && e.pf > 0 && !(sp.eff === 'stordito' && M.nm)) { e.cond[sp.eff] = sp.dur || (sp.eff === 'addormentato' ? 5 : 1); trayRiga(`${esc(e.nome)} è <b>${sp.eff}</b>!`, 'n'); }
    }
  }
  log(`${esc(h.nome)} lancia ${sp.n}.`); await trayChiudi();
}
async function curaCon(h, t, dadi, nome) {
  trayApri(`${h.nome}: ${nome} su ${t.nome}`);
  const v = curaEroe(t, somma(await tiroDanni(h, dadi, {cura: true}))); trayRiga(`${esc(t.nome)} recupera <b>${v}</b> PF (${t.pf}/${t.pfMax}).`);
  if (S.comb) log(`${esc(h.nome)} cura ${esc(t.nome)} di ${v} PF.`); else diario(`${esc(h.nome)} cura ${esc(t.nome)} di ${v} PF.`);
  await trayChiudi();
}
/* azioni possibili. tipo: std azione standard, mov movimento, comp round completo, vel veloce, lib gratuita
   bers: n nemico, area più nemici, a alleato, giu alleato a terra, - nessuno */
function azioniEroe(h) {
  const T = S.comb.turno, L = h.liv, cl = h.classe, c = h.cond, out = [], add = o => out.push(o), C = S.comb, I = INCONTRI[C.key];
  if (I.azioni) I.azioni(h, C, S).forEach(add);
  const descr = (w, o) => { const p = preparaColpo(h, w, o); return `${sg(p.b)} · ${p.d}${p.m ? sg(p.m) : ''} · ${w.cr[0] < 20 ? w.cr[0] + '–20' : '20'}/×${w.cr[1]}`; };
  if (c.orso) {
    const orso = {k: 'orso', n: 'Artigli', d: '1d8', t: 'tagliente', cr: [20, 2]}, b = o => ({b: 0, ...o});
    add({n: 'Artigli d\'orso', sub: 'due colpi', tipo: 'comp', bers: 'n', run: async (h, [e]) => { for (let i = 0; i < 2; i++) { const t = e.pf > 0 ? e : nemPresenti()[0]; if (t) await colpisci(h, t, orso, {nome: 'Artigli', b: 1}); } }});
    add({n: 'Artiglio', sub: 'un colpo', tipo: 'std', bers: 'n', run: (h, [e]) => colpisci(h, e, orso, {b: 1})});
  } else {
    for (const w of armi(h)) {
      add({n: w.n, sub: descr(w), tipo: 'std', bers: 'n', dist: w.dist, run: (h, [e]) => colpisci(h, e, w)});
      if (!w.dist && ha(h, 'Attacco Poderoso') && !w.acc) add({n: `${w.n} · poderoso`, sub: descr(w, {b: -2, m: w.m2 ? 4 : 2}), tipo: 'std', bers: 'n', run: (h, [e]) => colpisci(h, e, w, {nome: w.n + ' poderoso', b: -2, m: w.m2 ? 4 : 2})});
      if (!w.dist && w.k !== 'senzarmi' && !C.caricato && C.round <= 2) add({n: `Carica con ${w.n.toLowerCase()}`, sub: descr(w, {b: 2}) + ' · poi −2 CA', tipo: 'comp', bers: 'n', run: async (h, [e]) => { C.caricato = 1; if (cl === 'Esploratore') c.schermaglia = 1; await colpisci(h, e, w, {nome: 'Carica', carica: 1}); }});
      const n = (w.k === 'senzarmi' ? 1 : 0) + (w.rapida || (w.dist && ha(h, 'Tiro Rapido')) ? 1 : 0) + (c.velocita ? 1 : 0), pen = (w.k === 'senzarmi' ? (L >= 5 ? -1 : -2) : 0) + (w.dist && ha(h, 'Tiro Rapido') ? -2 : 0);
      if (n) add({n: w.k === 'senzarmi' ? 'Raffica di colpi' : w.dist ? 'Tiro Rapido' : 'Attacco completo', sub: `${n + 1} attacchi · ${descr(w, {b: pen})}`, tipo: 'comp', bers: 'n', dist: w.dist, run: async (h, [e]) => { for (let i = 0; i <= n; i++) { const t = e.pf > 0 ? e : nemPresenti().filter(x => w.dist || !x.alto)[0]; if (t && h.pf > 0) await colpisci(h, t, w, {nome: `${w.n} (${i + 1}/${n + 1})`, b: pen}); } }});
    }
    if (cl === 'Warlock') { const q = L >= 5 ? 3 : L >= 3 ? 2 : 1; add({n: 'Deflagrazione mistica', sub: `contatto · ${q}d6 · a volontà`, tipo: 'std', bers: 'n', dist: 1, magia: 1, run: (h, [e]) => contatto(h, e, {n: 'Deflagrazione mistica', d: q + 'd6', t: 'mistico'})}); }
    for (const sp of incantesimi(h)) {
      if (S.comb && ['suse'].includes(sp.tipo) && c[sp.c]) continue;
      const rip = sp.rip && c['rip_' + sp.k];
      add({n: sp.n + (rip ? ' (ancora)' : ''), sub: `${sp.liv}° · ${rip ? 'senza spendere' : h.slot[sp.liv] + ' rimasti'}${sp.tipo === 'ts' ? ` · CD ${cdInc(h, sp.liv)}` : ''}${sp.dd || sp.d ? ' · ' + (sp.dd ? sp.dd(L) : sp.d) : ''}${sp.sub ? ' · ' + sp.sub : ''}`, tipo: 'std', magia: 1, bers: sp.tipo === 'cura' ? 'a' : sp.tipo === 'suse' ? '-' : sp.area ? 'area' : 'n', area: sp.area, dist: 1, solo: sp.soloNM ? (e => mst(e).nm) : null, dis: !rip && h.slot[sp.liv] <= 0 ? 'nessuno slot' : '', run: async (h, t) => { if (rip) h.slot[sp.liv]++; await lancia(h, sp, t); }});
    }
    if ((cl === 'Chierico') && h.slot.some((v, i) => i >= 2 && v > 0)) { const i = h.slot.findIndex((v, i) => i >= 2 && v > 0); add({n: 'Cura spontanea', sub: `usa uno slot di ${i}° · ${i}d8+${L}`, tipo: 'std', bers: 'a', magia: 1, run: async (h, [t]) => { h.slot[i]--; await curaCon(h, t, `${i}d8+${L}`, 'Cura spontanea'); }}); }
  }
  // classi
  if (cl === 'Barbaro' && !c.ira) add({n: 'Ira', sub: `${h.ris.ira} al giorno · +4 FOR e COS, −2 CA`, tipo: 'lib', bers: '-', dis: h.ris.ira ? '' : 'finita per oggi', run: async h => { h.ris.ira--; c.ira = 4 + Math.max(0, mod(h, 'cos')); h.pfMax += 2 * L; h.pf += 2 * L; log(`<b>${esc(h.nome)} entra in ira!</b>`); toast('Ira! +4 Forza e Costituzione'); }});
  if (cl === 'Bardo' && !c.ispirato) add({n: 'Ispirare coraggio', sub: `${h.ris.musica} rimasti · +1 per colpire e ai danni a tutti`, tipo: 'std', bers: '-', dis: h.ris.musica ? '' : 'finita', run: async h => { h.ris.musica--; inPiedi().forEach(x => x.cond.ispirato = 1); if (S.comb.png) S.comb.png.pf += 3; log(`${esc(h.nome)} canta, e la paura arretra.`); toast('+1 per colpire e ai danni'); }});
  if (h.ris.scaccia != null && C.nemici.some(e => mst(e).nm)) add({n: 'Scacciare non morti', sub: `${h.ris.scaccia} rimasti`, tipo: 'std', bers: '-', dis: h.ris.scaccia ? '' : 'finito', run: async h => {
    h.ris.scaccia--; const lv = cl === 'Paladino' ? L - 3 : L; trayApri(`${h.nome} alza il simbolo sacro`);
    const r = await tiroD20(h, {lbl: 'Prova di scacciare', bonus: Math.max(-1, mod(h, 'car')), tipo: 'prova', fato: false}), max = lv + Math.max(-4, Math.min(4, Math.floor((r.tot - 10) / 3) + 0)); let dan = tiraE('2d6') + lv + mod(h, 'car');
    trayRiga(`Può scacciare non morti fino a ${Math.max(0, max)} DV, per ${Math.max(0, dan)} DV in tutto.`, 'n');
    for (const e of nemPresenti().filter(e => mst(e).nm).sort((a, b) => mst(a).dv - mst(b).dv)) { const dv = mst(e).dv + (mst(e).resSc || 0); if (dv <= max && dv <= dan) { dan -= dv; if (mst(e).boss) { e.cond.stordito = 2; trayRiga(`${esc(e.nome)} arretra, accecato, per 2 round.`, 'n'); } else if (lv >= 2 * mst(e).dv) { e.pf = 0; cade(e, h); } else { e.cond.scacciato = 1; trayRiga(`${esc(e.nome)} fugge nella pietra!`, 'n'); } } else trayRiga(`${esc(e.nome)} resiste.`, 'n'); }
    await trayChiudi(); }});
  if (cl === 'Paladino') { if (!c.punire) add({n: 'Punire il male', sub: `${h.ris.punire} al giorno · prossimo colpo ${sg(Math.max(0, mod(h, 'car')))}, danni +${L}`, tipo: 'lib', bers: '-', dis: h.ris.punire ? '' : 'finito', run: async h => { h.ris.punire--; c.punire = 1; toast('Il prossimo colpo punisce il male'); }});
    if (L >= 2) add({n: 'Imposizione delle mani', sub: `riserva ${h.ris.mani} PF`, tipo: 'std', bers: 'a', dis: h.ris.mani > 0 ? '' : 'finita', run: async (h, [t]) => { const v = Math.min(h.ris.mani, t.pfMax - t.pf); h.ris.mani -= v; trayApri('Imposizione delle mani'); curaEroe(t, v); trayRiga(`${esc(t.nome)} recupera <b>${v}</b> PF.`); await trayChiudi(); }}); }
  if (cl === 'Monaco' && !c.pugno) add({n: 'Pugno stordente', sub: `${h.ris.pugno} rimasti · CD ${10 + Math.floor(L / 2) + Math.max(0, mod(h, 'sag'))}`, tipo: 'lib', bers: '-', dis: h.ris.pugno ? '' : 'finito', run: async h => { h.ris.pugno--; c.pugno = 1; toast('Il prossimo colpo può stordire'); }});
  if (cl === 'Druido' && L >= 5 && !c.orso) add({n: 'Forma selvatica: orso', sub: 'For 19, artigli, +2 CA, PF recuperati', tipo: 'std', bers: '-', dis: h.ris.forma ? '' : 'già usata', run: async h => { h.ris.forma--; c.orso = 1; h.pf = Math.min(h.pfMax, h.pf + L); log(`${esc(h.nome)} diventa un orso.`); }});
  if (cl === 'Cavaliere' && !C.sfidato) add({n: 'Sfida', sub: `${h.ris.sfida} rimaste · ${L >= 4 ? '+2' : '+1'} contro di lui, e guarda solo te`, tipo: 'vel', bers: 'n', dist: 1, dis: h.ris.sfida ? '' : 'finite', run: async (h, [e]) => { h.ris.sfida--; C.sfidato = e.id; e.cond.sfidatoDa = h.id; c.sfida = 1; if (L >= 2) c.bloccoScudo = 1; log(`«${esc(e.nome)}! A me!»`); toast('Sfida lanciata'); }});
  if (cl === 'Lama Maledetta') add({n: 'Maledizione', sub: `${h.ris.maledizione} al giorno · Volontà CD ${10 + Math.floor(L / 2) + Math.max(0, mod(h, 'car'))}`, tipo: 'vel', bers: 'n', dist: 1, dis: h.ris.maledizione ? '' : 'finita', run: async (h, [e]) => { h.ris.maledizione--; trayApri(`${h.nome} maledice ${e.nome}`); if (!tiroTsE(e, 'vol', 10 + Math.floor(L / 2) + Math.max(0, mod(h, 'car')))) { e.cond.maledetto = 1; trayRiga(`${esc(e.nome)} è maledetto: −2 a tutto.`); } await trayChiudi(); }});
  if (cl === 'Ninja' && !c.invis) add({n: 'Ki: svanire', sub: `${h.ris.ki} ki · invisibile per un round`, tipo: L >= 2 ? 'vel' : 'mov', bers: '-', dis: h.ris.ki ? '' : 'ki finito', run: async h => { h.ris.ki--; c.invis = 1; log(`${esc(h.nome)} non c'è più.`); toast('Invisibile fino al tuo prossimo turno'); }});
  if (h.eq.rame && !h.risuona && !T.risuona) add({n: 'Far risuonare il rame', sub: '1 al giorno · prossimo colpo in mischia +1d6 sonoro', tipo: 'lib', bers: '-', run: async () => { T.risuona = 1; toast('Il rame canta'); }});
  if (C.nemici.some(e => mst(e).inc && e.pf > 0)) add({n: 'Tocco dei Senzaeco', sub: `a mani nude · contatto · 1d6+${L + 1} a chi non ha corpo`, tipo: 'std', bers: 'n', solo: e => mst(e).inc, run: (h, [e]) => contatto(h, e, {n: 'Tocco dei Senzaeco', d: '1d6+' + (L + 1), t: 'positivo'})});
  // per tutti
  const fr = ['Ladro', 'Ninja'].includes(cl) || ha(h, 'Persuasivo');
  add({n: 'Fintare', sub: `Raggirare ${sg(abil(h, 'Raggirare'))} · se riesce è indifeso`, tipo: fr ? 'mov' : 'std', bers: 'n', solo: e => !mst(e).nm && !mst(e).mente, run: async (h, [e]) => { trayApri(`${h.nome} finta contro ${e.nome}`); const r = await tiroD20(h, {lbl: 'Raggirare', bonus: abil(h, 'Raggirare'), cd: 10 + (mst(e).pi || 0), cdLbl: 'Percepire Intenzioni', tipo: 'prova', fato: false}); if (r.ok) e.cond.fintato = 1; await trayChiudi(); }});
  add({n: 'Spostarsi', sub: cl === 'Esploratore' ? `schermaglia: +${L >= 5 ? 2 : 1}d6 al colpo` : '+1 al prossimo colpo', tipo: 'mov', bers: '-', run: async h => { c.posizione = 1; if (cl === 'Esploratore') c.schermaglia = 1; toast(cl === 'Esploratore' ? 'Schermaglia pronta' : 'Posizione migliore: +1'); }});
  add({n: 'Mettersi al riparo', sub: '+2 CA fino al prossimo turno', tipo: 'mov', bers: '-', run: async h => { c.riparo = 1; toast('+2 alla CA'); }});
  if (C.png && C.png.pf > 0) add({n: `Fare scudo a ${C.png.n}`, sub: 'per questo round nessuno lo tocca', tipo: 'mov', bers: '-', run: async h => { C.png.coperto = 1; toast(`${C.png.n} è dietro di te`); }});
  add({n: 'Difesa totale', sub: '+4 CA, niente attacco', tipo: 'std', bers: '-', run: async h => { c.difesa = 1; }});
  const B = S.borsa;
  if (B.pozioni) add({n: 'Pozione di cura ferite leggere', sub: `1d8+1 · ne ${nEroi() > 1 ? 'avete' : 'hai'} ${B.pozioni}`, tipo: 'std', bers: 'a', run: async (h, [t]) => { B.pozioni--; await curaCon(h, t, '1d8+1', 'Pozione'); }});
  if (B.moderate) add({n: 'Pozione di cura ferite moderate', sub: `2d8+3 · ${B.moderate}`, tipo: 'std', bers: 'a', run: async (h, [t]) => { B.moderate--; await curaCon(h, t, '2d8+3', 'Pozione'); }});
  if (B.acqua && C.nemici.some(e => mst(e).nm)) add({n: 'Lanciare acqua santa', sub: `2d4 ai non morti · ${B.acqua}`, tipo: 'std', bers: 'n', dist: 1, solo: e => mst(e).nm, run: async (h, [e]) => { B.acqua--; await contatto(h, e, {n: 'Acqua santa', d: '2d4', t: 'positivo'}); }});
  if (B.olio && !c.olio && !(principale(h).k !== 'x' && magicaOra(h, principale(h)))) add({n: 'Olio di arma magica', sub: `le armi diventano +1 e magiche per lo scontro · ${B.olio}`, tipo: 'std', bers: '-', run: async h => { B.olio--; c.olio = 1; toast('La lama brilla'); }});
  // costo e bersagli impossibili
  for (const a of out) { a.dis = a.dis || (a.tipo === 'std' && !T.std ? 'già usata' : a.tipo === 'mov' && !(T.mov || T.std) ? 'già usato' : a.tipo === 'comp' && !(T.std && T.mov) ? 'serve il round intero' : a.tipo === 'vel' && !T.vel ? 'già usata' : ''); }
  return out;
}
function bersagliValidi(h, a) {
  if (a.bers === 'n' || a.bers === 'area') return nemPresenti().filter(e => (a.dist || !e.alto) && (!a.solo || a.solo(e)));
  if (a.bers === 'a') return S.eroi.filter(t => !t.morto && t.pf < t.pfMax);
  return [];
}
async function lanciaAzione(h, i, bers) {
  const a = azioniEroe(h)[i], T = S.comb.turno; if (!a || a.dis || UI.busy) return;
  UI.busy = true; UI.pending = null;
  if (a.tipo === 'std') T.std = false; else if (a.tipo === 'comp') T.std = T.mov = false; else if (a.tipo === 'vel') T.vel = false; else if (a.tipo === 'mov') { if (T.mov) T.mov = false; else T.std = false; }
  render(); await a.run(h, bers);
  if (controllaFine()) { UI.busy = false; salva(); render(); return; }
  if (h.pf <= 0 || (!T.std && !T.mov && !azioniEroe(h).some(x => !x.dis && ['vel', 'lib'].includes(x.tipo)))) return fineTurno();
  UI.busy = false; salva(); render();
}

/* =========================================================
   STORIA: nodi, scelte, prove
   ========================================================= */
const testoNodo = n => fmt(typeof n.testo === 'function' ? n.testo(S) : n.testo || '');
const sceltePossibili = n => (typeof n.scelte === 'function' ? n.scelte(S) : n.scelte || []).filter(c => !c.se || c.se(S));
// il tempo: una scelta con costo: ['orologio', quanto] consuma momenti; finiti quelli, non si può più fare
const usato = k => (S.tempo && S.tempo[k]) || 0, resta = k => Math.max(0, OROLOGI[k].max - usato(k));
const senzaTempo = c => !!c.costo && resta(c.costo[0]) < c.costo[1];
const puo = c => !senzaTempo(c) && (!c.ok || c.ok(S));
const spendi = (c, v = 1) => { if (c.costo) { S.tempo = S.tempo || {}; S.tempo[c.costo[0]] = Math.max(0, usato(c.costo[0]) + c.costo[1] * v); } };
async function vai(id) {
  if (typeof id === 'function') id = id(S); const n = NODI[id]; if (!n) { console.error('nodo mancante', id); return; }
  S.nodo = id; S.prova = null; S.visti[id] = (S.visti[id] || 0) + 1;
  if (n.parte && n.parte !== S.parte) S.parte = n.parte;
  if (id !== 'sconfitta' && !n.nocp) { const esito = S.esito; S.esito = null; checkpoint(); S.esito = esito; }
  if (n.entra) n.entra(S);
  if (S.ultimoTitolo !== n.titolo) { diario(`<b>${esc(n.titolo)}</b>`); S.ultimoTitolo = n.titolo; }
  salva(); render(); window.scrollTo(0, 0);
}
async function scegli(i) {
  if (UI.busy) return; const c = sceltePossibili(NODI[S.nodo])[i]; if (!c || !puo(c)) return;
  if (c.act === 'riprova') return onAct('riprova', {});
  if (c.act === 'ricomincia') return onAct('ricomincia', {});
  spendi(c);
  if (c.fx) c.fx(S);
  if (c.resta) { salva(); render(); return; }
  S.esito = null;
  if (c.prova) { S.prova = {i}; if (solo()) return eseguiProva(S.eroi[0].id); salva(); render(); return; }
  if (c.combat) { UI.busy = true; return avviaCombattimento(c); }
  await vai(c.vai);
}
async function eseguiProva(id) {
  const p = sceltePossibili(NODI[S.nodo])[S.prova.i].prova; UI.busy = true; render();
  const bon = typeof p.bonus === 'function' ? p.bonus(S) : p.bonus || 0; trayApri(p.abil.map(nomeAbil).join(' / ')); let ok, html;
  if (p.modo !== 'gruppo' || solo()) {
    const h = S.eroi.find(x => x.id === id) || inPiedi()[0], m = migliore(h, p.abil) || {s: 'int', b: mod(h, 'int')}, aiuto = !solo() && UI.aiuto ? 2 : 0;
    const r = await tiroD20(h, {lbl: nomeAbil(m.s), bonus: m.b + bon + aiuto, cd: p.cd, tipo: m.s.startsWith('ts:') ? 'ts' : 'prova'}); ok = r.ok; S.ultimo = h.id; S.scarto = r.tot - p.cd;
    html = `<b>${esc(h.nome)}</b> · ${esc(nomeAbil(m.s))}: ${r.tot} contro CD ${p.cd}. ${ok ? 'Riuscita!' : 'Fallita.'}`;
  } else {
    let n = 0; for (const h of inPiedi()) { const m = migliore(h, p.abil) || {s: 'int', b: mod(h, 'int')}; if ((await tiroD20(h, {lbl: `${h.nome} · ${nomeAbil(m.s)}`, bonus: m.b + bon, cd: p.cd, tipo: 'prova'})).ok) n++; }
    ok = n * 2 >= inPiedi().length; html = `Prova di gruppo: ${n} su ${inPiedi().length} riuscite.`;
  }
  await trayChiudi(); UI.busy = false; UI.aiuto = false; S.prova = null;
  await vai(ok ? p.ok : p.ko); S.esito = {ok, html}; salva(); render();
}
