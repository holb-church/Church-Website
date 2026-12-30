from prep import *
from PIL import Image, ImageDraw
from scipy.ndimage import map_coordinates, gaussian_filter
def merc(lon,lat,z):
    r=np.radians(lat); return (lon+180)/360*2**z*256,(1-np.log(np.tan(r)+1/np.cos(r))/np.pi)/2*2**z*256
D={13:np.load('data/dem13.npz'),11:np.load('data/dem11.npz')}; AA={k:D[k]['a'] for k in D}
def samp(x,y,z):
    px,py=merc(x/KX+LON0,y/KY+LAT0,z); d=D[z]; return map_coordinates(AA[z],[py-d['y0']*256-.5,px-d['x0']*256-.5],order=1,mode='nearest')
W=shapely.from_wkb(open('build/water.wkb','rb').read())
def grid(x0,y0,x1,y1,s,z,sm):
    nx=int((x1-x0)/s)+1;ny=int((y1-y0)/s)+1
    X,Y=np.meshgrid(x0+np.arange(nx)*s,y0+np.arange(ny)*s); h=np.maximum(samp(X.ravel(),Y.ravel(),z).reshape(ny,nx),0)
    h=gaussian_filter(h,sm)
    k=4; im=Image.new('L',(nx*k,ny*k)); d=ImageDraw.Draw(im)
    f=lambda r:[((a-x0)/s*k+k/2,(b-y0)/s*k+k/2) for a,b in r.coords]
    for q in W.geoms:
        if q.geom_type!='Polygon':continue
        if q.bounds[0]>x1 or q.bounds[2]<x0 or q.bounds[1]>y1 or q.bounds[3]<y0: continue
        lake=samp(np.array([q.representative_point().x]),np.array([q.representative_point().y]),z)[0]>25
        if lake: continue
        d.polygon(f(q.exterior),fill=255)
        for i in q.interiors: d.polygon(f(i),fill=0)
    m=np.asarray(im.resize((nx,ny),Image.BOX)).astype(float)/255
    raw=np.maximum(samp(X.ravel(),Y.ravel(),z).reshape(ny,nx),0); h=np.where((m>.5)|((raw<.6)&(Y>13900)),0,np.maximum(h,2.2)); return h,m,nx,ny
def save(h,n,q):
    v=np.clip(np.round(h*q),0,65535).astype(np.uint16); a=np.zeros(h.shape+(3,),np.uint8);a[...,0]=v>>8;a[...,1]=v&255; Image.fromarray(a).save(f'build/{n}.png',optimize=True)
h,m,nx,ny=grid(-11500,-7200,10500,9500,50,13,1.2); print(nx,ny,h.max()); save(h,'dem_city',8)
np.savez('build/dem_city.npz',h=h)
g=lambda x,y:map_coordinates(h,[[(y+7200)/50],[(x+11500)/50]],order=1)[0]
print('fraser profile',[(y,round(g(700,y))) for y in range(-6000,1400,400)])
print('church',g(640,-3971),'QE',g(-1000,-1995),'downtown',g(-1300,2670))
h,m,nx,ny=grid(-32000,-14000,24000,36000,100,11,.6); print(nx,ny,h.max()); save(h,'dem_wide',8)
# forest trees: jittered scatter inside woods near the flight path, plus the mapped single trees
WO=shapely.from_wkb(open('build/wood.wkb','rb').read()); rng=np.random.default_rng(3); out=[]
def scat(b,s,lim):
    X,Y=np.meshgrid(np.arange(b[0],b[2],s),np.arange(b[1],b[3],s)); X=X.ravel()+rng.uniform(-.45,.45,X.size)*s;Y=Y.ravel()+rng.uniform(-.45,.45,Y.size)*s
    k=shapely.contains_xy(WO,X,Y); p=np.column_stack((X[k],Y[k])); print(b,len(p)); return p
sp=scat((-4500,3600,-1600,6400),17,0); oth=scat((-3600,-5500,2600,3600),18,0); pac=scat((-10800,-3200,-6000,1800),42,0); ns=scat((-9000,6400,9000,9300),48,0)
tr=np.load('build/trees.npy'); k=(tr[:,0]>-5000)&(tr[:,0]<3500)&(tr[:,1]>-5600)&(tr[:,1]<5000); tr=tr[k]; print('single',len(tr))
rows=[(p,1) for p in np.vstack((sp,ns,pac))]+[(p,2) for p in oth]+[(p,0) for p in tr]
P=np.array([r[0] for r in rows]);K=np.array([r[1] for r in rows]); o=np.lexsort((rng.random(len(P)),np.floor(P[:,0]/1000),np.floor(P[:,1]/1000)));P=P[o];K=K[o]
with open('build/trees.bin','wb') as f:
    f.write(struct.pack('<I',len(P))); Q=np.round(P*2).astype('<i2'); f.write(Q[:,0].tobytes());f.write(Q[:,1].tobytes());f.write(K.astype('u1').tobytes())
lm=np.load('build/lamps.npy'); 
print('trees total',len(P))
