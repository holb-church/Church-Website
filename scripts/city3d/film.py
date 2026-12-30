# python3 film.py FOLDER OUT.film WxH [crf] [vp9] : turns the filmed pictures (film.mjs) into one small file that scrolling can move through.
# H.264, because every phone can play it; vp9 is only for testing in a browser without H.264. Needs ffmpeg.
import glob,json,struct,subprocess as S,sys,tempfile,os
src,out,wh=sys.argv[1:4]; crf=(sys.argv[4:5] or ['27'])[0]; vp9='vp9' in sys.argv[5:]; w,h=map(int,wh.split('x')); EVERY=20; t=tempfile.mkdtemp(); f=f'{t}/f.'+('webm' if vp9 else 'mp4')
enc=['-c:v','libvpx-vp9','-crf',crf,'-b:v','0','-g',str(EVERY),'-keyint_min',str(EVERY),'-auto-alt-ref','0','-lag-in-frames','0','-cpu-used','5','-row-mt','1'] if vp9 else ['-c:v','libx264','-preset','veryslow','-crf',crf,'-profile:v','high','-level','4.0','-x264-params',f'bframes=0:ref=2:keyint={EVERY}:min-keyint={EVERY}:scenecut=0:open-gop=0:aq-mode=3','-movflags','+faststart']
S.run(['ffmpeg','-v','error','-y','-framerate','30','-i',f'{src}/%04d.jpg','-vf',f'scale={w}:{h}:flags=lanczos:out_color_matrix=bt709:out_range=tv,format=yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-color_range','tv',*enc,f],check=True)
P=json.loads(S.check_output(['ffprobe','-v','error','-select_streams','v','-show_entries','packet=pos,size,flags','-of','json',f]))['packets']; d=open(f,'rb').read()
for i,p in enumerate(P): assert ('K' in p['flags'])==(i%EVERY==0),i
setup=b''; codec='vp09.00.31.08'
if not vp9: i=d.index(b'avcC'); n=struct.unpack('>I',d[i-4:i])[0]; setup=d[i+4:i-4+n]; codec='avc1.'+setup[1:4].hex()
if vp9:  # webm keeps each picture inside a small wrapper; take the pictures from an ivf copy instead
    S.run(['ffmpeg','-v','error','-y','-i',f,'-c','copy',f'{t}/f.ivf'],check=True); v=open(f'{t}/f.ivf','rb').read(); o=32; pics=[]
    while o<len(v): n=struct.unpack('<I',v[o:o+4])[0]; pics.append(v[o+12:o+12+n]); o+=12+n
else: pics=[d[int(p['pos']):int(p['pos'])+int(p['size'])] for p in P]
pos={}; [pos.update(json.load(open(n))) for n in glob.glob(f'{src}/names_*.json')]; N=[]
for k in range(len(pos['0'])):
    I=[i for i in range(len(pics)) if pos[str(i)][k]]; a=I[0]; N.append([a,[c for i in range(a,I[-1]+1) for c in ([round(q*1e4) for q in pos[str(i)][k]] if pos[str(i)][k] else [None,None])]])
notes=json.dumps(dict(codec=codec,when=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'film_when.json'))),w=w,h=h,every=EVERY,setup=len(setup),sizes=[len(p) for p in pics],names=N),separators=(',',':')).encode()
open(out,'wb').write(struct.pack('<I',len(notes))+notes+setup+b''.join(pics)); print(out,codec,len(pics),'pictures',round(os.path.getsize(out)/1e6,2),'MB, largest',max(map(len,pics)))
