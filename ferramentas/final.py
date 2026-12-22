import sys; sys.path.insert(0,'/tmp/osm')
from ruas import *
KXN=[(-105,-185),(-78,-145),(-57,-112),(-5,-44),(42,40),(62,92),(100,130),(148,182),(197,235)]
KXS=[(-105,-185),(-57,-112),(-3,-45),(42,20),(100,95),(148,160),(197,235)]
KZ=[(-257,-340),(-203,-280),(-80,-132),(-36,-66),(-5,-19),(7,26),(66,92),(125,150),(181,201),(235,252),(329,338),(389,405),(434,442),(502,481)]
def pw(K,v):
    if v<=K[0][0]: return K[0][1]+(v-K[0][0])
    for (a,b),(c,d) in zip(K,K[1:]):
        if v<=c: return b+(d-b)*(v-a)/(c-a)
    return K[-1][1]+(v-K[-1][0])
def w(p):
    t=max(0,min(1,(p[1]-60)/(200-60))); t=t*t*(3-2*t)
    return (round(pw(KXN,p[0])*(1-t)+pw(KXS,p[0])*t,1),round(pw(KZ,p[1]),1))
D={}
for r in R: D.setdefault(r['nome'],[]).append([w(p) for p in r['pts']])
if __name__=='__main__':
    for n,l in D.items():
        for p in l: print(n,p)
    for k,v in L.items(): print(k,w(v))
    print('deleg',w(g('C',893,233)),'semaf',[w(g(*q)) for q in [('D',407,655),('A',502,547),('B',858,208),('B',718,497),('D',570,425)]])
