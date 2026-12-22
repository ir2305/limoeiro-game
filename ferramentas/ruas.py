import math, json
TH=math.radians(25.5); S=0.45; PX=0.7435
C={'A':(-5.1456,-38.0983),'B':(-5.149496,-38.100302),'C':(-5.153396,-38.099599),'D':(-5.1417,-38.0963)}
def m(t,x,y):
    la,lo=C[t]; return ((lo-C['A'][1])*110870+(x-760)*PX, -(la-C['A'][0])*110574+(y-418)*PX)
O=m('A',760,480)
def g(t,x,y):
    e,s=m(t,x,y); e-=O[0]; s-=O[1]
    return (round((e*math.cos(TH)+s*math.sin(TH))*S+12,1), round((-e*math.sin(TH)+s*math.cos(TH))*S+4,1))
R=[]
def rua(nome,tipo,w,txt,**k):
    pts=[]; t=None
    for tok in txt.split():
        if tok in 'ABCD': t=tok; continue
        x,y=map(float,tok.split(',')); pts.append(g(t,x,y))
    # tira pontos quase iguais (emenda de uma tela com a outra)
    q=[pts[0]]
    for p in pts[1:]:
        if math.hypot(p[0]-q[-1][0],p[1]-q[-1][1])>3: q.append(p)
    R.append(dict(nome=nome,tipo=tipo,w=w,pts=q,**k))
