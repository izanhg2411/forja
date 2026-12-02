import json, os, sys, numpy as np, soundfile as sf
# uso: python3 voice3.py [vídeo]  → lee guiones/<vídeo>.json y escribe en out/<vídeo>/
VIDEO=sys.argv[1] if len(sys.argv)>1 else 'gymrise'
S=json.load(open(f'guiones/{VIDEO}.json')); OUT=f'out/{VIDEO}'; os.makedirs(OUT,exist_ok=True)
from kokoro_onnx import Kokoro
k=Kokoro('models/kokoro-v1.0.int8.onnx','models/voices-v1.0.bin')
import os, subprocess
# Ajustes opcionales por variables de entorno (por defecto, como el vídeo 1):
#   SPEED (0.94), PITCH (1 = sin cambio; 1.09 ≈ +1,5 semitonos), PAUSE (factor de las pausas, 1),
#   MINLEN (la escena dura al menos MINLEN × su duración de diseño, 0.85), BANG=1 (exclamaciones en frases cortas)
VOICE='em_alex'; SPEED=float(os.environ.get('SPEED',0.94)); LEAD=0.25
PITCH=float(os.environ.get('PITCH',1)); PAUSE=float(os.environ.get('PAUSE',1)); MINLEN=float(os.environ.get('MINLEN',0.85)); BANG=os.environ.get('BANG')=='1'
def bang(t,c={}):
    # «Hierro.» → «¡Hierro!»: solo frases de 1-3 palabras que acaban en punto (y sin "calm": true en el guion)
    w=t.strip()
    if c.get('calm'): return t
    return f'¡{w[:-1]}!' if BANG and w.endswith('.') and not w.endswith('...') and len(w.split())<=3 and not w.startswith('¡') else t
T=[]; start=0
for sc in S:
    t=LEAD; chunks=[]; clips=[]
    for j,c in enumerate(sc['chunks']):
        s,sr=k.create(bang(c['say'],c),voice=c.get('voice',VOICE),speed=c.get('speed',SPEED),lang='es'); s=np.asarray(s,np.float32)  # cada frase puede llevar su voz
        idx=np.where(np.abs(s)>0.01)[0]; s=s[max(0,idx[0]-200):idx[-1]+800]
        f=f"v_{sc['id']}_{j}.wav"; sf.write(f'{OUT}/{f}',s,sr)
        if PITCH!=1:  # sube el tono sin cambiar la duración
            subprocess.run(['ffmpeg','-v','error','-y','-i',f'{OUT}/{f}','-af',f'asetrate={int(sr*PITCH)},aresample={sr},atempo={1/PITCH:.4f}',f'{OUT}/p_{f}'],check=True); os.replace(f'{OUT}/p_{f}',f'{OUT}/{f}'); s,_=sf.read(f'{OUT}/{f}')
        d=len(s)/sr
        chunks.append([round(t,3),round(d,3)]); clips.append([round(t,3),f]); t+=d+c['pause']*PAUSE
    D=round(max(t,sc['d']*MINLEN),3)
    T.append({'id':sc['id'],'D':D,'start':round(start,3),'chunks':chunks,'clips':clips,'caps':[c['cap'] for c in sc['chunks']],'voice':[chunks[0][0],chunks[-1][0]+chunks[-1][1]-chunks[0][0]]})
    start+=D
json.dump(T,open(f'{OUT}/timing.json','w'))
print([(x['id'],x['D']) for x in T],'total',round(start,1))
