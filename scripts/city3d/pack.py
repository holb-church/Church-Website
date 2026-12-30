import gzip,struct,os
N=['boxes.bin','polys.bin','roads.bin','areas.bin','trees.bin','bridges.json','dem_city.png','dem_wide.png']
B=[open('build/'+n,'rb').read() for n in N]; raw=struct.pack('<I',len(B))+b''.join(struct.pack('<I',len(b)) for b in B)+b''.join(b+b'\0'*(-len(b)%4) for b in B)
open('build/vancouver.dat','wb').write(gzip.compress(raw,9,mtime=0)); print(os.path.getsize('build/vancouver.dat'),len(raw))
