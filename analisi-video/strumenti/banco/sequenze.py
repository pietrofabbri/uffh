# solo ripresa giusta. modo 'p' = lettore pesante su immagini ferme; modo 's' = sequenze: da fermo fino all'angolo, tenuta, con inseguimento acceso
import os,http.server,threading,functools,sys,json,time,random
BANCO=os.environ.get('BANCO','/tmp/banco'); sys.path.insert(0,BANCO); import pose
from playwright.sync_api import sync_playwright
http.server.SimpleHTTPRequestHandler.log_message=lambda *a:None
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(http.server.SimpleHTTPRequestHandler,directory=BANCO)); threading.Thread(target=s.serve_forever,daemon=True).start()
m,modo=sys.argv[1:3]; f=open(BANCO+f'/{"r" if modo=="p" else "q"}_{m}_{modo}.jsonl','w'); FR=('laterale','divaricata','apertura')
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']); g=b.new_page(viewport=dict(width=740,height=980)); g.set_default_timeout(120000)
    g.goto(f'http://127.0.0.1:{s.server_address[1]}/banco.html'); g.wait_for_function('window.pronto'); g.evaluate('f=>carica(f)',m+'.glb'); t=time.time()
    if modo=='p':
        pose.R.seed(m); L=pose.tutte(m); g.evaluate('k=>lettore(k)',2)
        for i,x in enumerate(L):
            if not (x['k']=='T' or (abs(x['yaw'])<12 if x['k'] in FR else abs(x['yaw'])>78)): continue
            V=g.evaluate('x=>posa(x.p,x.yaw,x.dist,x.alt)',x); r=g.evaluate('leggi()'); f.write(json.dumps(dict(chi=m,i=i,c=2,k=x['k'],a=x['a'],yaw=x['yaw'],dist=x['dist'],V=V,r=r))+'\n'); f.flush()
    else:
        R=pose.R; R.seed('seq'+m); g.evaluate('k=>lettore(k,1)',1)
        for k,(a0,a1) in pose.F.items():
            for n in range(3):
                x1=R.uniform((a0+a1)/2,a1) if k!='pinza' else R.uniform(a0,(a0+a1)/2); x0=dict(braccia=20,apertura=30,pinza=95,squat=10,spaccata=30,divaricata=20).get(k,3); st=R.getstate(); yaw=(R.choice((85,90,95)) if k not in FR else R.uniform(-8,8)); dist=R.uniform(2.3,3); alt=R.uniform(.7,1.2); st=R.getstate(); g.evaluate('pulisci()'); Q=[]
                for j in range(14):
                    u=min(1,j/10); a=x0+(x1-x0)*u; R.setstate(st); P=pose.gen(k,a); V=g.evaluate('x=>posa(x.p,x.yaw,x.dist,x.alt)',dict(p=P,yaw=yaw,dist=dist,alt=alt)); r=g.evaluate('uno()'); Q.append(dict(V=V,r=r))
                f.write(json.dumps(dict(chi=m,k=k,n=n,yaw=yaw,a=x1,Q=Q))+'\n'); f.flush()
    print(m,modo,round(time.time()-t),'s',flush=True); b.close()
