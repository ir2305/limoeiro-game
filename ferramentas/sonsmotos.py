# Sons das motos por tipo. Mistura gravação real de motor de um cilindro com o escapamento calculado (explosão, cano e abafador),
# e acerta o equilíbrio grave/agudo pelo de uma moto de verdade passando na rua.
import sys,json,subprocess; sys.path.insert(0,'/tmp/sons')
from an import *
from scipy.signal import lfilter
import moto2 as M2
OUT='/home/claude/limoeiro-game/sons'; R=np.random.RandomState(11); FAIXA=[31*2**(k/2) for k in range(17)]
ALTO=[-44,-36,-24,-26,-17,-8,-6,-6,-6,-11,-12,-15,-16,-22,-29,-34,-38]   # moto acelerando, giro alto
BAIXO=[-28,-19,-12,-9,-7,-7,-7,-9,-11,-13,-14,-17,-21,-26,-31,-36,-40]    # marcha lenta
def escape(f,n,cil=(1,),var=.05,L=1.15,refl=-.55,ab=900,sopro=.5,tau=.0011):
    N=int(round(n/f*SR)); x=np.zeros(N); ruido=R.normal(0,1,N); env=np.zeros(N); q=np.arange(int(SR*.03))/SR
    # pressão: estalo da abertura da válvula + empurrão mais lento do pistão
    lento=min(.012,.35/f); g=(q/tau)*np.exp(1-q/tau)-.35*(q/(3*tau))*np.exp(1-q/(3*tau))+.28*np.sin(np.pi*np.clip(q/lento,0,1))
    ge=np.exp(-q/(.35*lento+.001))
    a=0
    for k in range(n):
        a=.6*a+R.normal(0,var); s=k*N/n+R.normal(0,.004)*N/n; m=cil[k%len(cil)]*(1+a); i=(int(np.floor(s))+np.arange(len(q)))%N; np.add.at(x,i,g*m); np.add.at(env,i,ge*m)
    x=x+sopro*.22*env*ruido
    y=np.concatenate([x]*3); D=int(2*L/480*SR); b,a1=butter(1,2600/(SR/2)); z=np.zeros(len(y)+D); 
    # cano: a onda vai e volta, perdendo agudo
    h=np.zeros(D*7+400); h[0]=1; e=h.copy(); 
    for r in range(1,7): e=refl*lfilter(b,a1,np.concatenate([np.zeros(D),e[:-D]])); h+=e
    from scipy.signal import fftconvolve
    y=fftconvolve(y,h)[:len(y)]; y=y+.35*0; s1=butter(2,ab/(SR/2),output='sos'); y=.75*sosfilt(s1,y)+.25*y; y=y-y.mean(); return y[N:2*N]/y.std()
def casar(x,alvo,lim=16): # equalização circular por meia oitava
    F=np.fft.rfftfreq(len(x),1/SR); S=np.fft.rfft(x); P=np.abs(S)**2; g=[]
    for b,t in zip(FAIXA,alvo): g.append(t-10*np.log10(P[(F>=b)&(F<b*2**.5)].sum()/P.sum()+1e-9))
    g=np.array(g); g-=np.median(g[5:13]); g=np.clip(g,-lim-14,lim); c=np.array(FAIXA)*2**.25; G=np.interp(np.log(np.maximum(F,1)),np.log(c),g); G[F<25]=-60; G[F>9500]-=(F[F>9500]-9500)/60
    y=np.fft.irfft(S*10**(G/20),len(x)); return y/y.std()
def alvo(f,f0,f1,muda=None):
    u=np.clip(np.log(f/f0)/np.log(f1/f0),0,1); a=np.array(BAIXO)*(1-u)+np.array(ALTO)*u; return a+(np.array(muda) if muda is not None else 0)
def ajusta(x,N): return np.interp(np.arange(N)*len(x)/N,np.arange(len(x)+1),np.append(x,x[0]))
def real(f,n,N): 
    nome='alto' if f>57 else 'meio'; return ajusta(M2.pente(M2.reto(nome,f,n),n),N)
def grava(nome,x,br=56):
    y=np.tanh(x*.42)/.42; y/=y.std(); a=min(.13*np.abs(y).max(),.95); z=np.concatenate([y]*3); z=z/np.abs(y).max()*a
    p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-ar','32000','-b:a',f'{br}k',f'{OUT}/{nome}.mp3'],stdin=subprocess.PIPE); p.communicate(z.astype(np.float32).tobytes())
    return y
TIPOS={
 # nome: rotações, cilindros, cano, abafador, sopro, parte real, mudança no equilíbrio (grave ... agudo)
 'moto':  dict(F=(13,21,34,48,62),cil=(1,),L=1.15,ab=800,sopro=.5,var=.05,real=.55,m=None),
 'biz':   dict(F=(15,24,37,51,66),cil=(1,),L=.85,ab=520,sopro=.3,var=.04,real=.5,m=[-6,-5,-4,-3,-2,0,1,2,2,1,-1,-3,-5,-6,-7,-8,-9]),
 'trilha':dict(F=(12,20,32,46,60),cil=(1,),L=.95,ab=1800,sopro=1.0,var=.09,real=.35,m=[3,3,4,4,3,2,0,0,0,1,2,3,4,4,3,2,0]),
 'esporte':dict(F=(44,76,130,215,345),cil=(1,.88,.95,.84),L=.75,ab=1500,sopro=.55,var=.025,real=0,m=[-4,-4,0,3,4,3,2,1,1,2,3,4,4,5,5,5,3]),
}
if __name__=='__main__':
    J={}
    for t,c in TIPOS.items():
        T=[]
        for i,f in enumerate(c['F']):
            n=int(round((1.9 if t=='esporte' else 2.2)*f)); 
            if f>57 and c['real']: n=min(n,76)
            n-=n%len(c['cil']); y=escape(f,n,c['cil'],c['var']*(1.6 if i==0 else 1),c['L'],-.55,c['ab'],c['sopro']); N=len(y); al=alvo(f if t!='esporte' else f/5.5,c['F'][0] if t!='esporte' else 8,62,c['m'])
            y=casar(y,al)
            if c['real'] and f>30: r=casar(real(f,n,N),al); y=np.sqrt(1-c['real'])*y+np.sqrt(c['real'])*r; y=casar(y,al,6)
            y=grava(f'{t}{i}',y); T.append(round(N/SR,5)); print(t,f,n,'pico %.1f'%np.abs(y).max())
        J[t]=dict(f=list(c['F']),T=T)
    print(json.dumps(J)); json.dump(J,open('/tmp/sons/motos.json','w'))
