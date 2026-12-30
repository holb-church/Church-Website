# Overture extract: read footers in parallel, then only the row groups that touch the box
import re,requests,io,sys,struct,threading,pickle,os
import pyarrow as pa, pyarrow.parquet as pq, pyarrow.compute as pc
from concurrent.futures import ThreadPoolExecutor
B="https://overturemaps-us-west-2.s3.amazonaws.com/"; REL="release/2026-12-16.0/"
L=threading.local()
def S():
    if not hasattr(L,'s'): L.s=requests.Session()
    return L.s
def rng(k,a,b):
    for i in range(5):
        try:
            r=S().get(B+k,headers={'Range':f'bytes={a}-{b}'},timeout=60); r.raise_for_status(); return r.content
        except Exception as e: err=e
    raise err
class F(io.RawIOBase):
    def __init__(s,k,n): s.k=k;s.n=n;s.p=0;s.c={}
    def readable(s):return True
    def seekable(s):return True
    def tell(s):return s.p
    def seek(s,o,w=0): s.p=o if w==0 else s.p+o if w==1 else s.n+o; return s.p
    def read(s,n=-1):
        if n<0:n=s.n-s.p
        if n==0:return b''
        d=rng(s.k,s.p,min(s.n,s.p+n)-1); s.p+=len(d); return d
def meta(kn):
    k,n=kn; t=rng(k,n-262144,n-1); m=struct.unpack('<I',t[-8:-4])[0]+8
    if m>len(t): t=rng(k,n-m,n-1)
    return pq.read_metadata(io.BytesIO(t[-m:] if False else b'PAR1'+t[-m:]))
def get(p,box,cols,out):
    x0,y0,x1,y1=box
    ks=[];tok=None
    while 1:
        q={"list-type":2,"prefix":REL+p}
        if tok:q["continuation-token"]=tok
        t=requests.get(B,params=q).text
        ks+=list(zip(re.findall("<Key>([^<]+)</Key>",t),map(int,re.findall(r"<Size>(\d+)",t))))
        m=re.search("<NextContinuationToken>([^<]+)",t)
        if not m:break
        tok=m[1]
    def scan(kn):
        try: md=meta(kn)
        except Exception as e: return [(kn,'ERR',str(e)[:80])]
        g0=md.row_group(0); idx={g0.column(i).path_in_schema:i for i in range(g0.num_columns)}
        r=[]
        for g in range(md.num_row_groups):
            G=md.row_group(g); s=lambda c:G.column(idx['bbox.'+c]).statistics
            if s('xmin').min<=x1 and s('xmax').max>=x0 and s('ymin').min<=y1 and s('ymax').max>=y0: r.append(g)
        return [(kn,r,md)] if r else []
    with ThreadPoolExecutor(32) as ex: hits=[h for r in ex.map(scan,ks) for h in r]
    print(p,len(ks),'files; hits',[(h[0][0][-60:-50],h[1] if h[1]=='ERR' else len(h[1])) for h in hits][:20],flush=True)
    jobs=[(h[0],g,h[2]) for h in hits if h[1]!='ERR' for g in h[1]]
    def rd(j):
        kn,g,md=j
        f=pq.ParquetFile(F(*kn),metadata=md,pre_buffer=True)
        c=[x for x in cols if x.split('.')[0] in f.schema_arrow.names]
        t=f.read_row_group(g,columns=c+['bbox'])
        b=pc.struct_field(t['bbox'].combine_chunks(),[0]) if 0 else None
        B_=t['bbox'].combine_chunks(); fld=lambda n:B_.field(n)
        m=pc.and_(pc.and_(pc.less_equal(fld('xmin'),x1),pc.greater_equal(fld('xmax'),x0)),pc.and_(pc.less_equal(fld('ymin'),y1),pc.greater_equal(fld('ymax'),y0)))
        return t.filter(m)
    with ThreadPoolExecutor(8) as ex: ts=list(ex.map(rd,jobs))
    t=pa.concat_tables(ts,promote_options='permissive'); pq.write_table(t,out); print(out,t.num_rows,flush=True)
if __name__=='__main__':
    V=(-123.29,49.19,-122.94,49.40)
    J={'building':("theme=buildings/type=building/",V,['id','geometry','height','num_floors','class','subtype','names','has_parts','roof_shape','roof_height','facade_color','roof_color','min_height']),
    'part':("theme=buildings/type=building_part/",V,['id','geometry','height','num_floors','building_id','min_height','names','roof_shape','roof_height']),
    'segment':("theme=transportation/type=segment/",V,['id','geometry','class','subtype','names','subclass','road_flags']),
    'water':("theme=base/type=water/",(-123.6,49.0,-122.7,49.5),['id','geometry','class','subtype','names']),
    'land':("theme=base/type=land/",V,['id','geometry','class','subtype','names']),
    'land_use':("theme=base/type=land_use/",V,['id','geometry','class','subtype','names']),
    'infra':("theme=base/type=infrastructure/",V,['id','geometry','class','subtype','names','height']),
    'place':("theme=places/type=place/",(-123.10,49.215,-123.08,49.235),['id','geometry','names','categories','addresses'])}
    n=sys.argv[1]; get(*J[n],f'data/{n}.parquet')
