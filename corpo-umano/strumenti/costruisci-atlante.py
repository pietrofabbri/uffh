#!/usr/bin/env python3
"""Costruisce ../atlante-dati.js (scheletro, muscoli, giunture) dai dati di Z-Anatomy.

  1. python3 estrai-zanatomy.py <Startup.blend> tutto.pkl      (serve il pacchetto pip bpy)
  2. python3 costruisci-atlante.py tutto.pkl ../atlante-dati.js [TA2.csv]

Assi: +x avanti, +y su, +z destra del corpo; metri. Si costruisce la metà SINISTRA (z<0) più la linea
mediana: la destra è lo specchio, disegnata dalla scheda grafica con gli stessi vertici.
"""
import sys,re,json,base64,pickle,collections,os
import numpy as np, scipy.sparse as sp, scipy.sparse.linalg as sla
from scipy.spatial import cKDTree
from scipy.sparse.csgraph import connected_components
import fast_simplification as fs
qui=os.path.dirname(os.path.abspath(__file__))
D=pickle.load(open(sys.argv[1],'rb')); USCITA=sys.argv[2]
OSS={n:v for (k,n),v in D.items() if k=='oss' and len(v['t'])}
ART={n:v for (k,n),v in D.items() if k=='art' and len(v['t'])}
MUS={n:v for (k,n),v in D.items() if k=='mus' and len(v['t'])}
INS={n:v for (k,n),v in D.items() if k=='ins' and len(v['t'])}
V=np.array

# ---------------------------------------------------------------- segmenti rigidi
VERT=['L5','L4','L3','L2','L1']+['T%d'%i for i in range(12,0,-1)]+['C%d'%i for i in range(7,0,-1)]
MED=['bac']+VERT+['cra','mnd','ioi','lar','ste','dia','al1b','al2b','al3b']
LAT=['cos%d'%i for i in range(1,13)]+['cla','sca','ome','uln','rad','man','mc1','po1','po2']+\
    ['d%d%s'%(i,c) for i in range(2,6) for c in 'abc']+['fem','rot','tib','tal','pie','al1','al2']+\
    ['f%d%s'%(i,c) for i in range(2,6) for c in 'ab']+['occ']
SEG=MED+LAT; IDX={s:i for i,s in enumerate(SEG)}
ORD=dict(first=1,second=2,third=3,fourth=4,fifth=5,sixth=6,seventh=7,eighth=8,ninth=9,tenth=10,eleventh=11,twelfth=12)
def segmento(n):
    l=n.lower().replace('.l','')
    if re.search('cells of|sinus|incus|malleus|stapes|system',l): return None
    m=re.match(r'vertebra ([clt]\d+)$',l)
    if m: return m[1].upper()
    if 'atlas' in l: return 'C1'
    if 'axis' in l: return 'C2'
    m=re.match(r'(\w+) rib$',l)
    if m: return 'cos%d'%ORD[m[1]]
    m=re.match(r'costal cartilage of (\w+) rib',l)
    if m: return 'cos%d'%ORD[m[1]]
    if re.search('sternum|xiphoid',l): return 'ste'
    if re.search('hip bone|sacrum|coccyx|pubic|interpubic',l): return 'bac'
    m=re.match(r'(proximal|middle|distal) phalanx of (\w+) finger of (hand|foot)',l)
    if m:
        d=ORD[m[2]]; c='pmd'.index(m[1][0])
        if m[3]=='hand': return ('po1','','po2')[c] if d==1 else 'd%d%s'%(d,'abc'[c])
        return ('al1','','al2')[c] if d==1 else 'f%d%s'%(d,'abb'[c])
    if l=='first metacarpal bone': return 'mc1'
    if re.search('metacarpal|capitate|hamate|lunate|scaphoid|trapezium|trapezoid|triquetrum|pisiform',l): return 'man'
    if re.search('metatarsal|cuneiform|cuboid|navicular|calcaneus|sesamoid',l): return 'pie'
    if 'talus' in l: return 'tal'
    if re.search('hyoid bone',l): return 'ioi'
    if re.search('thyroid|cricoid|arytenoid|corniculate',l): return 'lar'
    if re.search('mandible|lower ',l): return 'mnd'
    for k,s in dict(clavicle='cla',scapula='sca',humerus='ome',ulna='uln',radius='rad',femur='fem',patella='rot',tibia='tib',fibula='tib').items():
        if l==k: return s
    return 'cra'
ossa=[(n,segmento(n),v) for n,v in OSS.items() if segmento(n)]
extra=[(n,v) for n,v in ART.items() if re.search('^Intervertebral disc|enisc|Interpubic|^Patellar lig|Acetabular labrum|^Interosseous membrane',n) and 'ligament (' not in n and 'Meniscop' not in n]
nuv=collections.defaultdict(list)
for n,s,v in ossa: nuv[s].append(v['p'])
nuv={s:np.concatenate(p) for s,p in nuv.items()}
for i in range(3):    # linea alba: tre segmenti virtuali
    y0=[1.13,1.0,.88][i]; nuv['al%db'%(i+1)]=np.stack([np.full(60,.045),np.linspace(y0-.06,y0+.06,60),np.zeros(60)],1)
diaf=MUS['Diaphragm']; pd=diaf['p']; nuv['dia']=pd[pd[:,1]>np.quantile(pd[:,1],.93)]


# ---------------------------------------------------------------- giunture
o=lambda n:OSS[n]['p']
def contatto(a,b,q=.06):
    d,i=cKDTree(b).query(a); k=d<np.quantile(d,q); return (a[k].mean(0)+b[i[k]].mean(0))/2
def sfera(p):
    A=np.c_[2*p,np.ones(len(p))]; s=np.linalg.lstsq(A,(p*p).sum(1),rcond=None)[0]; return s[:3],np.sqrt(s[3]+s[:3]@s[:3])
def testa(p,c,r):   # sfera sulla testa di un osso, raffinata
    for _ in range(12):
        d=np.linalg.norm(p-c,axis=1); k=(d<r*1.12)&(d>r*.8)
        if k.sum()<20: break
        c,r=sfera(p[k])
        r=min(max(r,.018),.03)
    return c,r
