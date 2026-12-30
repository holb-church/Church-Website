from prep import *
# roads, water, parks, trees, lamps, terrain
S=pq.read_table('data/segment.parquet',columns=['geometry','class','subtype','names']).to_pylist()
W={'motorway':13,'trunk':15,'primary':15,'secondary':13,'tertiary':11,'residential':8,'unclassified':8,'living_street':7,'pedestrian':7,'service':4.5,'standard_gauge':4,'subway':0,'footway':0}
cl=[];pts=[]
box0=box(-11500,-7200,10500,9500); near=box(-150,-4700,1500,-3300)
L=[]
for r in S:
    w=W.get(r['class'],0); g=XY(shapely.from_wkb(r['geometry']))
    nm=(r['names'] or {}).get('primary')
    if r['class']=='footway' and g.intersects(near): w=2
    if not w or not g.intersects(box0): continue
    if r['class']=='service' and not g.intersects(box(-3600,-5000,2400,4200)): continue
    if r['subtype']=='rail' and r['class']!='standard_gauge': continue
    g=g.intersection(box0).simplify(1.0 if not g.intersects(near) else .4)
    for q in getattr(g,'geoms',[g]):
        if q.geom_type=='LineString' and q.length>4: L.append((w if nm!='Fraser Street' else 15.5,1 if nm=='Fraser Street' else 2 if r['subtype']=='rail' else 3 if w==2 else 4 if r['class']=='service' else 0,np.array(q.coords)))
fr=sorted([l[2] for l in L if l[1]==1],key=lambda a:a[0][1]); print('fraser',len(fr),fr[0][0],fr[-1][-1])
L.sort(key=lambda l:(l[1],l[0]))
with open('build/roads.bin','wb') as f:
    f.write(struct.pack('<II',len(L),sum(len(l[2]) for l in L))); f.write(np.array([len(l[2]) for l in L],'<u2').tobytes())
    f.write(np.array([round(l[0]*4) for l in L],'u1').tobytes()); f.write(np.array([l[1] for l in L],'u1').tobytes())
    Q=np.round(np.concatenate([l[2] for l in L])*2).astype('<i2'); f.write(Q[:,0].tobytes());f.write(Q[:,1].tobytes())
print('roads',len(L),len(Q))
big=box(-30000,-14000,22000,14000)
Wt=pq.read_table('data/water.parquet',columns=['geometry','class','subtype','names']).to_pylist()
wp=[]
for r in Wt:
    g=shapely.from_wkb(r['geometry'])
    if g.geom_type not in('Polygon','MultiPolygon') or r['class'] in('swimming_pool','wastewater','basin','reflecting_pool','bay','strait','sewage'): continue
    g=XY(g)
    if g.area>2500 and g.intersects(big): wp.append(shapely.make_valid(g))
    if g.area>3e5: print(r['subtype'],r['class'],(r['names'] or {}).get('primary'),round(g.area/1e6,2),[round(b) for b in g.bounds])
def polyfile(name,groups):
    with open(name,'wb') as f:
        R=[]
        for kind,g,tol in groups:
            g=g.simplify(tol)
            for q in getattr(g,'geoms',[g]):
                if q.geom_type!='Polygon' or q.area<150: continue
                rs=[q.exterior]+[i for i in q.interiors if Polygon(i).area>150]
                for j,ring in enumerate(rs): R.append((kind,j>0,np.array(ring.coords)[:-1]))
        f.write(struct.pack('<II',len(R),sum(len(r[2]) for r in R))); f.write(np.array([len(r[2]) for r in R],'<u2').tobytes()); f.write(np.array([r[0]+(128 if r[1] else 0) for r in R],'u1').tobytes())
        if f.tell()%2:f.write(b'\0')
        Q=np.round(np.concatenate([r[2] for r in R])).astype('<i2') ; f.write(Q[:,0].tobytes());f.write(Q[:,1].tobytes()); print(name,len(R),len(Q))
water=unary_union(wp).intersection(big)
shapely.to_wkb(water); open('build/water.wkb','wb').write(shapely.to_wkb(water))
city=box(-11500,-7200,10500,9500)
LU=pq.read_table('data/land_use.parquet',columns=['geometry','class','subtype','names']).to_pylist(); LA=pq.read_table('data/land.parquet',columns=['geometry','class','subtype','names']).to_pylist()
park=[];wood=[];beach=[]
for r in LU+LA:
    g=shapely.from_wkb(r['geometry'])
    if g.geom_type not in('Polygon','MultiPolygon'): continue
    k=park if r['class'] in('park','pitch','golf_course','cemetery','grass','recreation_ground','fairway','playground','grassland','nature_reserve','meadow','dog_park') or r['subtype'] in('golf',) else wood if r['class'] in('wood','forest') else beach if r['class'] in('beach','sand') else None
    if k is not None:
        g=shapely.make_valid(XY(g))
        if g.area>400 and g.intersects(city): k.append(g.intersection(city))
P=unary_union(park).difference(water);WO=unary_union(wood).difference(water);BE=unary_union(beach)
open('build/wood.wkb','wb').write(shapely.to_wkb(WO))
polyfile('build/areas.bin',[(0,water.intersection(box(-14000,-9000,13000,11000)),1.2),(1,P,3),(2,WO,4),(3,BE,2)])
tr=[]
for r in LA:
    if r['class']=='tree':
        p=XY(shapely.from_wkb(r['geometry'])); tr.append((p.x,p.y))
tr=np.array(tr); print('trees',len(tr),'near church',((abs(tr[:,0]-640)<700)&(abs(tr[:,1]+3971)<700)).sum(),'downtown',((tr[:,0]>-3500)&(tr[:,0]<300)&(tr[:,1]>1000)&(tr[:,1]<4200)).sum())
np.save('build/trees.npy',tr)
I=pq.read_table('data/infra.parquet',columns=['geometry','class']).to_pylist()
lm=np.array([(p.x,p.y) for r in I if r['class']=='street_lamp' for p in [XY(shapely.from_wkb(r['geometry']))]]); print('lamps near',((abs(lm[:,0]-640)<700)&(abs(lm[:,1]+3971)<700)).sum()); np.save('build/lamps.npy',lm)
