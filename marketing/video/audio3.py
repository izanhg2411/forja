import json, sys, numpy as np, soundfile as sf
# uso: python3 audio3.py [vídeo]  → lee out/<vídeo>/timing.json y escribe out/<vídeo>/mix_raw.wav
VIDEO=sys.argv[1] if len(sys.argv)>1 else 'gymrise'; OUT=f'out/{VIDEO}'
SR=44100
T=json.load(open(f'{OUT}/timing.json')); G=json.load(open(f'guiones/{VIDEO}.json'))
TOTAL=sum(t['D'] for t in T); N=int(SR*TOTAL)
sfx=np.zeros(N); voice=np.zeros(N); music=np.zeros(N)
def add(buf,sig,t,g=1.0):
    i=int(t*SR); n=min(len(sig),len(buf)-i)
    if n>0 and i>=0: buf[i:i+n]+=sig[:n]*g
def env(n,a=0.005,d=0.15):
    t=np.arange(n)/SR; return np.minimum(t/a,1)*np.exp(-t/d)
def pop(f=900):
    n=int(.12*SR); t=np.arange(n)/SR; fr=f*np.exp(-t*18)+f*.5
    return np.sin(2*np.pi*np.cumsum(fr)/SR)*env(n,.002,.04)
rng=np.random.default_rng(1)
def whoosh():
    n=int(.3*SR); x=rng.standard_normal(n); y=np.zeros(n); a=0
    for k in range(n):
        c=0.02+0.3*np.sin(np.pi*k/n); a=a+c*(x[k]-a); y[k]=a
    return y*np.sin(np.pi*np.arange(n)/n)**2*1.3
def thud():
    n=int(.35*SR); t=np.arange(n)/SR
    return np.sin(2*np.pi*(60+120*np.exp(-t*30))*t)*np.exp(-t*9)+rng.standard_normal(n)*np.exp(-t*40)*.3
def ding(f=1320):
    n=int(.9*SR); t=np.arange(n)/SR
    return (np.sin(2*np.pi*f*t)+.5*np.sin(2*np.pi*f*2.01*t)+.25*np.sin(2*np.pi*f*3*t))*env(n,.003,.35)*.45
def chord(fs,dur=1.4):
    n=int(dur*SR); t=np.arange(n)/SR
    return sum(np.sin(2*np.pi*f*t) for f in fs)/len(fs)*env(n,.01,.6)
tick=lambda: pop(2200)*.5
start={t['id']:t['start'] for t in T}; CH={t['id']:t['chunks'] for t in T}
c=lambda sid,n,dx=0: start[sid]+CH[sid][n][0]+dx
for t in T[1:]: add(sfx,whoosh(),t['start']-.1,.35)
def efectos_gymrise():
    E=[]
    E+=[('pop',start['hook']+.02),('pop',start['friend']+.2),('pop',c('friend',1)),('pop',c('friend',2)),('pop',c('friend',2,.15))]
    E+=[('tick',start['notes']+.3+i*.45) for i in range(5)]+[('thud',c('notes',1,.4))]
    E+=[('thud',c('flat',1)),('thud',c('flat',2))]
    E+=[('chord',c('reveal',1,.15)),('dingh',c('reveal',1,.5))]
    E+=[('tick',start['log']+1.15),('tick',start['log']+1.75),('ding',c('log',1,.9)),('dingh',c('log',2))]
    up=max(1.2,CH['ranks'][1][0]-.3)
    E+=[(f'up{i}',start['ranks']+i*up/7) for i in range(7)]+[('sad',c('ranks',2))]
    E+=[('pop',c('coach',2,-.1))]+[('tick',c('coach',2)+i*.11) for i in range(9)]+[('dingh',c('coach',2,1))]
    E+=[('pop',start['friends'])]+[('pop',start['friends']+.6+i*.3) for i in range(3)]+[('pop',c('friends',1,.6))]
    E+=[('pop',start['cta']+.02),('pop',start['cta']+.9),('chordend',c('cta',1))]
    return E
# efectos: en el guion, cada escena puede llevar "sfx": [[tipo, frase, desfase], …]
# (frase = índice de la frase de esa escena, o -1 para el inicio de la escena)
if any('sfx' in sc for sc in G):
    E=[(k,start[sc['id']]+(CH[sc['id']][n][0] if n>=0 else 0)+dx) for sc in G for k,n,dx in sc.get('sfx',[])]
else:
    E=efectos_gymrise()
def sad():
    n=int(1.0*SR); tt=np.arange(n)/SR
    f=np.where(tt<.3,330,np.where(tt<.6,311,294))
    return np.sin(2*np.pi*np.cumsum(f)/SR)*env(n,.01,.5)*.6
for kind,tt in E:
    if kind=='pop': add(sfx,pop(),tt,.5)
    elif kind=='tick': add(sfx,tick(),tt,.6)
    elif kind=='thud': add(sfx,thud(),tt,.8)
    elif kind=='chord': add(sfx,chord([523,659,784,1046]),tt,.6)
    elif kind=='dingh': add(sfx,ding(1568),tt,.4)
    elif kind=='ding': add(sfx,ding(1320),tt,.6)
    elif kind=='sad': add(sfx,sad(),tt,.7)
    elif kind.startswith('up'): add(sfx,pop(600+int(kind[2:])*150),tt,.45)
    elif kind=='chordend': add(sfx,chord([392,494,587,784],2.0),tt,.45)
# voz
for t in T:
    for off,f in t['clips']:
        v,sr=sf.read(f'{OUT}/{f}'); assert sr==24000
        v=np.interp(np.arange(int(len(v)*SR/sr))*sr/SR,np.arange(len(v)),v)
        add(voice,v,t['start']+off,1.0)
# música: ritmo 124 bpm con bajo
beat=60/100; t=0.0; k=0; notes=[55,55,65.4,49]
while t<TOTAL-0.4:
    n=int(.25*SR); tt=np.arange(n)/SR
    add(music,np.sin(2*np.pi*(50+90*np.exp(-tt*40))*tt)*np.exp(-tt*12),t,.9)
    if k%2: add(music,rng.standard_normal(int(.12*SR))*env(int(.12*SR),.001,.03),t,.25)
    add(music,rng.standard_normal(int(.05*SR))*env(int(.05*SR),.001,.01),t+beat/2,.12)
    nb=int(beat*SR); tb=np.arange(nb)/SR; f=notes[(k//4)%4]
    add(music,(np.sin(2*np.pi*f*tb)+.3*np.sin(2*np.pi*f*2*tb))*np.exp(-tb*3),t,.35)
    t+=beat; k+=1
# la música baja cuando habla la voz
envv=np.abs(voice); w=int(.08*SR); envv=np.convolve(envv,np.ones(w)/w,'same'); duck=1-0.65*np.clip(envv/0.05,0,1)
mix=voice*1.0+sfx*0.45+music*0.22*duck
fade=int(SR*.6); mix[-fade:]*=np.linspace(1,0,fade)
sf.write(f'{OUT}/mix_raw.wav',mix/np.max(np.abs(mix))*0.9,SR)
sf.write(f'{OUT}/voz_sola.wav',voice/np.max(np.abs(voice))*0.9,SR)
print('ok',round(TOTAL,2))
