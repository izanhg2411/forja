import json, os, sys, numpy as np, soundfile as sf
# uso: python3 voice3.py [vídeo]  → lee guiones/<vídeo>.json y escribe en out/<vídeo>/
VIDEO=sys.argv[1] if len(sys.argv)>1 else 'gymrise'
S=json.load(open(f'guiones/{VIDEO}.json')); OUT=f'out/{VIDEO}'; os.makedirs(OUT,exist_ok=True)
from kokoro_onnx import Kokoro
k=Kokoro('models/kokoro-v1.0.int8.onnx','models/voices-v1.0.bin')
VOICE='em_alex'; SPEED=0.94; LEAD=0.25
T=[]; start=0
for sc in S:
    t=LEAD; chunks=[]; clips=[]
    for j,c in enumerate(sc['chunks']):
        s,sr=k.create(c['say'],voice=c.get('voice',VOICE),speed=c.get('speed',SPEED),lang='es')  # cada frase puede llevar su voz; s=np.asarray(s,np.float32)
        idx=np.where(np.abs(s)>0.01)[0]; s=s[max(0,idx[0]-200):idx[-1]+800]
        f=f"v_{sc['id']}_{j}.wav"; sf.write(f'{OUT}/{f}',s,sr); d=len(s)/sr
        chunks.append([round(t,3),round(d,3)]); clips.append([round(t,3),f]); t+=d+c['pause']
    D=round(max(t,sc['d']*0.85),3)
    T.append({'id':sc['id'],'D':D,'start':round(start,3),'chunks':chunks,'clips':clips,'caps':[c['cap'] for c in sc['chunks']],'voice':[chunks[0][0],chunks[-1][0]+chunks[-1][1]-chunks[0][0]]})
    start+=D
json.dump(T,open(f'{OUT}/timing.json','w'))
print([(x['id'],x['D']) for x in T],'total',round(start,1))
