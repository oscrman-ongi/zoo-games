# Repack for the web: unlit needs no normals; small ints for colour, joints, weights.
import struct,json,io,sys
SRC,OUT=sys.argv[1:3]
import numpy as np
from PIL import Image
d=open(SRC,'rb').read();n=struct.unpack('<I',d[12:16])[0];j=json.loads(d[20:20+n]);b=d[28+n:]
CT={5120:np.int8,5121:np.uint8,5122:np.int16,5123:np.uint16,5125:np.uint32,5126:np.float32};NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
def get(i):
    a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];t=np.dtype(CT[a['componentType']]);c=NC[a['type']];o=v.get('byteOffset',0)+a.get('byteOffset',0)
    st=v.get('byteStride',0) or t.itemsize*c;assert st==t.itemsize*c
    return np.frombuffer(b,t,a['count']*c,o).reshape(-1,c),a.get('normalized')
out=bytearray();views=[];acc=[]
def view(raw,tgt=None,stride=0):
    while len(out)%4:out.append(0)
    v={'buffer':0,'byteOffset':len(out),'byteLength':len(raw)};stride and v.update(byteStride=stride);tgt and v.update(target=tgt);out.extend(raw);views.append(v);return len(views)-1
def put(x,kind,ct,norm=False,tgt=34962,mm=False):
    a={'bufferView':view(x.tobytes(),tgt),'componentType':ct,'count':len(x),'type':kind}
    if norm:a['normalized']=True
    if mm:a['min']=x.min(0).tolist();a['max']=x.max(0).tolist()
    acc.append(a);return len(acc)-1
def unit(x,norm):return x if x.dtype==np.float32 else x/np.iinfo(x.dtype).max
def u8(x):return np.rint(np.clip(x,0,1)*255).astype(np.uint8)
seen=set()
def lit(p):return 'KHR_materials_unlit' not in j['materials'][p['material']].get('extensions',{})
def normal(x):
    q=np.zeros((len(x),4),np.int8);q[:,:3]=np.rint(np.clip(x,-1,1)*127);acc.append({'bufferView':view(q.tobytes(),34962,4),'componentType':5120,'count':len(x),'type':'VEC3','normalized':True});return len(acc)-1
for m in j['meshes']:
    for p in m['primitives']:
        A=p['attributes'];N={'POSITION':put(get(A['POSITION'])[0],'VEC3',5126,mm=True)}
        if lit(p):N['NORMAL']=normal(get(A['NORMAL'])[0])
        if 'TEXCOORD_0' in A:N['TEXCOORD_0']=put(get(A['TEXCOORD_0'])[0].astype(np.float32),'VEC2',5126)
        if 'COLOR_0' in A:
            c=unit(*get(A['COLOR_0']));seen.add((c.shape[1],round(float(c.min()),2)))
            if c.shape[1]==3:c=np.c_[c,np.ones(len(c))]
            if c.min()<.999:N['COLOR_0']=put(u8(c),'VEC4',5121,True)
        w=unit(*get(A['WEIGHTS_0']));w=w/w.sum(1,keepdims=True);q=u8(w).astype(int);q[np.arange(len(q)),w.argmax(1)]+=255-q.sum(1)
        N['JOINTS_0']=put(get(A['JOINTS_0'])[0].astype(np.uint8),'VEC4',5121);N['WEIGHTS_0']=put(q.astype(np.uint8),'VEC4',5121,True)
        ix=get(p['indices'])[0];p['indices']=put(ix.astype(np.uint16),'SCALAR',5123,tgt=34963);p['attributes']=N
for s in j['skins']:s['inverseBindMatrices']=put(get(s['inverseBindMatrices'])[0],'MAT4',5126,tgt=None)
# Pictures travel as ordinary files beside the model, tied to materials by name.
size={'hairt':1024,'tailt':512,'cards':None,'face':0}
for im in j.pop('images',[]):
    z=size[im['name']]
    if z==0:continue
    v=j['bufferViews'][im['bufferView']];o=v.get('byteOffset',0);i=Image.open(io.BytesIO(b[o:o+v['byteLength']])).convert('RGB')
    if z:i=i.resize((z,z),Image.LANCZOS)
    i.save(sys.argv[3]+'/ina-'+im['name']+'.webp',quality=88,method=6)
j.pop('textures',0);j.pop('samplers',0)
for m in j['materials']:m['pbrMetallicRoughness'].pop('baseColorTexture',0)
while len(out)%4:out.append(0)
j['bufferViews']=views;j['accessors']=acc;j['buffers']=[{'byteLength':len(out)}]
s=json.dumps(j,separators=(',',':')).encode();s+=b' '*(-len(s)%4)
open(OUT,'wb').write(struct.pack('<III',0x46546c67,2,12+8+len(s)+8+len(out))+struct.pack('<II',len(s),0x4e4f534a)+s+struct.pack('<II',len(out),0x4e4942)+out)
print(len(out),seen)
