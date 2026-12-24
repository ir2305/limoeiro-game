import sys; sys.path.insert(0,'/tmp/osm')
from bai import deLL,w
C={1:(-5.1566,-38.1012),2:(-5.1592,-38.1018),3:(-5.1614,-38.1030)}
def ll(i,x,y): a,b=C[i]; return a-(y-446)*.3304/110574, b+(x-675)*.3304/110870
def g(i,x,y): return tuple(round(q,1) for q in w(deLL(*ll(i,x,y))))
if __name__=='__main__':
    for n,i,x,y in [('sind-lane',1,250,350),('ost-clovis',1,745,215),('ost-lane',1,590,520),('nair-lane',1,875,690),('nair-val',2,955,95),('ost-cosme',2,485,290),('nair-cosme',2,785,425),('ost-castro',2,345,595),('nair-castro',2,625,745),('sousa-val',2,1215,260),('sousa-cosme',2,1100,490),('sind-val',1,85,660)]: print(n,g(i,x,y),'%.6f,%.6f'%ll(i,x,y))
    for n,i,x,y in [('v1',2,820,5),('v2',2,620,325),('v3',2,890,490),('v4',2,735,510),('v5',1,300,705),('v6',2,900,60)]: print(n,'%.6f,%.6f'%ll(i,x,y))
