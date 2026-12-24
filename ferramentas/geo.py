LA0,LO0=-5.145876,-38.098732
def ll(x,z):
    u,v=x+68,z-16.5; e=.9026*u-.4305*v; s=.4305*u+.9026*v
    return LA0-s/110574, LO0+e/110870
def px(cla,clo,X,Y,m=.3304):  # pixel da imagem -> mapa novo
    e=(X-675)*m+(clo-LO0)*110870; s=(Y-446)*m-(cla-LA0)*110574
    return round(.9026*e+.4305*s-68,1), round(-.4305*e+.9026*s+16.5,1)
if __name__=='__main__':
    for n,p in {'DA0':(-170,25),'AJ0':(-48,45),'SC0':(50,45),'DAfim':(-175,1100),'AJfim':(-50,1100),'SCfim':(45,1100)}.items(): print(n,'%.6f,%.6f'%ll(*p))
    # conferencias
    A=(-5.1465,-38.0990);B=(-5.1490,-38.1000)
    for n,c,X,Y in [('AJxSerafim',A,790,300),('DAxSerafim',A,470,140),('DAxRemN',A,350,420),('DAxRemS',A,295,520),('AJxRem',A,650,600),('AJxRemS',A,575,740),('SINxSer',A,1075,430),('SINxRem',A,960,660),('AJxCapJoao',B,665,470),('SINxCapJoao',B,925,600),('DAxJN',B,150,640),('AJxJN',B,500,790),('SINxCamilo',B,1070,290),('SINxCamilo2',B,850,760)]: print(n,px(*c,X,Y))
