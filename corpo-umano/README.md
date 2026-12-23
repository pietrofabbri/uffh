# Muscoli al lavoro

Un corpo con scheletro e 232 muscoli per lato (contando a parte i singoli capi). Si tocca un muscolo e lo si vede lavorare: le ossa si muovono, il muscolo si accorcia tra i suoi attacchi, i tendini scorrono, chi si oppone si allunga. Si apre `index.html` da un server qualsiasi; non c'è compilazione.

| File | Cosa fa |
|---|---|
| `atlante-dati.js` | generato: ossa, muscoli, pesi, linee di fibra, giunture (vedi `LICENZA-DATI.md`) |
| `rig.js` | scheletro mobile e meccanica dei muscoli, senza disegno (gira anche in Node) |
| `movimenti.js` | ogni azione muscolare come passaggio da una posa a un'altra, in gradi |
| `disegno.js` | shader, scelta col tocco, telecamera |
| `app.js`, `index.html` | interfaccia |
| `strumenti/muscoli.txt` | nome italiano, gruppo, origine, inserzione, azioni, nota di ogni muscolo: **qui si correggono i testi** |
| `strumenti/attacchi.txt` | su quali ossa nasce e finisce ogni muscolo |
| `strumenti/estrai-zanatomy.py`, `costruisci-atlante.py` | dal file Blender di Z-Anatomy ad `atlante-dati.js` |
| `strumenti/verifica.cjs` | controlla che ogni muscolo si accorci davvero in ogni azione dichiarata |

## Come funziona un muscolo

1. **Attacchi**: dalle impronte di origine e inserzione di Z-Anatomy; dove mancano, dalle ossa indicate in `attacchi.txt`.
2. **Fibre**: un campo armonico (0 all'origine, 1 all'inserzione) sulla superficie dà la direzione; 6 linee per muscolo, 21 nodi l'una.
3. **Pelle**: ogni vertice segue le ossa vicine; un segmento non trascina mai ciò che sta a monte della sua giuntura.
4. **Corda**: dove il muscolo salta una giuntura (bicipite al gomito, ischiocrurali al ginocchio, trapezio sulla scapola) la linea si tende tra i due estremi.
5. **Tendini**: restano lunghi uguali; è il ventre che si accorcia e si ingrossa. La percentuale mostrata è quella dell'intero muscolo, tendini compresi.

## Rigenerare

    pip install bpy numpy scipy fast-simplification
    python3 strumenti/estrai-zanatomy.py Startup.blend tutto.pkl
    python3 strumenti/costruisci-atlante.py tutto.pkl atlante-dati.js TA2.csv
    node strumenti/verifica.cjs        # 277 azioni, 0 problemi

`Startup.blend` e `TA2.csv` stanno nel repo di Z-Anatomy (The-blend).

## Limiti noti

- Intercostali: si accorciano di decimi di millimetro, nel modello non si vede (esclusi dalla verifica).
- Obliqui dell'addome: in rotazione (esterno) e in inclinazione (interno) si accorcia solo una parte delle fibre, come nel corpo.
- Muscoli della pelle, della gola e del pavimento pelvico: contrazione schematica sul posto.
- Gran dorsale e trapezio basso: la rotazione interna dell'omero e la rotazione della scapola sono descritte nel testo, non animate.
