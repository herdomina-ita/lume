'use strict';
/* =========================================================
   INTERFACCIA
   ========================================================= */
const TESCHIO = '<svg viewBox="0 0 64 64" aria-hidden="true"><path fill="#e2b860" d="M32 6C18 6 9 15 9 28c0 7 3 12 8 15v8c0 3 2 5 5 5h3v-6h4v6h6v-6h4v6h3c3 0 5-2 5-5v-8c5-3 8-8 8-15C55 15 46 6 32 6zm-10 34a6 6 0 1 1 0-12 6 6 0 0 1 0 12zm20 0a6 6 0 1 1 0-12 6 6 0 0 1 0 12z"/></svg>';
const imgTag = (src, alt = '') => src ? `<img src="${src}" alt="${esc(alt)}" loading="lazy" onerror="this.remove()">` : '';
const SKIN_N = {osso: 'Osso', oro: 'Oro', ossidiana: 'Ossidiana', cristallo: 'Cristallo', sangue: 'Sangue', smeraldo: 'Smeraldo'}, DIFF = {facile: 'Racconto', normale: 'Avventura', dura: 'Leggenda'};
const sw = (k, t, on = IMP[k]) => `<label class="sw"><input type="checkbox" data-imp="${k}" ${on ? 'checked' : ''}> ${t}</label>`;
const opzioni = () => `<div class="opz">${sw('fisici', 'Uso i miei dadi veri (inserisco io i risultati)')}${sw('veloce', 'Dadi veloci')}${window.TiroBG3 ? sw('grande', 'Tiro grande con il d20 in 3D') + sw('tiroAuto', 'Il d20 si lancia da solo') + `<label class="sw" style="gap:8px">Aspetto dei dadi <select data-skin class="inp" style="width:auto;padding:4px 8px">${Object.entries(SKIN_N).map(([k, n]) => `<option value="${k}" ${(IMP.skin || 'osso') === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label>` : ''}${sw('trayAuto', 'I risultati si chiudono da soli')}</div>`;
const ritratto = h => `<span class="ritr">${esc((h.nome || '?')[0])}${imgTag(IMG.classe(h.classe), h.classe)}</span>`;
const trovaEroe = id => (S && S.eroi.find(h => h.id === id)) || UI.slots.find(h => h && h.id === id) || (UI.crea && UI.crea.anteprima);
const pronta = () => !!Object.keys(NODI).length;
function render() {
  if (S && S.avviso && S.avviso.seq > (UI.avvisoVisto || 0) && UI.schermo === 'gioco' && !UI.modal) { UI.avvisoVisto = S.avviso.seq; UI.modal = Object.assign({}, S.avviso); }
  const v = !pronta() ? vPorta : {home: vHome, gruppo: vGruppo, eroi: vEroi, crea: vCrea, gioco: vGioco}[UI.schermo] || vHome;
  const y = $('.dlg') ? $('.dlg').scrollTop : 0; $('#app').innerHTML = v() + (pronta() ? vModal() : ''); if ($('.dlg')) $('.dlg').scrollTop = y;
}
const REVB = `<span class="revbadge" title="Numero della revisione dell'app">Revisione ${REV}</span>`;
// ---------- la porta: la storia è cifrata ----------
function vPorta() {
  return `<div class="wrap"><section class="home card"><div class="cov" style="background-image:url('${IMG.cover}')"></div>${REVB}<div class="hb"><p class="rev">Il tavolo senza Master</p><h1>Il Primo Verso</h1>
${UI.apro ? '<p>Apro la storia…</p>' : `<p>La storia è chiusa a chiave, così nessuno se la rovina per sbaglio. Serve la parola d'ordine del Giornale: solo la prima volta, su questo dispositivo.</p>
<form id="porta" class="row"><input class="inp" id="parola" type="password" autocomplete="current-password" placeholder="Parola d'ordine" style="flex:1 1 180px"><button class="btn pri">Entra</button></form>${UI.errore ? `<p style="color:#f2b4a4" role="alert">${esc(UI.errore)}</p>` : ''}`}</div></section></div>`;
}
// ---------- home ----------
function vHome() {
  const sv = LS.get(K.sal);
  return `<div class="wrap"><section class="home card"><div class="cov" style="background-image:url('${IMG.cover}')"></div>${REVB}<div class="hb">
<p class="rev">Il tavolo senza Master · D&amp;D 3.5</p><h1>Il Primo Verso</h1>
<p>Una nebbia cancella le persone, e nessuno se ne ricorda. Nessuno, tranne chi è nato senza eco. La prima parte della saga, da giocare da soli: l'app racconta, muove i mostri e tiene i conti. Tu scegli e tiri i dadi.</p>
<div class="facts"><span>5 capitoli</span><span>Livelli 1–6</span><span>${Object.keys(CLASSI).length} classi</span><span>Da soli, o fino a 4 eroi</span><span>Funziona offline</span></div>
${sv && sv.nodo ? vSalvata(sv) : '<div class="row"><button class="btn pri" data-act="nuova">Nuova avventura</button><button class="btn ghost" data-act="aiuto">Come si gioca</button></div>'}
${opzioni()}${vInstalla()}</div></section></div>`;
}
function vSalvata(sv) {
  const n = NODI[sv.nodo], fin = n && n.fine;
  return `<div class="card" style="padding:14px;background:rgba(18,14,11,.78)"><p class="rev" style="margin:0 0 6px">${fin ? 'Avventura conclusa' : 'Partita salvata'}</p>
<div style="font-family:Georgia,serif;font-size:19px;color:var(--ink)">${esc(n ? n.titolo : '')}${sv.comb ? ' · in combattimento' : ''}</div>
<div class="muted" style="font-size:15px;margin-top:2px">${(sv.eroi || []).map(h => esc(h.nome)).join(', ')} · livello ${Math.max(...sv.eroi.map(h => h.liv))} · ${DIFF[sv.diff]}</div>
<div class="row" style="margin-top:12px"><button class="btn pri" data-act="continua">${fin ? 'Rivedi il finale' : 'Continua l\'avventura'}</button><button class="btn" data-act="ricomincia">Ricomincia da zero</button><button class="btn ghost" data-act="aiuto">Come si gioca</button></div></div>`;
}
let PROMPT_INST = null;
const installata = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
function vInstalla() {
  if (installata()) return '';
  if (PROMPT_INST) return '<div class="row"><button class="btn" data-act="installa">Installa l\'app sul dispositivo</button></div>';
  if (/iphone|ipad|ipod/i.test(navigator.userAgent)) return '<p class="muted" style="font-size:14px;margin:0">Per installarla su iPhone o iPad: tocca Condividi, poi «Aggiungi alla schermata Home».</p>';
  return '';
}
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); PROMPT_INST = e; if (UI.schermo === 'home') render(); });
window.addEventListener('appinstalled', () => { PROMPT_INST = null; toast('App installata!'); if (UI.schermo === 'home') render(); });
window.addEventListener('pagehide', () => salva());
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') salva(); });
// ---------- nuova partita ----------
function vGruppo() {
  return `<div class="wrap"><div class="top"><div><p class="rev">Nuova avventura</p><h1>Chi parte?</h1></div><button class="btn ghost sm" data-act="home">← Indietro</button></div>
<h2 class="sez">Quanti eroi</h2><div class="nums">${[1, 2, 3, 4].map(n => `<button class="pick ${UI.nGiocatori === n ? 'on' : ''}" data-act="ng" data-n="${n}"><b>${n}</b><span>${n === 1 ? 'da solo' : 'eroi'}</span></button>`).join('')}</div>
<p class="muted">L'avventura è pensata per <b>un eroe solo</b>: ha più punti ferita e più Fato, e i nemici sono di meno. Se vuoi, puoi guidare un gruppo intero.</p>
<h2 class="sez">Difficoltà</h2><div class="nums" style="grid-template-columns:repeat(auto-fit,minmax(180px,1fr))">${[['facile', 'nemici più deboli, nessuno muore'], ['normale', 'le regole della 3.5'], ['dura', 'nemici più resistenti e precisi']].map(([k, d]) => `<button class="pick ${UI.diff === k ? 'on' : ''}" data-act="diff" data-d="${k}"><b style="font-size:22px">${DIFF[k]}</b><span class="muted">${d}</span></button>`).join('')}</div>
<div class="row" style="margin-top:22px"><button class="btn pri" data-act="aeroi">Avanti: ${UI.nGiocatori === 1 ? 'il tuo eroe' : 'gli eroi'} →</button></div></div>`;
}
function vEroi() {
  const ok = UI.slots.every(Boolean), uno = UI.nGiocatori === 1;
  return `<div class="wrap"><div class="top"><div><p class="rev">${uno ? 'Da solo' : UI.nGiocatori + ' eroi'}</p><h1>${uno ? 'Scegli il tuo eroe' : 'Scegli gli eroi'}</h1></div><button class="btn ghost sm" data-act="gruppo">← Indietro</button></div>
<div class="slots">${UI.slots.map((h, i) => `<div class="card slot">${uno ? '' : `<p class="rev" style="margin:0">Eroe ${i + 1}</p>`}${h ? `<div class="who">${ritratto(h)}<div><b style="font-family:Georgia,serif;font-size:19px">${esc(h.nome)}</b><div class="muted">${nRz(h)} · ${nCl(h)}</div><div class="muted" style="font-size:14px">PF ${h.pfMax} · CA ${ca(h)}</div></div></div>
<div class="row"><button class="btn sm ghost" data-act="scheda" data-id="${h.id}">Scheda</button><button class="btn sm ghost" data-act="svuota" data-i="${i}">Cambia eroe</button></div>` : `<p class="muted" style="margin:0">Nessun eroe ancora.</p><div class="row"><button class="btn sm pri" data-act="pronti" data-i="${i}">Eroi pronti</button><button class="btn sm" data-act="crea" data-i="${i}">Crea il tuo</button></div>`}</div>`).join('')}</div>
<div class="row" style="margin-top:24px"><button class="btn pri" data-act="parti" ${ok ? '' : 'disabled'}>Inizia l'avventura</button></div></div>`;
}
const nuovaCrea = slot => ({slot, nome: '', genere: 'm', razza: 'Umano', classe: 'Guerriero', valori: [15, 14, 13, 12, 10, 8], base: assegna('Guerriero'), comp: [], tal: [], sel: null});
const maxSk = c => Math.min(CLASSI[c.classe].sk.length, nAbil(c.classe, c.razza, c.base.int));
function anteprima() {
  const c = UI.crea, h = creaEroe({nome: c.nome.trim() || 'Senza nome', genere: c.genere, razza: c.razza, classe: c.classe, base: c.base, comp: c.comp, giocatore: c.slot + 1}); h.tal = [...c.tal]; h.solo = UI.nGiocatori === 1; aggiornaMax(h); h.pf = h.pfMax; c.anteprima = h; return h;
}
function vCrea() {
  const c = UI.crea, cl = CLASSI[c.classe], h = anteprima(), n = maxSk(c), nt = nTal(c.classe, c.razza), F = c.genere === 'f';
  const card = k => `<button class="cl ${c.classe === k ? 'on' : ''}" data-act="classe" data-k="${k}"><div class="im">${imgTag(IMG.classe(k), k)}</div><span>${F ? CLASSI[k].f : k}</span></button>`;
  const manca = [c.nome.trim() ? '' : 'il nome', c.comp.length < n ? `${n - c.comp.length} abilità` : '', c.tal.length < nt ? `${nt - c.tal.length} talent${nt - c.tal.length > 1 ? 'i' : 'o'}` : ''].filter(Boolean);
  const pos = talentiPossibili(Object.assign({}, h, {tal: []}));
  return `<div class="wrap"><div class="top"><h1>Crea il tuo eroe</h1><button class="btn ghost sm" data-act="aeroi">← Annulla</button></div><div class="crea"><div>
<section class="card blk"><h3>Nome</h3><input class="inp" id="nome" maxlength="32" placeholder="Come si chiama il tuo eroe?" value="${esc(c.nome)}"></section>
<section class="card blk"><h3>Genere</h3><div class="row">${[['m', 'Maschile'], ['f', 'Femminile']].map(([k, t]) => `<button class="chip ${c.genere === k ? 'on' : ''}" data-act="genere" data-k="${k}">${t}</button>`).join('')}</div></section>
<section class="card blk"><h3>Razza</h3><div class="row">${Object.keys(RAZZE).map(k => `<button class="chip ${c.razza === k ? 'on' : ''}" data-act="razza" data-k="${k}">${F ? RAZZE[k].f : k} <small>${esc(RAZZE[k].d)}</small></button>`).join('')}</div><ul class="feat">${RAZZE[c.razza].tr.map(t => `<li>${esc(t)}</li>`).join('')}</ul></section>
<section class="card blk"><h3>Classe base</h3><div class="classi">${Object.keys(CLASSI).filter(k => !CLASSI[k].nuova).map(card).join('')}</div><h3 style="margin-top:18px">Altre classi</h3><div class="classi">${Object.keys(CLASSI).filter(k => CLASSI[k].nuova).map(card).join('')}</div>
<p class="muted" style="margin:10px 0 0">${esc(cl.d)} Dado vita d${cl.dv}, attacco ${['', 'debole', 'medio', 'pieno'][cl.bab]}.</p></section>
<section class="card blk"><h3>Caratteristiche</h3><p class="muted" style="margin:0 0 10px">Tocca due caratteristiche per scambiarne i valori. Il modificatore di razza è già sommato.</p>
<div class="carat">${AB.map(a => { const b = RAZZE[c.razza].bon[a] || 0; return `<button class="ca ${c.sel === a ? 'sel' : ''}" data-act="ca" data-a="${a}"><small>${ABS[a]}</small><b>${h.car[a]}</b><em>${sg(modV(h.car[a]))}</em><small>${c.base[a]}${b ? ' ' + sg(b) : ''}</small></button>`; }).join('')}</div>
<div class="row" style="margin-top:12px"><button class="btn sm ghost" data-act="serie">Serie standard</button><button class="btn sm ghost" data-act="tira4d6">Tira 4d6 per ognuna</button><button class="btn sm ghost" data-act="consiglia">Disposizione consigliata</button></div></section>
<section class="card blk"><h3>Abilità (${c.comp.length}/${n})</h3><p class="muted" style="margin:0 0 10px">Quelle scelte hanno sempre i gradi massimi. <button class="btn sm ghost" data-act="skAuto">Scegli per me</button></p>
<div class="row">${cl.sk.map(s => { const on = c.comp.includes(s); return `<button class="chip ${on ? 'on' : ''}" data-act="sk" data-k="${esc(s)}" ${!on && c.comp.length >= n ? 'disabled' : ''}>${esc(s)} <small>(${ABS[SK[s].a]})</small></button>`; }).join('')}</div></section>
<section class="card blk"><h3>Talenti (${c.tal.length}/${nt})</h3><p class="muted" style="margin:0 0 10px"><button class="btn sm ghost" data-act="talAuto">Scegli per me</button></p>
<div class="azz">${pos.concat(c.tal.filter(t => !pos.includes(t))).map(t => { const on = c.tal.includes(t); return `<button class="az ${on ? 'l' : ''}" data-act="tal" data-k="${esc(t)}" ${!on && c.tal.length >= nt ? 'disabled' : ''} ${on ? 'style="border-color:var(--brace);background:rgba(240,138,75,.14)"' : ''}><b>${esc(t)}</b><span>${esc(TALENTI[t].d)}</span></button>`; }).join('')}</div></section>
</div><aside class="card riep">${ritratto(h)}<h3 style="font-size:22px;margin-bottom:6px">${esc(h.nome)}</h3><p class="muted" style="margin:0 0 10px">${nRz(h)} · ${nCl(h)} · 1° livello</p>${vRiassunto(h)}
<div class="row" style="margin-top:14px"><button class="btn pri" data-act="confermaCrea" ${manca.length ? 'disabled' : ''}>Conferma l'eroe</button></div><p class="muted" style="font-size:14px;margin:6px 0 0" id="manca">${manca.length ? 'Manca: ' + manca.join(', ') + '.' : ''}</p></aside></div></div>`;
}
function vRiassunto(h) {
  const inc = incantesimi(h), att = armi(h).map(w => `${w.n} ${sg(attacco(h, w))} (${w.d}${dannoFisso(h, w) ? sg(dannoFisso(h, w)) : ''}, ${w.cr[0] < 20 ? w.cr[0] + '–20' : '20'}/×${w.cr[1]})`), E = h.eq;
  const ogg = Object.keys(E).filter(k => LOOT[k] && E[k]).map(k => LOOT[k] + (E[k] > 1 ? ' +' + E[k] : '')).concat(E.rame ? ['arma di rame cantore'] : [], E.rotta ? ['armatura distrutta'] : [], E.armaRotta ? ['arma arrugginita'] : [], E.scudoRotto ? ['scudo distrutto'] : []);
  return `<dl class="kv"><dt>PF</dt><dd><b>${h.pfMax}</b></dd><dt>CA</dt><dd><b>${ca(h)}</b> · contatto ${ca(h, {contatto: 1})} · sprovvista ${ca(h, {spr: 1})}<br><span class="muted">${esc(armatura(h).n)}${CLASSI[h.classe].scudo ? ' e scudo' : ''}</span></dd><dt>Iniziativa</dt><dd>${sg(iniziativa(h))}</dd><dt>Attacco base</dt><dd>${sg(bab(h))}</dd><dt>Armi</dt><dd>${att.map(esc).join('<br>')}</dd>
<dt>TS</dt><dd>Tempra ${sg(ts(h, 'temp'))}, Riflessi ${sg(ts(h, 'rifl'))}, Volontà ${sg(ts(h, 'vol'))}</dd>${inc.length ? `<dt>Magia</dt><dd>${esc(inc.map(s => s.n).join(', '))}</dd>` : ''}
<dt>Talenti</dt><dd>${esc(h.tal.join(', ') || '—')}</dd><dt>Abilità</dt><dd>${esc(h.comp.map(s => s + ' ' + sg(abil(h, s))).join(', ') || '—')}</dd>${ogg.length ? `<dt>Oggetti</dt><dd>${esc(ogg.join(', '))}</dd>` : ''}</dl>
<ul class="feat">${[1, 2, 3, 4, 5, 6].filter(l => l <= h.liv).flatMap(l => PRIV[h.classe][l] || []).map(t => `<li>${esc(t)}</li>`).join('')}</ul>`;
}
// ---------- gioco ----------
function vGioco() {
  if (!S) { UI.schermo = 'home'; return vHome(); }
  const n = NODI[S.nodo], P = PARTI[(S.parte || 1) - 1];
  return `<div class="wrap"><div class="top"><div><p class="rev">Il Primo Verso · Parte ${P.n} di 5 · Revisione ${REV}</p><h1>${esc(P.t)}</h1></div><div class="row"><button class="btn sm ghost" data-act="diario">Diario</button><button class="btn sm ghost" data-act="menu">Menu</button></div></div>
<div class="gioco"><main>${S.comb ? vCampo() : vScena(n)}</main><aside>${vParty()}</aside></div></div>`;
}
const mappaB = k => k && MAPPE[k] ? `<button class="btn sm ghost" data-act="mappa" data-k="${k}">🗺 Mappa</button>` : '';
function tagScelta(c) {
  if (c.prova) { const p = c.prova, b = (typeof p.bonus === 'function' ? p.bonus(S) : p.bonus) || 0, m = solo() ? migliore(S.eroi[0], p.abil) || {s: 'int', b: mod(S.eroi[0], 'int')} : null; return `<span class="tag">${m ? `${esc(nomeAbil(m.s))} ${sg(m.b + b)}` : esc(p.abil.map(nomeAbil).slice(0, 2).join(' / ')) + (p.modo === 'gruppo' ? ' · di gruppo' : '')} · CD ${p.cd}</span>`; }
  if (c.combat) return `<span class="tag k">scontro${c.sorpresa === 'eroi' ? ' · a sorpresa' : c.sorpresa === 'nemici' ? fmt(' · {siete sorpresi|sei sorpreso|sei sorpresa}') : ''}</span>`;
  return c.nota ? `<span class="tag">${esc(c.nota)}</span>` : '';
}
function vOrologio(n) {
  const c = sceltePossibili(n).find(c => c.costo); if (!c) return ''; const k = c.costo[0], O = OROLOGI[k], r = resta(k);
  return `<div class="orol" role="status"><b>⏳ ${esc(O.n)}</b><span class="pal">${Array.from({length: O.max}, (_, i) => `<i class="${i < r ? 'on' : ''}"></i>`).join('')}</span><span class="muted">${r ? `${r === 1 ? 'resta' : 'restano'} ${r} ${r === 1 ? O.u[0] : O.u[1]}` : esc(O.fine)}</span></div>`;
}
function vScena(n) {
  const src = n.img === 'cover' ? IMG.cover : n.img ? IMG.mostro(n.img) : null, mp = n.mappa && MAPPE[n.mappa];
  const corpo = S.prova ? vProva() : n.fine ? vFine() : `${vOrologio(n)}<div class="scelte">${sceltePossibili(n).map((c, i) => `<button class="scelta ${c.combat ? 'fight' : ''}" data-act="scegli" data-i="${i}" ${!puo(c) || UI.busy ? 'disabled' : ''}><span>${esc(fmt(c.t))}</span><span class="tgs">${senzaTempo(c) ? '<span class="tag k">non c\'è più tempo</span>' : (c.costo ? `<span class="tag">⏳ ${c.costo[1]}</span>` : '') + tagScelta(c)}</span></button>`).join('')}</div>`;
  return `<article class="card scena">${src ? `<div class="ban" style="background-image:url('${src}')"></div>` : mp ? `<div class="ban" style="background-image:url('${mp}');background-position:center"></div>` : '<div class="ban vuoto"></div>'}
<div class="sc"><div class="row" style="justify-content:space-between;align-items:flex-start;flex-wrap:nowrap"><h2>${esc(n.titolo)}</h2>${mappaB(n.mappa)}</div>${S.esito ? `<div class="esito ${S.esito.ok ? 'ok' : 'ko'}">${S.esito.html}</div>` : ''}<div class="testo">${testoNodo(n)}</div>${corpo}</div></article>`;
}
function vProva() {
  const p = sceltePossibili(NODI[S.nodo])[S.prova.i].prova, a = esc(p.abil.map(nomeAbil).join(' / '));
  if (solo()) return '<div class="esito">Tiro…</div>';
  if (p.modo !== 'gruppo') return `<div class="esito"><b>Chi ci prova?</b> ${a}, CD ${p.cd}.</div><div class="chi">${inPiedi().map(h => { const m = migliore(h, p.abil) || {s: 'int', b: mod(h, 'int')}; return `<button class="scelta" data-act="prova" data-id="${h.id}" ${UI.busy ? 'disabled' : ''}><span>${esc(h.nome)} <span class="muted">· ${esc(nomeAbil(m.s))}</span></span><span class="tag">${sg(m.b)}</span></button>`; }).join('')}</div>
<label class="sw" style="margin-top:12px"><input type="checkbox" id="aiuto" ${UI.aiuto ? 'checked' : ''}> Un compagno lo aiuta (+2)</label><div class="row" style="margin-top:12px"><button class="btn sm ghost" data-act="annullaProva">Indietro</button></div>`;
  return `<div class="esito"><b>Prova di gruppo</b>: ${a}, CD ${p.cd}. Basta che riesca metà.</div><div class="row" style="margin-top:12px"><button class="btn pri" data-act="prova" ${UI.busy ? 'disabled' : ''}>Tirate!</button><button class="btn sm ghost" data-act="annullaProva">Indietro</button></div>`;
}
function vFine() {
  const s = S.stat, N = S.nomi || [];
  return `<div class="fine"><p class="rev">La {}storia</p>`.replace('{}', solo() ? 'tua ' : 'vostra ') + `<div class="borsa" style="justify-content:center;margin:10px 0 18px"><span class="tag">${s.scontri} scontri</span><span class="tag">${s.critici} colpi critici</span><span class="tag">${s.cadute} volte a terra</span><span class="tag">${S.flag.salvi} salvati da Erbamorta</span><span class="tag">${S.borsa.oro} mo</span></div>
<div class="card" style="padding:16px;max-width:620px;margin:0 auto 18px"><p class="rev">I nomi che ${solo() ? 'ricordi' : 'ricordate'} solo ${solo() ? 'tu' : 'voi'} (${N.length})</p><p style="margin:0;font-family:Georgia,serif;font-size:18px">${N.map(esc).join(' · ')}</p></div>
<p class="muted">L'${solo() ? 'eroe resta salvato' : 'avventura resta salvata'} su questo dispositivo, al 6° livello, per la prossima parte.</p>
<div class="row" style="justify-content:center"><button class="btn" data-act="ricomincia">Ricomincia da zero</button><button class="btn ghost" data-act="home">Torna al menu</button></div></div>`;
}
function vParty() {
  const b = S.borsa, t = (n, x) => n ? `<span class="tag">${n} ${x}</span>` : '';
  return `<div class="card">${solo() ? '' : '<p class="rev">La compagnia</p>'}<div class="party">${S.eroi.map(vEroeCard).join('')}</div>
<div class="borsa" style="margin-top:12px"><span class="tag">${b.oro} mo</span>${t(b.pozioni, 'cura leggera')}${t(b.moderate, 'cura moderata')}${t(b.acqua, 'acqua santa')}${t(b.olio, 'olio magico')}<span class="tag" style="color:var(--ottone)" title="Un punto Fato permette di ritirare un tiro fallito">✦ ${S.fato} Fato</span></div>
${!S.comb ? `<p class="muted nota-m" style="font-size:13px;margin:10px 0 0">Tocca il ritratto per la scheda, le pozioni e le cure.</p>` : ''}</div>`;
}
const CONDN = {ira: 'ira', bened: 'benedetto', armMag: 'armatura magica', scudo: 'scudo', fede: 'scudo della fede', favore: 'favore divino', protMale: 'protetto', ispirato: 'ispirato', velocita: 'veloce', toro: 'forza del toro', immagini: 'immagini', armaSp: 'arma spirituale', preghiera: 'preghiera', eroismo: 'eroico', orso: 'orso', olio: 'arma magica', invis: 'invisibile', riparo: 'al riparo', difesa: 'in difesa', punire: 'punire', pugno: 'pugno stordente', schermaglia: 'schermaglia', posizione: 'in posizione', prono: 'prono', paralizzato: 'paralizzato', affascinato: 'affascinato', acqua: 'nell\'acqua', randello: 'arma incantata', segnali: 'segnali'};
const MALE = ['prono', 'paralizzato', 'affascinato', 'acqua'];
function vEroeCard(h) {
  const c = S.comb, o = c && attore(), cur = c && !c.fine && o && o.k === 'e' && o.id === h.id; let mira = false;
  if (UI.pending && o && o.k === 'e') { const a = azioniEroe(attoreDi(o))[UI.pending.i]; mira = a && a.bers === 'a' && bersagliValidi(h, a).includes(h); }
  const tags = [...(h.morto ? ['<span class="tag k">morto</span>'] : h.pf <= 0 ? ['<span class="tag k">a terra</span>'] : Object.keys(h.cond).filter(k => CONDN[k] && h.cond[k]).map(k => `<span class="tag ${MALE.includes(k) ? 'k' : 'g'}">${CONDN[k]}</span>`)), ...AB.filter(a => h.danno[a]).map(a => `<span class="tag k">${ABS[a]} −${h.danno[a]}</span>`)];
  const slot = slotMax(h).map((m, i) => i && m ? `${i}°: ${h.slot[i]}/${m}` : '').filter(Boolean).join(' · ');
  return `<button class="eroe ${cur ? 'cur' : ''} ${h.morto ? 'morto' : h.pf <= 0 ? 'giu' : ''} ${mira ? 'mira' : ''}" data-act="${mira ? 'mira' : 'scheda'}" data-id="${h.id}">${ritratto(h)}<span class="inf"><span class="nm">${esc(h.nome)}</span><span class="sub" style="display:block">${nCl(h)} ${h.liv} · CA ${ca(h)}</span>
<span class="bar"><i style="width:${Math.max(0, h.pf) / h.pfMax * 100}%"></i></span><span class="pfn"><span>PF ${h.pf}/${h.pfMax}</span>${slot ? `<span>${slot}</span>` : ''}</span>${tags.length ? `<span style="display:flex;gap:4px;flex-wrap:wrap;margin-top:4px">${tags.join('')}</span>` : ''}</span></button>`;
}
const CONDE = {stordito: 'stordito', prono: 'prono', scacciato: 'fuori gioco', fintato: 'indifeso', intralciato: 'intralciato', maledetto: '−2 a tutto', addormentato: 'dorme', bloccato: 'bloccato', frastornato: 'frastornato', distratto: 'distratto', sfidatoDa: 'sfidato'};
function vCampo() {
  const c = S.comb, o = attore(), I = INCONTRI[c.key]; if (!o) return `<article class="card campo"><div class="turno"><h3>Si tira l'iniziativa…</h3></div></article>`;
  const a = attoreDi(o), az = o.k === 'e' && a && a.pf > 0 && !UI.busy && !c.fine ? azioniEroe(a) : null, pend = UI.pending && az ? az[UI.pending.i] : null, val = pend ? bersagliValidi(a, pend) : [];
  let p;
  if (c.fine) p = `<div class="turno" style="text-align:center"><h3>${c.fine === 'vinto' ? (c.pace ? 'È finita' : 'Vittoria!') : 'Buio…'}</h3><p class="muted" style="margin:4px 0 12px">${c.fine === 'vinto' ? c.log[c.log.length - 1] === '<b>Vittoria!</b>' && c.pace ? c.log[c.log.length - 2] : 'Si può proseguire.' : fmt('Nessuno di {voi|te} è più in piedi.').replace('Nessuno di te è più in piedi.', 'Le forze ti lasciano.')}</p><button class="btn pri" data-act="chiudiComb">Continua</button></div>`;
  else if (az) {
    const T = c.turno, grp = (f, t) => { const l = az.map((x, i) => [x, i]).filter(([x]) => f(x)); return l.length ? `<div class="grp"><small>${t}</small><div class="azz">${l.map(([x, i]) => `<button class="az ${x.tipo === 'lib' || x.tipo === 'vel' ? 'l' : x.tipo === 'mov' ? 'b' : ''}" data-act="az" data-i="${i}" ${x.dis ? 'disabled' : ''}><b>${esc(x.n)}</b><span>${esc(x.dis || x.sub || '')}</span></button>`).join('')}</div></div>` : ''; };
    p = `<div class="turno"><div class="row" style="justify-content:space-between"><h3>${solo() ? 'Tocca a te' : 'Turno di ' + esc(a.nome)}</h3><div class="row" style="gap:5px"><span class="tag ${T.std ? 'g' : ''}">Standard ${T.std ? '✓' : '—'}</span><span class="tag ${T.mov ? 'g' : ''}">Movimento ${T.mov ? '✓' : '—'}</span></div></div>
${pend ? `<div class="esito" style="margin-top:12px"><b>${esc(pend.n)}</b>: ${pend.bers === 'area' ? `scegli fino a ${pend.area} nemici (${UI.pending.scelti.length}), poi conferma.` : pend.bers === 'n' ? 'tocca il nemico.' : 'tocca l\'eroe da curare.'}</div><div class="row">${pend.bers === 'area' ? `<button class="btn pri sm" data-act="confermaArea" ${UI.pending.scelti.length ? '' : 'disabled'}>Conferma</button>` : ''}<button class="btn ghost sm" data-act="annulla">Annulla</button></div>`
      : `${grp(x => x.tipo === 'lib' || x.tipo === 'vel', 'Gratis o veloce')}${T.std ? grp(x => x.tipo === 'std' && !x.magia, 'Azione standard') + grp(x => x.magia, 'Magia (azione standard)') : ''}${T.std && T.mov ? grp(x => x.tipo === 'comp', 'Round completo') : ''}${T.mov ? grp(x => x.tipo === 'mov', 'Movimento') : ''}<div class="row" style="margin-top:14px"><button class="btn pri" data-act="fineTurno">Fine turno →</button></div>`}</div>`;
  } else p = `<div class="turno"><h3>${o.k === 'n' ? 'Turno di ' + esc(a ? a.nome : '…') : 'Un momento…'}</h3></div>`;
  const png = c.png ? `<div class="nem"><div class="im">${c.png.n === 'Ser Cocciuto' ? imgTag(IMG.mostro('mulo')) : '<span style="font:700 34px Georgia,serif;color:var(--ottone)">' + esc(c.png.n[0]) + '</span>'}</div><div class="tx"><b>${esc(c.png.n)}</b><small>${c.png.pf > 0 ? 'da proteggere · PF ' + c.png.pf : 'perduto'}</small></div></div>` : '';
  return `<article class="card campo"><div class="init"><span class="rev" style="margin:0 6px 0 0">Round ${c.round}</span>${c.ordine.map((x, i) => { const t = attoreDi(x), via = !t || t.morto || (x.k === 'n' && (t.pf <= 0 || t.cond.scacciato)); return `<span class="tag ${i === c.idx ? 'cur' : ''} ${via ? 'via' : ''} ${x.k === 'n' ? 'k' : ''}">${esc(t ? t.nome : '?')}</span>`; }).join('')}${mappaB(I.mappa)}</div>
<div class="nemici">${c.nemici.map(e => { const mi = val.includes(e), sel = UI.pending && UI.pending.scelti.includes(e.id); const M = mst(e);
    const tags = [...Object.keys(e.cond).filter(k => CONDE[k] && e.cond[k]).map(k => `<span class="tag g">${CONDE[k]}</span>`), ...(e.alto ? ['<span class="tag k">in alto</span>'] : []), ...(e.riparo ? ['<span class="tag k">al riparo +4</span>'] : []), ...(M.inc ? ['<span class="tag k">incorporeo</span>'] : [])];
    return `<button class="nem ${e.pf <= 0 || e.cond.scacciato ? 'giu' : ''} ${mi ? 'mira' : ''} ${sel ? 'scelto' : ''} ${o.k === 'n' && o.id === e.id && !c.fine ? 'cur' : ''}" ${mi ? `data-act="mira" data-id="${e.id}"` : 'tabindex="-1"'}><div class="im">${e.img ? imgTag(IMG.mostro(e.img), e.nome) : TESCHIO}</div><div class="tx"><b>${esc(e.nome)}</b><small>CA ${caE(e)} · ${e.pf > 0 ? `PF ${e.pf}/${e.pfMax}${e.temp ? ' +' + e.temp : ''}` : 'fuori gioco'}</small><span class="bar"><i style="width:${Math.max(0, e.pf) / e.pfMax * 100}%"></i></span>${tags.length ? `<span style="display:flex;gap:4px;flex-wrap:wrap;margin-top:4px">${tags.join('')}</span>` : ''}</div></button>`; }).join('')}${png}</div>
${p}<div class="clog">${[...c.log].reverse().map(t => `<div>${t}</div>`).join('')}</div></article>`;
}
// ---------- finestre ----------
function vModal() {
  const m = UI.modal; if (!m) return ''; let b = '';
  if (m.tipo === 'pronti') { const us = UI.slots.filter(Boolean).map(h => h.nome); const l = f => `<div class="pgs">${PRONTI.map((p, i) => [p, i]).filter(([p]) => !!CLASSI[p.classe].nuova === f).map(([p, i]) => `<button class="pg" data-act="prendi" data-i="${i}" ${us.includes(p.nome) ? 'disabled' : ''}><div class="im">${imgTag(IMG.classe(p.classe), p.classe)}</div><div class="tx"><b>${esc(p.nome)}</b><span>${nRz(p)} · ${nCl(p)}</span><i>${esc(p.m)}</i></div></button>`).join('')}</div>`; b = `<h2>Eroi pronti</h2><p class="muted">Già fatti: tocca e si parte.</p>${l(false)}<h3 class="sez">Altre classi</h3>${l(true)}`; }
  else if (m.tipo === 'scheda') {
    const h = trovaEroe(m.id); if (!h) { UI.modal = null; return ''; }
    b = `<div class="row" style="gap:14px;align-items:flex-start;flex-wrap:nowrap">${ritratto(h)}<div><h2 style="margin:0">${esc(h.nome)}</h2><p class="muted" style="margin:0">${nRz(h)} · ${nCl(h)}, ${h.liv}° livello</p><p style="margin:4px 0 0">PF <b>${h.pf}/${h.pfMax}</b> · CA <b>${ca(h)}</b></p></div></div>
${S && UI.schermo === 'gioco' && !S.comb && !h.morto ? vCureFuori(h) : ''}${h.talDa ? `<div class="row" style="margin-top:12px"><button class="btn sm pri" data-act="apriTal" data-id="${h.id}">Scegli un talento</button></div>` : ''}
<div class="stat6">${AB.map(a => `<div><small>${ABS[a]}</small><b>${punteggio(h, a)}</b><small>${sg(mod(h, a))}</small></div>`).join('')}</div><div class="cols2"><div>${vRiassunto(h)}</div><div><p class="rev">Risorse</p><div class="borsa">${Object.entries(h.ris).map(([k, v]) => `<span class="tag">${RISN[k] || k}: ${v}</span>`).join('')}${slotMax(h).map((x, i) => x ? `<span class="tag">Incantesimi ${i}°: ${h.slot[i]}/${x}</span>` : '').join('') || (Object.keys(h.ris).length ? '' : '<span class="muted">—</span>')}</div>
<p class="rev" style="margin-top:12px">Tutte le abilità</p><div style="font-size:14px;columns:2">${Object.keys(SK).map(s => `<div style="break-inside:avoid;${usabile(h, s) ? '' : 'opacity:.4'}">${h.comp.includes(s) ? '●' : '○'} ${esc(s)} ${usabile(h, s) ? sg(abil(h, s)) : '—'}</div>`).join('')}</div></div></div>`;
  } else if (m.tipo === 'livello') {
    b = `<h2>Livello ${m.n}!</h2><p class="muted">Punti ferita, capacità, e un punto Fato in più.</p>${m.nuovi.map(x => { const h = trovaEroe(x.id); return `<div class="card" style="padding:12px;margin-top:10px"><div class="row" style="flex-wrap:nowrap">${ritratto(h)}<div><b>${esc(h.nome)}</b> <span class="muted">· ${nCl(h)} ${m.n}</span><div>PF massimi <b>${h.pfMax}</b> (${sg(x.pf)})${x.nota.length ? ' · ' + esc(x.nota.join(', ')) : ''}</div></div></div><ul class="feat">${(PRIV[h.classe][m.n] || []).map(t => `<li>${esc(t)}</li>`).join('')}</ul>${vTal(h)}</div>`; }).join('')}<div class="row" style="margin-top:14px"><button class="btn pri" data-act="chiudi">Avanti</button></div>`;
  } else if (m.tipo === 'talento') { const h = trovaEroe(m.id); b = `<h2>${esc(h.nome)}: nuovo talento</h2>${vTal(h) || '<p class="muted">Tutti scelti.</p>'}<div class="row" style="margin-top:14px"><button class="btn" data-act="chiudi">Chiudi</button></div>`; }
  else if (m.tipo === 'mappa') b = `<h2>Mappa</h2><div style="overflow:auto;border-radius:10px;max-height:70vh"><img src="${MAPPE[m.k]}" alt="Mappa del luogo" style="display:block;width:${m.z || 100}%"></div><div class="row" style="margin-top:12px"><button class="btn sm" data-act="zoom" data-z="100">Intera</button><button class="btn sm" data-act="zoom" data-z="200">×2</button><button class="btn sm" data-act="zoom" data-z="320">×3</button></div>`;
  else if (m.tipo === 'diario') b = `<h2>Diario</h2>${(S.nomi || []).length ? `<p><span class="rev">Nomi da non dimenticare</span>${S.nomi.map(esc).join(' · ')}</p>` : ''}<div class="diario">${[...S.diario].reverse().map(t => `<div>${t}</div>`).join('') || '<p class="muted">Ancora nulla.</p>'}</div>`;
  else if (m.tipo === 'menu') b = `<h2>Menu</h2>${opzioni()}<p class="muted" style="font-size:14px">Revisione ${REV} · Difficoltà: ${DIFF[S.diff]}.</p><div class="row" style="margin-top:14px"><button class="btn pri" data-act="chiudi">Continua</button><button class="btn" data-act="riprova">Ricomincia questa scena</button><button class="btn" data-act="ricomincia">Ricomincia da zero</button></div><div class="row" style="margin-top:10px"><button class="btn ghost" data-act="esci">Salva ed esci</button><button class="btn ghost" data-act="aiuto">Come si gioca</button></div><p class="muted" style="font-size:14px;margin:12px 0 0">La partita si salva da sola a ogni scena e a ogni turno.</p>`;
  else if (m.tipo === 'conferma') b = `<h2>Ricominciare da zero?</h2><p>La partita salvata${m.nomi && m.nomi.length ? ' con ' + m.nomi.map(esc).join(', ') : ''} verrà cancellata.</p><div class="row" style="margin-top:14px"><button class="btn pri" data-act="ricominciaOk">Sì, ricomincia da zero</button><button class="btn ghost" data-act="chiudi">No, torna indietro</button></div>`;
  else if (m.tipo === 'aiuto') b = `<h2>Come si gioca</h2>
<p><b>Il Master è l'app.</b> Leggi la scena e tocca quello che vuoi fare. Quando serve una prova, accanto alla scelta vedi la tua abilità migliore, il bonus e la CD.</p>
<p><b>Il turno, come nella 3.5.</b> Hai un'azione standard e una di movimento, oppure un'azione di round completo. Le azioni veloci e gratuite sono in cima. Il movimento serve a fintare, ripararti, metterti in posizione o proteggere qualcuno.</p>
<p><b>Colpi.</b> Si tira contro la CA, o contro la CA di contatto per raggi e tocchi. I critici vanno confermati. Chi non ha ancora agito è indifeso: è il momento dell'attacco furtivo.</p>
<p><b>Chi non ha corpo.</b> Metà dei colpi passa attraverso, e le armi normali non fanno niente. Usa un'arma magica, un olio, l'acqua santa, la magia o il Tocco dei Senzaeco. Spesso c'è anche un'altra strada: leggi bene le azioni.</p>
<p><b>Il tempo ⏳.</b> In certi posti le cose da fare sono più del tempo che hai. Ogni scelta con la clessidra consuma un momento, e quello che lasci indietro non torna: qualcuno non lo conoscerai, qualcosa non lo troverai. È voluto.</p>
<p><b>Fato ✦.</b> Quando un tiro fallisce puoi spendere un punto per ritirarlo.</p>
<p><b>Semplificazioni.</b> Non ci sono griglia né attacchi di opportunità, le abilità scelte hanno sempre i gradi massimi, gli incantesimi si lanciano dagli slot senza prepararli prima, e una notte di sonno guarisce anche i danni alle caratteristiche. Le classi extra sono versioni snellite.</p>
<p class="muted" style="font-size:14px">Regole basate sull'SRD 3.5 (Open Game License 1.0a). Avventura originale.</p>`;
  const blocca = m.tipo === 'livello';
  return `<div class="veil" data-act="${blocca ? '' : 'chiudiVeil'}"><div class="dlg ${['pronti', 'scheda', 'mappa'].includes(m.tipo) ? 'lg' : ''}" role="dialog" aria-modal="true">${blocca ? '' : '<button class="btn sm ghost x" data-act="chiudi" aria-label="Chiudi">✕</button>'}${b}</div></div>`;
}
const vTal = h => h.talDa ? `<p style="margin:12px 0 6px"><b>Scegli ${h.talDa === 1 ? 'un talento' : h.talDa + ' talenti'}</b></p><div class="azz">${talentiPossibili(h).map(t => `<button class="az" data-act="talLiv" data-id="${h.id}" data-k="${esc(t)}"><b>${esc(t)}</b><span>${esc(TALENTI[t].d)}</span></button>`).join('')}</div>` : '';
function cureFuori(h) {
  const o = [], b = S.borsa;
  if (b.pozioni) o.push({n: 'Pozione di cura ferite leggere', sub: `1d8+1 · ${b.pozioni} rimaste`, run: async t => { b.pozioni--; await curaCon(h, t, '1d8+1', 'Pozione'); }});
  if (b.moderate) o.push({n: 'Pozione di cura ferite moderate', sub: `2d8+3 · ${b.moderate} rimaste`, run: async t => { b.moderate--; await curaCon(h, t, '2d8+3', 'Pozione'); }});
  for (const sp of incantesimi(h).filter(s => s.tipo === 'cura' && s.liv && h.slot[s.liv] > 0)) o.push({n: sp.n, sub: `${sp.dd(h.liv)} · ${h.slot[sp.liv]} di ${sp.liv}°`, run: async t => { h.slot[sp.liv]--; await curaCon(h, t, sp.dd(h.liv), sp.n); }});
  if (h.ris.mani > 0) o.push({n: 'Imposizione delle mani', sub: `riserva ${h.ris.mani} PF`, run: async t => { const v = Math.min(h.ris.mani, t.pfMax - t.pf); h.ris.mani -= v; curaEroe(t, v); toast(`${t.nome} +${v} PF`); $('#tray').hidden = true; }});
  if (!h.cond.armMag && incantesimi(h).some(s => s.k === 'armaturaMagica') && h.slot[1] > 0) o.push({n: 'Armatura magica', sub: '+4 CA fino al prossimo riposo', self: 1, run: async () => { h.slot[1]--; h.cond.armMag = 1; toast('+4 alla CA'); }});
  return o;
}
function vCureFuori(h) {
  const l = cureFuori(h), f = vivi().filter(t => t.pf < t.pfMax); if (!l.length || (!f.length && !l.some(c => c.self))) return '';
  return `<p class="rev" style="margin-top:14px">Cure e preparativi</p>${l.map((c, i) => { const ch = c.self ? [h] : f; return ch.length ? `<div style="margin-bottom:8px"><b style="font-size:15px">${esc(c.n)}</b> <span class="muted" style="font-size:13px">${esc(c.sub)}</span><div class="row" style="margin-top:4px">${ch.map(t => `<button class="btn sm" data-act="curaFuori" data-i="${i}" data-id="${t.id}">${c.self ? 'Lancia' : `→ ${esc(t.nome)} (${t.pf}/${t.pfMax})`}</button>`).join('')}</div></div>` : ''; }).join('')}`;
}
// ---------- eventi ----------
const nuovoStato = (eroi, diff) => ({v: 1, eroi, diff, parte: 1, nodo: 'inizio', visti: {}, flag: {}, nomi: [], borsa: {oro: 60, pozioni: 2, moderate: 0, acqua: 0, olio: 0}, fato: ({1: 5, 2: 3, 3: 2, 4: 2})[eroi.length] + (diff === 'facile' ? 2 : 0), diario: [], stat: {scontri: 0, nemici: 0, critici: 0, cadute: 0, morti: 0}, comb: null, esito: null});
async function onAct(act, d) {
  const c = UI.crea;
  switch (act) {
    case 'chiudi': UI.modal = null; render(); break;
    case 'home': UI.modal = null; UI.schermo = 'home'; render(); break;
    case 'installa': if (PROMPT_INST) { PROMPT_INST.prompt(); try { await PROMPT_INST.userChoice; } catch (e) {} PROMPT_INST = null; render(); } break;
    case 'ricomincia': { const sv = S || LS.get(K.sal); UI.modal = {tipo: 'conferma', nomi: sv && sv.eroi ? sv.eroi.map(h => h.nome) : []}; render(); break; }
    case 'ricominciaOk': LS.del(K.sal); LS.del(K.cp); S = null; UI.slots = []; UI.crea = null; UI.pending = null; UI.busy = false; UI.modal = null; $('#tray').hidden = true; UI.schermo = 'gruppo'; render(); window.scrollTo(0, 0); break;
    case 'esci': salva(); if (UI.busy) { toast('Finisci prima il tiro'); return; } UI.modal = null; UI.pending = null; UI.schermo = 'home'; render(); break;
    case 'aiuto': case 'diario': case 'menu': UI.modal = {tipo: act}; render(); break;
    case 'mappa': UI.modal = {tipo: 'mappa', k: d.k}; render(); break;
    case 'zoom': UI.modal.z = +d.z; render(); break;
    case 'nuova': case 'gruppo': UI.modal = null; UI.schermo = 'gruppo'; render(); window.scrollTo(0, 0); break;
    case 'continua': { const s = LS.get(K.sal); if (!s) return; S = s; UI.avvisoVisto = S.avviso ? S.avviso.seq : 0; UI.schermo = 'gioco'; UI.pending = null; UI.busy = false; if (S.prova) { const x = sceltePossibili(NODI[S.nodo])[S.prova.i]; if (x) spendi(x, -1); } S.prova = null; render(); window.scrollTo(0, 0);
      if (S.comb && !S.comb.fine) { if (!S.comb.ordine.length) { const k = LS.get(K.cp); if (k) { S = k; render(); } } else if (attore().k === 'n' || !attoreDi(attore()) || attoreDi(attore()).pf <= 0) await inizioTurno(); } break; }
    case 'ng': UI.nGiocatori = +d.n; UI.slots = []; render(); break;
    case 'diff': UI.diff = d.d; render(); break;
    case 'aeroi': UI.slots = Array.from({length: UI.nGiocatori}, (_, i) => UI.slots[i] || null); UI.crea = null; UI.schermo = 'eroi'; render(); window.scrollTo(0, 0); break;
    case 'pronti': UI.modal = {tipo: 'pronti', slot: +d.i}; render(); break;
    case 'prendi': { const h = eroePronto(PRONTI[+d.i], UI.modal.slot + 1); if (UI.nGiocatori === 1) { h.solo = true; aggiornaMax(h); h.pf = h.pfMax; } UI.slots[UI.modal.slot] = h; UI.modal = null; render(); break; }
    case 'svuota': UI.slots[+d.i] = null; render(); break;
    case 'crea': UI.crea = nuovaCrea(+d.i); UI.schermo = 'crea'; render(); window.scrollTo(0, 0); break;
    case 'genere': c.genere = d.k; render(); break;
    case 'razza': c.razza = d.k; c.tal = []; c.comp = c.comp.slice(0, maxSk(c)); render(); break;
    case 'classe': c.classe = d.k; c.base = assegna(d.k, c.valori); c.comp = c.comp.filter(s => CLASSI[d.k].sk.includes(s)).slice(0, maxSk(c)); c.tal = []; c.sel = null; render(); break;
    case 'ca': if (!c.sel) c.sel = d.a; else { if (c.sel !== d.a) { const t = c.base[c.sel]; c.base[c.sel] = c.base[d.a]; c.base[d.a] = t; c.tal = []; c.comp = c.comp.slice(0, maxSk(c)); } c.sel = null; } render(); break;
    case 'serie': c.valori = [15, 14, 13, 12, 10, 8]; c.base = assegna(c.classe); c.comp = c.comp.slice(0, maxSk(c)); render(); break;
    case 'consiglia': c.base = assegna(c.classe, c.valori); c.comp = c.comp.slice(0, maxSk(c)); render(); break;
    case 'tira4d6': { trayApri('4d6 per ogni caratteristica (si scarta il più basso)'); const v = []; for (let i = 0; i < 6; i++) { const r = [rnd(6), rnd(6), rnd(6), rnd(6)].sort((a, b) => b - a), t = r[0] + r[1] + r[2]; v.push(t); trayRiga(`[${r.join(', ')}] → <b>${t}</b>`); } c.valori = v; c.base = assegna(c.classe, v); c.tal = []; c.comp = c.comp.slice(0, maxSk(c)); render(); await trayChiudi(); break; }
    case 'sk': c.comp = c.comp.includes(d.k) ? c.comp.filter(s => s !== d.k) : [...c.comp, d.k]; render(); break;
    case 'skAuto': c.comp = compConsigliate(c.classe, c.razza, c.base.int, maxSk(c)); render(); break;
    case 'tal': c.tal = c.tal.includes(d.k) ? c.tal.filter(s => s !== d.k) : [...c.tal, d.k]; render(); break;
    case 'talAuto': { const h = anteprima(); h.tal = []; c.tal = talConsigliati(h, nTal(c.classe, c.razza)); render(); break; }
    case 'confermaCrea': { const h = anteprima(); h.nome = c.nome.trim().replace(/[<>&"]/g, ''); UI.slots[c.slot] = h; UI.crea = null; UI.schermo = 'eroi'; render(); window.scrollTo(0, 0); break; }
    case 'parti': if (!UI.slots.every(Boolean)) return; S = nuovoStato(UI.slots, UI.diff); UI.avvisoVisto = 0; UI.schermo = 'gioco'; UI.modal = null; await vai('inizio'); break;
    case 'scheda': UI.modal = {tipo: 'scheda', id: d.id}; render(); break;
    case 'apriTal': UI.modal = {tipo: 'talento', id: d.id}; render(); break;
    case 'talLiv': prendiTalento(trovaEroe(d.id), d.k); salva(); render(); break;
    case 'riprova': { if (UI.busy) { toast('Finisci prima il tiro'); return; } const cp = LS.get(K.cp); if (!cp) return; const f = S.fato; S = cp; S.fato = Math.max(1, Math.min(S.fato, f)); if (solo()) S.fato = Math.max(2, S.fato); S.esito = null; UI.avvisoVisto = S.avviso ? S.avviso.seq : 0; UI.modal = null; UI.pending = null; salva(); render(); window.scrollTo(0, 0); break; }
    case 'scegli': await scegli(+d.i); break;
    case 'annullaProva': { const x = sceltePossibili(NODI[S.nodo])[S.prova.i]; if (x) spendi(x, -1); } S.prova = null; salva(); render(); break;
    case 'prova': if (!UI.busy) await eseguiProva(d.id); break;
    case 'curaFuori': { if (UI.busy) return; const h = trovaEroe(UI.modal.id), t = trovaEroe(d.id), x = cureFuori(h)[+d.i]; if (!x) return; UI.busy = true; await x.run(t); UI.busy = false; salva(); render(); break; }
    case 'az': { if (UI.busy) return; const h = attoreDi(attore()), a = azioniEroe(h)[+d.i]; if (!a || a.dis) return; if (a.bers === '-') return lanciaAzione(h, +d.i, []);
      const v = bersagliValidi(h, a); if (!v.length) { toast(a.bers === 'a' ? 'Nessuno è ferito' : a.dist ? 'Nessun bersaglio valido' : 'Nessuno a portata di mischia'); return; }
      if (v.length === 1 || (a.bers === 'area' && v.length <= a.area)) return lanciaAzione(h, +d.i, v); UI.pending = {i: +d.i, scelti: a.bers === 'area' ? v.slice(0, a.area).map(e => e.id) : []}; render(); break; }
    case 'mira': { if (UI.busy || !UI.pending) return; const h = attoreDi(attore()), a = azioniEroe(h)[UI.pending.i]; if (a.bers === 'area') { const s = UI.pending.scelti; if (s.includes(d.id)) UI.pending.scelti = s.filter(x => x !== d.id); else if (s.length < a.area) s.push(d.id); render(); return; }
      return lanciaAzione(h, UI.pending.i, [S.comb.nemici.find(e => e.id === d.id) || trovaEroe(d.id)]); }
    case 'confermaArea': return lanciaAzione(attoreDi(attore()), UI.pending.i, UI.pending.scelti.map(id => S.comb.nemici.find(e => e.id === id)));
    case 'annulla': UI.pending = null; render(); break;
    case 'fineTurno': if (!UI.busy) await fineTurno(); break;
    case 'chiudiComb': await chiudiCombattimento(); break;
  }
}
document.addEventListener('click', ev => { const el = ev.target.closest('[data-act]'); if (!el || !el.dataset.act) return; if (el.dataset.act === 'chiudiVeil') { if (ev.target === el) { UI.modal = null; render(); } return; } onAct(el.dataset.act, el.dataset).catch(e => { console.error(e); UI.busy = false; toast('Qualcosa è andato storto: riprova'); render(); }); });
document.addEventListener('input', e => { if (e.target.id === 'nome' && UI.crea) { UI.crea.nome = e.target.value; const c = UI.crea; const m = [c.nome.trim() ? '' : 'il nome', c.comp.length < maxSk(c) ? 'le abilità' : '', c.tal.length < nTal(c.classe, c.razza) ? 'i talenti' : ''].filter(Boolean); $('[data-act=confermaCrea]').disabled = !!m.length; $('#manca').textContent = m.length ? 'Manca: ' + m.join(', ') + '.' : ''; } });
document.addEventListener('change', e => { if (e.target.dataset.skin !== undefined) { IMP.skin = e.target.value; salvaImp(); if (window.TiroBG3) TiroBG3.impostaSkin(IMP.skin); return; } const k = e.target.dataset.imp; if (k) { IMP[k] = e.target.checked; salvaImp(); } if (e.target.id === 'aiuto') UI.aiuto = e.target.checked; });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && UI.modal && UI.modal.tipo !== 'livello') { UI.modal = null; render(); } });
document.addEventListener('submit', async e => { if (e.target.id !== 'porta') return; e.preventDefault(); const p = $('#parola').value.trim(); if (!p) return; UI.apro = 1; UI.errore = ''; render(); try { await apri(await derivaChiave(p), true); } catch (x) { UI.errore = navigator.onLine === false && !PACCO ? 'Serve la rete, la prima volta.' : x.name === 'OperationError' ? 'Non è questa. Controlla maiuscole e punteggiatura.' : 'Non riesco ad aprire la storia: ' + x.message; } UI.apro = 0; render(); });
// ---------- pacchetto cifrato: sale(16) + iv(12) + AES-GCM ----------
let PACCO = null;
async function scarica() { if (!PACCO) { const r = await fetch('storia.bin?v=' + REV); if (!r.ok) throw new Error('storia non trovata'); PACCO = new Uint8Array(await r.arrayBuffer()); } return PACCO; }
async function derivaChiave(p) { const u = await scarica(), k = await crypto.subtle.importKey('raw', new TextEncoder().encode(p), 'PBKDF2', false, ['deriveBits']); return new Uint8Array(await crypto.subtle.deriveBits({name: 'PBKDF2', hash: 'SHA-256', salt: u.subarray(0, 16), iterations: 600000}, k, 256)); }
async function apri(raw, ricorda) {
  const u = await scarica(), k = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['decrypt']), d = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name: 'AES-GCM', iv: u.subarray(16, 28)}, k, u.subarray(28))));
  MAPPE = d.mappe; (0, eval)('(function(){' + d.storia + '})()'); if (ricorda) LS.set(K.ch, btoa(String.fromCharCode(...raw)));
}
(async () => {
  const c = LS.get(K.ch); if (c) { UI.apro = 1; render(); try { await apri(Uint8Array.from(atob(c), x => x.charCodeAt(0))); } catch (e) { console.warn(e); if (e.name === 'OperationError') LS.del(K.ch); else UI.errore = 'Non riesco a leggere la storia: controlla la rete.'; } UI.apro = 0; }
  render();
  import('../tiro.js?v=2').then(m => { window.TiroBG3 = m; m.impostaSkin(IMP.skin || 'osso'); if (UI.schermo === 'home' && pronta()) render(); }).catch(() => {});
})();
if ('serviceWorker' in navigator && isSecureContext) navigator.serviceWorker.register('sw.js').catch(() => {});
