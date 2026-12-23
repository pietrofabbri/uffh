#!/usr/bin/env python3
"""Legge Startup.blend di Z-Anatomy e salva le geometrie (metà sinistra e linea mediana): python3 estrai-zanatomy.py Startup.blend tutto.pkl"""
import sys
import bpy,pickle,re,numpy as np
bpy.ops.wm.open_mainfile(filepath=sys.argv[1])
dg=bpy.context.evaluated_depsgraph_get()
def coll(o): return ' '.join(c.name for c in o.users_collection)
def prendi(o):
    for m in o.modifiers:
        if m.type=='SUBSURF': m.levels=min(m.levels,1)
    e=o.evaluated_get(dg); me=e.to_mesh(); me.calc_loop_triangles()
    n=len(me.vertices); co=np.empty(n*3,'f'); me.vertices.foreach_get('co',co); co=co.reshape(-1,3)
    M=np.array(o.matrix_world); co=co@M[:3,:3].T+M[:3,3]
    t=np.empty(len(me.loop_triangles)*3,'i'); me.loop_triangles.foreach_get('vertices',t); t=t.reshape(-1,3)
    mi=np.empty(len(me.loop_triangles),'i'); me.loop_triangles.foreach_get('material_index',mi)
    if np.linalg.det(M[:3,:3])<0: t=t[:,::-1]
    nomi=[s.name if s else '' for s in me.materials]
    e.to_mesh_clear()
    return dict(p=np.stack([-co[:,1],co[:,2],-co[:,0]],1),t=t,m=mi,mat=nomi)
out={}
for o in bpy.data.objects:
    if o.type!='MESH': continue
    c=coll(o); k=None
    if '4: Muscular system' in c: k='mus'
    elif '2: Muscular insertions' in c: k='ins'
    elif '1: Skeletal system' in c: k='oss'
    elif '3: Joints' in c: k='art'
    if not k or o.name.endswith(('.r','r')) and re.search(r'\.(r|[oe]\d*r)$',o.name): continue
    if len(o.data.vertices)<9: continue
    out[(k,o.name)]=prendi(o)
pickle.dump(out,open(sys.argv[2],'wb'))
print(len(out))
