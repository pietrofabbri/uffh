import random,math
R=random.Random(7); D=math.pi/180
def v(a,l=0): # a: gradi da giu' in avanti; l: apertura di lato
    a*=D; l*=D; return [math.sin(l),-math.cos(a)*math.cos(l),math.sin(a)*math.cos(l)]
def m(p): return [-p[0],p[1],p[2]]
def base(): 
    d=R.uniform(4,12); return dict(brL=v(5,d),brR=m(v(5,d)),avL=v(12,d*.6),avR=m(v(12,d*.6)),coL=v(0,4),coR=m(v(0,4)),stL=v(0,2),stR=m(v(0,2)),tr=[0,1,0])
def j(x,s=3): return x+R.uniform(-s,s)
def T(): 
    p=base(); p.update(brL=[1,.02,0],brR=[-1,.02,0],avL=[1,.02,0],avR=[-1,.02,0]); return p
def sporca(p,s=5):
    # nessuno sta perfettamente nel piano: ogni segmento devia di qualche grado, il busto pure
    for k in list(p):
        if k in('tr2','piL','piR'): continue
        n=math.hypot(*p[k]); p[k]=[x/n+R.gauss(0,s*D) for x in p[k]]
    if 'tr2' in p: p['tr2']=p['tr']
    return p
def gen(k,a):
    p=base()
    if k=='braccia': p.update(brL=v(a,j(5)),brR=m(v(a,j(5))),avL=v(j(a),2),avR=m(v(j(a),2)))
    if k=='apertura': # seduto, gambe aperte: a = angolo tra le cosce
        h=a/2; p.update(coL=[math.sin(h*D),.03,math.cos(h*D)],coR=[-math.sin(h*D),.03,math.cos(h*D)],stL=[math.sin(h*D),0,math.cos(h*D)],stR=[-math.sin(h*D),0,math.cos(h*D)],tr=[0,1,j(.1,.1)],piL=[0,1,.2],piR=[0,1,.2],brL=v(50,20),brR=m(v(50,20)),avL=v(40,10),avR=m(v(40,10)))
    if k=='laterale': # in piedi, gamba di lato
        p.update(coL=v(0,a),stL=v(0,a),tr=[-math.sin(j(5)*D),1,0],brL=v(0,70),brR=m(v(0,70)),avL=v(0,75),avR=m(v(0,75)))
    if k=='pinza': # a = angolo busto cosce
        t=(a)*D; p.update(coL=v(90,3),coR=m(v(90,3)),stL=v(90,2),stR=m(v(90,2)),piL=[0,1,.2],piR=[0,1,.2],tr=[0,math.sin(t),math.cos(t)],tr2=[0,math.sin(t),math.cos(t)],brL=v(80,5),brR=m(v(80,5)),avL=v(85,3),avR=m(v(85,3)))
    if k=='squat': # a = piega ginocchio
        c=a*.72; s=c-a; tr=max(10,c*.42); p.update(coL=v(c,15),coR=m(v(c,15)),stL=v(s,6),stR=m(v(s,6)),piL=[.3,-.2,1],piR=[-.3,-.2,1],tr=[0,math.cos(tr*D),math.sin(tr*D)],brL=v(85,8),brR=m(v(85,8)),avL=v(90,5),avR=m(v(90,5)))
    if k=='gambatesa': p.update(coL=v(a,3),stL=v(a-3,3))
    if k=='indietro': p.update(coL=v(-a,3),stL=v(-a-8,3),tr=[0,1,.12])
    if k=='tallone': p.update(stL=v(-a,2),coL=v(0,3))
    if k=='spaccata': h=a/2; p.update(coL=v(h,2),coR=m(v(-h,2)),stL=v(h-3,2),stR=m(v(-h-8,2)),brL=v(10,30),brR=m(v(10,30)))
    if k=='divaricata': p.update(coL=v(0,a/2),coR=m(v(0,a/2)),stL=v(0,a/2),stR=m(v(0,a/2)),brL=v(30,20),brR=m(v(30,20)))
    if k=='gomito': p.update(brL=v(20,8),avL=v(20+a,4))
    return sporca(p)
F={'braccia':(110,175),'apertura':(50,140),'laterale':(15,65),'pinza':(40,110),'squat':(40,125),'gambatesa':(25,105),'indietro':(8,35),'tallone':(50,125),'spaccata':(70,150),'gomito':(20,130),'divaricata':(40,130)}
def tutte(chi,n=4):
    o=[dict(k='T',a=0,yaw=y,dist=2.7,alt=1,p=T()) for y in (0,4,-4)]
    for k,(a,b) in F.items():
        for yaw in (0,20,45,70,90):
            for i in range(n//2 if n>1 else 1):
                x=R.uniform(a,b); s=R.choice((1,1,-1)) if k not in('laterale','gambatesa','tallone','indietro','gomito','spaccata') else 1
                o.append(dict(k=k,a=x,yaw=s*yaw+R.uniform(-5,5),dist=R.uniform(2.3,3.1),alt=R.uniform(.7,1.3),p=gen(k,x)))
    return o
