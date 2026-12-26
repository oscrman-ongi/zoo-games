# Round off Inarizushi's pointed chin in the packed model.
# usage: inarizushi-jaw.py packed.glb out.glb
import struct,json,sys
import numpy as np
SRC,OUT=sys.argv[1:3]
d=bytearray(open(SRC,'rb').read());n=struct.unpack('<I',d[12:16])[0];j=json.loads(d[20:20+n]);base=28+n
def get(i,c):
    a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];assert a['componentType']==5126 and 'byteStride' not in v
    return np.frombuffer(d,np.float32,a['count']*c,base+v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,c)
prims=[(j['materials'][p['material']]['name'],p) for m in j['meshes'] for p in m['primitives']]
face=[p for k,p in prims if k=='Face'];F=np.concatenate([get(p['attributes']['POSITION'],3) for p in face]).copy()
LOW,TOP,LIFT=F[:,1].min(),1.375,.016
rows=np.arange(LOW,TOP+.02,.006);wide=np.maximum.accumulate([max(abs(F[abs(F[:,1]-y)<.009,0]).max(),.012) for y in rows]);full=np.interp(TOP,rows,wide)
def shape(P):
    """New positions: the tip moves up, and each level widens towards a round jaw."""
    Q=P.copy();y=P[:,1];t=np.clip((TOP-y)/(TOP-LOW),0,1);Q[:,1]=y+LIFT*t**2
    round_=full*(1-t**2)**(1/1.8);now=np.interp(y,rows,wide)
    Q[:,0]=P[:,0]*np.maximum(1,np.where(t>0,(round_*.62+now*.38)/now,1))
    return Q
for name,p in prims:
    A=p['attributes'];P=get(A['POSITION'],3);near=(P[:,1]<TOP)&(P[:,1]>LOW-.02)
    if name!='Face':
        if not name.startswith('Outline'):continue
        ix=np.flatnonzero(near);gap=np.array([np.min(((F-P[i])**2).sum(1)) for i in ix])**.5 if len(ix) else np.zeros(0)
        near[:]=False;near[ix[gap<.012]]=True
    if not near.any():continue
    old=P[near].copy();new=shape(old);P[near]=new;print(name,near.sum())
    # The features are painted flat from the front: keep them where they were.
    if name=='Face':U=get(A['TEXCOORD_0'],2);U[near]+=np.c_[2.4*(new[:,0]-old[:,0]),-2.28*(new[:,1]-old[:,1])]
    a=j['accessors'][A['POSITION']];a['min']=P.min(0).tolist();a['max']=P.max(0).tolist()
s=json.dumps(j,separators=(',',':')).encode();s+=b' '*(-len(s)%4);b=bytes(d[base:])
open(OUT,'wb').write(struct.pack('<III',0x46546c67,2,28+len(s)+len(b))+struct.pack('<II',len(s),0x4e4f534a)+s+struct.pack('<II',len(b),0x4e4942)+b)
