import json, numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
k=Kokoro('models/kokoro-v1.0.int8.onnx','models/voices-v1.0.bin')
VOICE='em_alex'; SPEED=0.94; LEAD=0.25
DESIGN={'hook':3.4,'friend':3.6,'notes':3.6,'flat':3.4,'reveal':3.2,'log':3.8,'ranks':3.8,'coach':4.6,'friends':3.6,'cta':4.4}
S=json.load(open('script.json')); T=[]; start=0
for sc in S:
    t=LEAD; chunks=[]; clips=[]
    for j,c in enumerate(sc['chunks']):
        s,sr=k.create(c['say'],voice=VOICE,speed=SPEED,lang='es'); s=np.asarray(s,np.float32)
        idx=np.where(np.abs(s)>0.01)[0]; s=s[max(0,idx[0]-200):idx[-1]+800]
        f=f"v3_{sc['id']}_{j}.wav"; sf.write(f,s,sr); d=len(s)/sr
        chunks.append([round(t,3),round(d,3)]); clips.append([round(t,3),f]); t+=d+c['pause']
    D=round(max(t,DESIGN[sc['id']]*0.85),3)
    T.append({'id':sc['id'],'D':D,'start':round(start,3),'chunks':chunks,'clips':clips,'caps':[c['cap'] for c in sc['chunks']],'voice':[chunks[0][0],chunks[-1][0]+chunks[-1][1]-chunks[0][0]]})
    start+=D
json.dump(T,open('timing.json','w'))
print([(x['id'],x['D']) for x in T],'total',round(start,1))
