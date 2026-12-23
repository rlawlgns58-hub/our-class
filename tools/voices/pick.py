import json,os,glob,sys,re,numpy as np,librosa,torch,soundfile as sf,unicodedata,difflib
from transformers import WhisperForConditionalGeneration,WhisperProcessor
torch.set_num_threads(int(os.environ.get('TH','4')))
T=json.load(open('texts.json')); R=json.load(open('score.json')) if os.path.exists('score.json') else {}
p=WhisperProcessor.from_pretrained('whisper'); m=WhisperForConditionalGeneration.from_pretrained('whisper',dtype=torch.bfloat16).eval()
_l=torch.load
# resemblyzer 패키지에 들어 있는 가중치만 이 방식으로 연다
torch.load=lambda *a,**k:_l(*a,**{**k,'weights_only':False})
from resemblyzer import VoiceEncoder,preprocess_wav
enc=VoiceEncoder('cpu',verbose=False)
j=lambda s:unicodedata.normalize('NFD',re.sub('[^가-힣]','',s))
fs=[f for f in sorted(glob.glob('raw/*.wav')) if os.path.basename(f)[:-4] not in R]
def flush(): json.dump(R,open('score.json','w'),ensure_ascii=False)
for k in range(0,len(fs),16):
    b=fs[k:k+16]; ys=[]
    for f in b:
        y,_=librosa.load(f,sr=16000); ys.append(y)
    x=p([np.pad(y,(0,8000)) for y in ys],sampling_rate=16000,return_tensors='pt').input_features.to(torch.bfloat16)
    with torch.no_grad(): o=m.generate(x,language='ko',task='transcribe',max_new_tokens=60)
    for f,y,t in zip(b,ys,p.batch_decode(o,skip_special_tokens=True)):
        n=os.path.basename(f)[:-4]; i=int(n.split('-')[1]); want=T[i]['text']
        yt,_=librosa.effects.trim(y,top_db=32)
        f0,v,_=librosa.pyin(yt,fmin=100,fmax=800,sr=16000,frame_length=1024,resolution=0.3); f0=f0[v]
        try: e=enc.embed_utterance(preprocess_wav(np.pad(yt,(0,16000)),source_sr=16000)).tolist()
        except Exception: e=None
        R[n]=dict(asr=t.strip(),sim=round(difflib.SequenceMatcher(None,j(want),j(t),autojunk=False).ratio(),2),f0=float(np.median(f0)) if len(f0) else 0,secs=round(len(yt)/16000,2),e=e)
    flush(); print(k+len(b),len(fs),flush=True)
