# Som da moto a partir de uma gravação real acelerando (motor2.wav, repositório ml-motorcycles, MIT)
import sys; sys.path.insert(0,'/tmp/sons')
from an import *
from scipy.interpolate import interp1d
from scipy.signal import sosfiltfilt,butter,firwin,fftconvolve
OUT='/home/claude/limoeiro-game/sons'
x=ld('/tmp/ref/ml-motorcycles/Assets/Agent/FX/Audio/motor2.wav')
x=sosfiltfilt(butter(2,40/(SR/2),'high',output='sos'),x)
def trilha(a,b,f0a):
    # f0 fina por harmonicos, seguindo de perto a anterior
    N=8192; T=np.arange(a,b-N/SR,.05); f=np.fft.rfftfreq(65536,1/SR); o=[]; q=f0a
    for t in T:
        y=x[int(t*SR):int(t*SR)+N]*np.hanning(N); S=np.log(np.abs(np.fft.rfft(y,65536))+1e-3); F=np.arange(q-1.2,q+1.2,.03); h=np.arange(1,27)
        s=[(S[np.round(h*z/SR*65536).astype(int)]-S[np.round((h-.5)*z/SR*65536).astype(int)]).mean() for z in F]; q=F[int(np.argmax(s))]; o.append(q)
    o=np.array(o); p=np.polyfit(T-T[0],o,3); return T+N/2/SR,np.polyval(p,T-T[0])
