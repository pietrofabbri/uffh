// GENERATO da strumenti/estrai-catalogo.mjs: non modificare a mano.
var CATALOGO = {
 "pushup-ginocchia": {
  "nome": "Piegamento sulle ginocchia",
  "cat": "spinta",
  "livello": 0,
  "pre": []
 },
 "pushup-standard": {
  "nome": "Piegamento standard",
  "cat": "spinta",
  "livello": 1,
  "pre": [
   "pushup-ginocchia"
  ]
 },
 "superman-wty": {
  "nome": "Superman W-T-Y",
  "cat": "trazione",
  "livello": 0,
  "pre": []
 },
 "band-pull-apart": {
  "nome": "Band pull-apart",
  "cat": "trazione",
  "livello": 1,
  "pre": [
   "superman-wty"
  ]
 },
 "rematore-fascia": {
  "nome": "Rematore con fascia elastica",
  "cat": "trazione",
  "livello": 2,
  "pre": [
   "band-pull-apart"
  ]
 },
 "rematore-un-braccio-fascia": {
  "nome": "Rematore a un braccio con fascia",
  "cat": "trazione",
  "livello": 3,
  "pre": [
   "rematore-fascia"
  ]
 },
 "lat-pulldown-fascia": {
  "nome": "Lat pulldown con fascia",
  "cat": "trazione",
  "livello": 4,
  "pre": [
   "rematore-un-braccio-fascia"
  ]
 },
 "trazione-assistita-fascia": {
  "nome": "Trazione assistita con fascia",
  "cat": "trazione",
  "livello": 5,
  "pre": [
   "lat-pulldown-fascia"
  ]
 },
 "verticale-al-muro": {
  "nome": "Verticale al muro",
  "cat": "equilibrio",
  "livello": 1,
  "pre": [
   "verticale-wall-walk"
  ]
 },
 "verticale-libera": {
  "nome": "Verticale libera",
  "cat": "equilibrio",
  "livello": 4,
  "pre": [
   "verticale-kick-up-al-muro",
   "pushup-standard"
  ]
 },
 "verticale-wall-walk": {
  "nome": "Wall walk",
  "cat": "equilibrio",
  "livello": 0,
  "pre": []
 },
 "verticale-shoulder-taps": {
  "nome": "Verticale al muro con tap alle spalle",
  "cat": "equilibrio",
  "livello": 2,
  "pre": [
   "verticale-al-muro"
  ]
 },
 "verticale-kick-up-al-muro": {
  "nome": "Kick-up in verticale al muro",
  "cat": "equilibrio",
  "livello": 3,
  "pre": [
   "verticale-shoulder-taps"
  ]
 },
 "anche-90-90": {
  "nome": "90/90 transitions",
  "cat": "flessibilita",
  "livello": 0,
  "pre": []
 },
 "loto-half-passivo": {
  "nome": "Half lotus passivo",
  "cat": "flessibilita",
  "livello": 1,
  "pre": [
   "anche-90-90"
  ]
 },
 "loto-half-attivo": {
  "nome": "Half lotus attivo senza mani",
  "cat": "flessibilita",
  "livello": 2,
  "pre": [
   "loto-half-passivo"
  ]
 },
 "loto-assistito": {
  "nome": "Lotus assistito",
  "cat": "flessibilita",
  "livello": 3,
  "pre": [
   "loto-half-attivo"
  ]
 },
 "loto-completo": {
  "nome": "Lotus completo",
  "cat": "flessibilita",
  "livello": 4,
  "pre": [
   "loto-assistito"
  ]
 },
 "spaccata-affondo": {
  "nome": "Affondo profondo e half split",
  "cat": "flessibilita",
  "livello": 0,
  "pre": []
 },
 "spaccata-isometrie": {
  "nome": "Isometrie di spaccata",
  "cat": "flessibilita",
  "livello": 1,
  "pre": [
   "spaccata-affondo"
  ]
 },
 "spaccata-range-profondo": {
  "nome": "Spaccata: range più profondo",
  "cat": "flessibilita",
  "livello": 2,
  "pre": [
   "spaccata-isometrie"
  ]
 },
 "spaccata-assistita": {
  "nome": "Spaccata assistita",
  "cat": "flessibilita",
  "livello": 3,
  "pre": [
   "spaccata-range-profondo"
  ]
 },
 "spaccata-completa": {
  "nome": "Spaccata completa",
  "cat": "flessibilita",
  "livello": 4,
  "pre": [
   "spaccata-assistita"
  ]
 },
 "acrobazie-animal-flow": {
  "nome": "Animal flow (bear, crab, kick-through)",
  "cat": "acrobazie",
  "livello": 0,
  "pre": []
 },
 "acrobazie-cartwheel-prep": {
  "nome": "Cartwheel prep",
  "cat": "acrobazie",
  "livello": 1,
  "pre": [
   "acrobazie-animal-flow"
  ]
 },
 "acrobazie-kick-up-laterale": {
  "nome": "Kick-up laterale controllato",
  "cat": "acrobazie",
  "livello": 2,
  "pre": [
   "acrobazie-cartwheel-prep"
  ]
 },
 "acrobazie-ruota": {
  "nome": "Ruota completa",
  "cat": "acrobazie",
  "livello": 3,
  "pre": [
   "acrobazie-kick-up-laterale"
  ]
 },
 "pike-pushup": {
  "nome": "Piegamento a V (pike push-up)",
  "cat": "spinta",
  "livello": 2,
  "pre": [
   "pushup-standard"
  ]
 },
 "planche-lean": {
  "nome": "Planche lean",
  "cat": "spinta",
  "livello": 2,
  "pre": [
   "pushup-standard"
  ]
 },
 "pike-pushup-rialzato": {
  "nome": "Piegamento a V con piedi rialzati",
  "cat": "spinta",
  "livello": 3,
  "pre": [
   "pike-pushup"
  ]
 },
 "hspu-negativa": {
  "nome": "Handstand push-up negativa al muro",
  "cat": "spinta",
  "livello": 4,
  "pre": [
   "pike-pushup-rialzato",
   "verticale-al-muro"
  ]
 },
 "planche-lean-avanzata": {
  "nome": "Planche lean avanzata",
  "cat": "spinta",
  "livello": 3,
  "pre": [
   "planche-lean"
  ]
 },
 "planche-tuck": {
  "nome": "Tuck planche",
  "cat": "spinta",
  "livello": 4,
  "pre": [
   "planche-lean-avanzata"
  ]
 },
 "hspu-parziale": {
  "nome": "Handstand push-up parziale al muro",
  "cat": "spinta",
  "livello": 5,
  "pre": [
   "hspu-negativa"
  ]
 },
 "hspu-completa": {
  "nome": "Handstand push-up completa al muro",
  "cat": "spinta",
  "livello": 6,
  "pre": [
   "hspu-parziale"
  ]
 },
 "planche-tuck-avanzata": {
  "nome": "Advanced tuck planche",
  "cat": "spinta",
  "livello": 5,
  "pre": [
   "planche-tuck"
  ]
 },
 "planche-una-gamba": {
  "nome": "Planche a una gamba",
  "cat": "spinta",
  "livello": 6,
  "pre": [
   "planche-tuck-avanzata"
  ]
 },
 "planche-straddle": {
  "nome": "Straddle planche",
  "cat": "spinta",
  "livello": 7,
  "pre": [
   "planche-una-gamba"
  ]
 },
 "planche-completa": {
  "nome": "Planche completa",
  "cat": "spinta",
  "livello": 8,
  "pre": [
   "planche-straddle"
  ]
 },
 "squat-assistito": {
  "nome": "Squat assistito",
  "cat": "gambe",
  "livello": 0,
  "pre": []
 },
 "squat-bulgaro": {
  "nome": "Squat bulgaro",
  "cat": "gambe",
  "livello": 1,
  "pre": [
   "squat-assistito"
  ]
 },
 "pistol-squat-su-rialzo": {
  "nome": "Pistol squat su rialzo (box pistol)",
  "cat": "gambe",
  "livello": 2,
  "pre": [
   "squat-bulgaro"
  ]
 },
 "pistol-squat-assistito": {
  "nome": "Pistol squat assistito",
  "cat": "gambe",
  "livello": 3,
  "pre": [
   "pistol-squat-su-rialzo"
  ]
 },
 "pistol-squat-parziale": {
  "nome": "Pistol squat parziale",
  "cat": "gambe",
  "livello": 4,
  "pre": [
   "pistol-squat-assistito"
  ]
 },
 "pistol-squat-negativo": {
  "nome": "Pistol squat negativo",
  "cat": "gambe",
  "livello": 5,
  "pre": [
   "pistol-squat-parziale"
  ]
 },
 "pistol-squat-completo": {
  "nome": "Pistol squat completo",
  "cat": "gambe",
  "livello": 6,
  "pre": [
   "pistol-squat-negativo"
  ]
 },
 "hollow-body-hold": {
  "nome": "Hollow body hold",
  "cat": "coreFrontale",
  "livello": 0,
  "pre": []
 },
 "l-sit-tuck-hold": {
  "nome": "Tuck hold",
  "cat": "coreFrontale",
  "livello": 1,
  "pre": [
   "hollow-body-hold"
  ]
 },
 "l-sit-una-gamba": {
  "nome": "L-sit a una gamba",
  "cat": "coreFrontale",
  "livello": 2,
  "pre": [
   "l-sit-tuck-hold"
  ]
 },
 "l-sit-completo": {
  "nome": "L-sit completo",
  "cat": "coreFrontale",
  "livello": 3,
  "pre": [
   "l-sit-una-gamba"
  ]
 },
 "v-sit": {
  "nome": "V-sit",
  "cat": "coreFrontale",
  "livello": 4,
  "pre": [
   "l-sit-completo"
  ]
 },
 "dragon-flag-negativa": {
  "nome": "Dragon flag negativa",
  "cat": "coreFrontale",
  "livello": 5,
  "pre": [
   "l-sit-completo"
  ]
 },
 "dragon-flag-tenuta-parziale": {
  "nome": "Dragon flag a tenuta parziale",
  "cat": "coreFrontale",
  "livello": 6,
  "pre": [
   "dragon-flag-negativa"
  ]
 },
 "dragon-flag-ginocchia-piegate": {
  "nome": "Dragon flag a ginocchia piegate",
  "cat": "coreFrontale",
  "livello": 7,
  "pre": [
   "dragon-flag-tenuta-parziale"
  ]
 },
 "dragon-flag-completo": {
  "nome": "Dragon flag completo",
  "cat": "coreFrontale",
  "livello": 8,
  "pre": [
   "dragon-flag-ginocchia-piegate"
  ]
 },
 "crow-pose-su-rialzo": {
  "nome": "Crow pose su rialzo",
  "cat": "equilibrio",
  "livello": 5,
  "pre": [
   "pushup-standard"
  ]
 },
 "crow-pose-assistito": {
  "nome": "Crow pose assistito",
  "cat": "equilibrio",
  "livello": 6,
  "pre": [
   "crow-pose-su-rialzo"
  ]
 },
 "crow-pose-completo": {
  "nome": "Crow pose completo",
  "cat": "equilibrio",
  "livello": 7,
  "pre": [
   "crow-pose-assistito"
  ]
 },
 "crane-pose": {
  "nome": "Crane pose",
  "cat": "equilibrio",
  "livello": 8,
  "pre": [
   "crow-pose-completo"
  ]
 },
 "elbow-lever-assistito": {
  "nome": "Elbow lever assistito",
  "cat": "equilibrio",
  "livello": 9,
  "pre": [
   "crow-pose-completo"
  ]
 },
 "elbow-lever-una-gamba": {
  "nome": "Elbow lever a una gamba",
  "cat": "equilibrio",
  "livello": 10,
  "pre": [
   "elbow-lever-assistito"
  ]
 },
 "elbow-lever-completo": {
  "nome": "Elbow lever completo",
  "cat": "equilibrio",
  "livello": 11,
  "pre": [
   "elbow-lever-una-gamba"
  ]
 },
 "estensione-spalle-a-muro": {
  "nome": "Estensione di spalle e schiena a muro",
  "cat": "corePosteriore",
  "livello": 0,
  "pre": []
 },
 "ponte-spalle": {
  "nome": "Ponte da spalle",
  "cat": "corePosteriore",
  "livello": 1,
  "pre": [
   "estensione-spalle-a-muro"
  ]
 },
 "ponte-testa": {
  "nome": "Ponte da testa",
  "cat": "corePosteriore",
  "livello": 2,
  "pre": [
   "ponte-spalle"
  ]
 },
 "ponte-testa-mani-vicine": {
  "nome": "Ponte da testa con mani vicine",
  "cat": "corePosteriore",
  "livello": 3,
  "pre": [
   "ponte-testa"
  ]
 },
 "ponte-completo": {
  "nome": "Ponte completo",
  "cat": "corePosteriore",
  "livello": 4,
  "pre": [
   "ponte-testa-mani-vicine"
  ]
 },
 "ponte-a-muro": {
  "nome": "Ponte a muro",
  "cat": "corePosteriore",
  "livello": 5,
  "pre": [
   "ponte-completo"
  ]
 },
 "ponte-avanzato": {
  "nome": "Ponte avanzato (wheel pose)",
  "cat": "corePosteriore",
  "livello": 6,
  "pre": [
   "ponte-a-muro"
  ]
 },
 "plank-ginocchia-avambracci": {
  "nome": "Plank sulle ginocchia (avambracci)",
  "cat": "bodyline",
  "livello": 0,
  "pre": []
 },
 "plank-avambracci": {
  "nome": "Plank sugli avambracci",
  "cat": "bodyline",
  "livello": 1,
  "pre": [
   "plank-ginocchia-avambracci"
  ]
 },
 "plank-mani": {
  "nome": "Plank sulle mani",
  "cat": "bodyline",
  "livello": 2,
  "pre": [
   "plank-avambracci"
  ]
 },
 "plank-sollevamento-gamba": {
  "nome": "Plank con sollevamento gamba",
  "cat": "bodyline",
  "livello": 3,
  "pre": [
   "plank-mani"
  ]
 },
 "plank-sollevamento-braccio": {
  "nome": "Plank con sollevamento braccio",
  "cat": "bodyline",
  "livello": 4,
  "pre": [
   "plank-sollevamento-gamba"
  ]
 },
 "plank-updown": {
  "nome": "Plank up/down",
  "cat": "bodyline",
  "livello": 5,
  "pre": [
   "plank-sollevamento-braccio"
  ]
 },
 "plank-declinato": {
  "nome": "Plank declinato",
  "cat": "bodyline",
  "livello": 6,
  "pre": [
   "plank-updown"
  ]
 },
 "plank-ginocchio-al-petto": {
  "nome": "Plank con ginocchio al petto",
  "cat": "bodyline",
  "livello": 7,
  "pre": [
   "plank-declinato"
  ]
 },
 "plank-laterale-ginocchio-avambraccio": {
  "nome": "Plank laterale sul ginocchio (avambraccio)",
  "cat": "coreLaterale",
  "livello": 0,
  "pre": []
 },
 "plank-laterale-avambraccio": {
  "nome": "Plank laterale sull'avambraccio",
  "cat": "coreLaterale",
  "livello": 1,
  "pre": [
   "plank-laterale-ginocchio-avambraccio"
  ]
 },
 "plank-laterale-ginocchio-al-petto": {
  "nome": "Plank laterale con ginocchio al petto",
  "cat": "coreLaterale",
  "livello": 2,
  "pre": [
   "plank-laterale-avambraccio"
  ]
 },
 "plank-laterale-abduzione-gamba": {
  "nome": "Plank laterale con abduzione gamba",
  "cat": "coreLaterale",
  "livello": 3,
  "pre": [
   "plank-laterale-ginocchio-al-petto"
  ]
 }
};
if (typeof module !== "undefined") module.exports = CATALOGO;