rua('Av. Dom Aureliano Matos','avenida',12,'D 590,215 510,400 468,490 430,580 405,655 A 650,215 625,275 580,385 540,470 502,547 470,625 430,720 B 700,180 570,430 480,610 395,770 C 290,215 195,410 115,565',mao=1)
rua('Rua Cônego Bessa','avenida',10,'A 835,527 845,492 790,462 778,440 765,350 752,240 748,130 768,70 D 500,570 525,515',mao=1)
rua('Rua Sabino Roberto de Freitas','avenida',11,'D 525,515 570,425 640,280 700,150 755,55')
rua('volta','avenida',9,'D 525,515 478,490',mao=1)
rua('Rua Cel. Antônio Joaquim','avenida',11,'C 275,650 365,460 440,290 510,165 B 660,640 718,505 795,350 860,210 A 590,735 640,610 705,478',mao=1)
rua('Rua Cel. Serafim Chaves','rua',9,'A 705,478 835,527',mao=1)
rua('Rua Cel. Serafim Chaves','canteiro',15,'A 510,372 573,395 690,460 705,478')
rua('Rua Cel. Malveira','rua',7,'A 465,625 415,605 445,520 470,460 505,390 540,300 610,180 635,130 672,62',mao=1)
rua('Rua Inácio Mendes','rua',7,'D 520,220 440,400 390,440 295,600 A 530,150 420,370 355,510 295,655 B 490,310 365,590 280,792')
rua('Travessa Patrício Roberto','rua',7,'D 295,600 450,665')
rua('pontezinha','rua',7,'D 0,562 130,572 240,575 295,600')
rua('Rua Anísio Batista','rua',7,'A 637,145 750,195')
rua('mercado','rua',7,'A 530,150 605,190')
rua('galpao','rua',7,'A 560,245 625,275')
rua('Rua Professor Ricarte','rua',8,'A 752,207 900,195 1035,195 1100,200 1190,212 1240,228 1405,315 1520,365')
rua('Rua Prof. Joaquim Menezes','rua',8,'D 617,450 A 910,60 905,200 903,410 898,525 890,555')
rua('Rua José Osterne Júnior','avenida',11,'D 752,600 A 1048,190 1040,400 1035,585 945,720 B 1215,175 1130,350 1000,640 C 820,240 690,500 610,655 550,780')
rua('Av. dos Expedicionários','avenida',11,'D 752,600 755,520 880,240 960,80')
rua('Rua Cel. José Estácio','rua',8,'D 888,600 A 1195,210 1180,420 1170,640')
rua('jeronimo sul','rua',7,'A 1045,250 1190,254 1225,256')
rua('evolucao','rua',8,'A 905,408 1050,410 1190,422 1365,500 1520,565')
rua('Rua Cel. Serafim Chaves','rua',8,'A 845,492 900,525 1045,590 1170,645 1300,700')
rua('xadrez sul','rua',7,'A 835,527 890,555')
rua('Rua Camilo Brasiliense','rua',8,'A 295,655 420,730 B 715,140 858,208 985,265 1130,345 1265,415 1395,480 1520,550')
rua('Av. Cel. Francisco Remígio','canteiro',15,'A 500,560 650,635 830,720 B 1060,110 1220,185 1340,240 1520,320')
rua('Rua Sindulfo Chaves','rua',9,'A 835,527 770,665 735,760 B 985,265 910,410 845,560 790,680 C 625,240 540,400 455,580 385,700')
rua('rua do NIT','rua',7,'A 890,555 820,715')
rua('Rua Cel. José Nunes','rua',8,'B 315,290 395,335 570,420 718,505')
rua('Rua Cel. José Nunes','canteiro',15,'B 718,505 845,560 1000,640 1130,705 C 1200,215 1500,350')
rua('Rua Cap. João Eduardo','rua',8,'B 800,350 910,410 1065,490 1190,560 1320,630 1520,730')
rua('Rua João Maria de Freitas','rua',8,'B 265,595 340,630 445,685 C 505,180 620,240 780,320 895,378 1050,455 1165,510 1290,580')
rua('cemiterio','rua',8,'C 165,210 285,275 420,335 535,400 715,490 820,540 950,605 1085,670')
rua('Rua Joaquim Rodrigues dos Santos','rua',8,'C 210,390 365,465 480,525')
rua('ariete','rua',8,'C 455,580 610,655 740,720')
rua('Av. Cel. Clóvis Alexandrino','avenida',11,'C 115,565 275,650 390,700 560,785')
rua('Rua Estevam Remígio','rua',8,'A 1485,60 1405,315 1365,500 B 1538,210 1460,360 1395,480 1320,630 C 1200,215 1105,480')
rua('r3','rua',8,'B 1340,240 1265,415 1190,560 1130,705 C 895,378 820,540 740,720')
rua('Rua Manoel Saraiva','rua',8,'D 515,400 570,425 755,515 890,580 1020,640 1160,705')
rua('Rua Raimundo Felipe Neto','rua',8,'D 520,220 585,248 640,280 820,375 960,440 1095,505')
rua('Rua Padre Custódio','rua',8,'D 500,597 617,602 752,602 888,604')
rua('rod norte','rua',7,'B 790,680 C 745,130 840,190')
L={'catedral':g('A',760,480),'praca':g('A',730,400),'coluna':g('A',665,270),'taxistas':g('A',728,225),'mercado quarteirao':g('A',692,212),'m.carne':g('A',575,160),'m.peixe':g('A',522,127),'xadrez':g('A',868,525),'nit':g('A',836,421),'rodoviaria':g('B',731,685),'praca rod N':g('B',762,570),'esc normal':g('B',560,520),'hey?':g('B',800,712),'campo florestal':g('C',1277,410),'cemiterio':g('C',133,323),'jeronimo':g('A',1122,229),'deoclecio':g('A',457,570),'hospital':g('D',780,240),'pc canteiro N':g('D',467,600),'camara':g('A',424,523),'fafidam':g('A',335,735),'teatro':g('B',935,695)}
if __name__=='__main__':
    for r in R: print(r['nome'],r['tipo'],r.get('mao',''),r['pts'])
    for k,v in L.items(): print(k,v)
    from PIL import Image,ImageDraw
    K=1.6; X0,Z0=-260,-480; im=Image.new('RGB',(int(720*K),int(1000*K)),'#eee'); d=ImageDraw.Draw(im)
    P=lambda p:((p[0]-X0)*K,(p[1]-Z0)*K)
    for v in range(-250,460,50): d.line([P((v,Z0)),P((v,520))],fill='#ddd'); d.text(P((v,Z0+3)),str(v),fill='red')
    for v in range(-450,520,50): d.line([P((X0,v)),P((460,v))],fill='#ddd'); d.text(P((X0+2,v)),str(v),fill='red')
    for r in R: d.line([P(p) for p in r['pts']],fill={'avenida':'#e90','canteiro':'#cc0'}.get(r['tipo'],'#888'),width=max(1,int(r['w']*K)))
    for r in R: a=r['pts'][len(r['pts'])//2-1]; b=r['pts'][len(r['pts'])//2]; d.text(P(((a[0]+b[0])/2,(a[1]+b[1])/2)),r['nome'][:18],fill='#000')
    for k,v in L.items(): x,y=P(v); d.ellipse([x-4,y-4,x+4,y+4],fill='blue'); d.text((x+5,y-5),k,fill='blue')
    im.save('/tmp/osm/plano.png')