def ciclos(a,b,f0a):
    """fase do motor (em voltas de explosão) ao longo do trecho, corrigida pelo 3o harmonico"""
    T,F=trilha(a,b,f0a); t=np.arange(int(a*SR),int(b*SR))/SR; fi=np.interp(t,T,F); ph=np.cumsum(fi)/SR
    y=x[int(a*SR):int(b*SR)]
    # acerto fino: desvio de fase lento, medido em vários harmonicos juntos (o vento não engana todos)
    for passo in range(3):
        W=int(SR*.35); H=int(SR*.05); w=np.hanning(W); des=[]; ce=[]; d0=0
        D=np.linspace(-.5,.5,201)[:-1] if passo==0 else np.linspace(-.12,.12,121)
        hs=np.arange(3,24)
        for c in range(0,len(y)-W,H):
            C=[]; 
            for h in hs:
                z=y[c:c+W]*w*np.exp(-2j*np.pi*h*ph[c:c+W]); n=np.sqrt((y[c:c+W]**2).mean()); C.append(z.sum()/(n*W))
            des.append(C); ce.append(c+W//2)
        des=np.array(des); u=des/np.maximum(np.abs(des),1e-9)*np.abs(des)**.5
        # desvio entre janelas vizinhas: soma coerente dos harmonicos
        g=np.linspace(-.04,.04,161); acc=[0]
        for i in range(1,len(u)):
            r=[(np.real(u[i]*np.conj(u[i-1])*np.exp(-2j*np.pi*hs*q))).sum() for q in g]; acc.append(acc[-1]+g[int(np.argmax(r))])
        acc=np.convolve(np.pad(acc,3,'edge'),np.ones(7)/7,'valid'); ph=ph+np.interp(np.arange(len(y)),ce,acc)
    return t,ph,y
trechos={'alto':(3.0,4.7,57.2),'meio':(8.0,13.0,49.5),'fim':(12.0,16.6,53.0)}
def volta(nome):
    a,b,f=trechos[nome]; t,ph,y=ciclos(a,b,f); return t,ph,y
def reto(nome,f,n):
    """trecho com rotação constante: n explosões a f Hz (timbre anda junto, pouco)"""
    t,ph,y=volta(nome); p0=ph[int(.1*SR)]; p0=np.ceil(p0); L=int(round(n/f*SR)); X=int(.10*SR); alvo=p0+np.arange(L+X)*(n/L); g=interp1d(ph,y,bounds_error=False,fill_value=0)(alvo) if ph[-1]>alvo[-1] else None
    if g is None: raise SystemExit(f'{nome} curto: tem {ph[-1]-p0:.0f}, quer {n}')
    w=.5-.5*np.cos(np.linspace(0,np.pi,X)); g[:X]=g[:X]*w+g[L:L+X]*(1-w); return g[:L]
def media(g,n): # ciclo medio, para achar onde a explosão bate
    L=len(g); c=interp1d(np.arange(L),g,fill_value='extrapolate')((np.arange(n*400)/400)*L/n).reshape(n,400); return c
def pente(g,n): # soma cada explosão com as vizinhas: o motor fica, o vento diminui
    L=len(g); T=L/n; r=np.zeros(L)
    for k,w in ((-2,.35),(-1,.8),(0,1),(1,.8),(2,.35)): r+=w*np.interp((np.arange(L)+k*T)%L,np.arange(L+1),np.append(g,g[0]))
    return r
if __name__=='__main__':
    for k in trechos:
        t,ph,y=volta(k); print(k,'voltas',round(ph[-1]-ph[0]),'f',round((ph[SR//2]-ph[0])*2,1),round((ph[-1]-ph[-SR//2])*2,1))
    for nome,f,n in (('alto',62,80),('meio',52,200),('fim',55,200)):
        g=reto(nome,f,n); c=media(g,n); m=c.mean(0); e=np.sqrt((c**2).mean(0)); print(nome,'repetição (ciclo médio/total): %.2f'%(m.std()/c.std()),'pico env',int(e.argmax()),np.round(e[::40]/e.mean(),2))
    import json
    def salva(n,x,br=64,vol=.5):
        x=x/np.abs(x).max()*vol; p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-ar','32000','-b:a',f'{br}k',f'{OUT}/{n}.mp3'],stdin=subprocess.PIPE); p.communicate(x.astype(np.float32).tobytes())
    def prat(x,f,db): # reforço ou corte de grave
        g=10**(db/20)-1; return x+g*sosfiltfilt(butter(1,f/(SR/2),output='sos'),x)
    def espec(x):
        f=np.fft.rfftfreq(len(x),1/SR); S=np.abs(np.fft.rfft(x))**2; return ' '.join('%d:%.0f'%(b,10*np.log10(S[(f>=b)&(f<b*2)].sum()/S.sum()+1e-9)) for b in (31,62,125,250,500,1000,2000,4000,8000))
    B=[]
    # parada: gravação de moto em marcha lenta, inteira, só um pouco mais devagar / mais rápida
    q=ld('/tmp/sons/esc/audio/3-119455-A-44.wav'); q=q[:len(np.trim_zeros(q))]; q=sosfiltfilt(butter(2,45/(SR/2),'high',output='sos'),q); q=q[int(.2*SR):int(4.6*SR)]; q=prat(q,170,-7)
    for f in (14,22):
        r=f/18.8; g=np.interp(np.arange(0,len(q)-1,r),np.arange(len(q)),q); X=int(.25*SR); L=min(len(g)-X,int(3*SR)); w=np.linspace(0,np.pi/2,X); h=g[:L].copy(); h[:X]=h[:X]*np.sin(w)+g[L:L+X]*np.cos(w); B.append((f,h))
    for nome,f,n in (('meio',36,108),('meio',50,150),('alto',62,78)): B.append((f,prat(pente(reto(nome,f,n),n),220,8)))
    J=[]
    for i,(f,g) in enumerate(B):
        g=g/g.std(); g=np.tanh(g*.33)*3; g/=g.std(); J.append([f,round(len(g)/SR,5)]); print(i,f,round(len(g)/SR,5),'pico/rms %.1f'%np.abs(g).max(),espec(g)); salva(f'moto{i}',np.concatenate([g,g,g]),64,.12*np.abs(g).max())
    print(json.dumps(J))
