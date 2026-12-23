/* movimenti.js — ogni azione muscolare come movimento vero di una giuntura: da una posa (a) a un'altra (b), in gradi.
   Il muscolo si accorcia andando da a verso b. Senza lato = tutti e due i lati; con L o R in fondo, solo quello.
   cam: [azimut, altezza] in gradi (0 = da davanti, 90 = dal lato del muscolo, 180 = da dietro). */
(function (radice) {
'use strict';
const MOVIMENTI = {
  /* anca */
  ancaFle: { nome: "Flessione dell'anca", cosa: 'porta la coscia in avanti e in alto', a: { ancaFle: -8, ginFle: 4 }, b: { ancaFle: 95, ginFle: 80 }, solo: 1, cam: [65, 5] },
  ancaFleI: { nome: "Inizio della flessione dell'anca", cosa: 'stacca la coscia in avanti nei primi 45 gradi', a: { ancaFle: -14, ginFle: 4 }, b: { ancaFle: 45, ginFle: 35 }, solo: 1, cam: [40, 5] },
  ancaFleT: { nome: "Flessione dell'anca a gamba tesa", cosa: 'solleva la gamba dritta in avanti', a: { ancaFle: -12, ginFle: 3 }, b: { ancaFle: 72, ginFle: 3 }, solo: 1, cam: [65, 5] },
  ancaEst: { nome: "Estensione dell'anca", cosa: 'porta la coscia indietro', a: { ancaFle: 60, ginFle: 20 }, b: { ancaFle: -16, ginFle: 8 }, solo: 1, cam: [110, 5] },
  ancaAbd: { nome: "Abduzione dell'anca", cosa: 'allarga la gamba di lato', a: { ancaAbd: -4 }, b: { ancaAbd: 40 }, solo: 1, cam: [150, 5] },
  ancaAdd: { nome: "Adduzione dell'anca", cosa: "riporta la gamba verso l'altra", a: { ancaAbd: 42 }, b: { ancaAbd: -6 }, solo: 1, cam: [15, 0] },
  ancaRex: { nome: "Rotazione esterna dell'anca", cosa: 'gira la coscia in fuori', a: { ancaRot: -28 }, b: { ancaRot: 42 }, solo: 1, cam: [160, 5] },
  ancaRin: { nome: "Rotazione interna dell'anca", cosa: 'gira la coscia in dentro', a: { ancaRot: 25, ancaFle: 70, ginFle: 75 }, b: { ancaRot: -30, ancaFle: 70, ginFle: 75 }, solo: 1, cam: [75, 15] },
  /* ginocchio */
  ginFle: { nome: 'Flessione del ginocchio', cosa: 'piega il ginocchio e porta il tallone verso il gluteo', a: { ginFle: 0 }, b: { ginFle: 118 }, solo: 1, cam: [125, 0] },
  ginEst: { nome: 'Estensione del ginocchio', cosa: 'raddrizza il ginocchio', a: { ancaFle: 70, ginFle: 100 }, b: { ancaFle: 70, ginFle: 0 }, solo: 1, cam: [55, 5] },
  ginRin: { nome: 'Rotazione interna della tibia', cosa: 'a ginocchio piegato, gira la gamba in dentro', a: { ancaFle: 30, ginFle: 70, ginRot: 25 }, b: { ancaFle: 30, ginFle: 70, ginRot: -22 }, solo: 1, cam: [150, 0] },
  ginRex: { nome: 'Rotazione esterna della tibia', cosa: 'a ginocchio piegato, gira la gamba in fuori', a: { ancaFle: 30, ginFle: 70, ginRot: -22 }, b: { ancaFle: 30, ginFle: 70, ginRot: 30 }, solo: 1, cam: [120, 0] },
  /* caviglia e piede */
  cavPla: { nome: 'Flessione plantare', cosa: 'spinge il piede in basso, come per stare in punta', a: { cavDor: 18 }, b: { cavDor: -42 }, solo: 1, cam: [120, 0] },
  cavDor: { nome: 'Flessione dorsale', cosa: 'tira la punta del piede verso la tibia', a: { cavDor: -35 }, b: { cavDor: 20 }, solo: 1, cam: [50, 5] },
  pieInv: { nome: 'Inversione del piede', cosa: "gira la pianta verso l'interno", a: { pieInv: -16 }, b: { pieInv: 28 }, solo: 1, cam: [-20, 5] },
  pieEve: { nome: 'Eversione del piede', cosa: "gira la pianta verso l'esterno", a: { pieInv: 28 }, b: { pieInv: -16 }, solo: 1, cam: [80, 5] },
  ditapFle: { nome: 'Flessione delle dita del piede', cosa: 'piega le dita verso la pianta', a: { ditapEst: 25 }, b: { ditapEst: -35 }, solo: 1, cam: [100, -8] },
  ditapEst: { nome: 'Estensione delle dita del piede', cosa: 'solleva le dita', a: { ditapEst: -30 }, b: { ditapEst: 45 }, solo: 1, cam: [50, 25] },
  ditapApr: { nome: 'Apertura delle dita del piede', cosa: 'allarga le dita', a: { ditapApr: -4 }, b: { ditapApr: 14 }, solo: 1, cam: [20, 45] },
  ditapChi: { nome: 'Chiusura delle dita del piede', cosa: 'riavvicina le dita', a: { ditapApr: 14 }, b: { ditapApr: -4 }, solo: 1, cam: [20, -30] },
  allFle: { nome: "Flessione dell'alluce", cosa: "spinge l'alluce contro il pavimento", a: { allEst: 45 }, b: { allEst: -30 }, solo: 1, cam: [-70, -8] },
  allEst: { nome: "Estensione dell'alluce", cosa: "solleva l'alluce", a: { allEst: -25 }, b: { allEst: 60 }, solo: 1, cam: [30, 20] },
  allAbd: { nome: "Abduzione dell'alluce", cosa: "allontana l'alluce dalle altre dita", a: { allAbd: -8 }, b: { allAbd: 16 }, solo: 1, cam: [-50, 15] },
  allAdd: { nome: "Adduzione dell'alluce", cosa: "avvicina l'alluce alle altre dita", a: { allAbd: 14 }, b: { allAbd: -10 }, solo: 1, cam: [10, -40] },
  /* scapola */
  scaEle: { nome: 'Elevazione della scapola', cosa: 'alza la spalla verso l\'orecchio', a: { scaEle: -6 }, b: { scaEle: 26 }, cam: [165, 8] },
  scaDep: { nome: 'Depressione della scapola', cosa: 'abbassa la spalla', a: { scaEle: 22 }, b: { scaEle: -8 }, cam: [150, 5] },
  scaRet: { nome: 'Retrazione della scapola', cosa: 'avvicina le scapole tra loro', a: { scaPro: 24 }, b: { scaPro: -20 }, cam: [170, 10] },
  scaPro: { nome: 'Protrazione della scapola', cosa: 'porta la spalla in avanti, allontanando le scapole', a: { scaPro: -18, spaFle: 88 }, b: { scaPro: 26, spaFle: 88 }, cam: [75, 10] },
  scaRsu: { nome: 'Rotazione della scapola verso l\'alto', cosa: 'gira la scapola perché il braccio possa salire', a: { scaSu: 5, spaAbd: 30 }, b: { scaSu: 55, spaAbd: 165, scaEle: 6 }, cam: [165, 5] },
  scaRgi: { nome: 'Rotazione della scapola verso il basso', cosa: 'riporta giù la scapola quando il braccio scende', a: { scaSu: 50, spaAbd: 150, scaEle: 0 }, b: { scaSu: -8, spaAbd: 0, scaEle: 6, scaPro: -8 }, cam: [165, 5] },
  /* spalla */
  spaFle: { nome: 'Flessione della spalla', cosa: 'porta il braccio in avanti e in alto', a: { spaFle: -20 }, b: { spaFle: 110, scaSu: 28 }, cam: [55, 8] },
  spaEst: { nome: 'Estensione della spalla', cosa: 'tira il braccio indietro', a: { spaFle: 120, scaSu: 32 }, b: { spaFle: -35 }, cam: [130, 5] },
  spaAbd: { nome: 'Abduzione della spalla', cosa: 'solleva il braccio di lato', a: { spaAbd: 0 }, b: { spaAbd: 100, scaSu: 28 }, cam: [140, 8] },
  spaAdd: { nome: 'Adduzione della spalla', cosa: 'riporta il braccio verso il fianco', a: { spaAbd: 130, scaSu: 40 }, b: { spaAbd: 0 }, cam: [150, 5] },
  spaRin: { nome: 'Rotazione interna della spalla', cosa: "gira il braccio in dentro", a: { spaAbd: 12, gomFle: 90, spaRot: 45 }, b: { spaAbd: 12, gomFle: 90, spaRot: -60 }, cam: [20, 15] },
  spaRex: { nome: 'Rotazione esterna della spalla', cosa: 'gira il braccio in fuori', a: { spaAbd: 12, gomFle: 90, spaRot: -55 }, b: { spaAbd: 12, gomFle: 90, spaRot: 60 }, cam: [165, 10] },
  spaAor: { nome: 'Adduzione orizzontale', cosa: 'porta il braccio davanti al petto, come in un abbraccio', a: { spaAbd: 82, spaAor: -28, scaSu: 24, scaPro: -14 }, b: { spaAbd: 82, spaAor: 112, scaSu: 24, scaPro: 10 }, cam: [15, 20] },
  spaAbo: { nome: 'Abduzione orizzontale', cosa: 'apre il braccio indietro', a: { spaAbd: 82, spaAor: 105, scaSu: 24, scaPro: 10 }, b: { spaAbd: 82, spaAor: -28, scaSu: 24, scaPro: -14 }, cam: [165, 20] },
  /* gomito e avambraccio */
  gomFle: { nome: 'Flessione del gomito', cosa: 'piega il gomito', a: { gomFle: 0 }, b: { gomFle: 135 }, cam: [55, 5] },
  gomEst: { nome: 'Estensione del gomito', cosa: 'raddrizza il gomito', a: { gomFle: 130 }, b: { gomFle: 0 }, cam: [135, 5] },
  avaPro: { nome: "Pronazione dell'avambraccio", cosa: 'gira il palmo verso il basso', a: { gomFle: 80, avaPro: 0 }, b: { gomFle: 80, avaPro: 145 }, cam: [35, 25] },
  avaSup: { nome: "Supinazione dell'avambraccio", cosa: "gira il palmo verso l'alto", a: { gomFle: 80, avaPro: 145 }, b: { gomFle: 80, avaPro: 0 }, cam: [45, 25] },
  /* polso e dita */
  polFle: { nome: 'Flessione del polso', cosa: 'piega la mano verso il palmo', a: { gomFle: 30, polFle: -55 }, b: { gomFle: 30, polFle: 65 }, cam: [35, 5] },
  polEst: { nome: 'Estensione del polso', cosa: 'piega la mano verso il dorso', a: { gomFle: 30, polFle: 60 }, b: { gomFle: 30, polFle: -58 }, cam: [140, 5] },
  polRad: { nome: 'Deviazione radiale', cosa: 'inclina la mano verso il pollice', a: { gomFle: 30, polRad: -28 }, b: { gomFle: 30, polRad: 18 }, cam: [40, 5] },
  polUln: { nome: 'Deviazione ulnare', cosa: 'inclina la mano verso il mignolo', a: { gomFle: 30, polRad: 18 }, b: { gomFle: 30, polRad: -30 }, cam: [170, 5] },
  ditFle: { nome: 'Flessione delle dita', cosa: 'chiude il pugno', a: { gomFle: 30, ditFle: -5 }, b: { gomFle: 30, ditFle: 88 }, cam: [35, 5] },
  ditEst: { nome: 'Estensione delle dita', cosa: 'apre la mano', a: { gomFle: 30, ditFle: 85 }, b: { gomFle: 30, ditFle: -8 }, cam: [150, 5] },
  ditLum: { nome: 'Nocche piegate, dita dritte', cosa: 'piega le nocche tenendo le dita tese', a: { gomFle: 30, ditNoc: -8, ditPip: 45 }, b: { gomFle: 30, ditNoc: 78, ditPip: 0 }, cam: [35, 5] },
  ditApr: { nome: 'Apertura delle dita', cosa: 'allarga le dita a ventaglio', a: { gomFle: 30, ditApr: -3 }, b: { gomFle: 30, ditApr: 17 }, cam: [160, 5] },
  ditChi: { nome: 'Chiusura delle dita', cosa: 'riavvicina le dita', a: { gomFle: 30, ditApr: 17 }, b: { gomFle: 30, ditApr: -3 }, cam: [10, 5] },
  polliceFle: { nome: 'Flessione del pollice', cosa: 'piega il pollice verso il palmo', a: { gomFle: 30, polliceFle: -10 }, b: { gomFle: 30, polliceFle: 55 }, cam: [20, 5] },
  polliceEst: { nome: 'Estensione del pollice', cosa: 'raddrizza il pollice, come per fare autostop', a: { gomFle: 30, polliceFle: 50 }, b: { gomFle: 30, polliceFle: -18 }, cam: [120, 5] },
  polliceAbd: { nome: 'Abduzione del pollice', cosa: 'stacca il pollice dal palmo, in avanti', a: { gomFle: 30, polliceAbd: -8 }, b: { gomFle: 30, polliceAbd: 38 }, cam: [70, 5] },
  polliceAdd: { nome: 'Adduzione del pollice', cosa: "riavvicina il pollice all'indice", a: { gomFle: 30, polliceAbd: 30, polliceAdd: -12 }, b: { gomFle: 30, polliceAbd: 0, polliceAdd: 14 }, cam: [10, 5] },
  polliceOpp: { nome: 'Opposizione del pollice', cosa: 'porta il pollice davanti alle altre dita', a: { gomFle: 30 }, b: { gomFle: 30, polliceOpp: 48 }, cam: [20, 5] },
  /* tronco */
  troFle: { nome: 'Flessione del tronco', cosa: 'curva il busto in avanti', a: { troFle: -18 }, b: { troFle: 58, colFle: 15 }, cam: [50, 5] },
  troEst: { nome: 'Estensione del tronco', cosa: 'raddrizza e inarca la schiena', a: { troFle: 58, colFle: 20 }, b: { troFle: -28, colFle: -10 }, cam: [140, 5] },
  troLat: { nome: 'Inclinazione laterale', cosa: 'piega il busto dal suo lato', a: { troLat: -28 }, b: { troLat: 32 }, cam: [150, 5] },
  troRotO: { nome: 'Rotazione dallo stesso lato', cosa: 'gira il busto verso il proprio lato', a: { troRot: -38 }, b: { troRot: 38 }, cam: [35, 5] },
  troRotC: { nome: 'Rotazione dal lato opposto', cosa: "gira il busto verso l'altro lato", a: { troRot: 38 }, b: { troRot: -38 }, cam: [40, 5] },
  addome: { nome: "Compressione dell'addome", cosa: 'tira la pancia in dentro', a: { addome: -.35 }, b: { addome: 1 }, cam: [55, 5] },
  inspira: { nome: 'Inspirazione', cosa: 'allarga il torace e fa entrare aria', a: { respiro: 0 }, b: { respiro: 1 }, cam: [35, 5] },
  espira: { nome: 'Espirazione forzata', cosa: 'abbassa le coste e fa uscire aria', a: { respiro: 1 }, b: { respiro: -.25 }, cam: [35, 5] },
  /* collo e testa */
  colFle: { nome: 'Flessione del collo', cosa: 'porta il mento verso il petto', a: { colFle: -35 }, b: { colFle: 48 }, cam: [50, 0] },
  colEst: { nome: 'Estensione del collo', cosa: 'porta la testa indietro', a: { colFle: 48 }, b: { colFle: -48 }, cam: [150, 5] },
  colLat: { nome: 'Inclinazione del collo', cosa: "porta l'orecchio verso la spalla dello stesso lato", a: { colLat: -34 }, b: { colLat: 38 }, cam: [150, 5] },
  colRotO: { nome: 'Rotazione della testa, stesso lato', cosa: 'gira la testa verso il proprio lato', a: { colRot: -65 }, b: { colRot: 65 }, cam: [160, 5] },
  colRotC: { nome: 'Rotazione della testa, lato opposto', cosa: "gira la testa verso l'altro lato", a: { colRot: 65 }, b: { colRot: -65 }, cam: [50, 5] },
  capFle: { nome: 'Cenno del sì, in avanti', cosa: 'inclina la testa sulla prima vertebra', a: { capFle: -14 }, b: { capFle: 14 }, cam: [70, 0] },
  capEst: { nome: 'Cenno del sì, indietro', cosa: 'solleva il mento sulla prima vertebra', a: { capFle: 14 }, b: { capFle: -16 }, cam: [150, 0] },
  ioideSu: { nome: "Sollevamento dell'osso ioide", cosa: 'alza la gola, come quando deglutisci', a: { ioide: 0 }, b: { ioide: .013 }, cam: [45, -12] },
  ioideGiu: { nome: "Abbassamento dell'osso ioide", cosa: 'riporta giù la gola dopo la deglutizione', a: { ioide: .013 }, b: { ioide: -.006 }, cam: [35, 0] },
  manSu: { nome: 'Chiusura della mandibola', cosa: 'stringe i denti', a: { bocca: 28 }, b: { bocca: 0 }, cam: [65, 0] },
  manGiu: { nome: 'Apertura della mandibola', cosa: 'apre la bocca', a: { bocca: 0 }, b: { bocca: 26 }, cam: [50, -18] },
  manPro: { nome: 'Protrusione della mandibola', cosa: 'porta la mandibola in avanti', a: { manAvanti: 0 }, b: { manAvanti: .008, bocca: 8 }, cam: [70, -10] },
  /* occhi: solo quello del lato scelto, per vedere bene il singolo muscolo */
  occSu: { nome: "Sguardo in alto", cosa: "gira l'occhio verso l'alto", a: { occSu: -28 }, b: { occSu: 28 }, cam: [60, 10] },
  occGiu: { nome: 'Sguardo in basso', cosa: "gira l'occhio verso il basso", a: { occSu: 25 }, b: { occSu: -32 }, cam: [60, 10] },
  occGiuD: { nome: 'Sguardo in basso, a occhio in dentro', cosa: "abbassa l'occhio quando guardi verso il naso, come per leggere", a: { occSu: 25, occFuo: -28 }, b: { occSu: -32, occFuo: -28 }, cam: [40, 25] },
  occDen: { nome: 'Sguardo verso il naso', cosa: "gira l'occhio in dentro", a: { occFuo: 32 }, b: { occFuo: -35 }, cam: [-25, 30] },
  occFuo: { nome: 'Sguardo in fuori', cosa: "gira l'occhio verso la tempia", a: { occFuo: -32 }, b: { occFuo: 35 }, cam: [70, 20] },
  /* muscoli della pelle, della gola e del pavimento pelvico: si contraggono sul posto */
  contrae: { nome: 'Contrazione', cosa: 'si accorcia sul posto, senza muovere ossa', a: {}, b: {}, cam: [35, 0] },
};
if (typeof module !== 'undefined') module.exports = MOVIMENTI; radice.MOVIMENTI = MOVIMENTI;
})(typeof window !== 'undefined' ? window : globalThis);
