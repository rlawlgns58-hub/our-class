import torch,time,json,os,soundfile as sf
from qwen_tts import Qwen3TTSModel
torch.set_num_threads(4)
VOICES={
'g1':'A 5-year-old Korean girl with a high, clear, bright and tiny childlike voice.',
'g2':'A 6-year-old Korean girl with a soft, warm, slightly nasal and sweet childlike voice.',
'b1':'A 5-year-old Korean little boy, a small child with a high-pitched, lively, slightly husky kid voice.',
'b2':'A 5-year-old Korean little boy, a small child with a high-pitched, round and gentle kid voice.'}
MOOD={'joy':'Thrilled and giggly, bursting with excitement.','warm':'Affectionate and gentle, smiling while speaking.','proud':'Very proud, showing off cheerfully.',
'shy':'Shy and bashful, speaking softly with a small giggle.','sad':'Sad and worried, voice trembling a little.','cry':'Crying and whimpering, sobbing while speaking.',
'surprised':'Surprised and amazed, voice jumping up.','puzzled':'Curious and a little confused, asking a question.','sleepy':'Very sleepy, yawning, slow and drowsy.',
'whisper':'Whispering a secret to a friend, playful and breathy.','cross':'Pouting and upset, a little whiny, arguing over a toy.'}
T=json.load(open('texts.json'))
m=Qwen3TTSModel.from_pretrained('/tmp/tts/design',device_map='cpu',dtype=torch.bfloat16)
os.makedirs('raw',exist_ok=True)
import sys
R=json.load(open('score.json')) if os.path.exists('score.json') else {}
from good import good
c=int(sys.argv[1])
jobs=[(v,i,c) for v in VOICES for i in sorted(range(len(T)),key=lambda i:len(T[i]['text'])) if not any(good(R.get(f'{v}-{i}-{x}'),T[i]['text']) for x in range(9))]
jobs=[j for j in jobs if not os.path.exists(f'raw/{j[0]}-{j[1]}-{j[2]}.wav')]
a=time.time()
for k in range(0,len(jobs),16):
    b=jobs[k:k+16]
    torch.manual_seed(1000*b[0][2]+k+7)
    w,sr=m.generate_voice_design(text=[T[i]['text'] for _,i,_ in b],language=['Korean']*len(b),
      instruct=[f"{VOICES[v]} {MOOD[T[i]['mood']]} Natural and spontaneous like a real kindergartener talking, not like a narrator. Pronounces every word clearly in standard Korean, no extra sounds after the sentence." for v,i,_ in b],max_new_tokens=max(len(T[i]['text']) for _,i,_ in b)*4+22)
    for (v,i,c),x in zip(b,w): sf.write(f'raw/{v}-{i}-{c}.wav',x,sr)
    print(k+len(b),len(jobs),round(time.time()-a),flush=True)
print('DONE')
