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
/* ---- varianti aggiunte il 24/12/2026. Le nuove voci entrano nella famiglia e si riordinano per difficolta'. */
const S = (id, nome, liv, posa, x) => ({ id, nome, liv, tipo: 's', posa, ctrl: [], ...x }), R = (id, nome, liv, seg, verso, amp, x) => ({ id, nome, liv, tipo: 'rip', seg, verso, amp, ...x });
const PIU = {
  squat: [
    { id: 'squat-sedia', nome: 'Squat fino a sfiorare una sedia', liv: 1 }, { id: 'squat-divaricato', nome: 'Squat a gambe larghe (sumo)', liv: 1, vista: 'fronte' }, { id: 'squat-molleggio', nome: 'Squat a molleggio, senza risalire', liv: 2, amp: 14, ctrl: ['profondita'] },
    S('squat-fermo', 'Squat fermo in basso', 2, 'scimmia'), { id: 'squat-spaccata', nome: 'Squat in spaccata (split squat)', liv: 2, amp: 25, ctrl: ['profonditaUna', 'busto30'] }, { id: 'squat-gambero', nome: 'Squat del gambero (shrimp)', liv: 5, amp: 30, ctrl: ['busto55'] } ],
  affondi: [R('gradino-ginocchio', 'Gradino con ginocchio al petto', 2, 'anca', 'min', 25, { ctrl: ['busto30'] })],
  cerniera: [R('stacco-impulso', 'Slancio dell\'anca in piedi (senza peso)', 1, 'anca', 'min', 30)],
  ponte: [
    { id: 'ponte-rana', nome: 'Ponte della rana, piante unite', liv: 1, ctrl: [], amp: 12 }, R('ponte-marcia', 'Ponte con marcia', 2, 'ancheDiff', 'alt', 25, { ctrl: [] }), { id: 'hip-thrust-uno', nome: 'Hip thrust su una gamba', liv: 4, seg: 'ancaMax' } ],
  femorali: [R('femorali-scivola', 'Talloni che scivolano dal ponte (leg curl)', 3, 'ginocchio', 'min', 40, { ctrl: [] })],
  piegamenti: [
    { id: 'piegamenti-muro', nome: 'Al muro, in piedi', liv: 1, dove: null }, { id: 'piegamenti-stacco', nome: 'Con mani staccate in basso', liv: 2 }, { id: 'piegamenti-orologio', nome: 'Girando in cerchio (orologio)', liv: 3 }, { id: 'piegamenti-ruota', nome: 'Con apertura in plank laterale', liv: 3, dove: null, ctrl: ['profonditaBraccia', 'distesoGom'] },
    { id: 'piegamenti-hindu', nome: 'Hindu, dal cane al cobra', liv: 3, ctrl: ['distesoGom'], amp: 25 }, { id: 'piegamenti-tricipiti', nome: 'Estensioni dei tricipiti a corpo libero', liv: 3, dove: null, ctrl: ['distesoGom'] }, { id: 'piegamenti-salto', nome: 'Pliometrici, con stacco', liv: 4, ctrl: ['distesoGom', 'linea'] },
    { id: 'piegamenti-arciere', nome: 'Arciere', liv: 4, seg: 'gomitoMin', ctrl: ['linea'] }, { id: 'piegamenti-planche', nome: 'Pseudo planche, mani ai fianchi', liv: 4 }, { id: 'piegamenti-un-braccio', nome: 'Su un braccio', liv: 5, ctrl: ['linea'] } ],
  verticale: [
    { id: 'pike-piedi-alti', nome: 'Pike con i piedi su un rialzo', liv: 3, ctrl: ['profonditaBraccia', 'distesoGom', 'bacinoAlto'] }, R('verticale-cammina', 'Camminata al muro (wall walk)', 4, 'busto', 'max', 45, { ctrl: [] }), S('verticale-libera', 'Verticale libera', 5, 'verticale', { ctrl: ['linea'] }) ],
  tirate: [
    R('scapole-sbarra', 'Trazioni di scapole', 1, 'maniSu', 'min', 6, { ctrl: ['distesoGom'] }), { id: 'trazioni-negative', nome: 'Trazioni negative, scendi piano', liv: 3, ctrl: ['distesoGom'] }, { id: 'trazioni-neutre', nome: 'Trazioni a presa neutra', liv: 4 }, { id: 'trazioni-larghe', nome: 'Trazioni larghe', liv: 4 },
    { id: 'trazioni-elle', nome: 'Trazioni a L, gambe tese avanti', liv: 5 }, { id: 'trazioni-arciere', nome: 'Trazioni arciere', liv: 5, seg: 'gomitoMin', ctrl: [] }, R('muscle-up', 'Muscle-up', 5, 'maniSu', 'min', 70, { ctrl: [] }) ],
  plank: [
    S('plank-tese', 'Plank a braccia tese', 1, 'plankAlto', { ctrl: ['linea'] }), R('plank-jack', 'Plank con salto a gambe aperte', 2, 'cosce', 'max', 12, { ctrl: ['linea'], vista: 'tre quarti' }), R('plank-gamba', 'Plank con gamba sollevata', 2, 'ancheDiff', 'alt', 12, { ctrl: ['linea'] }), R('plank-ragno', 'Plank del ragno, ginocchio al gomito', 2, 'ancheDiff', 'alt', 30, { ctrl: [] }),
    R('plank-su-giu', 'Plank su e giù, da gomiti a mani', 3, 'gomito', 'min', 40, { ctrl: ['linea'] }), R('plank-pike', 'Plank con bacino al soffitto', 3, 'anca', 'min', 22, { ctrl: [] }), R('plank-groiner', 'Piedi alle mani a salti', 3, 'anca', 'min', 45, { ctrl: [] }), S('plank-opposti', 'Plank, braccio e gamba opposti sollevati', 3, 'plankAlto', {}), S('plank-stella', 'Plank laterale a stella', 4, 'plankLato', { vista: 'fronte' }) ],
  addome: [
    R('talloni-tocco', 'Tocca i talloni a lati alterni', 1, 'maniFianco', 'alt', 14, { vista: 'tre quarti' }), { id: 'crunch-raccolto', nome: 'Crunch con ginocchia al petto', liv: 1, seg: 'busto', amp: 8 }, { id: 'crunch-incrociato', nome: 'Crunch incrociato, gomito al ginocchio', liv: 2, amp: 25 }, { id: 'crunch-laterale', nome: 'Crunch laterale', liv: 2, seg: 'busto', amp: 8 }, { id: 'tocca-punte', nome: 'Tocca le punte, gambe in alto', liv: 2, seg: 'busto', amp: 9 },
    { id: 'gambe-seduto', nome: 'Ginocchia al petto da terra', liv: 2, amp: 40 }, { id: 'libro-laterale', nome: 'A libro sul fianco', liv: 2, amp: 25 }, { id: 'crunch-doppio', nome: 'Crunch doppio, apri e chiudi', liv: 3, amp: 45 }, { id: 'rotolata-v', nome: 'Rotolata con V-sit', liv: 3, amp: 40 }, R('scivolata', 'Scivolata in avanti (rollout con asciugamano)', 4, 'spalle', 'max', 40, {}),
    { id: 'ginocchia-sbarra', nome: 'Ginocchia al petto alla sbarra', liv: 3, amp: 40 }, { id: 'pike-sbarra', nome: 'Punte alla sbarra', liv: 5, amp: 70, ctrl: ['gambeTese'] }, R('dragon-flag', 'Dragon flag', 5, 'busto', 'max', 35, {}) ],
  schiena: [
    R('iperestensione', 'Estensioni della schiena, gambe ferme', 1, 'anca', 'max', 20), R('ytw', 'Y, T, W da prono', 2, 'spalle', 'max', 30), S('locusta', 'Locusta, braccia indietro', 2, 'locusta'), R('nuotatore', 'Nuotatore', 2, 'ancheDiff', 'alt', 7), R('angelo-prono', 'Angeli della neve da prono', 2, 'spalle', 'max', 55) ],
  polpacci: [R('pogo', 'Saltelli sulle punte (pogo)', 2, 'tallone', 'max', 12, { ctrl: ['ginocchiaTese'] })],
  glutei: [
    R('gamba-laterale', 'Slancio laterale in piedi', 1, 'cosce', 'max', 20, { vista: 'fronte' }), R('gamba-fianco', 'Alzata laterale sul fianco', 1, 'cosce', 'max', 18, { vista: 'fronte' }), R('gamba-avanti', 'Slancio avanti e dietro in piedi', 1, 'cosce', 'max', 30), R('gamba-incrocio', 'Adduzione in piedi, gamba che incrocia', 1, 'cosce', 'max', 14, { vista: 'fronte' }), R('gamba-dietro', 'Alzata della gamba tesa in quadrupedia', 2, 'ancaMax', 'max', 30), R('arcobaleno', 'Arcobaleno in quadrupedia', 2, 'ancaMax', 'max', 20) ],
  cardio: [
    R('step-jack', 'Jumping jack senza salto', 1, 'spalle', 'max', 45), R('boxe', 'Boxe a vuoto', 1, 'gomitiDiff', 'alt', 40, { vista: 'tre quarti' }), R('pattinatore', 'Pattinatore', 2, 'ancheDiff', 'alt', 18), R('squat-jack', 'Squat jack', 2, 'ginocchio', 'min', 30), R('sprawl', 'Sprawl', 3, 'busto', 'max', 45, { vista: 'lato' }),
    R('squat-rana', 'Salti della rana', 3, 'ginocchio', 'min', 35, { vista: 'lato' }), R('salto-lungo', 'Salto in lungo da fermo', 3, 'ginocchio', 'min', 30, { vista: 'lato' }), R('salto-scatola', 'Salto su un rialzo', 3, 'ginocchio', 'min', 30, { vista: 'lato' }), R('balzo-laterale', 'Balzi laterali', 3, 'ginocchio', 'min', 25), R('salto-ginocchia', 'Salto con ginocchia al petto', 4, 'anca', 'min', 40, { vista: 'lato' }) ],
  yoga: [
    S('yoga-VirabhadrasanaI', 'Guerriero I (Virabhadrasana I)', 2, 'guerriero1', { vista: 'lato' }), S('yoga-VirabhadrasanaIII', 'Guerriero III (Virabhadrasana III)', 3, 'guerriero3', { vista: 'lato' }), S('yoga-Parsvakonasana', 'Fianco allungato (Parsvakonasana)', 3, 'fianco', {}), S('yoga-Navasana', 'Barca (Navasana)', 3, 'barca', { vista: 'lato' }), S('yoga-Paschimottanasana', 'Pinza seduta (Paschimottanasana)', 2, 'pinza', { vista: 'lato' }),
    S('yoga-SetuBandha', 'Ponte (Setu Bandha)', 1, 'ponteFermo', { vista: 'lato' }), S('yoga-UrdhvaDhanurasana', 'Ruota (Urdhva Dhanurasana)', 5, 'ruota', { vista: 'lato' }), S('yoga-Bakasana', 'Corvo (Bakasana)', 4, 'corvo', { vista: 'lato' }), S('yoga-Salabhasana', 'Locusta (Salabhasana)', 2, 'locusta', { vista: 'lato' }) ] };
