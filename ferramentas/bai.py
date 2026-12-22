import sys; sys.path.insert(0,'/tmp/osm')
from final import *
def deLL(la,lo):
    e=(lo-C['A'][1])*110870-O[0]; s=-(la-C['A'][0])*110574-O[1]
    return ((e*math.cos(TH)+s*math.sin(TH))*S+12,(-e*math.sin(TH)+s*math.cos(TH))*S+4)
def px15(x,y): return (-5.1465-(y-396)*5.947/110574, -38.094+(x-760)*5.947/110870)
def px14(x,y): return (-5.148-(y-396)*11.894/110574, -38.1+(x-760)*11.894/110870)
B={'Ilha':px15(614,322),'Luis Alves':px15(715,183),'Boa Fe':(-5.12892,-38.08678),'Bom Nome':(-5.14209,-38.0848),'Limoeirinho':(-5.15437,-38.10394),'Bom Jesus':px15(266,612),'Socorro':(-5.16008,-38.10195),'Pitombeira':px15(728,671),'Popular':px15(793,699),'Mons Otavio':px14(822,371),'Joao XXIII':px14(803,429),'Santa Luzia':(-5.1414,-38.09128),'Brotolandia':(-5.15585,-38.10097),'Sao Raimundo':px14(845,149),'Praca BomNome':px15(879,349),'Barragem':px14(1006,697),'Encontro rios':px15(179,287)}
for i,p in enumerate([(1035,60),(1050,160),(1085,262),(1070,390),(1010,490),(945,560),(880,690),(845,760)]): B['cont%d'%i]=px15(*p)
if __name__=='__main__':
    for k,v in B.items():
        r=deLL(*v); print(k,'%.5f,%.5f'%v,'real*.45',[round(q) for q in r],'jogo',w(r))
    inv={}
    for k,(t,x,y) in {'camara':('A',424,523),'fafidam':('A',335,735),'teatro':('B',935,695),'mcarne':('A',575,160),'mpeixe':('A',522,127),'galpao':('A',602,232),'coluna':('A',665,270),'hospital':('D',780,240),'deleg':('C',893,233),'cemit':('C',133,323)}.items():
        la,lo=C[t]; print(k,'%.6f,%.6f'%(la-(y-418)*PX/110574, lo+(x-760)*PX/110870))
