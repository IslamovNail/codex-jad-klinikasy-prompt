"""Z-Anatomy үлгісінен (CC BY-SA 4.0) бас бөліктерін бір npz файлға шығарады.
Қолдану: python head_pick.py Startup.blend head.npz
"""
import sys
import bpy
SRC, OUT = sys.argv[1:3]
bpy.ops.wm.open_mainfile(filepath=SRC,use_scripts=False)
C=bpy.data.collections
objs=list(bpy.data.objects); keep={}
def cols(o): return {c.name for c in o.users_collection}
for o in objs:
    if o.type not in('MESH','CURVE'): continue
    c=cols(o); n=o.name
    if n.endswith(('.j','.i','.g','.t','.s')): continue
    if o.type=='MESH' and len(o.data.vertices)<40: continue
    if o.type=='MESH' and len(o.data.polygons)==0: continue
    g=None
    if 'Neo-cortex' in c and 'Interlobular sulci' not in c or 'Cerebrum' in c and 'Neo-cortex' in c: g='cortex'
    elif 'Cerebellum' in c: g='cerebellum'
    elif 'Brainstem' in c or 'Medulla oblongata' in c: g='stem'
    elif n.startswith('Thalamus'): g='thalamus'
    elif 'Teeth' in c: g='teeth'
    elif n=='Mandible': g='mandible'
    elif 'Cranium' in c and not c&{'Auditory ossicles','Cartilages'}: g='skull'
    elif c&{'9: Regions of human body'} and c&{'Head','Neck'} and 'Hairs' not in c: g='skin'
    elif ('Trigeminal nerve (V)' in c) and '7: Nervous system & Sense organs' in c: g='nerve'
    if g: keep[n]=g
import collections; print(collections.Counter(keep.values()))
dg=bpy.context.evaluated_depsgraph_get()
import numpy as np
out={}
info=[]
for n,g in keep.items():
    o=bpy.data.objects[n]
    if o.type=='CURVE':
        for i,s in enumerate(o.data.splines):
            pts=[(o.matrix_world@__import__('mathutils').Vector(p.co[:3]))[:] for p in (s.bezier_points if s.type=='BEZIER' else s.points)]
            out[f'{g}|{n}|c{i}']=np.array(pts); info.append((g,n,'spline',len(pts),o.data.bevel_depth,o.scale[:]))
    try:
        for m in o.modifiers: m.show_viewport=True
        e=o.evaluated_get(dg); me=e.to_mesh()
    except Exception as x: print('ERR',n,x); continue
    if not len(me.polygons): print('empty',n); continue
    me.calc_loop_triangles(); v=np.empty(len(me.vertices)*3,np.float32); me.vertices.foreach_get('co',v); v=v.reshape(-1,3)
    M=np.array(o.matrix_world); v=v@M[:3,:3].T+M[:3,3]
    t=np.empty(len(me.loop_triangles)*3,np.int32); me.loop_triangles.foreach_get('vertices',t); t=t.reshape(-1,3)
    if np.linalg.det(M[:3,:3])<0: t=t[:,::-1]
    out[f'{g}|{n}|v']=v; out[f'{g}|{n}|t']=t; info.append((g,n,len(v),len(t),v.min(0).round(3).tolist(),v.max(0).round(3).tolist(),[m.type for m in o.modifiers]))
    e.to_mesh_clear()
np.savez(OUT,**out)
