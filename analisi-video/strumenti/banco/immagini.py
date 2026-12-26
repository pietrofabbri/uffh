import os,http.server,threading,functools,sys,json,time
BANCO=os.environ.get('BANCO','/tmp/banco'); sys.path.insert(0,BANCO); import pose
from playwright.sync_api import sync_playwright
http.server.SimpleHTTPRequestHandler.log_message=lambda *a:None
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(http.server.SimpleHTTPRequestHandler,directory=BANCO)); threading.Thread(target=s.serve_forever,daemon=True).start()
m=sys.argv[1]; pose.R.seed(m); L=pose.tutte(m); f=open(BANCO+f'/r_{m}_{sys.argv[2]}.jsonl','w')
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']); g=b.new_page(viewport=dict(width=740,height=980)); g.set_default_timeout(120000)
    g.goto(f'http://127.0.0.1:{s.server_address[1]}/banco.html'); g.wait_for_function('window.pronto'); g.evaluate('f=>carica(f)',m+'.glb')
    for c in map(int,sys.argv[2]):
        g.evaluate('k=>lettore(k)',c); t=time.time(); ms=[]
        for i,x in enumerate(L):
            V=g.evaluate('x=>posa(x.p,x.yaw,x.dist,x.alt)',x); t1=time.time(); r=g.evaluate('leggi()'); ms.append(time.time()-t1); f.write(json.dumps(dict(chi=m,i=i,c=c,k=x['k'],a=x['a'],yaw=x['yaw'],dist=x['dist'],V=V,r=r))+'\n')
        f.flush(); print(m,c,len(L),round(time.time()-t),'s')
    b.close()
