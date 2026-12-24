"""scarica.py CARTELLA — scarica video e foto elencati in elenco.txt (sigle: vedi README). Non mettere i file nel repository: licenze diverse."""
import sys
QUI=__import__("os").path.dirname(__import__("os").path.abspath(__file__)); __import__("os").makedirs(sys.argv[1],exist_ok=True); __import__("os").chdir(sys.argv[1])
import os,subprocess,urllib.parse
from concurrent.futures import ThreadPoolExecutor
B='https://raw.githubusercontent.com/'
D=dict(N=('nr2003ms/exercise-videos/HEAD/','.mp4'),T=('@Taha-Saleem-43/Excercise-DB/HEAD/','.mp4'),C=('namnq/workout-free-videos/HEAD/media/video/','.mp4'),S=('shreyanshsatvik/personal_trainer-using-mediapipe/HEAD/videos/','.mp4'),F=('yuhonas/free-exercise-db/HEAD/exercises/',''))
J=[]
for l in open(QUI+'/elenco.txt'):
    e,*s=l.split()
    for x in s:
        k,p=x.split(':'); q=p.replace('crunches_1','crunches 1')
        if k=='F':
            for i in '01': J.append((B+D[k][0]+q+f'/{i}.jpg',f'foto/{e}~{k}~{p}~{i}.jpg'))
        else: J.append((B+D[k][0]+q+D[k][1],f"video/{e}~{k}~{p.replace('/','_')}.mp4"))
os.makedirs('foto',exist_ok=True);os.makedirs('video',exist_ok=True)
J=[(u.replace(B+'@','https://media.githubusercontent.com/media/'),f) for u,f in J if not os.path.exists(f) or os.path.getsize(f)<1000]
def g(j):
    r=subprocess.run(['curl','-sfL','--retry','2','-m','120','-o',j[1],urllib.parse.quote(j[0],safe=':/')]);return j if r.returncode else None
with ThreadPoolExecutor(8) as t: print('falliti',[x[1] for x in t.map(g,J) if x]); print(len(J))