norm=lambda v:v/np.linalg.norm(v)
G={}
f=o('Femur.l'); top=f[f[:,1]>f[:,1].max()-.045]; c0=top[top[:,2]>top[:,2].max()-.03].mean(0); G['anca'],r1=testa(f,c0,.023)
h=o('Humerus.l'); top=h[h[:,1]>h[:,1].max()-.04]; G['spalla'],r2=testa(h,top[top[:,2]>np.median(top[:,2])].mean(0),.024)
print('testa femore',G['anca'].round(3),round(r1,4),'testa omero',G['spalla'].round(3),round(r2,4))
def epi(p,y): b=p[p[:,1]<p[:,1].min()+y]; return b[b[:,2].argmin()],b[b[:,2].argmax()]
a,b=epi(f,.05); G['gin']=(a+b)/2; G['gin'][1]=f[:,1].min()+.022; G['ginAsse']=norm(b-a)
a,b=epi(h,.045); G['gom']=(a+b)/2*.5+contatto(o('Ulna.l'),h)*.5; G['gomAsse']=norm(b-a)
ti=o('Tibia.l'); fi=o('Fibula.l'); a=fi[fi[:,1].argmin()]; b=ti[ti[:,1].argmin()]; G['cav']=(a+b)/2+V([0,.012,0]); G['cavAsse']=norm(b-a)
G['sub']=contatto(o('Talus.l'),o('Calcaneus.l')); G['subAsse']=norm(V([np.cos(.35)*np.cos(.14),np.sin(.35),np.cos(.35)*np.sin(.14)]))
G['sc']=contatto(o('Clavicle.l'),o('Manubrium of sternum')); G['ac']=contatto(o('Clavicle.l'),o('Scapula.l'),.02)
ra=o('Radius.l'); ul=o('Ulna.l')
G['radT']=ra[ra[:,1]>ra[:,1].max()-.012].mean(0); G['ulnT']=ul[ul[:,1]<ul[:,1].min()+.015].mean(0)
G['ulnT']+=norm(ra[ra[:,1]<ra[:,1].min()+.015].mean(0)-G['ulnT'])*.0035
G['pol']=contatto(o('Capitate bone.l'),o('Lunate bone.l'),.15)
G['cmc']=contatto(o('First metacarpal bone.l'),o('Trapezium bone.l'))
m3=o('Third metacarpal bone.l'); 
asse=lambda p:(lambda c,u:u if u[1]<0 else -u)(p.mean(0),np.linalg.svd(p-p.mean(0),full_matrices=False)[2][0])
G['manoL']=asse(m3); rul=o('Second metacarpal bone.l').mean(0)-o('Fifth metacarpal bone.l').mean(0)
G['manoR']=norm(rul-G['manoL']*(rul@G['manoL'])); pal=np.cross(G['manoL'],G['manoR'])
if pal@(o('Pisiform bone.l').mean(0)-o('Triquetrum bone.l').mean(0))<0: pal=-pal
G['manoP']=pal; print('palmo',pal.round(2),'radiale',G['manoR'].round(2))
N={1:'First',2:'Second',3:'Third',4:'Fourth',5:'Fifth'}
def cerniera(A,B):  # centro della testa dell'osso A, accanto a B
    c=contatto(B,A); k=np.linalg.norm(A-c,axis=1); e=A[k<np.sort(k)[max(8,len(A)//8)]]; return c*.4+e.mean(0)*.6
F=lambda q,i,m:o('%s phalanx of %s finger of %s.l'%(q,N[i].lower(),m))
G['po1']=cerniera(o('First metacarpal bone.l'),F('Proximal',1,'hand')); G['po2']=cerniera(F('Proximal',1,'hand'),F('Distal',1,'hand'))
for i in range(2,6):
    G['d%da'%i]=cerniera(o(N[i]+' metacarpal bone.l'),F('Proximal',i,'hand')); G['d%db'%i]=cerniera(F('Proximal',i,'hand'),F('Middle',i,'hand')); G['d%dc'%i]=cerniera(F('Middle',i,'hand'),F('Distal',i,'hand'))
    G['f%da'%i]=cerniera(o(N[i]+' metatarsal bone.l'),F('Proximal',i,'foot')); G['f%db'%i]=cerniera(F('Proximal',i,'foot'),F('Middle',i,'foot'))
G['al1']=cerniera(o('First metatarsal bone.l'),F('Proximal',1,'foot')); G['al2']=cerniera(F('Proximal',1,'foot'),F('Distal',1,'foot'))
sotto={'C2':'C2-C3'}
for i,s in enumerate(VERT):
    giu='S1' if s=='L5' else VERT[i-1]
    if s=='C1': c=contatto(OSS['Atlas (C1)']['p'],OSS['Axis (C2)']['p'],.1); c[2]=0
    else: c=ART['Intervertebral disc %s-%s'%(s,giu)]['p'].mean(0); c[2]=0
    G[s]=c
c=contatto(o('Occipital bone'),OSS['Atlas (C1)']['p'],.02); c[2]=0; c[1]+=.01; G['cra']=c
G['mnd']=contatto(o('Mandible')[o('Mandible')[:,2]<0],o('Temporal bone.l'),.01)
def vert(i): return OSS['Vertebra T%d'%i]['p']
for i in range(1,13):
    r=o([k for k in OSS if re.match(r'(\w+) rib\.l$',k) and ORD[k.split()[0].lower()]==i][0])
    if i<11:
        t=r[np.argsort(r[:,2])[-60:]].mean(0); d,_=cKDTree(vert(i)).query(r); k=(d<.006)&(np.linalg.norm(r-t,axis=1)>.018)
        a=r[k].mean(0) if k.sum()>3 else t+V([-.012,-.004,-.025])
    else: t=r[np.argsort(r[:,2])[-60:]].mean(0); a=t+V([-.012,-.004,-.02])
    G['cos%d'%i]=t; G['cos%dAsse'%i]=norm(t-a)
oc=[MUS[n+' rectus muscle.l']['p'] for n in ('Superior','Inferior','Medial','Lateral')]
G['occ']=V([np.mean([p[:,0].max() for p in oc])-.006,(oc[0][oc[0][:,0].argmax()][1]+oc[1][oc[1][:,0].argmax()][1])/2,(oc[2][oc[2][:,0].argmax()][2]+oc[3][oc[3][:,0].argmax()][2])/2])
dir0=np.random.default_rng(1).normal(size=(400,3)); dir0/=np.linalg.norm(dir0,axis=1,keepdims=True)
sc_=o('Scapula.l'); low=sc_[sc_[:,1]<np.quantile(sc_[:,1],.6)]; w_=np.linalg.svd(low-low.mean(0),full_matrices=False)[2][2]; G['scaN']=w_*np.sign(w_[0]); print('normale scapola',G['scaN'].round(2))
G['rotula']=o('Patella.l').mean(0)
for k in ('gin','gom','cav','pol','sc','ac','cra','mnd','occ','cmc'): print(k,G[k].round(3),end=' ')
print()

nuv['occ']=G['occ']+dir0*.0118
KD={s:cKDTree(p) for s,p in nuv.items()}
# ---------------------------------------------------------------- semplificazione e attributi di superficie
def pulisci(p,t):
    q,inv=np.unique(np.round(p,6),axis=0,return_inverse=True); t=inv.reshape(-1)[t]; t=t[(t[:,0]!=t[:,1])&(t[:,1]!=t[:,2])&(t[:,0]!=t[:,2])]
    u=np.unique(t); r=np.full(len(q),-1); r[u]=np.arange(len(u)); return q[u],r[t]
def normali(p,t):
    n=np.cross(p[t[:,1]]-p[t[:,0]],p[t[:,2]]-p[t[:,0]]); N_=np.zeros_like(p)
    for i in range(3): np.add.at(N_,t[:,i],n)
    return N_/np.maximum(np.linalg.norm(N_,axis=1,keepdims=True),1e-20)
def area(p,t): return np.linalg.norm(np.cross(p[t[:,1]]-p[t[:,0]],p[t[:,2]]-p[t[:,0]]),axis=1).sum()/2
def fuori(p,t):      # facce rivolte all'esterno, componente per componente (alcune maglie dell'atlante sono al rovescio)
    A=sp.csr_matrix((np.ones(len(t)*2),(np.r_[t[:,0],t[:,1]],np.r_[t[:,1],t[:,2]])),(len(p),len(p))); nc,l=connected_components(A,directed=False); t=t.copy(); lt=l[t[:,0]]
    c=np.stack([np.bincount(l,p[:,i],nc)/np.maximum(np.bincount(l,minlength=nc),1) for i in range(3)],1); q=[p[t[:,i]]-c[lt] for i in range(3)]
    vol=np.bincount(lt,(q[0]*np.cross(q[1],q[2])).sum(1),nc); g=vol[lt]<0; t[g]=t[g][:,::-1]; return t
def semplifica(p,t,n):
    p,t=pulisci(p.astype(float),t); t=fuori(p,t); P0,N0=p,normali(p,t)
    if len(t)>n:
        q,s=fs.simplify(p.astype('f4'),t.astype('i4'),target_count=int(n),agg=5); q,s=pulisci(q.astype(float),s)
    else: q,s=p,t
    n1=normali(q,s); _,i=cKDTree(P0).query(q,k=4); m=N0[i]; ok=(m*n1[:,None]).sum(2)>.35
    m=(m*ok[...,None]).sum(1)+n1*1e-3; return q,s,m/np.maximum(np.linalg.norm(m,axis=1,keepdims=True),1e-9)

out=dict(li=[],lw=[],pos=[],nrm=[],fib=[],q=[],bi=[],bw=[],s=[],sp=[],te=[],id=[],tri=[]); base=0
def peso4(W):
    W=np.asarray(W); i=np.argsort(-W,axis=1)[:,:4]; w=np.take_along_axis(W,i,1)
    if w.shape[1]<4: w=np.pad(w,((0,0),(0,4-w.shape[1]))); i=np.pad(i,((0,0),(0,4-i.shape[1])))
    return i,w/w.sum(1,keepdims=True)
b64=lambda a:base64.b64encode(a.tobytes()).decode()
def ottaedro(n):
    n=np.where(np.isfinite(n),n,0)+V([0,1e-6,0]); n=n/np.abs(n).sum(1,keepdims=True); x,y=n[:,0].copy(),n[:,1].copy(); k=n[:,2]<0
    xx=(1-np.abs(y))*np.where(x>=0,1,-1); yy=(1-np.abs(x))*np.where(y>=0,1,-1); x[k],y[k]=xx[k],yy[k]
    return np.round(np.stack([x,y],1)*127).astype('i1')

# --- ossa: due gruppi, metà sinistra (specchiabile) e linea mediana (disegnata una volta)
def impacca_ossa(lista,budget):
    pos=[];nrm=[];bi=[];bw=[];idv=[];tri=[];nomi=[];b=0
    tot=sum(area(v['p'],v['t'])**.75 for _,_,v,_ in lista)
    for n,s,v,tipo in lista:
        k=max(90,int(budget*area(v['p'],v['t'])**.75/tot)); p,t,nn=semplifica(v['p'],v['t'],k)
        W=np.zeros((len(p),len(SEG)))
        if n.startswith('Costal cart'):
            dv=np.linalg.norm(p-nuv['ste'][KD['ste'].query(p)[1]],axis=1); dc=KDcos[s].query(p)[0]; w=dc/(dc+dv+1e-6); W[:,IDX[s]]=1-w; W[:,IDX['ste']]=w
        elif n.startswith('Intervertebral'):
            a,g=n.split()[-1].split('-'); g='bac' if g=='S1' else g; da=KD[a].query(p)[0]; dg=KD[g].query(p)[0]; w=dg/(da+dg+1e-6); W[:,IDX[a]]=w; W[:,IDX[g]]=1-w
        elif 'atellar lig' in n:
            da=KD['rot'].query(p)[0]; dg=KD['tib'].query(p)[0]; w=dg/(da+dg+1e-6); W[:,IDX['rot']]=w; W[:,IDX['tib']]=1-w
        elif 'membrane of forearm' in n:
            da=KD['rad'].query(p)[0]; dg=KD['uln'].query(p)[0]; w=dg/(da+dg+1e-6); W[:,IDX['rad']]=w; W[:,IDX['uln']]=1-w
        else: W[:,IDX[s]]=1
        i,w=peso4(W); pos.append(p);nrm.append(nn);bi.append(i);bw.append(w);tri.append(t+b);b+=len(p);nomi.append((n,s,tipo)); idv.append(np.full(len(p),len(nomi)-1))
    return dict(pos=np.concatenate(pos),nrm=np.concatenate(nrm),bi=np.concatenate(bi),bw=np.concatenate(bw),tri=np.concatenate(tri),id=np.concatenate(idv),nomi=nomi)
KDcos={'cos%d'%ORD[k.split()[0].lower()]:cKDTree(OSS[k]['p']) for k in OSS if re.match(r'(\w+) rib\.l$',k)}
TIPO=lambda n:2 if re.search('ower (canine|first|sec|lat|med)|pper (canine|first|sec|lat|med)',n) else 1 if re.search('artilage|disc|enisc|labrum|ligament|membrane|Interpubic',n) else 0
def segextra(n):
    if 'enisc' in n or 'of leg' in n: return 'tib'
    return 'bac'
tutte=[(n,s,v,TIPO(n)) for n,s,v in ossa]+[(n,segextra(n),v,1) for n,v in extra]
def nit(n): return n
OL=impacca_ossa([x for x in tutte if x[0].endswith('.l')],34000); OM=impacca_ossa([x for x in tutte if not x[0].endswith('.l')],24000)
print('ossa sin',len(OL['tri']),'mediane',len(OM['tri']))

# ---------------------------------------------------------------- muscoli
def espandi(s):
    r=[]
    for x in s.split():
        m=re.match(r'(cos|[CTL])(\d+)-\1(\d+)$',x)
        r+=['%s%d'%(m[1],i) for i in range(int(m[2]),int(m[3])+1)] if m else [x]
    return r
ATT={}
for l in open(qui+'/attacchi.txt'):
    if l[0]=='#' or not l.strip(): continue
    n,r=l.rstrip('\n').rsplit(': ',1); a,b=r.split('>'); ATT[n]=(espandi(a),espandi(b))
CAP=[l.rstrip('\n').split('|') for l in open(qui+'/muscoli.txt') if l[0]!='#']
CATENA=dict(cla='ste',sca='cla',ome='sca',uln='ome',rad='uln',man='rad',mc1='man',po1='mc1',po2='po1',fem='bac',rot='fem',tib='fem',tal='tib',pie='tal',al1='pie',al2='al1')
for i in range(2,6): CATENA.update({'d%da'%i:'man','d%db'%i:'d%da'%i,'d%dc'%i:'d%db'%i,'f%da'%i:'pie','f%db'%i:'f%da'%i})
def risali(s):
    r=[s]
    while s in CATENA: s=CATENA[s]; r.append(s)
    return r
def via(O,I):
    U=set(O)|set(I)
    for a in O:
        for b in I:
            ra_,rb=risali(a),risali(b); com=next((x for x in ra_ if x in rb),None)
            if com is None:
                U|={x for x in ra_+rb if x in ('sca','ome','uln','rad','man','fem','tib','tal','pie') } if (a in CATENA or b in CATENA) else set(); continue
            U|=set(ra_[:ra_.index(com)+1])|set(rb[:rb.index(com)+1])
    if U&{'ome'} and set(O)&({'ste'}|{x for x in MED}|{'cos%d'%i for i in range(1,13)}): U-={'sca'}-set(O)-set(I)
    if 'rot' in U: U|={'fem'}
    return sorted(U-{'ste'}|(set(O+I)&{'ste'}),key=IDX.get)
CODA={'Soleus muscle':'Calcaneal tendon','Lateral head of gastrocnemius':'Calcaneal tendon','Medial head of gastrocnemius':'Calcaneal tendon','Tensor fasciae latae':'Iliotibial tract','Extensor digitorum longus':'Tendon of extensor digitorum longus','Posterior belly of digastric muscle':'Intermediate tendon of digastric muscle'}
CODA.update({'Ulnar head of flexor carpi ulnaris':'Humeral head of flexor carpi ulnaris','Anterior belly of digastric muscle':'Intermediate tendon of digastric muscle','Radial head of flexor digitorum superficialis':'Humero-ulnar head of flexor digitorum superficialis','Quadratus plantae muscle':'Flexor digitorum longus','Short head of biceps brachii':'Long head of biceps brachii'})
SOLO_CODA={'Ulnar head of flexor carpi ulnaris':lambda q,p:q[:,1]<p[:,1].min()+.02,'Short head of biceps brachii':lambda q,p:q[:,1]<p[:,1].min()+.02,'Radial head of flexor digitorum superficialis':lambda q,p:q[:,1]<p[:,1].min()+.012,'Quadratus plantae muscle':lambda q,p:q[:,0]>np.quantile(p[:,0],.85)}
# per il calcolo dei pesi: ossa che il muscolo NON segue (ci passa sopra scorrendo)
TOGLI={'Descending part of trapezius muscle':['sca'],'Transverse part of trapezius muscle':['sca'],'Ascending part of trapezius muscle':['sca'],'Superficial head of pronator teres':['rad'],'Deep head of pronator teres':['rad'],'Pronator quadratus':['rad'],'Latissimus dorsi muscle':['ome'],'Teres major muscle':['ome'],'Superior oblique muscle':['occ']}
# dove il muscolo flette, vicino alla giuntura scorre libero come una corda (non segue la curva dell'osso)
LIBERI=[('gin',.065,('ginFle','ginRin'),('fem','tib')),('gom',.055,('gomFle','avaPro'),('ome','uln','rad')),('pol',.03,('polFle','ditFle','polliceFle'),('uln','rad','man'))]
CODA_VISIBILE={'Soleus muscle','Tensor fasciae latae','Extensor digitorum longus','Posterior belly of digastric muscle'}
PATCH_PADRE={'Long head of biceps brachii':'Biceps brachii muscle','Short head of biceps brachii':'Biceps brachii muscle','Long head of triceps brachii':'Triceps brachii muscle','Lateral head of triceps brachii':'Triceps brachii muscle','Medial head of triceps brachii':'Triceps brachii muscle','Clavicular part of deltoid muscle':'Deltoid muscle','Acromial part of deltoid muscle':'Deltoid muscle','Scapular spinal part of deltoid muscle':'Deltoid muscle','Iliacus muscle':'Iliopsoas muscle','Psoas major':'Iliopsoas muscle','Sternocostal head of pectoralis major muscle':'Pectoralis major muscle','Clavicular head of pectoralis major muscle':'Pectoralis major muscle','(Abdominal part of pectoralis major muscle)':'Pectoralis major muscle'}
def patch(n,k):
    r=[v['p'] for m,v in INS.items() if re.match(re.escape(n)+r'\.'+k+r'\d*l$',m)]
    if not r: return None
    r=np.concatenate(r); r[:,2]=-np.abs(r[:,2]); return r     # qualche impronta è salvata sul lato opposto
def cotan(p,t):
    n=len(p); I=[];J=[];W=[]
    for a in range(3):
        i,j,k=t[:,a],t[:,(a+1)%3],t[:,(a+2)%3]; u=p[i]-p[k]; v=p[j]-p[k]
        c=(u*v).sum(1)/np.maximum(np.linalg.norm(np.cross(u,v),axis=1),1e-14); c=np.clip(c,.05,8)/2; I+=[i,j];J+=[j,i];W+=[c,c]
    return sp.csr_matrix((np.concatenate(W),(np.concatenate(I),np.concatenate(J))),(n,n))
def ponti(A,p):
    nc,lab=connected_components(A,directed=False); lab0=lab.copy()
    while nc>1:
        sz=np.bincount(lab); c=sz.argmin(); a=np.where(lab==c)[0]; b=np.where(lab!=c)[0]
        d,i=cKDTree(p[b]).query(p[a]); k=np.argsort(d)[:max(3,len(a)//12)]
        x=a[k];y=b[i[k]]; A=A+sp.csr_matrix((np.full(2*len(k),1.),(np.r_[x,y],np.r_[y,x])),A.shape); nc,lab=connected_components(A,directed=False)
    return A.tocsr(),lab0
def lap(A): return sp.diags(np.asarray(A.sum(1)).ravel())-A
def gradiente(p,t,f):
    e0=p[t[:,2]]-p[t[:,1]];e1=p[t[:,0]]-p[t[:,2]];e2=p[t[:,1]]-p[t[:,0]]; n=np.cross(e2,-e1); a2=np.maximum((n*n).sum(1),1e-24)[:,None]
    g=(np.cross(n,e0)*f[t[:,0]][:,None]+np.cross(n,e1)*f[t[:,1]][:,None]+np.cross(n,e2)*f[t[:,2]][:,None])/a2; return g,np.sqrt(a2[:,0])/2
# Correzione dell'atlante: i tendini della zampa d'oca passano DIETRO l'asse del ginocchio (nel modello passano davanti e lo estenderebbero)
SPOSTA={'Sartorius muscle':(-.024,.455,.05),'Gracilis muscle':(-.013,.45,.045)}
# Inserzioni ristrette al punto giusto (l'impronta dell'atlante è più larga di quella anatomica)
PERNO_I={'Descending part of trapezius muscle':lambda P:P[:,2]>-.092,'Latissimus dorsi muscle':lambda P:P[:,0]>-.026}
K_LINEE,M=6,21
# Tratti in cui il muscolo si tende come una corda tra due punti invece di seguire la pelle:
# interi (frazioni della fibra) oppure attorno a una giuntura (raggio in metri)
CORDA={'Ascending part of trapezius muscle':(.35,1),'Transverse part of trapezius muscle':(.2,1),'Descending part of trapezius muscle':(.3,1),'Latissimus dorsi muscle':(.6,1),'Teres major muscle':(0,1),
 'Serratus anterior muscle':(0,1),'Rhomboid major muscle':(0,1),'Rhomboid minor muscle':(0,1),'Levator scapulae':(.3,1),'Pectoralis minor muscle':(0,1),'Superficial head of pronator teres':(0,1),'Deep head of pronator teres':(0,1),'Pronator quadratus':(0,1),
 'Popliteus muscle':(0,1),'Anterior belly of digastric muscle':(0,1),'Posterior belly of digastric muscle':(.2,1),'Deep head of flexor pollicis brevis':(0,1),'Superficial head of flexor pollicis brevis':(0,1),'Opponens pollicis muscle':(0,1),'Abductor pollicis brevis':(0,1),
 'Oblique head of adductor pollicis':(0,1),'Transverse head of adductor pollicis':(0,1),'Superior oblique muscle':(.6,1)}
CORDA_G=[('ginFle','gin','cav',.07),('gomFle','gom','pol',.06)]
MONTE={}
for s_,a_,b_,r_ in [('uln','gom','pol',.03),('rad','gom','pol',.03),('man','pol','d3a',.014),('mc1','cmc','po1',.008),('po1','po1','po2',.007),('tib','gin','cav',.035),('pie','cav','f3a',.02),('al1','al1','al2',.008)]+\
        [('d%da'%i,'d%da'%i,'d%db'%i,.007) for i in range(2,6)]+[('d%db'%i,'d%db'%i,'d%dc'%i,.006) for i in range(2,6)]+[('f%da'%i,'f%da'%i,'f%db'%i,.007) for i in range(2,6)]:
    MONTE[s_]=(G[a_],norm(G[b_]-G[a_]),r_)
for s_,a_,q_ in [('po2','po2','po1'),('al2','al2','al1')]+[('d%dc'%i,'d%dc'%i,'d%db'%i) for i in range(2,6)]+[('f%db'%i,'f%db'%i,'f%da'%i) for i in range(2,6)]: MONTE[s_]=(G[a_],norm(G[a_]-G[q_]),.006)
muscoli=[];linee=[]
import bpy
from mathutils.bvhtree import BVHTree
from mathutils import Vector
def nome(n): return n+'.l' if n+'.l' in MUS else n
sup={}
tot=sum(area(MUS[nome(c[0])]['p'],MUS[nome(c[0])]['t'])**.6 for c in CAP); BUD=122000
for im,c in enumerate(CAP):
    n=c[0]; v=MUS[nome(n)]
    if n in SPOSTA:
        dx,y0,la=SPOSTA[n]; v=dict(v); v['p']=v['p'].copy(); v['p'][:,0]+=dx*np.exp(-((v['p'][:,1]-y0)/la)**2)
    lato=nome(n).endswith('.l')
    mt=V([('Tendon' in (v['mat'][i] if i<len(v['mat']) else '')) for i in range(max(1,len(v['mat'])))]+[False]*40)[np.minimum(v['m'],30)]
    k=max(160,int(BUD*area(v['p'],v['t'])**.6/tot)); p,t,nn=semplifica(v['p'],v['t'],k)
    cen=v['p'][v['t']].mean(1); te=mt[cKDTree(cen).query(p,k=3)[1]].mean(1).astype(float)
    nv=len(p); P,T,TE=p,t,te
    if n in CODA:
        x=MUS[CODA[n]+'.l' if CODA[n]+'.l' in MUS else CODA[n]]; tx=x['t']
        if n in SOLO_CODA: kk=SOLO_CODA[n](x['p'],v['p']); tx=tx[kk[tx].all(1)]
        q,s,qn=semplifica(x['p'],tx,900)
        P=np.r_[p,q];T=np.r_[t,s+nv];TE=np.r_[te,np.ones(len(q))]
        if n in CODA_VISIBILE: p,t,te=P,T,TE; nn=np.r_[nn,qn]; nv=len(p)
    A=cotan(P,T); A,comp=ponti(A,P); L=lap(A).tocsr(); Np=len(P)
    O,I=ATT.get(n,(['cra'],['cra'])); multi=O==['*']
    if multi:
        cand=[s for s in ['bac','cra','ste']+VERT+['cos%d'%i for i in range(1,13)] if KD[s].query(P)[0].min()<.008]
        path=cand
    else: path=via(O,I)
    dist=np.stack([KD[s].query(P)[0] for s in path],1)
    # --- u: 0 all'origine, 1 all'inserzione
    obl=0
    if 'ntercostal' in n:
        u=np.zeros(Np); obl=1 if n.startswith('Ext') else -1
        jc=[j for j,s_ in enumerate(path) if s_.startswith('cos')]
        for cI in range(comp.max()+1):
            k=np.where(comp==cI)[0]; md=np.median(dist[k][:,jc],0); du=sorted(sorted(jc,key=lambda j:md[jc.index(j)])[:2],key=lambda j:int(path[j][3:]))
            u[k]=dist[k,du[0]]/(dist[k,du[0]]+dist[k,du[1]]+1e-6)
        uu=u.copy(); u=u+obl*np.arctan2(np.abs(P[:,2]),.01-P[:,0])*.11/.022*1.5      # fibre oblique: in basso e avanti (esterni) o in basso e indietro (interni)
        pinO=pinI=None
    elif multi or set(O)==set(I):
        u=np.zeros(Np); cc=comp if multi else np.zeros(Np,int)
        for cI in range(cc.max()+1):
            k=cc==cI; q=P[k]-P[k].mean(0); a=np.linalg.svd(q,full_matrices=False)[2][0]
            if abs(a[1])>.5: a=a*(-1 if a[1]>0 else 1)   # dall'alto in basso
            elif a[0]<0: a=-a
            x=q@a; u[k]=(x-x.min())/max(np.ptp(x),1e-9)
        pinO=pinI=None
    else:
        dO=np.min([KD[s].query(P)[0] for s in O],0); dI=np.min([KD[s].query(P)[0] for s in I],0)
        def perno(d,pt,altro):
            th=max(.0022,np.sort(d)[max(3,Np//60)]); k=d<=th
            if pt is not None:
                dp=cKDTree(pt).query(P)[0]; k2=dp<max(.0035,np.sort(dp)[max(3,Np//80)]); k=k2&(d<.02) if (k2&(d<.02)).sum()>3 else k
            return k
        # impronte sull'osso: ognuna va all'origine o all'inserzione a seconda dell'osso su cui sta (i nomi dei file a volte sono scambiati)
        rO=[];rI=[]
        for mm,vv in INS.items():
            z_=re.match(re.escape(n)+r'\.([oe])\d*l$',mm)
            if not z_: continue
            q_=vv['p'].copy(); q_[:,2]=-np.abs(q_[:,2]); a_,b_=[np.median(np.min([KD[s].query(q_)[0] for s in ss],0)) for ss in (O,I)]
            if min(a_,b_)>.015: continue
            (rO if (a_<b_-.004 or (abs(a_-b_)<=.004 and z_[1]=='o')) else rI).append(q_)
        pO=np.concatenate(rO) if rO else None; pI=np.concatenate(rI) if rI else None
        if pO is None and n in PATCH_PADRE: pO=patch(PATCH_PADRE[n],'o')
        if pI is None and n in PATCH_PADRE: pI=patch(PATCH_PADRE[n],'e')
        pinO=perno(dO,pO,dI); pinI=perno(dI,pI,dO)
        conf=pinO&pinI; pinO&=~(conf&(dI<dO)); pinI&=~(conf&(dI>=dO))
        if n in PERNO_I: pinI&=PERNO_I[n](P)
        rat=np.argsort(dO-dI); kk=max(3,Np//25)
        if pinO.sum()<3: pinO[rat[:kk]]=True; pinI[rat[:kk]]=False
        if pinI.sum()<3: pinI[rat[-kk:]]=True; pinO[rat[-kk:]]=False
        # l'inserzione senza impronta: solo la parte lontana dall'origine
        if pI is None:
            cO=P[pinO].mean(0); dd=np.linalg.norm(P-cO,axis=1); lim=np.quantile(dd[pinI],.35) if len(I)<3 else 0; pinI&=dd>=lim
        if pO is None:
            cI=P[pinI].mean(0); dd=np.linalg.norm(P-cI,axis=1); lim=np.quantile(dd[pinO],.35) if len(O)<3 else 0; pinO&=dd>=lim
        # origine e inserzione non possono toccarsi: si libera la fascia di confine
        cO,cI=P[pinO].mean(0),P[pinI].mean(0); de=.22*np.linalg.norm(cO-cI)
        a_=cKDTree(P[pinI]).query(P)[0]; b_=cKDTree(P[pinO]).query(P)[0]; pO2=pinO&(a_>de); pI2=pinI&(b_>de)
        if pO2.sum()>2 and pI2.sum()>2: pinO,pinI=pO2,pI2
        if pinO.sum()<2 or pinI.sum()<2: print('  PERNI',n,pinO.sum(),pinI.sum())
        for nm,pp,dd_ in (('O',pinO,dO),('I',pinI,dI)):
            if np.median(dd_[pp])>.009: print('  lontano',n,nm,round(float(np.median(dd_[pp])*100),1),'cm')
        w=np.where(pinO|pinI,1e4,1e-9); u=sla.spsolve((L+sp.diags(w)).tocsc(),w*pinI)
    # --- pesi sulle ossa: vicino a un osso della catena il muscolo lo segue; agli attacchi è fissato
    dsoft=dist.copy()
    for js,s_ in enumerate(path):
        if s_ in TOGLI.get(n,[]): dsoft[:,js]=1
        for g_,r_,az,seg_ in LIBERI:
            if n!='Popliteus muscle' and s_ in seg_ and set(az)&set(c[5].split()):
                nn_=nuv[s_]; nn_=nn_[np.linalg.norm(nn_-G[g_],axis=1)>r_]; dsoft[:,js]=np.maximum(dsoft[:,js],cKDTree(nn_).query(P)[0])
    ws=1/(dsoft+.002)**3; ws/=ws.sum(1,keepdims=True)
    dm=dsoft.min(1); scala=np.cbrt(max(area(P,T),1e-6))
    dg=np.asarray(A.sum(1)).ravel(); Ln=sp.eye(Np)-sp.diags(1/dg)@A; co=A.tocoo(); ed2=np.bincount(co.row,co.data*((P[co.row]-P[co.col])**2).sum(1),Np)/dg; lun=.004 if multi or n in TOGLI else .005 if set(path)&{'pie','man'} else .012; cs=np.clip(ed2/(4*lun**2),1e-4,1)*(.03/(dm+.03))**.7
    if pinO is not None:
        jo=[path.index(s) for s in O]; ji=[path.index(s) for s in I]
        for pin,js in ((pinO,jo),(pinI,ji)):
            z=np.zeros((pin.sum(),len(path))); y=1/(dist[pin][:,js]+.001)**4; z[:,js]=y/y.sum(1,keepdims=True); ws[pin]=z; cs[pin]=1e3
    S=sla.splu((Ln+sp.diags(cs)).tocsc()); W=S.solve(cs[:,None]*ws); W=np.clip(W,0,None)
    # un segmento non può trascinare ciò che sta a monte della sua giuntura
    lib=~(pinO|pinI) if pinO is not None else np.ones(Np,bool)
    for js,s_ in enumerate(path):
        if s_ in MONTE:
            J_,d_,r_=MONTE[s_]; x=np.clip(((P-J_)@d_+r_)/(1.35*r_),0,1); W[lib,js]*=np.maximum(x*x*(3-2*x),1e-6)[lib]
    W/=W.sum(1,keepdims=True)
    # --- linee di fibra: dal punto a metà, su e giù lungo u
    An=A.tocsr(); um0=uu if obl else u; mid=np.where(np.abs(um0-.5)<.12)[0]
    if len(mid)<K_LINEE: mid=np.argsort(np.abs(u-.5))[:max(K_LINEE,8)]
    semi=[mid[0]]; dd=np.linalg.norm(P[mid]-P[mid[0]],axis=1)
    while len(semi)<K_LINEE: j=dd.argmax(); semi.append(mid[j]); dd=np.minimum(dd,np.linalg.norm(P[mid]-P[mid[j]],axis=1))
    LN=[];LW=[];LU=[];LT=[]
    for s0 in semi:
        lati=[]
        for sg in (-1,1):
            r=[s0]
            for _ in range(400):
                i=r[-1]; nb=An.indices[An.indptr[i]:An.indptr[i+1]]; g=(u[nb]-u[i])*sg/np.maximum(np.linalg.norm(P[nb]-P[i],axis=1),1e-6); j=g.argmax()
                if g[j]<=1e-9: break
                r.append(nb[j])
                if (um0[nb[j]]*sg)>=(1 if sg>0 else 0)*sg-(.12 if obl else .002): break
            lati.append(r)
        r=lati[0][::-1]+lati[1][1:]
        X=P[r].copy(); Wl=W[r].copy(); ul_=u[r].copy(); tl=TE[r].copy()
        if len(r)<3: X=np.r_[X,X[-1:],X[-1:]];Wl=np.r_[Wl,Wl[-1:],Wl[-1:]];ul_=np.r_[ul_,ul_[-1:],ul_[-1:]];tl=np.r_[tl,tl[-1:],tl[-1:]]
        s0_=np.r_[0,np.cumsum(np.linalg.norm(np.diff(X,axis=0),axis=1)+1e-9)]; fi_=np.linspace(0,s0_[-1],70); rf=lambda y:np.stack([np.interp(fi_,s0_,y[:,i]) for i in range(y.shape[1])],1)
        X=rf(X);Wl=rf(Wl);ul_=np.interp(fi_,s0_,ul_);tl=np.interp(fi_,s0_,tl)
        for _ in range(60): X[1:-1]=.5*X[1:-1]+.25*(X[:-2]+X[2:])
        for _ in range(4): Wl[1:-1]=.5*Wl[1:-1]+.25*(Wl[:-2]+Wl[2:]); tl[1:-1]=.5*tl[1:-1]+.25*(tl[:-2]+tl[2:])
        sc=np.r_[0,np.cumsum(np.linalg.norm(np.diff(X,axis=0),axis=1)+1e-9)]; g=np.linspace(0,sc[-1],M)
        f=lambda y:np.stack([np.interp(g,sc,y[:,i]) for i in range(y.shape[1])],1)
        LN.append(f(X));LW.append(f(Wl));LU.append(np.interp(g,sc,ul_));LT.append(np.interp(g,sc,tl))
    if obl: LU=[np.linspace(0,1,M)]*K_LINEE
    LU=V(LU); um=np.maximum.accumulate(np.sort(LU.mean(0))); um=um+np.arange(M)*1e-7; sv=np.interp(um0,um,np.linspace(0,1,M))
    # --- direzione della fibra e coordinata trasversale (per le striature)
    gr,ar=gradiente(P,T,u); gr/=np.maximum(np.linalg.norm(gr,axis=1,keepdims=True),1e-12); Tn=np.zeros_like(P)
    for i in range(3): np.add.at(Tn,T[:,i],gr*ar[:,None])
    NN=normali(P,T); gl=A+sp.eye(Np)*1e-3
    for _ in range(6): Tn=Tn/np.maximum(np.linalg.norm(Tn,axis=1,keepdims=True),1e-9); Tn=Tn*.5+.5*(gl@Tn)/np.asarray(gl.sum(1)); Tn-=NN*(Tn*NN).sum(1,keepdims=True)
    Tn/=np.maximum(np.linalg.norm(Tn,axis=1,keepdims=True),1e-9)
    # minimizza la variazione lungo la fibra: archi pesati dal loro allineamento
    Ac=A.tocoo(); e=P[Ac.row]-P[Ac.col]; e/=np.maximum(np.linalg.norm(e,axis=1,keepdims=True),1e-9); al=(e*Tn[Ac.row]).sum(1)**2
    B=sp.csr_matrix((Ac.data*(al**3+.004),(Ac.row,Ac.col)),A.shape); B=(B+B.T)/2; cz=np.where(np.abs(sv-.5)<.07,.3,1e-7)
    Q=sla.splu((lap(B)+sp.diags(cz)).tocsc()).solve(cz[:,None]*P)
    XM=V([l[M//2] for l in LN]); dl=1/(np.linalg.norm(Q[:nv,None]-XM[None],axis=2)+.0015)**2; il=np.argsort(-dl,axis=1)[:,:4]; wl=np.take_along_axis(dl,il,1); wl=np.clip(wl[:,:3]-wl[:,3:4]*.98,1e-9,None); wl/=wl.sum(1,keepdims=True)
    out['li'].append(il[:,:3]); out['lw'].append(wl)
    fin=[]
    if n in CORDA: fin.append([round(x*(M-1)) for x in CORDA[n]])
    for az,g_,h_,r_ in CORDA_G:
        if az in c[5].split() and n not in CORDA:
            dg_=norm(G[h_]-G[g_]); xm=V(LN).mean(0); z_=np.where(np.abs((xm-G[g_])@dg_)<(r_ if 'rachialis m' not in n else .04))[0]
            if len(z_)>2: fin.append([int(max(z_[0]-1,0)),int(min(z_[-1]+1,M-1))])
    ext=max(np.ptp(Q[:nv],axis=0).max(),1e-3); Q=(Q-Q[:nv].mean(0))/.12   # 1 = 12 cm
    # --- spessore locale
    bv=BVHTree.FromPolygons([Vector(x) for x in P],[tuple(map(int,x)) for x in T]); sp_=np.zeros(nv)
    for i in range(nv):
        h_=bv.ray_cast(Vector(p[i]-nn[i]*2e-4),Vector(-nn[i]),.06); sp_[i]=min(h_[3],.05)/2 if h_[3] else .002
    Ar=A[:nv][:,:nv]+sp.eye(nv)*.5; 
    for _ in range(8): sp_=np.asarray(Ar@sp_).ravel()/np.asarray(Ar.sum(1)).ravel()
    Wf=np.zeros((nv,len(SEG))); Wf[:,[IDX[s] for s in path]]=W[:nv]
    bi,bw=peso4(Wf); out['pos'].append(p);out['nrm'].append(nn);out['fib'].append(Tn[:nv]);out['q'].append(Q[:nv]);out['bi'].append(bi);out['bw'].append(bw)
    out['s'].append(sv[:nv]);out['sp'].append(sp_);out['te'].append(te);out['id'].append(np.full(nv,im));out['tri'].append(t+base);base+=nv
    li=[];lw=[]
    for X,Wl in zip(LN,LW):
        Z=np.zeros((M,len(SEG))); Z[:,[IDX[s] for s in path]]=Wl; a,b=peso4(Z); li.append(a);lw.append(b)
    linee.append((V(LN),V(li),V(lw))); ten=V(LT).mean(0)
    sup[im]=(p,t,nn)
    es=[int(x) for x in list(p.argmin(0))+list(p.argmax(0))]; est=[[round(float(y),3) for y in p[x]]+[int(bi[x][0])] for x in es]
    muscoli.append(dict(est=est,z=n,nome=c[1],gruppo=c[2],origine=c[3],inserzione=c[4],mov=c[5].split(),nota=c[6],fin=fin,lato=lato,ten=[round(float(x),2) for x in ten],lung=round(float(np.linalg.norm(np.diff(V(LN),axis=1),axis=2).sum(1).mean()),4),c=[round(float(x),3) for x in p.mean(0)],r=round(float(np.linalg.norm(p-p.mean(0),axis=1).max()),3),vol=0,seg=path))
print('muscoli',len(muscoli),'triangoli',sum(map(len,out['tri'])),'vertici',base)

# ---------------------------------------------------------------- strati: si toglie via via ciò che si vede da fuori
rng=np.random.default_rng(3); dirs=rng.normal(size=(18,3)); dirs/=np.linalg.norm(dirs,axis=1,keepdims=True)
resta=set(range(len(muscoli))); strato={}
def cupola(n_,k=22):      # direzioni sull'emisfero attorno alla normale, distribuite col coseno
    d=rng.normal(size=(k,3)); d/=np.linalg.norm(d,axis=1,keepdims=True); d=d*.98+n_; return d/np.linalg.norm(d,axis=1,keepdims=True)
def occlusione(bv,p,n_,rag=.07):
    a=np.empty(len(p))
    for i in range(len(p)):
        o_=Vector(p[i]+n_[i]*7e-4); t=0
        for d in cupola(n_[i]):
            h_=bv.ray_cast(o_,Vector(d),rag)[3]; t+=1 if h_ is None else min(1,h_/rag)*.75
        a[i]=t/22
    return a
def albero(P_,T_):
    b=0;TT=[]
    for q,t in zip(P_,T_): TT.append(t+b);b+=len(q)
    return BVHTree.FromPolygons(np.concatenate(P_).tolist(),np.concatenate(TT).tolist())
bvo=albero([OL['pos'],OL['pos']*V([1,1,-1]),OM['pos']],[OL['tri'],OL['tri'][:,::-1],OM['tri']])
for g_ in (OL,OM): g_['ao']=occlusione(bvo,g_['pos'],g_['nrm'],.05)
ao={}
def spec(p): return p*V([1,1,-1])
osP=[OL['pos'],spec(OL['pos']),OM['pos']]; osT=[OL['tri'],OL['tri'][:,::-1],OM['tri']]
camp={i:rng.choice(len(sup[i][0]),min(70,len(sup[i][0])),replace=False) for i in resta}
for st in range(1,9):
    PP=[];TT=[];b=0
    for q,t in zip(osP,osT): PP.append(q);TT.append(t+b);b+=len(q)
    for i in resta:
        q,t,_=sup[i]
        PP.append(q);TT.append(t+b);b+=len(q)
        if muscoli[i]['lato']: PP.append(spec(q));TT.append(t+b);b+=len(q)
    bv=BVHTree.FromPolygons(np.concatenate(PP).tolist(),np.concatenate(TT).tolist()); via_=[]
    for i in resta:
        q,_,n_=sup[i]; vis=0
        for j in camp[i]:
            a=Vector(q[j]+n_[j]*8e-4)
            for d in dirs:
                if d@n_[j]>.15 and bv.ray_cast(a,Vector(d),3)[3] is None: vis+=1
        if vis/(len(camp[i])*len(dirs)*.42)>.13: via_.append(i)
    if not via_ or st==8: via_=list(resta)
    for i in via_: strato[i]=st; ao[i]=occlusione(bv,sup[i][0],sup[i][2])
    resta-=set(via_); print('strato',st,len(via_),[muscoli[i]['nome'] for i in via_][:6])
    if not resta: break
for i,m in enumerate(muscoli): m['strato']=strato[i]

# ---------------------------------------------------------------- nomi italiani delle ossa (TA2.csv di Z-Anatomy, facoltativo)
TA={}
if len(sys.argv)>3:
    for r_ in open(sys.argv[3],encoding='utf-8-sig'):
        c=r_.rstrip('\n').split(';')
        if len(c)>6 and c[6]: TA.setdefault(c[1].strip().lower(),c[6].strip())
IT={'Capitate bone':'Osso capitato','Hip bone':"Osso dell'anca"}
ORDI=dict(first='primo',second='secondo',third='terzo',fourth='quarto',fifth='quinto',sixth='sesto',seventh='settimo',eighth='ottavo',ninth='nono',tenth='decimo',eleventh='undicesimo',twelfth='dodicesimo')
senza=[]
def nit(n):
    b=re.sub(r'\.l$','',n); l=b.lower()
    m=re.match(r'vertebra ([clt])(\d+)$',l)
    if m: return 'Vertebra %s%s (%s)'%(m[1].upper(),m[2],dict(c='cervicale',t='toracica',l='lombare')[m[1]])
    if l=='atlas (c1)': return 'Atlante (C1)'
    if l=='axis (c2)': return 'Epistrofeo (C2)'
    m=re.match(r'(\w+) rib$',l)
    if m: return ORDI[m[1]][:-1].capitalize()+'a costa'
    m=re.match(r'costal cartilage of (\w+) rib',l)
    if m: return 'Cartilagine della %sa costa'%ORDI[m[1]][:-1]
    m=re.match(r'(proximal|middle|distal) phalanx of (\w+) finger of (hand|foot)',l)
    if m:
        f=dict(proximal='prossimale',middle='media',distal='distale')[m[1]]; q='del pollice' if m[2]+m[3]=='firsthand' else "dell'alluce" if m[2]=='first' else 'del %s dito %s'%(ORDI[m[2]],'della mano' if m[3]=='hand' else 'del piede'); return 'Falange %s %s'%(f,q)
    m=re.match(r'(\w+) (metacarpal|metatarsal) bone',l)
    if m: return ORDI[m[1]].capitalize()+(' metacarpo' if m[2]=='metacarpal' else ' metatarso')
    m=re.match(r'intervertebral disc (.*)',l)
    if m: return 'Disco intervertebrale '+m[1].upper()
    m=re.match(r'(upper|lower) (.*)',l)
    if m: return 'Dente '+('superiore' if m[1]=='upper' else 'inferiore')
    r=IT.get(b) or OSSA_IT.get(b) or TA.get(l) or TA.get(l.replace(' bone',''))
    if not r: senza.append(b)
    return r or b
OSSA_IT={'Body of sternum':'Corpo dello sterno','Manubrium of sternum':'Manubrio dello sterno','Xiphoid process':'Processo xifoideo','Calcaneus':'Calcagno','Talus':'Astragalo','Patella':'Rotula','Femur':'Femore','Tibia':'Tibia','Fibula':'Perone','Clavicle':'Clavicola','Scapula':'Scapola','Humerus':'Omero','Ulna':'Ulna','Radius':'Radio','Sacrum':'Osso sacro','Coccyx':'Coccige','Mandible':'Mandibola','Hyoid bone':'Osso ioide','Thyroid cartilage':'Cartilagine tiroidea','Cricoid cartilage':'Cartilagine cricoidea','Arytenoid cartilage':'Cartilagine aritenoide','Corniculate cartilage':'Cartilagine corniculata','Lateral meniscus':'Menisco laterale','Medial meniscus':'Menisco mediale','Patellar ligament':'Tendine rotuleo','Interpubic disc':'Sinfisi pubica','Acetabular labrum':"Labbro dell'acetabolo",'Interosseous membrane of leg':'Membrana interossea della gamba','Interosseous membrane of forearm':"Membrana interossea dell'avambraccio",'Sesamoid bones of foot':"Sesamoidi dell'alluce",'Nasal septal cartilage':'Cartilagine del setto nasale','Major alar cartilage':'Cartilagine alare maggiore','Lateral process of nasal septal cartilage':'Cartilagine laterale del naso','Frontal bone':'Osso frontale','Occipital bone':'Osso occipitale','Parietal bone':'Osso parietale','Temporal bone':'Osso temporale','Sphenoid bone':'Osso sfenoide','Ethmoid bone':'Osso etmoide','Zygomatic bone':'Osso zigomatico','Maxilla':'Mascella','Nasal bone':'Osso nasale','Lacrimal bone':'Osso lacrimale','Palatine bone':'Osso palatino','Vomer':'Vomere','Inferior nasal concha bone':'Cornetto nasale inferiore','Hamate bone':'Osso uncinato','Lunate bone':'Osso semilunare','Scaphoid bone':'Osso scafoide','Trapezium bone':'Osso trapezio','Trapezoid bone':'Osso trapezoide','Triquetrum bone':'Osso piramidale','Pisiform bone':'Osso pisiforme','Cuboid bone':'Osso cuboide','Navicular bone':'Osso navicolare','Medial cuneiform bone':'Primo cuneiforme (mediale)','Intermediate cuneiform bone':'Secondo cuneiforme (intermedio)','Lateral cuneiform bone':'Terzo cuneiforme (laterale)'}
for g_ in (OL,OM): g_['nomi']=[(nit(a),b,c) for a,b,c in g_['nomi']]
print('ossa senza nome italiano',senza)
# ---------------------------------------------------------------- scrittura
def quant(g,extra=False):
    r=dict(n=len(g['pos']),nt=len(g['tri']),pos=b64(np.round(g['pos']*30000/2).astype('<i2')),nrm=b64(ottaedro(g['nrm'])),bi=b64(g['bi'].astype('u1')),bw=b64(np.round(g['bw']*255).astype('u1')),ao=b64(np.round(np.clip(g['ao'],0,1)*255).astype('u1')),id=b64(g['id'].astype('u1')),tri=b64(g['tri'].astype('<u2')))
    assert len(g['pos'])<65536
    if extra: r.update(fib=b64(ottaedro(g['fib'])),q=b64(np.clip(np.round(g['q']*127),-127,127).astype('i1')),s=b64(np.round(np.clip(g['s'],0,1)*255).astype('u1')),sp=b64(np.round(np.clip(g['sp'],0,.0255)*1e4).astype('u1')),te=b64(np.round(g['te']*255).astype('u1')),li=b64(g['li'].astype('u1')),lw=b64(np.round(g['lw']*255).astype('u1')))
    return r
MU={k:np.concatenate(v) for k,v in out.items()}; MU['ao']=np.concatenate([ao[i] for i in range(len(muscoli))])
dati=dict(seg=SEG,med=len(MED),scala=2/30000,
  G={k:[round(float(x),5) for x in v] for k,v in G.items()},
  ossaL=quant(OL)|dict(nomi=OL['nomi']),ossaM=quant(OM)|dict(nomi=OM['nomi']),mus=quant(MU,True),muscoli=muscoli,
  K=K_LINEE,M=M,lin=b64(np.round(np.stack([l[0] for l in linee])*15000).astype('<i2')),linI=b64(np.stack([l[1] for l in linee]).astype('u1')),linW=b64(np.round(np.stack([l[2] for l in linee])*255).astype('u1')))
s='// Generato da strumenti/costruisci-atlante.py. Dati derivati da Z-Anatomy (CC BY-SA 4.0) e BodyParts3D (CC BY-SA 2.1 JP): stessa licenza CC BY-SA 4.0.\n(function(r){r.ATLANTE='+json.dumps(dati,ensure_ascii=False,separators=(',',':'))+';if(typeof module!=="undefined")module.exports=r.ATLANTE;})(typeof window!=="undefined"?window:globalThis);\n'
open(USCITA,'w').write(s); print('MB',round(len(s)/1e6,2))
