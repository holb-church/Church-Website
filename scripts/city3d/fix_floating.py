# Some mapped building parts start above the ground with nothing under them. Stand tall ones on the ground, drop the thin ones.
import struct,numpy as np,os,shutil
from shapely.geometry import Polygon,Point,box
from shapely import affinity
from shapely.strtree import STRtree
f='build/polys.bin'
if not os.path.exists('build/polys.raw.bin'): shutil.copy(f,'build/polys.raw.bin')
b=open('build/polys.raw.bin','rb').read();n,m=struct.unpack('<II',b[:8]);o=8
L=np.frombuffer(b,'<u2',n,o).astype(int);o+=2*n;ho=o;h=np.frombuffer(b,'<u2',n,o).copy();o+=2*n;bo=o;bs=np.frombuffer(b,'<u2',n,o).copy();o+=2*n;k=np.frombuffer(b,'u1',n,o);o+=n;o+=o%2
x=np.frombuffer(b,'<i2',m,o)/2;o+=2*m;y=np.frombuffer(b,'<i2',m,o)/2
if not os.path.exists('build/boxes.raw.bin'): shutil.copy('build/boxes.bin','build/boxes.raw.bin')
B=open('build/boxes.raw.bin','rb').read();N,=struct.unpack('<I',B[:4]);q=4
X=np.frombuffer(B,'<i2',N,q)/2;q+=2*N;Y=np.frombuffer(B,'<i2',N,q)/2;q+=2*N;a=[np.frombuffer(B,'u1',N,q+i*N).astype(int) for i in range(5)]
P=[];c=0
for i in range(n): P.append(Polygon(list(zip(x[c:c+L[i]],y[c:c+L[i]]))).buffer(0));c+=L[i]
t=STRtree(P);xt=STRtree([Point(u,v) for u,v in zip(X,Y)]);st=dr=0;hb=h.copy();bb=bs.copy()
for i in range(n):
    if P[i].centroid.distance(Point(-889,2745))<12 and h[i]>100*4: hb[i]=0;bb[i]=0;print('harbour centre part',i,h[i]/4,bs[i]/4);continue
    base=bs[i]/4
    if base<8: continue
    A=P[i].area; un=[h[j]/4 for j in t.query(P[i]) if j!=i and bs[j]<bs[i] and P[j].intersection(P[i]).area>.15*A]
    for j in xt.query(P[i].buffer(40)):
        r=affinity.translate(affinity.rotate(box(-a[0][j]/4,-a[1][j]/4,a[0][j]/4,a[1][j]/4),a[2][j]/256*180,origin=(0,0)),X[j],Y[j])
        if r.intersection(P[i]).area>.15*A: un.append(a[3][j]/2)
    if base-max(un+[0])<=4: continue
    if h[i]/4-base>8: bb[i]=0;st+=1
    else: hb[i]=0;bb[i]=0;dr+=1
B2=bytearray(B)
for j in range(N):
    if abs(X[j]+879.5)<1 and abs(Y[j]-2754)<1: # our own Harbour Centre stands here
        for c in (0,1,3): B2[q+c*N+j]=0
open('build/boxes.bin','wb').write(B2)
o2=bytearray(b);o2[ho:ho+2*n]=hb.astype('<u2').tobytes();o2[bo:bo+2*n]=bb.astype('<u2').tobytes();open(f,'wb').write(o2);print('stood',st,'dropped',dr)
