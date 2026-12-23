# Posição real de cada comércio (pixel no print do mapa, 0,33 m por pixel) -> coordenada do jogo. Gera src/dadoscomercio.js
import sys; sys.path.insert(0,'/tmp/osm')
from bai import deLL, w
IMG={'0':(-5.1406,-38.0965),'1':(-5.1428,-38.0975),'2':(-5.1451,-38.0990),'3':(-5.1474,-38.0998),'4':(-5.1498,-38.1010),'5':(-5.1523,-38.1020),'6':(-5.1547,-38.1028)}
M=.3303
# rua|lado|print|x|y|nome (parecido, sem logo)|parede|fundo|letra|vãos|largura|extra
D='''
DA|L|0|224|577|ELETRO DO VALE|#e9e4d6|#1f4f8f|#ffffff|GG|8|
DA|L|0|248|700|STILOSA/MODA FEMININA|#f3efe9|#1b1b1d|#f2b7c9|VV|7|
DA|O|1|428|175|SUPER AMIGÃO/SUPERMERCADO|#f4f4f1|#d6241f|#ffe14a|GVG|13|quadro:'#d6241f',prio:2,icone:'🛒'
DA|L|1|480|215|DROGARIA NOSSA|#f7f7f4|#1f8a4c|#ffffff|VV|8|quadro:'#1f8a4c'
DA|L|1|440|330|BANCO DO NORDESTE|#9aa2ac|#f4f4f2|#a3262b|jjpjj|17|andar:2,azulejo:true,d:14,prio:2,corPlat:'#b4bac2',icone:'$'
DA|O|1|328|314|MOTO PEÇAS MICHEL|#dd2b30|#c21f26|#ffffff|GG|9|andar:2,corPlat:'#dd2b30'
DA|O|1|366|326|CREDI FÁCIL|#eadfce|#1f7fd0|#ffffff|GV|6.5|andar:2,sacada:[1],recuo:true,portao:'#e08a2a'
DA|O|1|385|305|SINDICATO RURAL|#e9efc9|#f4f5ee|#3f7a3a|Vj|8|platibanda:1.1,hNome:0.7
DA|O|1|408|270|SALÃO DE BELEZA|#e8d3a6|#f1e3e0|#a3223a|pV|7|andar:2
DA|O|1|316|440|MERCADINHO SILVA|#f0dfb0|#c1121f|#ffffff|GG|9|
DA|O|1|232|620|NETO CELL/ASSISTÊNCIA|#e8ebee|#1b2f6b|#5fd0ff|V|6|
DA|L|1|293|690|MANIA KIDS|#fbeef3|#f06a9b|#ffffff|VV|7|
DA|O|1|182|747|SHOPPING POPULAR|#efe9d8|#e2732a|#ffffff|GGG|12|prio:2,icone:'S'
DA|O|2|608|212|CENTRO DAS SACOLAS|#efe9da|#8f8f8b|#ffffff|GG|8|faixa:'#b6323a',altFaixa:1.3
DA|O|2|600|230|NATIVO/PRODUTOS NATURAIS|#3f7a44|#6d5a3d|#e9d28a|G|6|
DA|O|2|567|288|NAIA DESIGN|#f4f2ec|#20242a|#ffffff|VV|7|
DA|O|2|547|345|COMERCIAL ZÉ DINO/MAT. DE CONSTRUÇÃO|#e3dccb|#f4c21f|#1d3f8a|GG|9|
DA|O|2|581|410|MERCANTIL PAGUE POUCO|#f1ead9|#c1121f|#ffe14a|GG|8|
DA|O|2|494|478|ÓTICA ANNI|#8fb6cf|#17181b|#f0963a|V|6|andar:2,sacada:[1],recuo:true,azulejo:true
DA|O|2|487|498|VIP MODA|#efeadb|#2a4f86|#ffffff|pG|6.5|andar:2
DA|L|2|651|312|KARAJÁ MODAS|#c9474c|#e7e4dc|#a3222b|GG|8|
DA|L|2|595|364|MADEÃ|#b9aa98|#b9aa98|#ffffff|VV|9|platibanda:2.8,altNome:4.1,cor2:'#a99a88'
DA|L|2|583|385|ÓTICA OZANA|#efeeea|#2546a8|#f4c430|V|6|quadro:'#e0a21f',andar:1
DA|L|2|574|402|ÓTICAS VIANNA|#efeadf|#4a4540|#d9b45a|VV|8|andar:2
DA|L|2|566|422|MIX CELL/ATACAREJO|#1b3f9a|#1b46ad|#ffffff|VG|7|
DA|L|2|563|455|INFO GAMES|#e8e6ef|#3b1d78|#7dff9a|V|6|
DA|L|2|484|636|ESPORTE MODAS|#c4685a|#cf1f2e|#f1d9a0|VVVVV|18|andar:2,d:14,prio:2,quadro:'#c22a34'
DA|L|2|470|690|J. M. VESTUÁRIO|#e7e2d4|#26408a|#ffffff|GG|8|
DA|O|2|400|682|ÓTICA VEJO|#eef1f2|#7cc79a|#24489c|VVV|10|andar:3,quadro:'#2f9a5c'
DA|O|2|387|715|LUCIANO'S ÓTICA|#f5f5f3|#121212|#d9b45a|pV|8|andar:2
DA|O|2|338|805|NOÁ MULTIMARCAS|#dfe3e6|#16324a|#ffffff|VV|7|
DA|L|2|414|790|ÓTICA LIMOEIRO|#f1f1ee|#0d6d8c|#ffffff|V|6|
DA|L|2|402|838|CONSERTA CELULAR|#e9e2d0|#e2612a|#ffffff|G|6|
DA|L|3|638|114|HAIDEN|#f4f1ea|#2a2d33|#ffffff|VV|7|
DA|O|3|427|418|PINGUINHO DE GENTE/MODA INFANTIL|#fdf3d6|#3aa6d8|#ffffff|VV|8|
DA|L|3|475|494|ARUÃ RESTÔ|#5a3a26|#1f1712|#f0b04a|GG|9|
DA|L|3|377|688|XEROX DA MARIA|#f0ecdf|#1f3f8f|#ffffff|V|6|
DA|L|3|347|748|IGREJA EVANGÉLICA|#f2f2ee|#24408e|#ffffff|-p-|11|platibanda:2,pe:4.2
DA|O|4|554|91|PIZZARIA DONATTO|#e9d8b6|#8a1f1a|#ffe3a3|GG|8|
DA|O|4|563|128|AUTO ESCOLA SIGA|#f3f3f0|#f4c21f|#15181c|V|7|
DA|O|4|554|167|BICICLETAS E PEÇAS|#dbe4ea|#1f6fb0|#ffffff|GG|8|
DA|O|4|483|253|INGLÊS E ESPANHOL/CURSO DE IDIOMAS|#f4f4f2|#d3202c|#ffffff|Vp|9|andar:1
DA|O|4|440|412|OTTO'S/VARIEDADES|#3a6fc4|#8577c6|#f2903a|VG|8|andar:2,sacada:[1],recuo:true
DA|O|4|434|398|AÇAÍ LIM|#e3ec62|#c9dc3a|#b5262e|G|6.5|
DA|O|4|391|487|INOX MOOV/MOTO ELÉTRICA|#e9eef0|#0b8f6a|#ffffff|VV|8|
DA|O|4|383|521|VALORIZA MOTOS|#eceae4|#1b2a6b|#f2f2f2|GV|8|
DA|O|4|338|573|BARBEARIA CRAVO E ROSA|#e8d9cf|#17181d|#e25a6a|V|6|
DA|O|4|297|678|AUTO ESCOLA MONÓLITO|#f0ede2|#1d5fae|#ffffff|V|7|
DA|O|5|498|101|BATERIAS MOURA NOVA|#f2f2ee|#d6241f|#ffe14a|GG|8|
DA|O|5|427|249|CURSO DE MATEMÁTICA|#eef3f7|#2f9ad6|#ffffff|Vj|8|
DA|O|5|402|290|CARENA/AGROPECUÁRIA|#e6ead9|#2f7a38|#ffffff|GG|8|
DA|L|5|562|216|FACULDADE EAD|#eef1f6|#173a86|#ffffff|VV|8|
DA|L|5|502|252|DANNA BRONZE|#f6e7d6|#c98a3a|#ffffff|V|6|
DA|O|5|406|352|CANTO DO CHEIRO|#f2f3ee|#1e2a24|#cfd6d0|VG|8|andar:2,sacada:[1],recuo:true,quadro:'#2f9a5c'
DA|O|5|384|372|BORRACHARIA|#d79aa0|#b5653f|#ffffff|G|5.5|
DA|O|5|371|383|NOVA ERA|#2b3a9c|#1d2658|#e8c15a|GG|7.5|
DA|L|5|424|418|PLANTÃO DA ADEGA|#2b2d33|#f4c21f|#15181c|G|7|
DA|O|5|310|514|ODONTO LIMO|#f4f7f7|#1fa39a|#ffffff|V|7|
DA|L|5|372|624|INVESTE CAR/CARROS USADOS|#e9ebee|#c1121f|#ffffff|VV|10|
DA|L|5|330|650|PNEUS E RODAS|#93a5c6|#ecd3a0|#d6241f|G|10|andar:2,quadro:'#b52a3a'
DA|L|5|376|782|BORRACHARIA PRINCESA|#d6cfbd|#15181c|#f4c430|G|7|
DA|O|5|167|783|SAAE/ÁGUA E ESGOTO|#f2f4f5|#1c6fb8|#ffffff|jpj|11|
DA|O|6|338|183|LIMO FRUTAS|#f0ead0|#3f9a3a|#ffe14a|GG|9|
DA|L|6|394|208|AFIRMA FARMA|#f7f7f5|#d6241f|#ffffff|VV|8|
DA|O|6|320|234|JAGUAR BAR|#c98a4a|#3a1f12|#ffd166|G|7|
DA|L|6|367|265|LABORATÓRIO BIO|#f1f6f8|#1a7fb0|#ffffff|V|8|
CB|O|1|347|740|GILMÁRIO'S MODAS|#e8e2d6|#8a1f3a|#ffffff|VV|8|
CB|L|1|413|678|LOTERIA LIMOEIRO|#eef1ee|#1c62b0|#ffffff|V|6|quadro:'#e98a1f'
CB|L|1|410|720|PONTO LAR|#d8b98a|#f0b41f|#ffffff|VV|9|platibanda:2,altNome:3.3
CB|L|1|408|801|GUERRA CALÇADO|#efece6|#1f3f8f|#ffe14a|VV|8|
CB|L|1|417|860|ZENI MÓVEIS E ELETRO|#f2f2ef|#d6241f|#ffffff|VVV|12|quadro:'#d6241f'
CB|L|2|932|116|DARLAN CELL|#e9ecf2|#16243f|#5fd0ff|V|6|
CB|L|2|933|192|TALISMÃ MODA|#f1e7ea|#6b1f4a|#ffffff|VV|7|
CB|L|2|935|215|ESPAÇO DA MODA|#e7e4dd|#c61f38|#ffffff|VV|8|andar:2,sacada:[1],recuo:true
CB|L|2|938|232|PONTO DO CELULAR|#5b2f8a|#5b2f8a|#ff7a5a|V|5.5|
CB|L|2|984|254|DROGARIA MAIS POPULAR|#f4f5f6|#d6182e|#ffffff|GV|7.5|andar:3,quadro:'#d6182e'
CB|L|2|945|280|LELÉO CONSTRUÇÕES|#f2f1ee|#f4f4f2|#c23a34|GG|8|platibanda:2.1,altNome:3.3,quadro:'#e8553f'
CB|L|2|950|330|FARMÁCIA PAGUE POUCO|#f3f3f1|#1b3f9a|#ffffff|VV|10|quadro:'#d6241f',prio:2,icone:'F'
CB|L|2|952|352|DROGARIA FEITOSA|#eef4ee|#2f8f4a|#ffffff|V|6|
CB|L|2|960|405|HOTEL CLÁSSICO|#e6d6b8|#5a3a22|#f0d9a3|Vp|11|andar:3,icone:'🛏'
CB|L|2|1012|449|FARMÁCIA SÃO RAIMUNDO|#f3f4f1|#f1f4f0|#c0322e|VV|9|andar:2,quadro:'#4fae3c'
CB|L|2|1025|505|CASAS DA BAÍA|#3f86c6|#1d47a8|#ffffff|GV|10|platibanda:2.8,altNome:3.3,cor2:'#3f86c6',prio:2,icone:'CB'
CB|L|2|980|563|ELETRO LAR|#eceae4|#d8431f|#ffffff|VV|9|
CB|O|2|862|286|FARMÁCIA LIMOEIRENSE|#f1f4f0|#1f7a4a|#ffffff|VV|7|
CB|O|2|880|441|CORREIO|#f4c21f|#f4c21f|#1b3f9a|Vp|9|icone:'✉'
SR|L|1|501|513|KDM MODAS|#f0eeea|#15171b|#ffffff|VVV|11|
SR|L|1|544|403|GUARANÁ E VITAMINAS|#f2dfae|#2f7a38|#ffe14a|G|6.5|
SR|L|1|595|323|CASA FREITAS/UTILIDADES|#f0f0ed|#d6241f|#ffffff|VVV|13|quadro:'#1b3f9a',prio:1
SR|L|1|628|280|CASA DO CELULAR|#1c1f2b|#141a33|#f0a63a|VV|8|platibanda:1.8,altNome:3.4,prio:1
SR|L|1|650|255|MAGAZINE DA LUIZA|#cfe3f0|#2f7fd0|#ffffff|GG|10|platibanda:3,altNome:3.3,quadro:'#ee6a1f',prio:2,icone:'ML'
SR|L|1|638|232|TOP 20 MODAS|#f4f3f0|#17181b|#f4d02f|VV|9|andar:2,sacada:[1],recuo:true
SR|L|1|632|205|TORRA DO POVÃO|#f2ede0|#f4d02f|#d6241f|GG|9|
SR|O|1|589|113|PANIFICADORA SALLES|#f0dcb8|#7a4a1f|#ffe3a3|GV|8|
SR|O|1|536|248|MAIS CASE|#eef0f4|#2b2f8a|#ffffff|V|6|
SR|O|0|354|657|LOJA DO COREANO|#f3f1ec|#d6241f|#ffffff|VV|8|
SR|O|0|417|520|ORTOPEDIA|#f2f6f8|#1c6fb8|#ffffff|V|8|
SR|L|0|526|642|AUTO ESCOLA CAMPELLO|#eeeae0|#1b4fa0|#f4d02f|Vp|10|
SR|O|0|522|352|ÓTICA DO VALE|#eef1f2|#13707d|#ffffff|V|7|
SR|O|0|553|292|LABORATÓRIO SÃO LUÍS|#f3f6f8|#1a5fa8|#ffffff|Vj|8|
SR|O|0|586|235|DROGARIA SÃO LUÍS|#f6f6f3|#d6241f|#ffffff|VV|9|
SR|O|0|610|160|HÉLISON CELL|#e8ebf0|#1a2a55|#5fd0ff|V|6|
SR|L|0|686|175|SUPERMERCADO QUEIROGA|#f3f3f0|#e03124|#ffffff|VGGV|22|platibanda:2.4,altNome:4.2,hNome:1.8,pe:3.8,quadro:'#2a8f47',d:20,prio:2,icone:'🛒'
AJ|O|2|746|820|OUSADA CALÇADOS|#f1e9ea|#a3224f|#ffffff|VV|8|
AJ|O|3|995|83|CONNECTA RELÓGIOS|#e9e7e2|#1c1f26|#e8c15a|V|6|
AJ|L|3|972|218|BARBEARIA OFF|#dcdcd6|#15171b|#ffffff|V|6|
AJ|L|3|968|260|J CELL|#e8edf2|#1f3f8f|#ffffff|V|6|
AJ|L|3|890|428|BANCO DO BRASIL|#e9e7df|#f4dc1f|#1b3f9a|VpV|9.6|andar:2,quadro:'#f4dc1f',prio:3,em:122.5,icone:'$'
AJ|O|3|749|583|LOTERIA JAGUAR|#eef1ee|#1c62b0|#ffffff|V|7|quadro:'#e98a1f'
AJ|O|3|732|620|LABORATÓRIO LIMOEIRENSE|#f2f6f6|#127a6a|#ffffff|Vj|9|
AJ|L|3|831|670|PREFEITURA MUNICIPAL/DE LIMOEIRO DO NORTE|#f1efe6|#1d5fae|#ffffff|VVpVV|18|andar:2,hNome:1.3,d:13,prio:3,em:167.2,icone:'PM'
AJ|L|3|719|822|HOSPITAL SÃO RAIMUNDO|#eef2f2|#1d6f9a|#ffffff|VpV|14|andar:2,prio:3,em:184.6,icone:'+'
AJ|O|3|601|806|ETHOS FARMA|#f6f7f6|#1c9a8a|#ffffff|VV|8|
AJ|L|4|1004|242|BANCO BRADO|#f1efee|#c4122f|#ffffff|VV|12|quadro:'#c4122f',prio:2,icone:'$'
AJ|L|4|972|294|SALÃO NOVO PERFIL|#ece4d6|#26282d|#ffffff|V|7|
AJ|L|4|874|486|CARTÓRIO 1º OFÍCIO|#efebdf|#233a5e|#ffffff|pV|9|
AJ|L|5|872|408|INSTITUTO VIVALLE|#eef3ee|#2f8a5a|#ffffff|V|8|
AJ|O|5|775|343|LINDA NOIVA|#fbf1f3|#d98aa5|#ffffff|VV|8|
AJ|O|5|772|461|CID AGRO/AGROPECUÁRIA|#e8ecd8|#2a7a35|#ffe14a|GG|9|
AJ|L|5|838|484|ATACADÃO DA MADEIRA|#d9c4a0|#6b3f1f|#ffffff|GG|11|
AJ|O|5|717|582|LIMOEIRO TINTAS|#f4f4f1|#2546b8|#ffd21f|GV|10|quadro:'#e23a2a'
AJ|L|6|782|440|CENTRO EDUCACIONAL|#f0e9d2|#1f5fa0|#ffffff|jpj|13|andar:2
AJ|L|6|726|488|ILTON MOTO PEÇAS|#e3e1da|#c1121f|#ffffff|GG|8|
AJ|O|6|492|779|EDSON VEÍCULOS|#e9ebee|#17305f|#ffffff|VV|11|
CM|O|2|392|283|BANCO SANTANA|#efeeec|#d8141c|#ffffff|VV|10|quadro:'#d8141c',icone:'$'
CM|O|2|349|402|MED VISÃO/ÓTICA|#f0f3f5|#15628f|#ffffff|V|7|
CM|O|2|341|438|MATO NATO/NATURAIS|#e7ecd6|#4c8a35|#ffffff|V|6|
CM|O|2|320|476|O PERFUMISTA|#eee8dc|#1d4a3a|#f0e3c2|VV|7|
CM|O|2|279|570|CAIXA/BANCO E LOTERIA|#eef1f4|#1c62b0|#ffffff|VpV|14|quadro:'#e98a1f',platibanda:1.6,altNome:3.4,prio:2,icone:'$'
CM|O|2|262|608|MEGA STORE DA BELEZA|#f7e9f0|#c9377a|#ffffff|VV|8|
CM|O|2|231|673|FARMÁCIA DO POVO|#f6f6f3|#d6241f|#ffffff|VV|7|
SC|N|2|617|554|SORVETE FROST|#dff1f8|#2f9ad6|#ffffff|GG|8|
SC|S|2|707|728|NOSSO PET|#f3efdf|#f08a1f|#ffffff|V|7|pos:[-61,30]
SC|S|2|762|758|FARMÁCIA BONS AMIGOS|#f4f6f3|#1f7a3f|#ffffff|VV|8|pos:[-48,30],d:9,prio:4,icone:'+',quadro:'#1f7a3f'
'''
R={'DA':'Av. Dom Aureliano Matos','CB':'Rua Cônego Bessa','SR':'Rua Sabino Roberto de Freitas','AJ':'Rua Cel. Antônio Joaquim','CM':'Rua Cel. Malveira','SC':'Rua Cel. Serafim Chaves'}
o=["// Gerado por ferramentas/comercio.py: comércio de Limoeiro no lugar de hoje (mapa e fotos de rua de 2024 a 2026).","// [rua, lado, x, z, nome, parede, fundo, letra, vãos, largura, extra]. Nomes parecidos, sem logo."]
o.append('export const RUAS = '+repr(R)+';'); o.append('export const COMERCIO = [')
for l in D.strip().split('\n'):
    r,s,i,x,y,n,p,f,c,v,W,e=l.split('|'); la,lo=IMG[i]
    X,Z=w(deLL(la-(float(y)-446)*M/110574, lo+(float(x)-675)*M/110870))
    n='['+', '.join("'"+q.replace("'","\\'")+"'" for q in n.split('/'))+']'
    o.append(f"  ['{r}', '{s}', {X}, {Z}, {n}, '{p}', '{f}', '{c}', '{v}', {W}, {{ {e} }}],")
o.append('];'); open(sys.argv[1],'w').write('\n'.join(o)+'\n'); print(len(o)-5)
