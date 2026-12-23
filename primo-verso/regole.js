'use strict';
/* =========================================================
   REGOLE 3.5 (SRD, in versione adatta al gioco senza Master)
   ========================================================= */
const rnd = n => 1 + Math.floor(Math.random() * n);
const sg = n => (n >= 0 ? '+' : '') + n;
const AB = ['for', 'des', 'cos', 'int', 'sag', 'car'];
const ABN = {for: 'Forza', des: 'Destrezza', cos: 'Costituzione', int: 'Intelligenza', sag: 'Saggezza', car: 'Carisma'};
const ABS = {for: 'FOR', des: 'DES', cos: 'COS', int: 'INT', sag: 'SAG', car: 'CAR'};
const TSN = {temp: 'Tempra', rifl: 'Riflessi', vol: 'Volontà'}, TSA = {temp: 'cos', rifl: 'des', vol: 'sag'};
const modV = v => Math.floor((v - 10) / 2);
// abilità: caratteristica; add = solo con addestramento; arm = penalità di armatura
const SK = {
  'Acrobazia': {a: 'des', add: 1, arm: 1}, 'Addestrare Animali': {a: 'car', add: 1}, 'Artigianato': {a: 'int'}, 'Artista della Fuga': {a: 'des', arm: 1}, 'Ascoltare': {a: 'sag'}, 'Cercare': {a: 'int'}, 'Concentrazione': {a: 'cos'},
  'Conoscenze (arcane)': {a: 'int', add: 1}, 'Conoscenze (natura)': {a: 'int', add: 1}, 'Conoscenze (religioni)': {a: 'int', add: 1}, 'Conoscenze (storia)': {a: 'int', add: 1}, 'Diplomazia': {a: 'car'}, 'Equilibrio': {a: 'des', arm: 1}, 'Guarire': {a: 'sag'},
  'Intimidire': {a: 'car'}, 'Intrattenere': {a: 'car'}, 'Muoversi Silenziosamente': {a: 'des', arm: 1}, 'Nascondersi': {a: 'des', arm: 1}, 'Nuotare': {a: 'for', arm: 2}, 'Osservare': {a: 'sag'}, 'Percepire Intenzioni': {a: 'sag'}, 'Raccogliere Informazioni': {a: 'car'},
  'Raggirare': {a: 'car'}, 'Rapidità di Mano': {a: 'des', add: 1, arm: 1}, 'Saltare': {a: 'for', arm: 1}, 'Sapienza Magica': {a: 'int', add: 1}, 'Scalare': {a: 'for', arm: 1}, 'Scassinare Serrature': {a: 'des', add: 1}, 'Sopravvivenza': {a: 'sag'}
};
const RAZZE = {
  Umano: {f: 'Umana', bon: {}, d: '+1 abilità, +1 talento', tr: ['Un talento in più al 1° livello.', 'Un\'abilità in più.']},
  Elfo: {f: 'Elfa', bon: {des: 2, cos: -2}, sk: {'Ascoltare': 2, 'Cercare': 2, 'Osservare': 2}, d: '+2 DES, −2 COS', tr: ['+2 ad Ascoltare, Cercare e Osservare.', 'Immune al sonno e alla paralisi dei ghoul.', '+2 ai TS contro l\'ammaliamento.']},
  Mezzelfo: {f: 'Mezzelfa', bon: {}, sk: {'Diplomazia': 2, 'Raccogliere Informazioni': 2, 'Ascoltare': 1, 'Cercare': 1, 'Osservare': 1}, d: 'sa parlare a tutti', tr: ['+2 a Diplomazia e Raccogliere Informazioni.', '+1 ad Ascoltare, Cercare e Osservare.', '+2 ai TS contro l\'ammaliamento.']},
  Nano: {f: 'Nana', bon: {cos: 2, car: -2}, d: '+2 COS, −2 CAR', tr: ['+2 ai TS contro veleni, incantesimi ed effetti magici.', 'Stabilità: +4 contro chi vuole sbilanciarlo.']},
  Halfling: {f: 'Halfling', bon: {des: 2, for: -2}, piccolo: 1, ts: 1, sk: {'Ascoltare': 2, 'Muoversi Silenziosamente': 2, 'Saltare': 2, 'Scalare': 2, 'Nascondersi': 4}, d: '+2 DES, −2 FOR, Piccolo', tr: ['Piccolo: +1 a CA e tiri per colpire, +4 a Nascondersi.', '+1 a tutti i tiri salvezza.']},
  Gnomo: {f: 'Gnoma', bon: {cos: 2, for: -2}, piccolo: 1, sk: {'Ascoltare': 2, 'Nascondersi': 4}, d: '+2 COS, −2 FOR, Piccolo', tr: ['Piccolo: +1 a CA e tiri per colpire, +4 a Nascondersi.', '+2 ad Ascoltare.']},
  Mezzorco: {f: 'Mezzorca', bon: {for: 2, int: -2, car: -2}, d: '+2 FOR, −2 INT, −2 CAR', tr: ['La razza più forte in mischia.', 'Scurovisione 18 m.']}
};
// armi: d danno, cr [minimo, moltiplicatore], m2 = a due mani, dist = a distanza, acc = leggera o accurata
const W = (n, d, t, cr, x = {}) => Object.assign({n, d, t, cr}, x);
const ARMI = {
  spadaLunga: W('Spada lunga', '1d8', 'tagliente', [19, 2]), spadone: W('Spadone', '2d6', 'tagliente', [19, 2], {m2: 1}), ascia: W('Ascia bipenne', '1d12', 'tagliente', [20, 3], {m2: 1}), stocco: W('Stocco', '1d6', 'perforante', [18, 2], {acc: 1}),
  spadaCorta: W('Spada corta', '1d6', 'perforante', [19, 2], {acc: 1}), mazza: W('Mazza pesante', '1d8', 'contundente', [20, 2]), morning: W('Morning star', '1d8', 'contundente', [20, 2]), scimitarra: W('Scimitarra', '1d6', 'tagliente', [18, 2]), bastone: W('Bastone ferrato', '1d6', 'contundente', [20, 2], {m2: 1}),
  pugnale: W('Pugnale', '1d4', 'perforante', [19, 2], {acc: 1}), falcione: W('Falcione', '2d4', 'tagliente', [18, 2], {m2: 1}), senzarmi: W('Colpo senz\'armi', '1d6', 'contundente', [20, 2], {acc: 1, monaco: 1}),
  arcoLungo: W('Arco lungo', '1d8', 'perforante', [20, 3], {dist: 1}), arcoCorto: W('Arco corto', '1d6', 'perforante', [20, 3], {dist: 1}), balestra: W('Balestra leggera', '1d8', 'perforante', [19, 2], {dist: 1, bal: 1}), fionda: W('Fionda', '1d4', 'contundente', [20, 2], {dist: 1}),
  giavellotto: W('Giavellotto', '1d6', 'perforante', [20, 2], {dist: 1, lancio: 1}), shuriken: W('Shuriken', '1d2', 'perforante', [20, 2], {dist: 1, lancio: 1, rapida: 1})
};
// armature: ca, des massima, pen = penalità, scudo
const ARMATURE = {
  scaglie: {n: 'Corazza a scaglie', ca: 4, des: 3, pen: -4, met: 1}, maglia: {n: 'Giaco di maglia', ca: 4, des: 4, pen: -2, met: 1}, bande: {n: 'Corazza di bande', ca: 6, des: 1, pen: -6, met: 1}, piastre: {n: 'Corazza di piastre', ca: 5, des: 3, pen: -4, met: 1}, cuoio: {n: 'Cuoio', ca: 2, des: 6, pen: 0}, borchiato: {n: 'Cuoio borchiato', ca: 3, des: 5, pen: -1}, pelle: {n: 'Armatura di pelle', ca: 3, des: 4, pen: -3}, niente: {n: 'Nessuna armatura', ca: 0, des: 99, pen: 0}
};
const CLASSI = {
  Barbaro: {f: 'Barbara', dv: 12, bab: 3, ts: ['temp'], pa: 4, prio: ['for', 'cos', 'des', 'sag', 'int', 'car'], arm: 'maglia', armi: ['ascia', 'giavellotto'], tal: ['Attacco Poderoso', 'Arma Focalizzata', 'Iniziativa Migliorata'], sk: ['Addestrare Animali', 'Ascoltare', 'Intimidire', 'Nuotare', 'Saltare', 'Scalare', 'Sopravvivenza'], d: 'Entra in ira e travolge tutto. Il dado vita più alto del gioco.'},
  Bardo: {f: 'Barda', dv: 6, bab: 2, ts: ['rifl', 'vol'], pa: 6, prio: ['car', 'des', 'cos', 'int', 'sag', 'for'], arm: 'borchiato', armi: ['stocco', 'arcoCorto'], cast: 'car', tal: ['Arma Accurata', 'Iniziativa Migliorata', 'Schivare'], sk: ['Acrobazia', 'Artista della Fuga', 'Ascoltare', 'Concentrazione', 'Conoscenze (arcane)', 'Conoscenze (storia)', 'Conoscenze (religioni)', 'Diplomazia', 'Equilibrio', 'Intrattenere', 'Muoversi Silenziosamente', 'Nascondersi', 'Percepire Intenzioni', 'Raccogliere Informazioni', 'Raggirare', 'Rapidità di Mano', 'Sapienza Magica', 'Scalare'], d: 'Canta, incanta, combatte e parla con tutti.'},
  Chierico: {f: 'Chierica', dv: 8, bab: 2, ts: ['temp', 'vol'], pa: 2, prio: ['sag', 'cos', 'for', 'car', 'des', 'int'], arm: 'scaglie', scudo: 2, armi: ['mazza', 'balestra'], cast: 'sag', tal: ['Arma Focalizzata', 'Robustezza', 'Volontà di Ferro'], sk: ['Artigianato', 'Concentrazione', 'Conoscenze (arcane)', 'Conoscenze (religioni)', 'Conoscenze (storia)', 'Diplomazia', 'Guarire', 'Sapienza Magica'], d: 'Cura, si corazza e scaccia i non morti.'},
  Druido: {f: 'Druida', dv: 8, bab: 2, ts: ['temp', 'vol'], pa: 4, prio: ['sag', 'cos', 'des', 'for', 'int', 'car'], arm: 'pelle', scudo: 2, armi: ['scimitarra', 'fionda'], cast: 'sag', tal: ['Robustezza', 'Iniziativa Migliorata', 'Incantesimi Focalizzati'], sk: ['Addestrare Animali', 'Artigianato', 'Ascoltare', 'Concentrazione', 'Conoscenze (natura)', 'Diplomazia', 'Guarire', 'Nuotare', 'Osservare', 'Sapienza Magica', 'Sopravvivenza'], d: 'Magia della natura e un lupo sempre al fianco.'},
  Guerriero: {f: 'Guerriera', dv: 10, bab: 3, ts: ['temp'], pa: 2, prio: ['for', 'cos', 'des', 'sag', 'int', 'car'], arm: 'bande', scudo: 2, armi: ['spadaLunga', 'arcoLungo'], tal: ['Arma Focalizzata', 'Iniziativa Migliorata', 'Attacco Poderoso', 'Incalzare', 'Tempra Possente'], sk: ['Addestrare Animali', 'Artigianato', 'Intimidire', 'Nuotare', 'Saltare', 'Scalare'], d: 'Un talento in più quasi a ogni livello.'},
  Ladro: {f: 'Ladra', dv: 6, bab: 2, ts: ['rifl'], pa: 8, prio: ['des', 'cos', 'int', 'car', 'sag', 'for'], arm: 'cuoio', armi: ['stocco', 'arcoCorto'], tal: ['Arma Accurata', 'Iniziativa Migliorata', 'Schivare'], sk: ['Acrobazia', 'Artigianato', 'Artista della Fuga', 'Ascoltare', 'Cercare', 'Diplomazia', 'Equilibrio', 'Intimidire', 'Intrattenere', 'Muoversi Silenziosamente', 'Nascondersi', 'Nuotare', 'Osservare', 'Percepire Intenzioni', 'Raccogliere Informazioni', 'Raggirare', 'Rapidità di Mano', 'Saltare', 'Scalare', 'Scassinare Serrature'], d: 'Fintare e colpire dove fa male. Più abilità di tutti.'},
  Mago: {f: 'Maga', dv: 4, bab: 1, ts: ['vol'], pa: 2, prio: ['int', 'cos', 'des', 'sag', 'car', 'for'], arm: 'niente', armi: ['bastone', 'balestra'], cast: 'int', tal: ['Incantesimi Focalizzati', 'Iniziativa Migliorata', 'Robustezza'], sk: ['Artigianato', 'Concentrazione', 'Conoscenze (arcane)', 'Conoscenze (natura)', 'Conoscenze (religioni)', 'Conoscenze (storia)', 'Sapienza Magica'], d: 'Pochi punti ferita, molte risposte.'},
  Monaco: {f: 'Monaca', dv: 8, bab: 2, ts: ['temp', 'rifl', 'vol'], pa: 4, prio: ['des', 'sag', 'for', 'cos', 'int', 'car'], arm: 'niente', armi: ['senzarmi', 'shuriken'], tal: ['Arma Accurata', 'Schivare', 'Iniziativa Migliorata'], sk: ['Acrobazia', 'Artista della Fuga', 'Ascoltare', 'Concentrazione', 'Conoscenze (religioni)', 'Diplomazia', 'Equilibrio', 'Intrattenere', 'Muoversi Silenziosamente', 'Nascondersi', 'Nuotare', 'Osservare', 'Percepire Intenzioni', 'Saltare', 'Scalare'], d: 'Raffica di colpi, pugno stordente, tiri salvezza ottimi.'},
  Paladino: {f: 'Paladina', dv: 10, bab: 3, ts: ['temp'], pa: 2, prio: ['for', 'car', 'cos', 'sag', 'des', 'int'], arm: 'bande', scudo: 2, armi: ['spadaLunga', 'arcoLungo'], cast: 'sag', tal: ['Arma Focalizzata', 'Attacco Poderoso', 'Robustezza'], sk: ['Addestrare Animali', 'Artigianato', 'Concentrazione', 'Conoscenze (religioni)', 'Diplomazia', 'Guarire', 'Percepire Intenzioni'], d: 'Punisce il male e protegge con le mani.'},
  Ranger: {f: 'Ranger', dv: 8, bab: 3, ts: ['temp', 'rifl'], pa: 6, prio: ['des', 'for', 'cos', 'sag', 'int', 'car'], arm: 'borchiato', armi: ['arcoLungo', 'spadaLunga'], cast: 'sag', tal: ['Tiro Ravvicinato', 'Arma Focalizzata', 'Iniziativa Migliorata'], sk: ['Addestrare Animali', 'Artigianato', 'Ascoltare', 'Cercare', 'Concentrazione', 'Conoscenze (natura)', 'Guarire', 'Muoversi Silenziosamente', 'Nascondersi', 'Nuotare', 'Osservare', 'Saltare', 'Scalare', 'Sopravvivenza'], d: 'Arciere, cacciatore, legge le tracce come un libro.'},
  Stregone: {f: 'Strega', dv: 4, bab: 1, ts: ['vol'], pa: 2, prio: ['car', 'cos', 'des', 'sag', 'int', 'for'], arm: 'niente', armi: ['bastone', 'balestra'], cast: 'car', tal: ['Incantesimi Focalizzati', 'Iniziativa Migliorata', 'Robustezza'], sk: ['Artigianato', 'Concentrazione', 'Conoscenze (arcane)', 'Raggirare', 'Sapienza Magica'], d: 'Meno incantesimi del mago, lanciati molte più volte.'},
  // ---- altre classi
  'Anima Prescelta': {f: 'Anima Prescelta', dv: 8, bab: 2, ts: ['temp', 'rifl', 'vol'], pa: 2, prio: ['car', 'cos', 'for', 'sag', 'des', 'int'], arm: 'scaglie', scudo: 2, armi: ['morning', 'balestra'], cast: 'car', nuova: 1, tal: ['Arma Focalizzata', 'Robustezza', 'Iniziativa Migliorata'], sk: ['Artigianato', 'Concentrazione', 'Conoscenze (arcane)', 'Diplomazia', 'Guarire', 'Percepire Intenzioni', 'Sapienza Magica', 'Saltare'], d: 'La grazia divina nel sangue: magia da chierico, lanciata a volontà.'},
  Cavaliere: {f: 'Cavaliera', dv: 12, bab: 3, ts: ['vol'], pa: 2, prio: ['for', 'cos', 'car', 'des', 'sag', 'int'], arm: 'bande', scudo: 2, armi: ['spadaLunga', 'giavellotto'], nuova: 1, tal: ['Arma Focalizzata', 'Robustezza', 'Attacco Poderoso'], sk: ['Addestrare Animali', 'Conoscenze (storia)', 'Diplomazia', 'Intimidire', 'Nuotare', 'Saltare', 'Scalare'], d: 'Sfida i nemici a viso aperto e tiene la linea.'},
  Esploratore: {f: 'Esploratrice', dv: 8, bab: 2, ts: ['rifl'], pa: 8, prio: ['des', 'cos', 'sag', 'int', 'for', 'car'], arm: 'borchiato', armi: ['arcoCorto', 'spadaCorta'], nuova: 1, tal: ['Tiro Ravvicinato', 'Arma Accurata', 'Schivare'], sk: ['Acrobazia', 'Artigianato', 'Artista della Fuga', 'Ascoltare', 'Cercare', 'Conoscenze (natura)', 'Equilibrio', 'Muoversi Silenziosamente', 'Nascondersi', 'Nuotare', 'Osservare', 'Percepire Intenzioni', 'Saltare', 'Scalare', 'Sopravvivenza'], d: 'Sempre in movimento: ogni passo rende il colpo più duro.'},
  'Lama Maledetta': {f: 'Lama Maledetta', dv: 10, bab: 3, ts: ['vol'], pa: 2, prio: ['for', 'car', 'cos', 'des', 'int', 'sag'], arm: 'maglia', armi: ['falcione', 'giavellotto'], cast: 'car', nuova: 1, tal: ['Arma Focalizzata', 'Attacco Poderoso', 'Iniziativa Migliorata'], sk: ['Artigianato', 'Concentrazione', 'Conoscenze (arcane)', 'Diplomazia', 'Intimidire', 'Raggirare', 'Sapienza Magica'], d: 'Spada e malocchio: il nemico maledetto sbaglia tutto.'},
  'Mago Guerriero': {f: 'Maga Guerriera', dv: 6, bab: 1, ts: ['vol'], pa: 2, prio: ['car', 'int', 'cos', 'des', 'sag', 'for'], arm: 'cuoio', scudo: 1, armi: ['mazza', 'balestra'], cast: 'car', nuova: 1, tal: ['Incantesimi Focalizzati', 'Robustezza', 'Iniziativa Migliorata'], sk: ['Artigianato', 'Concentrazione', 'Conoscenze (arcane)', 'Conoscenze (storia)', 'Intimidire', 'Sapienza Magica'], d: 'Magia da campo di battaglia, e solo quella. Tanta.'},
  Ninja: {f: 'Ninja', dv: 6, bab: 2, ts: ['rifl'], pa: 6, prio: ['des', 'sag', 'cos', 'int', 'car', 'for'], arm: 'niente', armi: ['spadaCorta', 'shuriken'], nuova: 1, tal: ['Arma Accurata', 'Iniziativa Migliorata', 'Schivare'], sk: ['Acrobazia', 'Artista della Fuga', 'Ascoltare', 'Cercare', 'Concentrazione', 'Equilibrio', 'Muoversi Silenziosamente', 'Nascondersi', 'Osservare', 'Percepire Intenzioni', 'Raggirare', 'Rapidità di Mano', 'Saltare', 'Scalare', 'Scassinare Serrature'], d: 'Svanisce con il ki e riappare già dietro.'},
  Spadaccino: {f: 'Spadaccina', dv: 10, bab: 3, ts: ['temp'], pa: 4, prio: ['des', 'int', 'cos', 'car', 'for', 'sag'], arm: 'cuoio', armi: ['stocco', 'giavellotto'], nuova: 1, tal: ['Schivare', 'Arma Focalizzata', 'Iniziativa Migliorata'], sk: ['Acrobazia', 'Artigianato', 'Artista della Fuga', 'Diplomazia', 'Equilibrio', 'Nuotare', 'Percepire Intenzioni', 'Raggirare', 'Saltare', 'Scalare'], d: 'Stocco, testa e faccia tosta: l\'Intelligenza entra nei danni.'},
  Warlock: {f: 'Warlock', dv: 6, bab: 2, ts: ['vol'], pa: 2, prio: ['car', 'des', 'cos', 'int', 'sag', 'for'], arm: 'cuoio', armi: ['morning', 'balestra'], nuova: 1, tal: ['Tiro Ravvicinato', 'Iniziativa Migliorata', 'Robustezza'], sk: ['Concentrazione', 'Conoscenze (arcane)', 'Conoscenze (religioni)', 'Intimidire', 'Percepire Intenzioni', 'Raggirare', 'Saltare', 'Sapienza Magica'], d: 'Un patto, e una deflagrazione che non finisce mai.'}
};
const BABN = {3: L => L, 2: L => Math.floor(L * .75), 1: L => Math.floor(L / 2)};
const TALENTI = {
  'Abilità Focalizzata': {d: '+3 alla prima abilità scelta.'}, 'Arma Accurata': {d: 'Usi la Destrezza per colpire con le armi leggere, lo stocco e senz\'armi.'}, 'Arma Focalizzata': {d: '+1 per colpire con la tua arma principale.'}, 'Arma Specializzata': {d: '+2 ai danni con la tua arma principale.', se: h => h.classe === 'Guerriero' && h.liv >= 4 && ha(h, 'Arma Focalizzata')},
  'Attacco Poderoso': {d: 'Puoi togliere 2 al colpire e aggiungere 2 ai danni (4 a due mani).', se: h => h.car.for >= 13}, 'Incalzare': {d: 'Se abbatti un nemico in mischia, colpisci subito il prossimo.', se: h => ha(h, 'Attacco Poderoso')}, 'Incantesimi Focalizzati': {d: '+1 alla CD dei tuoi incantesimi.', se: h => !!CLASSI[h.classe].cast},
  'Iniziativa Migliorata': {d: '+4 all\'iniziativa.'}, 'Riflessi Fulminei': {d: '+2 ai TS su Riflessi.'}, 'Robustezza': {d: '+3 punti ferita.', multi: 1}, 'Schivare': {d: '+1 alla CA.', se: h => h.car.des >= 13}, 'Tempra Possente': {d: '+2 ai TS su Tempra.'},
  'Tiro Rapido': {d: 'Azione di round completo: un tiro in più, tutti a −2.', se: h => h.car.des >= 13 && ha(h, 'Tiro Ravvicinato')}, 'Tiro Ravvicinato': {d: '+1 per colpire e ai danni a distanza.'}, 'Volontà di Ferro': {d: '+2 ai TS su Volontà.'}, 'Allerta': {d: '+2 ad Ascoltare e Osservare.'}, 'Persuasivo': {d: '+2 a Raggirare e Intimidire.'}, 'Negoziatore': {d: '+2 a Diplomazia e Percepire Intenzioni.'}
};
const ha = (h, t) => h.tal.includes(t);
const PRIV = {
  Barbaro: {1: ['Ira (1 volta al giorno, 2 dal 4° livello): +4 Forza, +4 Costituzione, +2 Volontà, −2 CA per 3 + COS round.'], 2: ['Schivare prodigioso: non sei mai colto alla sprovvista.'], 3: ['Percepire trappole +1.'], 5: ['Schivare prodigioso migliorato: nessuno ti fiancheggia.']},
  Bardo: {1: ['Musica bardica: ispirare coraggio (+1 per colpire e ai danni per tutto lo scontro), una volta al giorno per livello.', 'Conoscenze bardiche: +2 a tutte le Conoscenze, anche senza addestramento.'], 2: ['Incantesimi di 1° livello.'], 3: ['Ispirare competenza.'], 4: ['Incantesimi di 2° livello.']},
  Chierico: {1: ['Scacciare non morti (3 + CAR volte al giorno).', 'Cura spontanea: ogni incantesimo può diventare una cura.'], 3: ['Incantesimi di 2° livello.'], 5: ['Incantesimi di 3° livello.']},
  Druido: {1: ['Compagno animale: un lupo combatte con te a ogni tuo turno.', 'Empatia selvatica: +1 per livello con gli animali.'], 2: ['Andatura nel bosco.'], 3: ['Incantesimi di 2° livello.'], 5: ['Forma selvatica (1 volta al giorno): diventi un orso.', 'Incantesimi di 3° livello.']},
  Guerriero: {1: ['Un talento bonus.'], 2: ['Un talento bonus.'], 4: ['Un talento bonus: puoi prendere Arma Specializzata.'], 6: ['Un talento bonus.']},
  Ladro: {1: ['Attacco furtivo +1d6 contro chi è fiancheggiato, stordito o ingannato da una finta.', 'Fintare rapido: puoi fintare con un\'azione di movimento.', 'Scoprire trappole.'], 2: ['Eludere: se superi un TS su Riflessi non subisci danni.'], 3: ['Attacco furtivo +2d6.'], 4: ['Schivare prodigioso.'], 5: ['Attacco furtivo +3d6.']},
  Mago: {1: ['Incantesimi arcani (Intelligenza).', 'Famiglio: +3 ad Ascoltare.'], 3: ['Incantesimi di 2° livello.'], 5: ['Incantesimi di 3° livello.', 'Un talento bonus.']},
  Monaco: {1: ['CA: aggiungi la Saggezza.', 'Raffica di colpi: due attacchi a −2 (−1 dal 5° livello).', 'Pugno stordente (una volta al giorno per livello): Tempra o perde il turno.'], 2: ['Eludere.'], 3: ['Mente lucida: +2 ai TS contro l\'ammaliamento.'], 4: ['Pugno ki: i colpi contano come magici. Danno 1d8.'], 5: ['Purezza del corpo, +1 alla CA.']},
  Paladino: {1: ['Punire il male (1 volta al giorno, 2 dal 5° livello): +CAR per colpire, +livello ai danni.', 'Aura di bene.'], 2: ['Grazia divina: aggiungi il Carisma a tutti i TS.', 'Imposizione delle mani: livello × CAR punti ferita al giorno.'], 3: ['Aura di coraggio, salute divina.'], 4: ['Scacciare non morti.', 'Incantesimi di 1° livello.']},
  Ranger: {1: ['Nemico prescelto (non morti): +2 ai danni e alle prove contro di loro.', 'Seguire Tracce.'], 2: ['Stile di combattimento: Tiro Rapido.'], 4: ['Compagno animale: un falco disturba i nemici.', 'Incantesimi di 1° livello.'], 5: ['Secondo nemico prescelto (umani), non morti +4.']},
  Stregone: {1: ['Incantesimi arcani (Carisma), senza prepararli.', 'Famiglio: +3 ad Ascoltare.'], 4: ['Incantesimi di 2° livello.'], 6: ['Incantesimi di 3° livello.']},
  'Anima Prescelta': {1: ['Incantesimi divini (Carisma), senza prepararli.'], 3: ['Arma divina: Arma Focalizzata gratis.'], 4: ['Incantesimi di 2° livello.'], 5: ['Resistenza all\'energia.'], 6: ['Incantesimi di 3° livello.']},
  Cavaliere: {1: ['Sfida (azione veloce, 1 + metà livello volte al giorno): +1 per colpire e ai danni contro il nemico sfidato, e lui guarda solo te.', 'Codice: mai colpire un nemico indifeso.'], 2: ['Blocco con lo scudo: +1 alla CA contro il nemico sfidato.'], 4: ['Sfida: il bonus diventa +2.'], 6: ['Volontà d\'acciaio: +2 a tutti i TS durante la sfida.']},
  Esploratore: {1: ['Schermaglia: se usi il movimento per spostarti, +1d6 danni al prossimo colpo.', 'Scoprire trappole.'], 2: ['Rapidità in battaglia: +1 all\'iniziativa e alla Tempra.'], 3: ['Schermaglia: anche +1 alla CA.'], 5: ['Schermaglia +2d6.', 'Eludere.']},
  'Lama Maledetta': {1: ['Maledizione (1 volta al giorno, 2 dal 5° livello): il nemico fa Volontà o ha −2 a tutto.'], 2: ['Resistenza arcana: aggiungi il Carisma ai TS contro la magia.'], 3: ['Mettle: chi supera un TS su Tempra o Volontà non subisce niente.'], 4: ['Incantesimi di 1° livello.']},
  'Mago Guerriero': {1: ['Lama di guerra: aggiungi l\'Intelligenza ai danni di ogni incantesimo.', 'Lanci con armatura leggera senza problemi.'], 4: ['Incantesimi di 2° livello.'], 6: ['Incantesimi di 3° livello.']},
  Ninja: {1: ['Colpo improvviso +1d6 contro chi non può difendersi.', 'Ki (metà livello + SAG al giorno): invisibile per un round.', 'CA: aggiungi la Saggezza.', 'Fintare rapido: puoi fintare con un\'azione di movimento.'], 2: ['Passo spettrale: l\'invisibilità è un\'azione veloce.'], 3: ['Colpo improvviso +2d6.'], 5: ['Colpo improvviso +3d6.']},
  Spadaccino: {1: ['Arma Accurata gratis.'], 2: ['Grazia: +1 ai TS su Riflessi.'], 3: ['Colpo arguto: aggiungi l\'Intelligenza ai danni in mischia.'], 5: ['Schivata: +1 alla CA.']},
  Warlock: {1: ['Deflagrazione mistica: tocco a distanza, 1d6, a volontà.', 'Invocazione: sussurro oscuro (+2 a Raggirare e Intimidire).'], 2: ['Individuazione del magico a volontà.'], 3: ['Deflagrazione 2d6. RD 1 / ferro freddo.'], 5: ['Deflagrazione 3d6.'], 6: ['Invocazione: vista del diavolo e buio.']}
};
/* incantesimi. tipo: contatto (tiro di contatto a distanza), auto, ts, cura, suse (bonus su di sé), arma, sonno, scacciabile… */
const INC = {
  raggioGelo: {n: 'Raggio di gelo', liv: 0, tipo: 'contatto', d: '1d3', t: 'freddo'}, spruzzoAcido: {n: 'Spruzzo acido', liv: 0, tipo: 'contatto', d: '1d3', t: 'acido'}, frastornare: {n: 'Frastornare', liv: 0, tipo: 'ts', ts: 'vol', eff: 'frastornato', mente: 1, dvMax: 4, sub: 'il nemico perde il turno'}, distruggiMorti: {n: 'Distruggere non morti', liv: 0, tipo: 'contatto', d: '1d6', t: 'positivo', soloNM: 1}, curaMinori: {n: 'Cura ferite minori', liv: 0, tipo: 'cura', d: '1'},
  dardoIncantato: {n: 'Dardo incantato', liv: 1, tipo: 'auto', sub: 'colpisce sempre, anche gli incorporei'}, maniBrucianti: {n: 'Mani brucianti', liv: 1, tipo: 'ts', ts: 'rifl', meta: 1, area: 3, t: 'fuoco', dd: L => Math.min(5, L) + 'd4'}, armaturaMagica: {n: 'Armatura magica', liv: 1, tipo: 'suse', c: 'armMag', sub: '+4 alla CA fino al prossimo riposo', lunga: 1}, scudo: {n: 'Scudo', liv: 1, tipo: 'suse', c: 'scudo', sub: '+4 alla CA per tutto lo scontro'}, sonno: {n: 'Sonno', liv: 1, tipo: 'ts', ts: 'vol', eff: 'addormentato', mente: 1, area: 3, dvTot: 4, sub: 'fino a 4 DV di nemici si addormentano'}, raggioIndebolimento: {n: 'Raggio di indebolimento', liv: 1, tipo: 'contatto', eff: 'indebolito', sub: 'il nemico colpisce e ferisce peggio'}, sferaFolgorante: {n: 'Globo di fulmine minore', liv: 1, tipo: 'contatto', t: 'elettricità', dd: L => Math.min(5, 1 + Math.floor((L - 1) / 2)) + 'd8'},
  raggioRovente: {n: 'Raggio rovente', liv: 2, tipo: 'contatto', d: '4d6', t: 'fuoco'}, frecciaAcida: {n: 'Freccia acida', liv: 2, tipo: 'contatto', d: '2d4', t: 'acido', eff: 'acido', sub: 'e altri 2d4 al round dopo'}, immagini: {n: 'Immagine speculare', liv: 2, tipo: 'suse', c: 'immagini', val: L => rnd(4) + Math.floor(L / 3), sub: 'i colpi finiscono sulle copie'}, forzaToro: {n: 'Forza del toro', liv: 2, tipo: 'suse', c: 'toro', sub: '+4 alla Forza per lo scontro'}, ragnatela: {n: 'Ragnatela', liv: 2, tipo: 'ts', ts: 'rifl', eff: 'intralciato', area: 4, dur: 3, sub: 'i nemici restano bloccati'},
  pallaFuoco: {n: 'Palla di fuoco', liv: 3, tipo: 'ts', ts: 'rifl', meta: 1, area: 5, t: 'fuoco', dd: L => Math.min(10, L) + 'd6'}, fulmine: {n: 'Fulmine', liv: 3, tipo: 'ts', ts: 'rifl', meta: 1, area: 3, t: 'elettricità', dd: L => Math.min(10, L) + 'd6'}, velocita: {n: 'Velocità', liv: 3, tipo: 'suse', c: 'velocita', gruppo: 1, sub: '+1 per colpire, CA e Riflessi, un attacco in più'},
  curaLeggere: {n: 'Cura ferite leggere', liv: 1, tipo: 'cura', dd: L => '1d8+' + Math.min(5, L)}, benedizione: {n: 'Benedizione', liv: 1, tipo: 'suse', c: 'bened', gruppo: 1, sub: '+1 per colpire per lo scontro'}, scudoFede: {n: 'Scudo della fede', liv: 1, tipo: 'suse', c: 'fede', sub: '+2 alla CA (+3 dal 6°)'}, favore: {n: 'Favore divino', liv: 1, tipo: 'suse', c: 'favore', sub: '+1 per colpire e ai danni (+2 dal 6°)'}, protezioneMale: {n: 'Protezione dal male', liv: 1, tipo: 'suse', c: 'protMale', sub: '+2 a CA e TS contro i malvagi'}, randello: {n: 'Randello incantato', liv: 1, tipo: 'suse', c: 'randello', sub: 'la tua arma colpisce a +1 e fa 2d6+1'}, intralciare: {n: 'Intralciare', liv: 1, tipo: 'ts', ts: 'rifl', eff: 'intralciato', area: 4, dur: 3, sub: 'l\'erba blocca i nemici'}, produrreFiamma: {n: 'Produrre fiamma', liv: 1, tipo: 'contatto', t: 'fuoco', dd: L => '1d6+' + Math.min(5, L), rip: 1, sub: 'per lo scontro puoi rilanciarla'},
  curaModerate: {n: 'Cura ferite moderate', liv: 2, tipo: 'cura', dd: L => '2d8+' + Math.min(10, L)}, armaSpirituale: {n: 'Arma spirituale', liv: 2, tipo: 'suse', c: 'armaSp', sub: 'un\'arma di forza attacca da sola a ogni tuo turno'}, suonoDirompente: {n: 'Suono dirompente', liv: 2, tipo: 'ts', ts: 'temp', area: 3, d: '1d8', t: 'sonoro', eff: 'stordito', dur: 1, sempreD: 1}, bloccaPersone: {n: 'Blocca persone', liv: 2, tipo: 'ts', ts: 'vol', eff: 'bloccato', mente: 1, umano: 1, dur: 3, sub: 'solo umanoidi: paralizzato'}, lamaFuoco: {n: 'Lama infuocata', liv: 2, tipo: 'contatto', t: 'fuoco', dd: L => '1d8+' + Math.floor(L / 2), rip: 1, sub: 'per lo scontro puoi colpire ancora'},
  curaGravi: {n: 'Cura ferite gravi', liv: 3, tipo: 'cura', dd: L => '3d8+' + Math.min(15, L)}, luceIncandescente: {n: 'Luce incandescente', liv: 3, tipo: 'contatto', t: 'luce', dd: (L, e) => e && e.nm ? Math.min(10, L) + 'd6' : Math.floor(L / 2) + 'd8', sub: 'terribile per i non morti'}, preghiera: {n: 'Preghiera', liv: 3, tipo: 'suse', c: 'preghiera', gruppo: 1, sub: '+1 a tutto per voi, −1 per loro'}, invocaFulmine: {n: 'Invocare il fulmine', liv: 3, tipo: 'ts', ts: 'rifl', meta: 1, d: '3d6', t: 'elettricità', rip: 1, sub: 'per lo scontro puoi richiamarlo'},
  risata: {n: 'Risata incontenibile', liv: 1, tipo: 'ts', ts: 'vol', eff: 'frastornato', mente: 1, dur: 2, sub: 'il nemico ride e perde due turni'}, eroismo: {n: 'Eroismo', liv: 2, tipo: 'suse', c: 'eroismo', sub: '+2 per colpire e ai TS'}
};
const ARC = ['raggioGelo', 'frastornare', 'dardoIncantato', 'armaturaMagica', 'maniBrucianti', 'sonno', 'scudo', 'raggioIndebolimento', 'raggioRovente', 'immagini', 'ragnatela', 'frecciaAcida', 'pallaFuoco', 'velocita', 'fulmine'];
const DIV = ['curaMinori', 'curaLeggere', 'benedizione', 'scudoFede', 'favore', 'protezioneMale', 'curaModerate', 'armaSpirituale', 'suonoDirompente', 'bloccaPersone', 'forzaToro', 'curaGravi', 'luceIncandescente', 'preghiera'];
const LISTE = {
  Mago: ARC, Stregone: ['raggioGelo', 'frastornare', 'dardoIncantato', 'armaturaMagica', 'maniBrucianti', 'scudo', 'raggioRovente', 'immagini', 'pallaFuoco'], Chierico: DIV, 'Anima Prescelta': DIV,
  Druido: ['curaMinori', 'curaLeggere', 'produrreFiamma', 'intralciare', 'randello', 'forzaToro', 'lamaFuoco', 'curaModerate', 'invocaFulmine'], Bardo: ['frastornare', 'curaMinori', 'curaLeggere', 'risata', 'sonno', 'curaModerate', 'eroismo', 'immagini'],
  Paladino: ['curaLeggere', 'benedizione', 'favore', 'protezioneMale'], Ranger: ['curaLeggere', 'intralciare'], 'Lama Maledetta': ['raggioIndebolimento', 'scudo', 'protezioneMale'],
  'Mago Guerriero': ['raggioGelo', 'spruzzoAcido', 'dardoIncantato', 'maniBrucianti', 'sferaFolgorante', 'raggioRovente', 'frecciaAcida', 'pallaFuoco', 'fulmine']
};
const T_PREP = [[3, 1], [4, 2], [4, 2, 1], [4, 3, 2], [4, 3, 2, 1], [4, 3, 3, 2]], T_SPON = [[5, 3], [6, 4], [6, 5], [6, 6, 3], [6, 6, 4], [6, 6, 5, 3]];
const SLOT = {
  Mago: T_PREP, Chierico: T_PREP.map(r => r.map((v, i) => i ? v + 1 : v)), Druido: T_PREP, Stregone: T_SPON, 'Anima Prescelta': T_SPON, 'Mago Guerriero': T_SPON, Bardo: [[2], [3, 0], [3, 1], [3, 2, 0], [3, 3, 1], [3, 3, 2]],
  Paladino: [[], [], [], [0, 0], [0, 0], [0, 1]], Ranger: [[], [], [], [0, 0], [0, 0], [0, 1]], 'Lama Maledetta': [[], [], [], [0, 0], [0, 0], [0, 1]]
};
// ---------- eroe: calcoli ----------
const punteggio = (h, a) => { let v = h.car[a] - ((h.danno || {})[a] || 0); const c = h.cond || {}; if (a === 'for') { if (c.ira) v += 4; if (c.toro) v += 4; } if (a === 'cos' && c.ira) v += 4; if (c.orso && a === 'for') v = Math.max(v, 19); return v; };
const mod = (h, a) => modV(punteggio(h, a));
const castMod = h => CLASSI[h.classe].cast ? mod(h, CLASSI[h.classe].cast) : 0;
const bab = h => BABN[CLASSI[h.classe].bab](h.liv);
const taglia = h => RAZZE[h.razza].piccolo ? 1 : 0;
const cdInc = (h, liv) => 10 + liv + castMod(h) + (ha(h, 'Incantesimi Focalizzati') ? 1 : 0);
const armatura = h => h.eq.rotta ? ARMATURE.niente : ARMATURE[CLASSI[h.classe].arm];
const scudoCa = h => h.eq.scudoRotto ? 0 : (CLASSI[h.classe].scudo || 0) + (CLASSI[h.classe].scudo ? h.eq.scudo || 0 : 0);
function ca(h, o = {}) { // o.contatto, o.spr = alla sprovvista
  const a = armatura(h), c = h.cond, senza = a === ARMATURE.niente; let v = 10 + taglia(h);
  if (!o.contatto) { v += Math.max(a.ca + (senza ? 0 : h.eq.armatura || 0), c.armMag ? 4 : 0) + Math.max(scudoCa(h), c.scudo ? 4 : 0) + (h.eq.nat || 0) + (c.orso ? 2 : 0); }
  const saggio = ['Monaco', 'Ninja'].includes(h.classe) ? Math.max(0, mod(h, 'sag')) + (h.classe === 'Monaco' && h.liv >= 5 ? 1 : 0) : 0;
  if (!o.spr || (h.classe === 'Barbaro' && h.liv >= 2) || (h.classe === 'Ladro' && h.liv >= 4)) v += Math.min(a.des, mod(h, 'des')) + (ha(h, 'Schivare') ? 1 : 0) + (h.classe === 'Spadaccino' && h.liv >= 5 ? 1 : 0) + (c.velocita ? 1 : 0) + (c.schermaglia && h.liv >= 3 ? 1 : 0);
  else v += Math.min(0, mod(h, 'des'));
  v += saggio + Math.max(h.eq.prot || 0, c.fede ? (h.liv >= 6 ? 3 : 2) : 0, c.protMale ? 2 : 0) + (c.riparo ? 2 : 0) + (c.difesa ? 4 : 0) - (c.ira ? 2 : 0) - (c.stordito || c.paralizzato ? 2 : 0) - (c.prono ? 4 : 0) + (c.segnali ? 2 : 0) + (c.bloccoScudo ? 1 : 0);
  return v;
}
function ts(h, k, o = {}) { // o: mente, magia, veleno, male
  const L = h.liv, C = CLASSI[h.classe], c = h.cond, buono = C.ts.includes(k); let v = (buono ? 2 + Math.floor(L / 2) : Math.floor(L / 3)) + mod(h, TSA[k]) + (h.eq.res || 0) + (RAZZE[h.razza].ts || 0);
  if (ha(h, {temp: 'Tempra Possente', rifl: 'Riflessi Fulminei', vol: 'Volontà di Ferro'}[k])) v += 2;
  if (h.classe === 'Paladino' && L >= 2) v += Math.max(0, mod(h, 'car'));
  if (h.classe === 'Lama Maledetta' && L >= 2 && (o.magia || o.mente)) v += Math.max(0, mod(h, 'car'));
  if (h.classe === 'Spadaccino' && L >= 2 && k === 'rifl') v += 1; if (h.classe === 'Esploratore' && L >= 2 && k === 'temp') v += 1; if (h.classe === 'Monaco' && L >= 3 && o.mente) v += 2;
  if (h.classe === 'Cavaliere' && L >= 6 && c.sfida) v += 2;
  if (h.razza === 'Nano' && (o.magia || o.veleno)) v += 2; if (['Elfo', 'Mezzelfo'].includes(h.razza) && o.mente) v += 2;
  if (c.ira && k === 'vol') v += 2; if (c.eroismo) v += 2; if (c.preghiera) v += 1; if (c.protMale) v += 2; if (c.velocita && k === 'rifl') v += 1; if (o.grigiore) v += 2; if (c.ispirato && o.mente) v += 1;
  return v;
}
const gradi = h => h.liv + 3;
const conosce = (h, s) => h.comp.includes(s);
function usabile(h, s) { return !SK[s] || !SK[s].add || conosce(h, s) || (h.classe === 'Bardo' && s.startsWith('Conoscenze')); }
function abil(h, s) {
  if (s.startsWith('ts:')) return ts(h, s.slice(3));
  if (AB.includes(s)) return mod(h, s);
  if (s === 'attacco') return attacco(h, armi(h).find(w => w.dist) || armi(h)[0]);
  const S_ = SK[s]; let b = mod(h, S_.a) + (conosce(h, s) ? gradi(h) : 0) + ((RAZZE[h.razza].sk || {})[s] || 0);
  if (S_.arm) b += armatura(h).pen * S_.arm;
  if (h.classe === 'Bardo' && s.startsWith('Conoscenze')) b += 2;
  if (['Mago', 'Stregone'].includes(h.classe) && s === 'Ascoltare') b += 3;
  if (h.classe === 'Warlock' && ['Raggirare', 'Intimidire'].includes(s)) b += 2;
  if (h.classe === 'Druido' && s === 'Addestrare Animali') b += 2;
  if (ha(h, 'Abilità Focalizzata') && h.comp[0] === s) b += 3; if (ha(h, 'Allerta') && ['Ascoltare', 'Osservare'].includes(s)) b += 2; if (ha(h, 'Persuasivo') && ['Raggirare', 'Intimidire'].includes(s)) b += 2; if (ha(h, 'Negoziatore') && ['Diplomazia', 'Percepire Intenzioni'].includes(s)) b += 2;
  if (h.eq.stivali && s === 'Muoversi Silenziosamente') b += 5; if (h.eq.attrezzi && s === 'Scassinare Serrature') b += 2;
  return b;
}
const nomeAbil = s => s === 'attacco' ? 'Tiro a distanza' : s.startsWith('ts:') ? 'TS ' + TSN[s.slice(3)] : AB.includes(s) ? ABN[s] : s;
function migliore(h, lista) { let best = null; for (const s of lista) { if (!usabile(h, s)) continue; const b = abil(h, s); if (!best || b > best.b) best = {s, b}; } return best; }
const dadoMonaco = h => h.liv >= 4 ? '1d8' : '1d6';
function armi(h) { return CLASSI[h.classe].armi.map(k => Object.assign({k}, ARMI[k], k === 'senzarmi' ? {d: dadoMonaco(h)} : {})); }
const principale = h => armi(h)[0];
const accurata = h => ha(h, 'Arma Accurata') || h.classe === 'Spadaccino';
function attacco(h, w) {
  const c = h.cond, des = w.dist || (w.acc && accurata(h) && mod(h, 'des') > mod(h, 'for')); let v = bab(h) + mod(h, des ? 'des' : 'for') + taglia(h), prima = w.k === principale(h).k;
  v += bonusArma(h, w).att + (prima && (ha(h, 'Arma Focalizzata') || (h.classe === 'Anima Prescelta' && h.liv >= 3)) ? 1 : 0) + (w.dist && ha(h, 'Tiro Ravvicinato') ? 1 : 0);
  return v + bonusTemp(h);
}
function bonusTemp(h) { const c = h.cond; return Math.max(c.bened ? 1 : 0, c.ispirato ? 1 : 0) + (c.bened && c.ispirato ? 1 : 0) + (c.favore ? (h.liv >= 6 ? 2 : 1) : 0) + (c.eroismo ? 2 : 0) + (c.preghiera ? 1 : 0) + (c.velocita ? 1 : 0) + (c.posizione ? 1 : 0) + (c.fianco ? 2 : 0) - (c.scosso ? 2 : 0) - (c.prono ? 4 : 0) - (c.intralciato ? 2 : 0) - (c.acqua ? 1 : 0); }
function bonusArma(h, w) { // arma principale: perfetta, magica, di rame
  const p = principale(h), e = h.eq, rotta = e.armaRotta && !w.dist && w.k !== 'senzarmi'; if (w.k === 'senzarmi') return {att: e.arma || (e.rame ? 1 : 0), dan: e.arma || 0, magica: h.liv >= 4 || !!e.arma, rame: !!e.rame};
  if (w.k === p.k && !rotta) return {att: e.arma || (e.perfetta || e.rame ? 1 : 0), dan: e.arma || 0, magica: !!e.arma, rame: !!e.rame}; if (rotta) return {att: -2, dan: -2, magica: false, rame: false};
  return {att: e.arma2 || 0, dan: e.arma2 || 0, magica: !!e.arma2, rame: !!e.rame};
}
function dannoFisso(h, w) {
  const f = mod(h, 'for'); let v = w.dist ? (w.lancio ? f : Math.min(0, w.bal ? 0 : f)) : (w.m2 && f > 0 ? Math.floor(f * 1.5) : f), c = h.cond;
  if (w.k === principale(h).k && ha(h, 'Arma Specializzata')) v += 2; if (w.dist && ha(h, 'Tiro Ravvicinato')) v += 1;
  if (h.classe === 'Spadaccino' && h.liv >= 3 && !w.dist) v += Math.max(0, mod(h, 'int'));
  return v + bonusArma(h, w).dan + (c.ispirato ? 1 : 0) + (c.favore ? (h.liv >= 6 ? 2 : 1) : 0) + (c.preghiera ? 1 : 0);
}
const iniziativa = h => mod(h, 'des') + (ha(h, 'Iniziativa Migliorata') ? 4 : 0) + (h.classe === 'Esploratore' && h.liv >= 2 ? 1 : 0);
const furtivoD = h => h.classe === 'Ladro' || h.classe === 'Ninja' ? Math.ceil(h.liv / 2) : 0;
function slotMax(h) {
  const t = SLOT[h.classe]; if (!t) return [0, 0, 0, 0]; const r = t[Math.min(6, h.liv) - 1], m = castMod0(h), o = [0, 0, 0, 0];
  r.forEach((v, i) => o[i] = i === 0 ? v : v + (m >= i ? 1 + Math.floor((m - i) / 4) : 0)); return o;
}
const castMod0 = h => CLASSI[h.classe].cast ? modV(h.car[CLASSI[h.classe].cast]) : 0;
const incantesimi = h => { const s = slotMax(h); return (LISTE[h.classe] || []).map(k => Object.assign({k}, INC[k])).filter(x => s[x.liv] > 0 && 10 + x.liv <= h.car[CLASSI[h.classe].cast]); };
function risMax(h) {
  const L = h.liv, c = h.classe, r = {}, m = a => Math.max(0, modV(h.car[a]));
  if (c === 'Barbaro') r.ira = L >= 4 ? 2 : 1; if (c === 'Bardo') r.musica = L; if (c === 'Chierico') r.scaccia = 3 + m('car'); if (c === 'Paladino') { r.punire = L >= 5 ? 2 : 1; if (L >= 2) r.mani = L * m('car'); if (L >= 4) r.scaccia = 3 + m('car'); }
  if (c === 'Druido' && L >= 5) r.forma = 1; if (c === 'Monaco') r.pugno = L; if (c === 'Cavaliere') r.sfida = 1 + Math.floor(L / 2); if (c === 'Lama Maledetta') r.maledizione = L >= 5 ? 2 : 1; if (c === 'Ninja') r.ki = Math.max(1, Math.floor(L / 2) + m('sag'));
  return r;
}
const RISN = {ira: 'Ira', musica: 'Musica bardica', scaccia: 'Scacciare non morti', punire: 'Punire il male', mani: 'Imposizione (PF)', forma: 'Forma selvatica', pugno: 'Pugno stordente', sfida: 'Sfida', maledizione: 'Maledizione', ki: 'Ki'};
function assegna(classe, valori = [15, 14, 13, 12, 10, 8]) { const v = [...valori].sort((a, b) => b - a), o = {}; CLASSI[classe].prio.forEach((a, i) => o[a] = v[i]); return o; }
const nAbil = (classe, razza, int) => Math.max(1, CLASSI[classe].pa + modV(int + (RAZZE[razza].bon.int || 0))) + (razza === 'Umano' ? 1 : 0);
const nTal = (classe, razza) => 1 + (razza === 'Umano' ? 1 : 0) + (classe === 'Guerriero' ? 1 : 0);
const talentiPossibili = h => Object.keys(TALENTI).filter(t => (!ha(h, t) || TALENTI[t].multi) && (!TALENTI[t].se || TALENTI[t].se(h)) && !(t === 'Arma Accurata' && h.classe === 'Spadaccino'));
function pfMassimi(h) { const d = CLASSI[h.classe].dv, c = modV(h.car.cos); let v = d + c; for (let i = 2; i <= h.liv; i++) v += Math.max(1, (h.solo ? d : Math.ceil(d * .75)) + c); return Math.max(h.liv, v) + (h.solo ? 4 : 0) + 3 * h.tal.filter(t => t === 'Robustezza').length; }
function creaEroe({nome, razza, classe, base, comp, tal, giocatore, genere}) {
  const h = {id: 'e' + Math.random().toString(36).slice(2, 8), giocatore, nome: nome || classe, razza, classe, genere: genere || 'm', liv: 1, base: {...base}, car: {}, comp: [...(comp || [])], tal: [], eq: {}, cond: {}, danno: {}, morto: false};
  AB.forEach(a => h.car[a] = Math.max(3, base[a] + (RAZZE[razza].bon[a] || 0)));
  h.tal = (tal && tal.length ? [...tal] : talConsigliati(h, nTal(classe, razza)));
  aggiornaMax(h); h.pf = h.pfMax; return h;
}
function talConsigliati(h, n) { const o = []; const t = Object.assign({}, h, {tal: o}); for (const x of [...CLASSI[h.classe].tal, 'Iniziativa Migliorata', 'Robustezza', 'Volontà di Ferro', 'Tempra Possente']) if (o.length < n && !o.includes(x) && (!TALENTI[x].se || TALENTI[x].se(t))) o.push(x); return o; }
function compConsigliate(classe, razza, int, n) { const p = ['Osservare', 'Ascoltare', 'Cercare', 'Diplomazia', 'Sopravvivenza', 'Percepire Intenzioni', 'Scalare', 'Conoscenze (religioni)', 'Guarire', 'Intimidire', 'Concentrazione', 'Addestrare Animali', 'Raggirare', 'Scassinare Serrature', 'Nascondersi', 'Muoversi Silenziosamente', 'Acrobazia', 'Intrattenere', 'Artigianato', 'Nuotare', 'Saltare']; const L = CLASSI[classe].sk; return [...p.filter(s => L.includes(s)), ...L.filter(s => !p.includes(s))].slice(0, n); }
function aggiornaMax(h) { h.pfMax = pfMassimi(h); h.ris = risMax(h); h.slot = slotMax(h); }
function unLivello(h) { // sale di un livello; torna i talenti da scegliere
  const p0 = h.pfMax; h.liv++; let nota = [], t = 0;
  if (h.liv === 4) { const a = CLASSI[h.classe].prio[0]; h.car[a]++; nota.push(`${ABN[a]} +1 (ora ${h.car[a]})`); }
  if (h.liv % 3 === 0) t++; if (h.classe === 'Guerriero' && h.liv % 2 === 0) t++; if (h.classe === 'Mago' && h.liv === 5) t++;
  if (h.classe === 'Ranger' && h.liv === 2 && !ha(h, 'Tiro Rapido')) { h.tal.push('Tiro Rapido'); nota.push('Tiro Rapido'); }
  aggiornaMax(h); h.pf = h.pfMax; h.talDa = (h.talDa || 0) + t; return {g: h.pfMax - p0, nota};
}
function prendiTalento(h, t) { h.tal.push(t); h.talDa--; const d = h.pfMax; h.pfMax = pfMassimi(h); h.pf += h.pfMax - d; }
const nCl = h => h.genere === 'f' ? CLASSI[h.classe].f : h.classe, nRz = h => h.genere === 'f' ? RAZZE[h.razza].f : h.razza;
const PRONTI = [
  ['Borin Pietrascudo', 'Nano', 'Guerriero', 'm', 'Scudo alto, testa bassa: non arretra mai.'], ['Thorga Zannarossa', 'Mezzorco', 'Barbaro', 'f', 'Quando si arrabbia, la festa finisce prima.'], ['Pippo Lestomano', 'Halfling', 'Ladro', 'm', 'Ha sempre una tasca in più di te.'], ['Elianor dei Salici', 'Elfo', 'Mago', 'f', 'Studia le stelle e il fuoco.'], ['Sorella Ada', 'Umano', 'Chierico', 'f', 'Cura i vivi, quieta i morti.'], ['Ser Aldo di Montebruno', 'Umano', 'Paladino', 'm', 'Ha giurato di non lasciare indietro nessuno.'], ['Kaelen Ventofolto', 'Elfo', 'Ranger', 'm', 'Legge le tracce come un libro.'], ['Melusina', 'Mezzelfo', 'Bardo', 'f', 'Una canzone per ogni paura.'], ['Fronda', 'Gnomo', 'Druido', 'm', 'Parla con i lupi, e i lupi rispondono.'], ['Fra\' Tobia', 'Umano', 'Monaco', 'm', 'Mani nude, mente quieta.'], ['Varra Fiammacupa', 'Umano', 'Stregone', 'f', 'Nelle vene ha qualcosa che scotta.'],
  ['Serafo', 'Umano', 'Anima Prescelta', 'm', 'Qualcuno lassù lo ha scelto. Nessuno gli ha chiesto.'], ['Dame Ortensia', 'Umano', 'Cavaliere', 'f', 'Vi avvisa sempre, prima di colpirvi.'], ['Lince', 'Mezzelfo', 'Esploratore', 'm', 'Fermo non lo ha mai visto nessuno.'], ['Corvo Malaspina', 'Umano', 'Lama Maledetta', 'm', 'Porta sfortuna. Agli altri.'], ['Magistra Orsola', 'Umano', 'Mago Guerriero', 'f', 'La teoria è per chi ha tempo.'], ['Ombra Quieta', 'Halfling', 'Ninja', 'f', 'Era qui un momento fa.'], ['Capitan Fiordaliso', 'Umano', 'Spadaccino', 'm', 'Saluta, sorride, affonda.'], ['Nerissa Vel', 'Mezzelfo', 'Warlock', 'f', 'Ha fatto un patto. Non dice con chi.']
].map(([nome, razza, classe, genere, m]) => ({nome, razza, classe, genere, m}));
const eroePronto = (p, g) => { const base = assegna(p.classe); return creaEroe({...p, base, giocatore: g, comp: compConsigliate(p.classe, p.razza, base.int, nAbil(p.classe, p.razza, base.int))}); };
