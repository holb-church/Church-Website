from prep import *
# bridges (raised decks over water), rail, special footprints
W=shapely.from_wkb(open('build/water.wkb','rb').read()); city=box(-11500,-7200,10500,9500)
sea=unary_union([q for q in W.geoms if q.area>4e5 and q.intersects(city)]).intersection(box(-13000,-9000,12000,11000)); S=pq.read_table('data/segment.parquet',columns=['geometry','class','subtype','names']).to_pylist()
B={'Lions Gate Bridge':(0,0),'Burrard Street':(27,330),'Burrard Bridge':(27,330),'Granville Bridge':(28,420),'Cambie Bridge':(14,260),'Ironworkers Memorial Second Narrows Crossing':(46,500),'Knight Street':(24,350),'Oak Street Bridge':(24,350)}
wd={'motorway':13,'trunk':15,'primary':15,'secondary':14,'tertiary':11,'standard_gauge':6}
shore=sea.boundary; out=[]; import collections as C; cnt=C.Counter()
for r in S:
    w=wd.get(r['class'])
    if not w: continue
    g=XY(shapely.from_wkb(r['geometry']))
    if not g.intersects(city): continue
    ov=g.intersection(sea)
    nm=(r['names'] or {}).get('primary') or ''
    if 'Lions Gate' in nm: continue
    H,R=B.get(nm,(14 if r['class']!='standard_gauge' else 7,140))
    if ov.length<25 and not(nm in B and g.distance(sea)<R): continue
    if H==0: continue
    if ov.length>0 and r['class']=='standard_gauge' and ov.length<60: continue
    n=max(2,int(g.length/20)); 
    for a in [g]:
        ps=[a.interpolate(i/n,normalized=True) for i in range(n+1)]
        row=[]
        for p in ps:
            d=p.distance(shore)*(1 if sea.contains(p) else -1); t=min(1,max(0,(d+R)/(R+40))); t=t*t*(3-2*t); row.append((p.x,p.y,H*t))
        if max(q[2] for q in row)>1.5: out.append((w,row)); cnt[nm]+=1
print(cnt.most_common(30))
with open('build/bridges.json','w') as f: json.dump([[w]+[round(v,1) for q in row for v in q] for w,row in out],f,separators=(',',':'))
