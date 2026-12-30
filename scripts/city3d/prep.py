# Turns the raw map extract into the compact files the page loads
import pyarrow.parquet as pq, numpy as np, shapely, collections, math, json, re, struct, sys
from shapely import affinity
from shapely.ops import unary_union, transform
from shapely.geometry import box, Polygon, Point, LineString
LON0,LAT0=-123.1,49.26; KX=111320*math.cos(math.radians(49.26))*1.0014; KY=111200
def XY(g): return shapely.transform(g,lambda a:np.column_stack(((a[:,0]-LON0)*KX,(a[:,1]-LAT0)*KY)))
if __name__=='__main__':
    T=pq.read_table('data/building.parquet',columns=['id','geometry','height','num_floors','class','names','has_parts','subtype']).to_pydict()
    n=len(T['id']); G=XY(shapely.from_wkb(T['geometry'])); C=shapely.centroid(G); cx,cy=shapely.get_x(C),shapely.get_y(C); A=shapely.area(G)
    pt=pq.read_table('data/part.parquet').to_pylist(); PARTS=collections.defaultdict(list)
    for r in pt: PARTS[r['building_id']].append(r)
    # replaced by hand-made models
    SKIP=re.compile(r'^(Canada Place|BC Place|Science World|Simon Fraser University Harbour Centre|Vancouver Convention Centre West|Bloedel Floral Conservatory|Vancouver City Hall)$')
    # heights the map is missing (published heights in metres)
    H={'The Stack':162.3,'Shaw Tower':149,'The Melville':141.4,'Royal Centre':141,'Bentall 5':140.1,'Park Place':140,'Fairmont Pacific Rim':139.6,'Telus Garden':135.6,'Patina':126.2,'The Mark':123.4,'Vancouver Centre II':122.8,'Jameson House':118.6,'The Ritz':118.3,'West One':117,'The Exchange':114.3,'Venus':109.4,'Quaywest Tower I':103,'Carmana Hotel':100,'Granville Square':138.4,'One Burrard Place':167.6,'Vancouver House':150.3}
    rng=np.random.default_rng(7); boxes=[];polys=[];rep={}
    def emit(g,h,base,kind):
        if g.is_empty or h<=0: return
        if g.geom_type=='MultiPolygon': 
            for q in g.geoms: emit(q,h,base,kind)
            return
        if g.geom_type!='Polygon':return
        a=g.area
        if a<18: return
        m=g.minimum_rotated_rectangle
        if m.geom_type!='Polygon': return
        r=a/m.area
        small=h<13 and a<420 and base==0
        if (r>.86 or small) and base==0 and (h<45 or r>.93):
            c=np.array(m.exterior.coords)[:4]; e0=c[1]-c[0]; e1=c[2]-c[1]; l0,l1=np.hypot(*e0),np.hypot(*e1)
            if l0<l1: e0,l0,l1=e1,l1,l0
            s=math.sqrt(r) if small else 1
            l0*=s;l1*=s
            if l0<120:
                boxes.append((m.centroid.x,m.centroid.y,l0,l1,math.atan2(e0[1],e0[0])%math.pi,h,kind)); return
        s=g.simplify(.6 if a<3000 else 1.0)
        if s.geom_type!='Polygon' or len(s.exterior.coords)<4:return
        s=shapely.geometry.polygon.orient(s)
        polys.append((np.array(s.exterior.coords)[:-1],h,base,kind))
    for i in range(n):
        x,y=cx[i],cy[i]
        if not(-11500<x<10500 and -7000<y<9500): continue
        nm=(T['names'][i] or {}).get('primary') or ''
        if A[i]>60 and re.search('Canada Place|BC Place|Science World|Harbour Centre|Central Library|Hotel Vancouver|Convention Centre West|Bloedel F|One Wall|Marine Building|City Hall$|Butterfly|Rogers Arena|Pan Pacific',nm): rep[nm]=[[round(float(q),1) for q in p] for p in shapely.get_coordinates(G[i].simplify(1))]
        if SKIP.match(nm): continue
        a=A[i]; h=T['height'][i]; f=T['num_floors'][i]
        if a<34: continue
        if abs(x-640)<14 and abs(y+3971)<8 and a<260 and shapely.contains_xy(G[i],(-123.09121-LON0)*KX,(49.22429-LAT0)*KY): print('church',shapely.get_coordinates(G[i]).round(1).tolist(),h); continue
        core=-3200<x<200 and 1000<y<4000
        known=H.get(nm)
        if known: h=known
        elif not h or (f and f>8 and h<f*2.2): h=f*3.05+3 if f else None
        if T['has_parts'][i] and T['id'][i] in PARTS and not known:
            P=PARTS[T['id'][i]]; ok=False
            for r in P:
                ph=r['height'] or (r['num_floors'] or 0)*3.05
                if ph:
                    pb=r['min_height'] or 0
                    if ph>pb: emit(XY(shapely.from_wkb(r['geometry'])),ph,pb,2 if ph>30 else 1); ok=True
            if ok: continue
        if not h:
            h=(rng.uniform(9,16) if a>400 else rng.uniform(7,11)) if core else (rng.uniform(5.2,8.2) if a<260 else rng.uniform(5,9))
            if a<60: h=3.2
        kind=2 if h>26 else 1 if (a>330 or h>11 or T['subtype'][i] in('commercial','industrial','education')) else 0
        if abs(x-(640+(y+5998)*.0231))<52 and -5200<y<700 and a>90: kind=max(kind,1) # shops along Fraser have flat roofs
        emit(G[i],h,0,kind)
    print('boxes',len(boxes),'polys',len(polys),'pts',sum(len(p[0]) for p in polys))
    json.dump(rep,open('build/replaced.json','w'))
    # tile order, important first inside each tile so distance can thin the small sheds
    B=np.array(boxes); tx=np.floor(B[:,0]/1000).astype(int);ty=np.floor(B[:,1]/1000).astype(int)
    imp=-(B[:,2]*B[:,3]*B[:,5]); o=np.lexsort((imp,tx,ty)); B=B[o]
    with open('build/boxes.bin','wb') as fo:
        k=len(B); fo.write(struct.pack('<I',k))
        fo.write(np.round(B[:,0]*2).astype('<i2').tobytes()); fo.write(np.round(B[:,1]*2).astype('<i2').tobytes())
        for c,s in((2,2),(3,2)): fo.write(np.clip(np.round(B[:,c]*s),1,255).astype('u1').tobytes())
        fo.write((np.round(B[:,4]/math.pi*256).astype(int)%256).astype('u1').tobytes()); fo.write(np.clip(np.round(B[:,5]*2),1,255).astype('u1').tobytes()); fo.write(B[:,6].astype('u1').tobytes())
    polys.sort(key=lambda p:(p[0][:,1].mean()//1000,p[0][:,0].mean()//1000))
    with open('build/polys.bin','wb') as fo:
        fo.write(struct.pack('<II',len(polys),sum(len(p[0]) for p in polys)))
        fo.write(np.array([len(p[0]) for p in polys],'<u2').tobytes())
        fo.write(np.array([round(p[1]*4) for p in polys],'<u2').tobytes()); fo.write(np.array([round(p[2]*4) for p in polys],'<u2').tobytes())
        fo.write(np.array([p[3] for p in polys],'u1').tobytes()); 
        if fo.tell()%2: fo.write(b'\0')
        Q=np.round(np.concatenate([p[0] for p in polys])*2).astype('<i2'); fo.write(Q[:,0].tobytes()); fo.write(Q[:,1].tobytes())
