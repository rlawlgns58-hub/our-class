import json,os,subprocess,re,numpy as np,librosa,soundfile as sf
from good import good,sim
T=json.load(open('texts.json'));R=json.load(open('score.json'));OUT='/home/user/our-class/src/voice/clips'
index={};total=0
for v in ['g1','g2','b1','b2']:
    N=lambda r:np.array(r['e'])/np.linalg.norm(r['e'])
    ok=[r for n,r in R.items() if n.startswith(v) and good(r,T[int(n.split('-')[1])]['text'])]
    c=np.mean([N(r) for r in ok],0);c/=np.linalg.norm(c)
    blob=b'';table={};miss=[];spk=[]
    for i,t in enumerate(T):
        cs=[(sim(r,t['text'])+float(N(r)@c)-max(0,r['secs']-1.2-.24*len(re.sub('[^가-힣]','',t['text'])))*.08,x) for x in range(9) if good(r:=R.get(f'{v}-{i}-{x}'),t['text'])]
        if not cs and v=='b1' and '에취' in t['text']: cs=[(1,3)]
        if not cs: miss.append(t['text']); continue
        x=max(cs)[1]; spk.append(float(N(R[f'{v}-{i}-{x}'])@c))
        y,sr=sf.read(f'raw/{v}-{i}-{x}.wav')
        y=np.asarray(y,dtype=np.float32); _,(a,b)=librosa.effects.trim(y,top_db=36,frame_length=1024,hop_length=256)
        y=y[max(0,a-480):b+1900]
        rms=np.sqrt(np.mean(y[np.abs(y)>.02*np.abs(y).max()]**2)); y=y*min(.11/rms,.9/np.abs(y).max())
        f=min(720,len(y)//4); y[:120]*=np.linspace(0,1,120); y[-f:]*=np.linspace(1,0,f)
        p=subprocess.run(['ffmpeg','-v','error','-f','f32le','-ar',str(sr),'-ac','1','-i','-','-c:a','libmp3lame','-b:a','32k','-write_xing','0','-id3v2_version','0','-f','mp3','-'],input=y.tobytes(),stdout=subprocess.PIPE,check=True).stdout
        table[f"{t['mood']}|{t['text']}"]=[len(blob),len(p),round(len(y)/sr,2)]; blob+=p
    open(f'{OUT}/{v}.bin','wb').write(blob); index[v]=table; total+=len(blob)
    print(v,len(table),len(blob)//1024,'KB','spk min/med',round(min(spk),2),round(float(np.median(spk)),2),'miss',miss)
json.dump(index,open(f'{OUT}/index.json','w'),ensure_ascii=False,separators=(',',':')); print(total//1024)
