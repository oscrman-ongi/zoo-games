from PIL import Image,ImageDraw,ImageFilter
import numpy as np
O=Image.open('face.png').convert('RGB');A=np.asarray(O).astype(np.float32)
def fill(a,x0,x1,y0,y1):
    t=np.linspace(0,1,y1-y0)[:,None,None];a[y0:y1,x0:x1]=a[y0-1:y0,x0:x1]*(1-t)+a[y1:y1+1,x0:x1]*t
def im(a):return Image.fromarray(a.clip(0,255).astype(np.uint8))
def mirror(pts):return [(2000-x,y) for x,y in pts]
def bez(p,n=60):
    p=[np.array(q,float) for q in p];o=[]
    for i in range(n+1):
        t=i/n;q=p
        while len(q)>1:q=[a*(1-t)+b*t for a,b in zip(q,q[1:])]
        o.append(tuple(q[0]))
    return o
def taper(d,pts,w,c,ends=(.25,.25)):
    n=len(pts)
    for i,(x,y) in enumerate(pts):
        t=i/(n-1);k=min(1,ends[0]+(1-ends[0])*t/.3 if t<.3 else 1,ends[1]+(1-ends[1])*(1-t)/.3 if t>.7 else 1);r=w*k/2
        d.ellipse((x-r,y-r,x+r,y+r),fill=c)
def both(f):f(lambda p:p);f(mirror)
LASH=(46,29,31);BROW=(138,83,49);LINE=(92,44,44);IN=(123,50,51);TG=(243,140,126)
def noeyes(a):
    for x0,x1 in((140,862),(1138,1860)):fill(a,x0,x1,655,1232)
def nobrow(a):
    for x0,x1 in((335,765),(1235,1665)):fill(a,x0,x1,478,592)
def nocrease(a):
    for x0,x1 in((425,785),(1215,1575)):fill(a,x0,x1,655,735)
def nomouth(a):fill(a,755,1245,1318,1712)
def rest(d):
    p=bez([(850,1400),(930,1478),(1070,1478),(1150,1400)]);taper(d,p,17,LINE,(.6,.6));d.polygon([(1062,1452),(1098,1440),(1086,1488)],fill='white',outline=LINE)
def mid(d):
    p=bez([(860,1385),(950,1360),(1050,1360),(1140,1385)])+bez([(1140,1385),(1120,1590),(880,1590),(860,1385)]);d.polygon(p,fill=IN)
    d.pieslice((890,1450,1110,1640),200,340,fill=TG);q=bez([(1140,1385),(1120,1590),(880,1590),(860,1385)]);d.polygon(bez([(885,1470),(950,1420),(1050,1420),(1115,1470)])+bez([(1115,1470),(1080,1560),(920,1560),(885,1470)]),fill=TG)
    d.polygon([(1070,1372),(1112,1380),(1090,1430)],fill='white');taper(d,p+[p[0]],13,LINE,(1,1))
def shout(d):
    top=bez([(840,1420),(930,1345),(1070,1345),(1160,1420)]);bot=bez([(1160,1420),(1190,1640),(1060,1625),(1000,1625),(940,1625),(810,1640),(840,1420)])
    d.polygon(top+bot,fill=IN);d.polygon(bez([(880,1580),(940,1480),(1060,1480),(1120,1580)])+bez([(1120,1580),(1060,1612),(940,1612),(880,1580)]),fill=TG)
    d.polygon([(1060,1375),(1108,1395),(1078,1445)],fill='white');d.polygon([(940,1375),(892,1395),(922,1445)],fill='white');taper(d,top+bot,14,LINE,(1,1))
def frown(d):taper(d,bez([(870,1470),(940,1400),(1060,1400),(1130,1470)]),17,LINE,(.5,.5))
def shut(d,up):
    def f(m):
        c=bez([(268,1085),(400,860),(690,830),(842,1075)]) if up else bez([(262,1010),(400,1165),(680,1175),(842,1030)])
        taper(d,m(c),50,LASH,(.5,.3))
        for a,b,e in(((300,1060),(215,1070),(165,1040)),((272,1025),(200,1010),(158,975))) if not up else (((300,1040),(230,1020),(180,1035)),):taper(d,m(bez([a,b,e])),26,LASH,(1,.15))
    both(f)
def angrybrow(d):both(lambda m:taper(d,m(bez([(330,505),(520,520),(690,600),(800,700)])),34,BROW,(.25,.7)))
def make(name,eyes=None,mouth=None,angry=False):
    a=A.copy()
    if mouth:nomouth(a)
    if eyes:nocrease(a);noeyes(a)
    if angry:
        nobrow(a);nocrease(a);c=A.copy();nobrow(c);nocrease(c);noeyes(c)
        m=Image.new('L',(2000,2000),0);d=ImageDraw.Draw(m)
        both(lambda k:d.polygon(k([(120,700),(880,700),(880,1040)]+bez([(846,1030),(640,870),(420,850),(255,900)])+[(120,900)]),fill=255))
        m=np.asarray(m.filter(ImageFilter.GaussianBlur(1)))[...,None]/255.;a=a*(1-m)+c*m
    i=im(a);d=ImageDraw.Draw(i)
    if angry:
        both(lambda k:(taper(d,k(bez([(852,1048),(640,868),(420,850),(248,915)])),62,LASH,(.2,.7)),taper(d,k(bez([(262,905),(200,900),(160,860)])),30,LASH,(1,.15)),taper(d,k(bez([(262,955),(200,960),(150,930)])),28,LASH,(1,.15))))
        angrybrow(d)
    if eyes:shut(d,eyes=='up')
    if mouth:mouth(d)
    i.resize((1024,1024),Image.LANCZOS).save('out/ina-'+name+'.webp',quality=88,method=6);return i.resize((480,480))
L=[make('smile'),make('rest',None,rest),make('blink','down',rest),make('mid',None,mid),make('happy','up'),make('shout',None,shout,True),make('stern',None,frown,True)]
s=Image.new('RGB',(1920,960))
for k,i in enumerate(L):s.paste(i,(k%4*480,k//4*480))
s.save('faces.jpg',quality=88)
