import requests,math,io,numpy as np
from PIL import Image
from concurrent.futures import ThreadPoolExecutor
def tx(lon,z):return (lon+180)/360*2**z
def ty(lat,z):r=math.radians(lat);return (1-math.log(math.tan(r)+1/math.cos(r))/math.pi)/2*2**z
def grab(z,W,S,E,N,out):
    x0,x1=int(tx(W,z)),int(tx(E,z));y0,y1=int(ty(N,z)),int(ty(S,z))
    A=np.zeros(((y1-y0+1)*256,(x1-x0+1)*256),np.float32)
    def g(a):
        x,y=a;r=requests.get(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png',timeout=30);r.raise_for_status()
        i=np.asarray(Image.open(io.BytesIO(r.content)).convert('RGB')).astype(np.float32)
        A[(y-y0)*256:(y-y0+1)*256,(x-x0)*256:(x-x0+1)*256]=i[...,0]*256+i[...,1]+i[...,2]/256-32768
    with ThreadPoolExecutor(16) as ex:list(ex.map(g,[(x,y) for x in range(x0,x1+1) for y in range(y0,y1+1)]))
    np.savez_compressed(out,a=A,z=z,x0=x0,y0=y0);print(out,A.shape,A.min(),A.max())
grab(13,-123.32,49.17,-122.92,49.42,'data/dem13.npz')
grab(11,-123.9,48.95,-122.4,49.75,'data/dem11.npz')
