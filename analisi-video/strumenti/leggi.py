"""leggi.py USCITA FILE... [--secondi N] [--chrome PERCORSO] — legge i 33 punti del corpo da video o foto (8 fotogrammi al secondo) e scrive USCITA/nome.json.
Serve: ffmpeg, playwright con Chrome, modello/ (prepara-modello.sh). Poi: node strumenti/guarda.cjs USCITA/nome.json [esercizio]
Usa la stessa libreria della pagina. IMPORTANTE: prima di ogni file e ogni 20 fotogrammi passa un fotogramma nero, altrimenti il lettore resta agganciato alla posizione precedente."""
import sys,json,http.server,threading,functools,os,glob,subprocess,tempfile,argparse
from playwright.sync_api import sync_playwright
a=argparse.ArgumentParser(); a.add_argument('uscita'); a.add_argument('file',nargs='+'); a.add_argument('--secondi',type=float,default=600); a.add_argument('--chrome',default='/usr/bin/google-chrome'); a=a.parse_args()
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); T=tempfile.mkdtemp(); os.symlink(R+'/modello',T+'/mp'); open(T+'/i.html','w').write('<script src="mp/pose.js"></script>'); os.makedirs(a.uscita,exist_ok=True)
http.server.SimpleHTTPRequestHandler.log_message=lambda *x:None
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(http.server.SimpleHTTPRequestHandler,directory=T)); threading.Thread(target=s.serve_forever,daemon=True).start()
JS="""async([u,foto])=>{if(!window.P){P=new Pose({locateFile:f=>'mp/'+(/\\.(tflite|data|binarypb)$/.test(f)?f.replace(/\\.\\w+$/,'')+'.bin':f)});P.onResults(r=>U=r);await P.initialize()}
 P.setOptions({modelComplexity:1,smoothLandmarks:!foto,staticImageMode:foto,minDetectionConfidence:.5,minTrackingConfidence:.5});P.reset();const N=document.createElement('canvas');N.width=N.height=64;N.getContext('2d').fillRect(0,0,64,64);
 const pul=async()=>{for(let i=0;i<10;i++){U=null;await P.send({image:N});if(!(U&&U.poseLandmarks))return}};if(!foto)await pul();const o=[];let w,h,k=0,q=v=>+v.toFixed(4);
 for(const f of u){if(!foto&&k&&k%20===0)await pul();k++;const m=new Image();m.src=f;await m.decode();w=m.naturalWidth;h=m.naturalHeight;U=null;if(foto)P.reset();await P.send({image:m});o.push(U&&U.poseLandmarks?{l:U.poseLandmarks.map(a=>[q(a.x),q(a.y),q(a.z),q(a.visibility)]),w:U.poseWorldLandmarks.map(a=>[q(a.x),q(a.y),q(a.z)])}:null)}return{o,w,h}}"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=a.chrome,args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']); g=b.new_page(); g.set_default_timeout(3600000); g.goto(f'http://127.0.0.1:{s.server_address[1]}/i.html')
    for f in a.file:
        n=os.path.splitext(os.path.basename(f))[0]; foto=f.lower().endswith(('jpg','jpeg','png','webp'))
        for x in glob.glob(T+'/f*.jpg'): os.remove(x)
        subprocess.run(['ffmpeg','-v','error','-y','-i',f]+(['-frames:v','1'] if foto else ['-t',str(a.secondi)])+['-vf',('' if foto else 'fps=8,')+"scale='if(gt(iw,ih),768,-2)':'if(gt(iw,ih),-2,768)'",'-q:v','3',T+'/f%05d.jpg'],check=True)
        r=g.evaluate(JS,[[os.path.basename(x) for x in sorted(glob.glob(T+'/f*.jpg'))],foto]); r['fps']=8; json.dump(r,open(f'{a.uscita}/{n}.json','w')); print(n,len(r['o']),'fotogrammi,',sum(x is not None for x in r['o']),'con il corpo',flush=True)
    b.close()