F.push({ id: 'calistenia', nome: 'Calistenia, tenute', tipo: 's', vista: 'lato', ctrl: [], v: [
  { id: 'cal-tuck', nome: 'L-sit raccolto (tuck)', liv: 2, posa: 'tuck', misura: 'tuck' }, { id: 'cal-lsit', nome: 'L-sit', liv: 4, posa: 'lsit', ctrl: ['gambeTese'] }, { id: 'cal-planche-avanti', nome: 'Planche lean, peso oltre le mani', liv: 3, posa: 'plancheAvanti' }, { id: 'cal-planche-tuck', nome: 'Planche raccolta', liv: 5, posa: 'plancheTuck' },
  { id: 'cal-front-tuck', nome: 'Front lever raccolto', liv: 4, posa: 'frontTuck' }, { id: 'cal-front', nome: 'Front lever', liv: 5, posa: 'front', ctrl: ['gambeTese'] } ] });
F.push({ id: 'mobilita', nome: 'Mobilità e allungamento', vista: 'lato', ctrl: [], v: [
  R('mob-piedi', 'Piegamento verso i piedi', 1, 'anca', 'min', 50), R('mob-laterale', 'Inclinazione laterale in piedi', 1, 'busto', 'max', 14, { vista: 'fronte' }), R('mob-rotazione', 'Rotazione del torace in quadrupedia', 1, 'giro', 'max', 18), R('mob-rana', 'Dondolio della rana', 1, 'anca', 'min', 20), R('mob-anche90', 'Anche 90-90, da un lato all\'altro', 2, 'torsione', 'alt', 18, { vista: 'fronte' }),
  R('mob-gamba-incrocio', 'Gamba tesa incrociata da supino', 1, 'cosce', 'max', 30), S('mob-flessori', 'Affondo basso per i flessori dell\'anca', 1, 'affondoBasso'), S('mob-pinza', 'Pinza seduta, gambe tese', 2, 'pinza', { ctrl: ['gambeTese'] }), S('mob-squat', 'Accosciata profonda', 2, 'scimmia'), S('mob-farfalla', 'Farfalla', 1, 'farfalla', { vista: 'fronte' }) ] });
for (const f of F) { if (PIU[f.id]) f.v = f.v.concat(PIU[f.id]); if (f.id !== 'yoga') f.v = f.v.map((v, i) => [v, i]).sort((a, b) => a[0].liv - b[0].liv || a[1] - b[1]).map(x => x[0]); }
const TUTTI = [];
for (const f of F) for (const v of f.v) TUTTI.push({ tipo: f.tipo || 'rip', seg: f.seg, verso: f.verso, amp: f.amp, vista: f.vista, ctrl: f.ctrl, dove: f.dove, fasi: f.fasi,
  ...(f.id === v.id && f.misura ? { misura: f.misura } : {}), ...v, fam: f.id, famNome: f.nome });
const PER_ID = Object.fromEntries(TUTTI.map(e => [e.id, e]));
const API = { FAMIGLIE: F, TUTTI, PER_ID };
if (typeof module !== 'undefined') module.exports = API; else radice.Esercizi = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
