/* esercizi.js — catalogo per l'analisi video. QUI si correggono nomi, varianti, soglie e testi.
   Ogni FAMIGLIA e' un esercizio principale; `v` sono le sue varianti, dalla piu' facile alla piu' difficile (liv 1-5, stima di Claude).
   Variante: { id, nome, liv, tipo:'rip'|'s', seg: segnale che conta, verso:'min'|'max'|'alt', amp: escursione minima del segnale,
               vista:'lato'|'fronte'|'tre quarti', ctrl:[controlli], misura: id in corpo-umano/misure.js }
   verso min/max = la ripetizione e' il punto piu' basso/alto del segnale; alt = conta ogni lato (destra + sinistra).
   Segnali e controlli sono definiti in motore.js (SEGNALI, CONTROLLI). Angoli in gradi, 180 = arto teso. */
(function (radice) {
'use strict';
/* dove: la ripetizione vale solo in questa posizione (busto: 0 in piedi, 90 orizzontale, 180 a testa in giu') */
const BOCCONI = c => c.busto > 45 && c.petto > -.2, IN_PIEDI = c => c.busto < 75;
const F = [
{ id: 'squat', nome: 'Squat', dove: IN_PIEDI, seg: 'ginocchio', verso: 'min', amp: 35, vista: 'lato', ctrl: ['profondita', 'distesoGin', 'busto55', 'ginocchiaDentro', 'lati'], v: [
  { id: 'squat-muro', nome: 'Seduta al muro', liv: 1, tipo: 's', posa: 'sediaMuro', ctrl: ['bustoDritto'] },
  { id: 'squat', nome: 'Squat a corpo libero', liv: 1 },
  { id: 'squat-goblet', nome: 'Squat con peso al petto', liv: 2 },
  { id: 'squat-salto', nome: 'Squat con salto', liv: 3, ctrl: ['distesoGin', 'ginocchiaDentro'] },
  { id: 'squat-bulgaro', nome: 'Squat bulgaro', liv: 3, seg: 'ginocchioAvanti', ctrl: ['profonditaUna', 'busto55'], misura: 'bulgaro' },
  { id: 'squat-cosacco', nome: 'Squat cosacco', liv: 3, vista: 'fronte', seg: 'ginocchioMin', ctrl: ['profonditaUna'] },
  { id: 'squat-sissy', nome: 'Sissy squat', liv: 4, ctrl: ['profondita'] },
  { id: 'squat-pistol', nome: 'Pistol, una gamba', liv: 5, seg: 'ginocchioMin', ctrl: ['profonditaUna', 'busto55'] } ] },
{ id: 'affondi', nome: 'Affondi', seg: 'ginocchio', verso: 'min', amp: 30, vista: 'lato', ctrl: ['profonditaUna', 'busto30'], v: [
  { id: 'gradino', nome: 'Salita sul gradino', liv: 1, seg: 'ginocchioMin', ctrl: ['busto30'] },
  { id: 'affondo-indietro', nome: 'Affondo indietro', liv: 2 },
  { id: 'affondo-avanti', nome: 'Affondo in avanti', liv: 2 },
  { id: 'affondo-cammina', nome: 'Affondo camminato', liv: 2 },
  { id: 'affondo-laterale', nome: 'Affondo laterale', liv: 3, vista: 'fronte', seg: 'ginocchioMin', ctrl: ['profonditaUna'] },
  { id: 'affondo-incrociato', nome: 'Affondo incrociato dietro', liv: 3, vista: 'fronte' },
  { id: 'affondo-salto', nome: 'Affondo con salto', liv: 4 } ] },
{ id: 'cerniera', nome: "Piegamenti dell'anca (stacchi)", seg: 'anca', verso: 'min', amp: 35, vista: 'lato', ctrl: ['cerniera', 'ginocchiaMorbide'], v: [
  { id: 'buongiorno', nome: 'Good morning', liv: 1 },
  { id: 'stacco-rumeno', nome: 'Stacco rumeno', liv: 2 },
  { id: 'stacco-una-gamba', nome: 'Stacco su una gamba', liv: 3, seg: 'busto', verso: 'max', ctrl: ['cernieraUna'] } ] },
{ id: 'ponte', nome: 'Ponte', seg: 'anca', verso: 'max', amp: 20, vista: 'lato', ctrl: ['ancaAperta'], v: [
  { id: 'ponte', nome: 'Ponte da spalle', liv: 1, misura: 'ponte' },
  { id: 'hip-thrust', nome: 'Hip thrust, spalle su un rialzo', liv: 2 },
  { id: 'ponte-una-gamba', nome: 'Ponte su una gamba', liv: 3, seg: 'ancaMax', misura: 'ponte-uno' } ] },
{ id: 'femorali', nome: 'Nordici', seg: 'busto', verso: 'max', amp: 25, vista: 'lato', ctrl: ['ancaFerma'], v: [
  { id: 'nordico-inverso', nome: 'Nordico inverso (quadricipiti)', liv: 3, seg: 'ginocchio', verso: 'min', amp: 15 },
  { id: 'nordico', nome: 'Nordico (femorali)', liv: 5 } ] },
{ id: 'piegamenti', nome: 'Piegamenti', dove: BOCCONI, seg: 'gomito', verso: 'min', amp: 35, vista: 'lato', ctrl: ['profonditaBraccia', 'distesoGom', 'linea'], misura: 'piegamenti', v: [
  { id: 'piegamenti-mani-alte', nome: 'Mani su un rialzo', liv: 1 },
  { id: 'piegamenti-ginocchia', nome: 'Sulle ginocchia', liv: 1, ctrl: ['profonditaBraccia', 'distesoGom', 'lineaGinocchia'] },
  { id: 'piegamenti', nome: 'Piegamento classico', liv: 2 },
  { id: 'piegamenti-larghi', nome: 'Mani larghe', liv: 2 },
  { id: 'piegamenti-stretti', nome: 'A diamante, mani vicine', liv: 3 },
  { id: 'piegamenti-piedi-alti', nome: 'Piedi su un rialzo', liv: 3 } ] },
{ id: 'verticale', nome: 'Spinte sopra la testa', seg: 'gomito', verso: 'min', amp: 30, vista: 'lato', ctrl: ['profonditaBraccia', 'distesoGom'], v: [
  { id: 'pike', dove: BOCCONI, nome: 'Pike push-up', liv: 2, ctrl: ['profonditaBraccia', 'distesoGom', 'bacinoAlto'], misura: 'pike' },
  { id: 'verticale-muro', nome: 'Verticale al muro', liv: 4, tipo: 's', posa: 'verticale', ctrl: ['linea'] },
  { id: 'verticale-piegamenti', nome: 'Piegamenti in verticale', liv: 5 } ] },
{ id: 'tirate', nome: 'Trazioni e rematore', seg: 'gomito', verso: 'min', amp: 40, vista: 'tre quarti', ctrl: ['mentoSopra', 'distesoGom'], v: [
  { id: 'appeso', nome: 'Tenuta appeso', liv: 1, tipo: 's', posa: 'appeso', ctrl: ['distesoGom'], misura: 'appeso' },
  { id: 'rematore', nome: 'Rematore a corpo libero', liv: 2, vista: 'lato', ctrl: ['profonditaBraccia', 'distesoGom', 'linea'], misura: 'rematore' },
  { id: 'trazioni-supine', nome: 'Trazioni supine, palmi verso di te', liv: 4 },
  { id: 'trazioni', nome: 'Trazioni prone, palmi in avanti', liv: 4 } ] },
{ id: 'dip', nome: 'Dip', seg: 'gomito', verso: 'min', amp: 30, vista: 'lato', ctrl: ['profonditaBraccia', 'distesoGom'], v: [
  { id: 'dip-panca', nome: 'Dip tra panca e pavimento', liv: 2 },
  { id: 'dip', nome: 'Dip alle parallele', liv: 4 } ] },
{ id: 'plank', nome: 'Plank', tipo: 's', vista: 'lato', ctrl: ['linea'], v: [
  { id: 'plank-orso', nome: "Plank dell'orso", liv: 1, posa: 'orso', ctrl: [] },
  { id: 'plank', nome: 'Plank sugli avambracci', liv: 1, posa: 'plank', misura: 'plank' },
  { id: 'plank-inverso', nome: 'Plank inverso', liv: 2, posa: 'plankInverso' },
  { id: 'plank-laterale', nome: 'Plank laterale', liv: 2, posa: 'plankLato', vista: 'fronte', misura: 'plank-lato' },
  { id: 'plank-spalle', nome: 'Plank con tocco alle spalle', liv: 2, tipo: 'rip', seg: 'gomitiDiff', verso: 'alt', amp: 45, vista: 'fronte' },
  { id: 'plank-laterale-onda', nome: 'Plank laterale, bacino su e giù', liv: 3, tipo: 'rip', seg: 'linea', verso: 'min', amp: 12, vista: 'fronte', ctrl: [] },
  { id: 'copenhagen', nome: 'Copenhagen', liv: 4, posa: 'plankLato', vista: 'fronte', misura: 'copenhagen' } ] },
{ id: 'addome', nome: 'Addome', seg: 'anca', verso: 'min', amp: 25, vista: 'lato', ctrl: [], v: [
  { id: 'crunch', nome: 'Crunch', liv: 1, seg: 'busto', amp: 10 },
  { id: 'dead-bug', nome: 'Dead bug', liv: 1, seg: 'ancheDiff', verso: 'alt', amp: 25 },
  { id: 'crunch-inverso', nome: 'Crunch inverso', liv: 2, amp: 18 },
  { id: 'sit-up', nome: 'Sit-up', liv: 2, seg: 'busto', amp: 35 },
  { id: 'russian-twist', nome: 'Russian twist', liv: 2, seg: 'torsione', verso: 'alt', amp: 25, vista: 'fronte' },
  { id: 'bicicletta', nome: 'Bicicletta', liv: 2, seg: 'ancheDiff', verso: 'alt', amp: 30 },
  { id: 'scalatore', nome: 'Mountain climber', liv: 2, seg: 'ancheDiff', verso: 'alt', amp: 30 },
  { id: 'forbici', nome: 'Sforbiciate', liv: 2, seg: 'ancheDiff', verso: 'alt', amp: 15 },
  { id: 'gambe-su', nome: 'Alzate delle gambe da terra', liv: 3, amp: 35, ctrl: ['gambeTese'] },
  { id: 'hollow', nome: 'Hollow body', liv: 3, tipo: 's', posa: 'hollow', ctrl: ['gambeTese'], misura: 'hollow' },
  { id: 'v-up', nome: 'V-up', liv: 4, amp: 45, ctrl: ['gambeTese'] },
  { id: 'gambe-appeso', nome: 'Alzate delle gambe alla sbarra', liv: 4, amp: 40, ctrl: ['gambeTese'] } ] },
{ id: 'schiena', nome: 'Schiena', vista: 'lato', ctrl: [], v: [
  { id: 'bird-dog', nome: 'Bird dog', liv: 1, tipo: 'rip', seg: 'ancaMax', verso: 'max', amp: 35 },
  { id: 'superman', nome: 'Superman', liv: 2, tipo: 's', posa: 'superman' } ] },
{ id: 'polpacci', nome: 'Polpacci e tibiali', vista: 'lato', seg: 'tallone', verso: 'max', amp: 12, ctrl: ['ginocchiaTese'], v: [
  { id: 'talloni', nome: 'Alzate sui talloni, due gambe', liv: 1 },
  { id: 'punte', nome: 'Alzate delle punte al muro', liv: 1, verso: 'min', misura: 'punte' },
  { id: 'talloni-uno', nome: 'Alzate sul tallone, una gamba', liv: 3, seg: 'talloneMax', misura: 'talloni' } ] },
{ id: 'glutei', nome: 'Glutei a terra', seg: 'cosce', verso: 'max', amp: 20, vista: 'lato', ctrl: [], v: [
  { id: 'conchiglia', nome: 'Conchiglia', liv: 1, vista: 'fronte' },
  { id: 'calcio-asino', nome: 'Calcio indietro in quadrupedia', liv: 1, seg: 'ancaMax', amp: 25 },
  { id: 'idrante', nome: 'Apertura laterale in quadrupedia', liv: 1 } ] },
{ id: 'cardio', nome: 'Cardio', seg: 'spalle', verso: 'max', amp: 45, vista: 'fronte', ctrl: [], v: [
  { id: 'jumping-jack', nome: 'Jumping jack', liv: 1 },
  { id: 'ginocchia-alte', nome: 'Corsa a ginocchia alte', liv: 2, seg: 'ancheDiff', verso: 'alt', amp: 30, vista: 'lato' },
  { id: 'calciata', nome: 'Corsa calciata dietro', liv: 2, seg: 'ginocchiaDiff', verso: 'alt', amp: 35, vista: 'lato' },
  { id: 'stella', nome: 'Salto a stella', liv: 3 },
  { id: 'bruco', nome: 'Camminata del bruco', liv: 3, seg: 'busto', amp: 50, vista: 'lato' },
  { id: 'burpee', nome: 'Burpee', liv: 4, seg: 'busto', amp: 50, vista: 'lato' } ] },
{ id: 'yoga', nome: 'Yoga', tipo: 's', vista: 'fronte', ctrl: [], v: [
  { id: 'yoga-Vrukshasana', nome: "Albero (Vrksasana)", liv: 1, posa: 'albero' },
  { id: 'yoga-BaddhaKonasana', nome: 'Farfalla (Baddha Konasana)', liv: 1, posa: 'farfalla' },
  { id: 'yoga-Downward_dog', nome: 'Cane a testa in giù (Adho Mukha Svanasana)', liv: 2, posa: 'cane', vista: 'lato', ctrl: ['gambeTese'] },
  { id: 'yoga-UtkataKonasana', nome: 'Dea (Utkata Konasana)', liv: 2, posa: 'dea' },
  { id: 'yoga-Veerabhadrasana', nome: 'Guerriero II (Virabhadrasana II)', liv: 2, posa: 'guerriero' },
  { id: 'yoga-Triangle', nome: 'Triangolo (Trikonasana)', liv: 2, posa: 'triangolo', ctrl: ['gambeTese'] },
  { id: 'yoga-ArdhaChandrasana', nome: 'Mezza luna (Ardha Chandrasana)', liv: 4, posa: 'mezzaluna' },
  { id: 'yoga-Natarajasana', nome: 'Danzatore (Natarajasana)', liv: 4, posa: 'danzatore', vista: 'lato' },
  { id: 'yoga-Tadasana', nome: 'Montagna (Tadasana)', liv: 1, posa: 'montagna', ctrl: ['gambeTese'] },
  { id: 'yoga-UrdhvaHastasana', nome: 'Montagna, braccia in alto (Urdhva Hastasana)', liv: 1, posa: 'montagnaSu' },
  { id: 'yoga-Sukhasana', nome: 'Seduta facile (Sukhasana)', liv: 1, posa: 'facile' },
  { id: 'yoga-Balasana', nome: 'Bambino (Balasana)', liv: 1, posa: 'bambino', vista: 'lato' },
  { id: 'yoga-Marjaryasana', nome: 'Gatto e mucca (Marjaryasana, Bitilasana)', liv: 1, posa: 'gattoMucca', vista: 'lato' },
  { id: 'yoga-Bhujangasana', nome: 'Cobra (Bhujangasana)', liv: 2, posa: 'cobra', vista: 'lato' },
  { id: 'yoga-Utkatasana', nome: 'Sedia (Utkatasana)', liv: 2, posa: 'sedia', vista: 'lato' } ] },
{ id: 'anukalana', nome: 'Anukalana', tipo: 'flusso', vista: 'fronte', ctrl: [], v: [
  { id: 'anu-sole', nome: 'Sequenza in 6 fasi (dal Sole al Sole)', liv: 2, fasi: ['fianco', 'guerriero', 'triangolo', 'piediBusto', 'sole'], prof: { pause: [null, 15], scatti: [null, 4], curve: [1.12, null] } },
  { id: 'anu-libera', nome: 'Pratica libera', liv: 2, fasi: ['fianco', 'guerriero', 'triangolo', 'piediBusto', 'sole', 'dea', 'cane', 'plank', 'cobra', 'bambino', 'gattoMucca', 'albero', 'sedia', 'montagnaSu', 'montagna'], prof: { pause: [null, 25], scatti: [null, 4], curve: [1.12, null] } } ] },
{ id: 'taichi', nome: 'Tai chi', tipo: 'flusso', vista: 'fronte', ctrl: [], fasi: ['gallo', 'cavaliere', 'arco', 'colonna'], v: [
  { id: 'tai-colonna', nome: "Abbracciare l'albero (Zhan zhuang)", liv: 1, tipo: 's', posa: 'colonna', ctrl: ['bustoDritto'] },
  { id: 'tai-arco', nome: "Passo dell'arco (Gong bu)", liv: 1, tipo: 's', posa: 'arco', vista: 'lato' },
  { id: 'tai-cavaliere', nome: 'Passo del cavaliere (Ma bu)', liv: 2, tipo: 's', posa: 'cavaliere', ctrl: ['bustoDritto'] },
  { id: 'tai-gallo', nome: "Gallo d'oro su una gamba", liv: 2, tipo: 's', posa: 'gallo', ctrl: ['bustoDritto'] },
  { id: 'tai-sun', nome: 'Forma stile Sun', liv: 1, prof: { altezza: [88, null], oscilla: [null, 12], busto: [null, 20], uniforme: [null, .75], scatti: [null, 3.5], pause: [null, 10], passo: [null, 1.4] } },
  { id: 'tai-hao', nome: 'Forma stile Wu (Hao)', liv: 2, prof: { altezza: [84, null], oscilla: [null, 12], busto: [null, 20], uniforme: [null, .75], scatti: [null, 3.5], pause: [null, 15], passo: [null, 1.5], ampiezza: [null, 1.1] } },
  { id: 'tai-yang', nome: 'Forma stile Yang (anche 24 e 10)', liv: 2, prof: { altezza: [74, 95], oscilla: [null, 15], busto: [null, 20], uniforme: [null, .75], scatti: [null, 3.5], pause: [null, 10], passo: [1.1, null], curve: [1.1, null] } },
  { id: 'tai-wu', nome: 'Forma stile Wu (Jianquan)', liv: 2, prof: { altezza: [78, 97], oscilla: [null, 12], busto: [8, 35], uniforme: [null, .75], scatti: [null, 3.5], pause: [null, 10], ampiezza: [null, 1.2] } },
  { id: 'tai-chen', nome: 'Forma stile Chen', liv: 4, prof: { altezza: [55, 86], busto: [null, 24], uniforme: [.6, null], scatti: [3.5, null], pause: [null, 15], passo: [1.3, null], curve: [1.15, null] } } ] },
{ id: 'animal', nome: 'Animal flow', vista: 'lato', ctrl: [], v: [
  { id: 'af-bestia', nome: 'Bestia, ferma', liv: 1, tipo: 's', posa: 'bestia' },
  { id: 'af-granchio', nome: 'Granchio, fermo', liv: 1, tipo: 's', posa: 'granchio' },
  { id: 'af-scimmia', nome: 'Scimmia, accosciata profonda', liv: 1, tipo: 's', posa: 'scimmia' },
  { id: 'af-carica', nome: 'Bestia caricata e ritorno (Loaded Beast Unload)', liv: 1, seg: 'ginocchio', verso: 'min', amp: 25 },
  { id: 'af-bestia-cammina', nome: 'Bestia che cammina', liv: 2, seg: 'ancheDiff', verso: 'alt', amp: 14 },
  { id: 'af-granchio-allunga', nome: 'Granchio che si allunga (Crab Reach)', liv: 2, seg: 'anca', verso: 'max', amp: 35 },
  { id: 'af-scorpione', nome: 'Scorpione (Scorpion Reach)', liv: 3, seg: 'ancaMax', verso: 'max', amp: 45 },
  { id: 'af-underswitch', nome: 'Da bestia a granchio e ritorno (Underswitch)', liv: 3, seg: 'petto', verso: 'alt', amp: 70 },
  { id: 'af-kick', nome: 'Calcio laterale (Side Kickthrough)', liv: 4, seg: 'ginocchiaDiff', verso: 'alt', amp: 50, vista: 'fronte' },
  { id: 'af-flow', nome: 'Flow libero', liv: 4, tipo: 'flusso', fasi: ['scorpione', 'bestiaCarica', 'bestia', 'granchioSu', 'granchio', 'scimmia', 'cane', 'plank'], prof: { pause: [null, 15], scatti: [null, 5] } } ] }
];
const TUTTI = [];
for (const f of F) for (const v of f.v) TUTTI.push({ tipo: f.tipo || 'rip', seg: f.seg, verso: f.verso, amp: f.amp, vista: f.vista, ctrl: f.ctrl, dove: f.dove, fasi: f.fasi,
  ...(f.id === v.id && f.misura ? { misura: f.misura } : {}), ...v, fam: f.id, famNome: f.nome });
const PER_ID = Object.fromEntries(TUTTI.map(e => [e.id, e]));
const API = { FAMIGLIE: F, TUTTI, PER_ID };
if (typeof module !== 'undefined') module.exports = API; else radice.Esercizi = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
