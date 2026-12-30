// Ruas, avenidas e estradas de terra do mapa grande
import * as THREE from 'three';
import { luzDoCeu } from './ambiente.js';
import { comRelevo } from './desgaste.js';
import { chao, alturaTerreno, CE265, ROTATORIA, MUNDO, ZCA, X, PONTES, BARRAGEM, PONTE, rioX } from './terreno.js';
import { E, F, fora, linha, ruasVelhas } from './esticar.js';

// ATENÇÃO: os pontos das ruas abaixo são do mapa antigo (metade do tamanho). Logo depois da lista eles são esticados (esticar.js).
// Ponto já com a medida nova: marque a lista com novo() (Cidade Alta e CE-265).
const novo = (p) => { p.novo = true; return p; };
const R = { x: -238, z: 843, r: ROTATORIA.r };
const naRot = (ang) => [R.x + Math.cos(ang) * R.r, R.z + Math.sin(ang) * R.r]; // ponto na borda da rotatória
const beiraRio = (z0, z1, d = 95) => { const n = Math.max(1, Math.ceil(Math.abs(z1 - z0) / 140)); return novo(Array.from({ length: n + 1 }, (_, i) => { const z = z0 + (z1 - z0) * i / n; return [Math.round(rioX(z) + d), Math.round(z)]; })); }; // margem leste do Jaguaribe (medida nova)

// Cidade Alta: pontos [px do mapa, metros ao sul (+) ou norte (-) da CE-265]. As quadras seguem o OpenStreetMap
const ca = (...p) => novo(p.map(([px, d]) => [X(px), ZCA + d]));
const FID = 23, MJ = 74, RT = 126, RN = 181, VF = 245; // níveis: Manoel Fidélis, Maria José, Rosa Tereza, Raimundo Nonato, Valdeci

// tipo: avenida (asfalto com faixa), rua (asfalto com calçada), terra, calcamento.
// principal: true = caminho que o povo mais usa (traçado vermelho dos prints do Isaac): mais largo e bem acabado
// Av. do Contorno: dá a volta na cidade toda (Socorro, Pitombeira, Populares, João XXIII, Bom Nome), como no mapa
const CONTORNO0 = [[-252, 940], [-144, 950], [100, 957], [290, 942], [420, 835], [492, 690], [526, 560], [533, 470], [535, 300], [560, 60], [560, -150], [545, -320], [470, -480], [330, -590], [150, -640], [-45, -645]];
// Parte 64: o traçado de verdade, medido no satélite: passa por fora da Pitombeira, das Populares e do Bom Nome e sobe para a CE-266 (antes ele cortava caminho por cima dos bairros)
export const CONTORNO = [[-414, 2172], [-390, 2168], [-358, 2171], [-280, 2172], [-206, 2174], [60, 2180], [187, 2182], [285, 2172], [389, 2159], [516, 2158], [695, 2177], [791, 2172], [905, 2164], [1052, 2167], [1198, 2169], [1315, 2166], [1404, 2158], [1472, 2137], [1541, 2088], [1618, 2028], [1692, 1964], [1735, 1920], [1753, 1880], [1760, 1802], [1759, 1685], [1761, 1560], [1753, 1475], [1748, 1254], [1741, 993], [1736, 753], [1737, 575], [1750, 470], [1793, 363], [1830, 273], [1880, 104], [1937, -54], [1995, -194], [2101, -409], [2150, -530], [2167, -600], [2160, -650], [2097, -849], [2038, -1011], [1955, -1256], [1848, -1547], [1751, -1712], [1574, -1917], [1355, -2156], [1178, -2356]];
export const ESTRADAS = [
  // ---------- CE-265: vem da Cidade Alta, desce a curva suave, ponte do Banabuiú, ponte do riacho e rotatória ----------
  { nome: 'CE-265', tipo: 'avenida', w: 12, principal: true, pts: novo([...CE265]) },
  // rotatória na entrada do Centro
  { nome: 'Rotatória', tipo: 'avenida', w: 9, anel: { x: ROTATORIA.x, z: ROTATORIA.z, r: R.r } },
  // ---------- CE-377: sai da rotatória para o sul ----------
  { nome: 'CE-377', tipo: 'avenida', w: 11, pts: novo([[-394, 1939.5], [-400, 1978], [-407, 2010], [-412, 2045], [-415, 2084], [-420, 2112], [-425, 2128]]), velhas: [[-238, 859], [-252, 940], [-262, 1050]] },
  // segunda rotatória: comprida, mão única (contra o relógio), onde a CE-377 encontra a Av. do Contorno
  { nome: 'Rotatória do Contorno', tipo: 'avenida', w: 8, mao: true, asfalto: true, pts: novo([[-425, 2128], [-434, 2131], [-441, 2143], [-446, 2160], [-448, 2178], [-445, 2193], [-438, 2203], [-429, 2204], [-421, 2196], [-415, 2182], [-413, 2166], [-413, 2150], [-416, 2136], [-425, 2128]]) },
  { nome: 'CE-377', tipo: 'avenida', w: 11, pts: novo([[-440, 2201], [-442, 2222], [-444, 2255], [-448, 2300], [-462, 2370], [-486, 2470], [-512, 2570]]) },
  { nome: 'Alça do Contorno', tipo: 'rua', asfalto: true, w: 7, mao: true, pts: novo([[-416, 2092], [-411.5, 2112], [-406, 2136], [-397, 2150], [-383, 2160.5], [-358, 2169]]) },
  { nome: 'Entrada da Pista', tipo: 'terra', w: 8, pts: novo([[-853, 1939], [-853, 1962], [-853, 1987]]) }, // liga na CE-265 (antes a estrada de barro não encostava no asfalto)
  { nome: 'Estrada da Pista', tipo: 'terra', w: 7, pts: novo([[-853, 1987], [-930, 1989], [-1010, 1991], [-1066, 1995]]) }, // da estrada de barro até a largada da pista de motocross
  { nome: 'Rua do Pinheiro', tipo: 'calcamento', w: 8, pts: novo([[-37.5, 1822], [-36, 1840], [-35, 1872], [-35, 1916], [-33, 1955], [-33, 1998]]) },
  // ---------- Av. do Contorno: contorna o Centro pelo leste e pelo norte ----------
  { nome: 'Av. do Contorno', tipo: 'avenida', w: 11, principal: true,
    pts: novo([...CONTORNO]), velhas: CONTORNO0 },
  // ---------- leste: avenida até a ponte do Jaguaribe ----------
  { nome: 'Estrada do Jaguaribe', tipo: 'avenida', w: 12, principal: true, pts: novo([[1896, 57], [MUNDO.x1, PONTE.z]]), velhas: [[235, 40], [560, 40]] },
  // Estrada Pitombeira–Barragem das Pedrinhas: sai da Tenente Sebastião, cruza a Av. do Contorno e desce até a passagem molhada
  { nome: 'Estrada das Pedrinhas', tipo: 'rua', w: 9, principal: true, pts: novo([[1185, 1140], [1206, 1156], [1325, 1185], [1471, 1214], [1629, 1271], [1748, 1302], [1870, 1334], [2060, 1372], [2210, 1345], [BARRAGEM.x - 85, BARRAGEM.z], [BARRAGEM.x - 52, BARRAGEM.z]]), velhas: [[553, 128], [596, 190]] },
  { tipo: 'calcamento', w: 8, pts: novo([[BARRAGEM.x - 52, BARRAGEM.z], [BARRAGEM.x + 52, BARRAGEM.z]]) },
  // do outro lado do Jaguaribe: estrada de terra pela margem até a ponte (dá para voltar por ela)
  { tipo: 'terra', w: 7, pts: novo([[BARRAGEM.x + 52, BARRAGEM.z], ...beiraRio(1160, PONTE.z)]) },
  { tipo: 'terra', w: 7, pts: beiraRio(PONTE.z, -1304) },

  // ---------- Parte 64: ruas de verdade do leste (Bom Nome, João XXIII, Populares e Pitombeira) até a Av. do Contorno, pelo satélite ----------
  // casas: true = rua de terra que tem casa dos dois lados
  { nome: 'Rua Tenente Sebastião', tipo: 'rua', w: 8, asfalto: true, pts: novo([[1194, 240], [1185, 317], [1167, 410], [1144, 505], [1144, 600], [1131, 668], [1126, 756], [1140, 830], [1158, 890], [1171, 1028], [1185, 1140], [1240, 1232], [1308, 1358], [1355, 1454], [1417, 1530], [1462, 1590], [1500, 1680], [1538, 1724], [1526, 1838]]) },
  { nome: 'Rua Antônio Nogueira da Silva', tipo: 'rua', w: 8, pts: novo([[1050, 1147], [1040, 1095], [1043, 992], [1046, 877], [1048, 754], [1045, 650], [1052, 480], [1060, 321]]) },
  { nome: 'Rua José Brito Nogueira', tipo: 'rua', w: 8, asfalto: true, pts: novo([[942, 1239], [956, 1356], [962, 1452], [967, 1509], [977, 1599], [972, 1660]]) },
  { nome: 'Travessa Novo Habitat', tipo: 'rua', w: 7, pts: novo([[942, 1239], [955, 1228], [1027, 1216], [1050, 1209], [1050, 1147]]) },
  { nome: 'Rua José Basílio dos Santos', tipo: 'terra', barro: '#cdb892', casas: true, w: 7, pts: novo([[1144, 505], [1316, 551], [1504, 609], [1684, 664], [1736, 712]]) },
  { nome: 'Rua Pedro Bastião', tipo: 'rua', w: 7, pts: novo([[1325, 789], [1332, 900], [1321, 960], [1345, 1090], [1318, 1183], [1300, 1270]]) },
  { nome: 'Rua Padre Vicente', tipo: 'terra', barro: '#cdb892', casas: true, w: 7, pts: novo([[1160, 918], [1279, 950], [1385, 979], [1443, 990]]) },
  { tipo: 'rua', w: 6, pts: novo([[1410, 1010], [1420, 1107], [1396, 1199], [1374, 1287]]) },
  { tipo: 'rua', w: 6, pts: novo([[1323, 1000], [1410, 1010]]) },
  { nome: 'Rua Manoel Martins Freire', tipo: 'terra', w: 6, pts: novo([[1590, 1257], [1554, 1445]]) },
  { tipo: 'terra', barro: '#cdb892', casas: true, w: 6, pts: novo([[1393, 297], [1364, 403], [1326, 478]]) },
  { tipo: 'terra', barro: '#cdb892', casas: true, w: 6, pts: novo([[1541, 339], [1520, 438], [1500, 523]]) },
  { tipo: 'terra', barro: '#cdb892', casas: true, w: 6, pts: novo([[1692, 380], [1671, 494], [1680, 568]]) },
  { nome: 'Rua Joaquim Guerreiro Chaves', tipo: 'rua', w: 8, pts: novo([[972, 1660], [1058, 1683], [1214, 1733], [1338, 1773], [1457, 1822], [1526, 1838], [1718, 1908], [1738, 1914]]) },
  { nome: 'Estrada Pasta-Morros', tipo: 'rua', w: 7, pts: novo([[826, 1971], [935, 2005], [1096, 2066], [1233, 2106], [1344, 2145], [1398, 2159]]) },
  { nome: 'Estrada Pasta-Morros', tipo: 'terra', w: 7, pts: novo([[1741, 1912], [1890, 1964], [2022, 2020], [1989, 2115], [1907, 2193], [1853, 2272], [1781, 2425]]) },
  { nome: 'Rua Raimundo Pereira Lima', tipo: 'rua', w: 7, pts: novo([[1491, 1830], [1432, 2025], [1409, 2157]]) },
  { tipo: 'rua', w: 7, pts: novo([[1036, 1831], [1168, 1887], [1295, 1932], [1435, 1981]]) },
  { tipo: 'rua', w: 7, pts: novo([[961, 1894], [1093, 1949], [1267, 2011], [1419, 2070]]) },
  { tipo: 'rua', w: 7, pts: novo([[1338, 1773], [1295, 1932], [1244, 2110]]) },
  { tipo: 'rua', w: 7, pts: novo([[1214, 1733], [1168, 1887], [1096, 2066]]) },
  { tipo: 'rua', w: 7, pts: novo([[1076, 1689], [1036, 1831], [961, 1894], [940, 2006]]) },
  { nome: 'Rua Tenente Sebastião', tipo: 'terra', barro: '#cdb892', casas: true, w: 7, pts: novo([[1149, -794], [1145, -697], [1128, -640], [1133, -552], [1123, -480], [1120, -443], [1114, -390], [1112, -300], [1119, -209], [1112, -172]]) },
  { nome: 'Rua Francisco Holanda Oliveira', tipo: 'terra', barro: '#cdb892', casas: true, w: 7, pts: novo([[1060, -881], [1138, -850], [1206, -831], [1280, -813], [1431, -774], [1500, -753], [1587, -722], [1674, -691], [1771, -660], [2057, -580]]) },
  { nome: 'Rua Irene Vidal', tipo: 'terra', barro: '#cdb892', casas: true, w: 7, pts: novo([[1037, -846], [1107, -808], [1149, -794], [1194, -780], [1252, -760], [1324, -740], [1398, -718], [1562, -677], [1689, -646]]) },
  { tipo: 'terra', barro: '#cdb892', casas: true, w: 7, pts: novo([[1056, -691], [1052, -556], [1048, -440], [1046, -400], [1033, -304]]) },
  { nome: 'Rua Antônio Raimundo da Silva', tipo: 'terra', barro: '#cdb892', casas: true, w: 7, pts: novo([[1202, -833], [1194, -780], [1191, -745], [1195, -698]]) },
  { nome: 'Rua Willian Bastos Franco', tipo: 'terra', barro: '#cdb892', casas: true, w: 7, pts: novo([[1277, -814], [1262, -757], [1248, -699], [1240, -640], [1239, -543]]) },
  { tipo: 'terra', barro: '#cdb892', casas: true, w: 7, pts: novo([[1472, -940], [1438, -868], [1412, -781], [1398, -718], [1391, -635], [1371, -553], [1316, -546]]) },
  { nome: 'Rua Pedro Olímpio de Souza', tipo: 'rua', pedra: true, w: 7, pts: novo([[1192, -1048], [1236, -989], [1310, -972], [1470, -940], [1565, -906]]) },
  { nome: 'Rua Ademar Mendes da Silva', tipo: 'terra', barro: '#cdb892', casas: true, w: 7, pts: novo([[1611, -1030], [1588, -961], [1565, -906], [1523, -787], [1500, -753]]) },
  { tipo: 'rua', pedra: true, w: 6, pts: novo([[1305, -1022], [1401, -1012], [1478, -992], [1588, -961]]) },
  { tipo: 'rua', pedra: true, w: 6, pts: novo([[1421, -1071], [1524, -1048], [1611, -1030]]) },
  { tipo: 'rua', pedra: true, w: 6, pts: novo([[1421, -1071], [1401, -1012]]) },
  { tipo: 'rua', pedra: true, w: 6, pts: novo([[1305, -1022], [1296, -975]]) },
  { tipo: 'rua', pedra: true, w: 6, pts: novo([[1500, -1053], [1478, -992], [1470, -940]]) },
  { nome: 'Rua Francisco Nunes Guerreiro', tipo: 'rua', asfalto: true, w: 9, pts: novo([[740, -1030], [960, -1032], [1048, -1036], [1140, -1022]]) },
  { nome: 'Rua José Brito', tipo: 'terra', w: 7, pts: novo([[721, -2215], [933, -2200], [1242, -2211], [1316, -2200]]) }, // liga a Expedicionários na Contorno, lá em cima

  // ---------- CENTRO: as ruas de verdade (forma, nome e mão tirados do OpenStreetMap, © colaboradores do OpenStreetMap) ----------
  // O mapa foi girado uns 25 graus para as avenidas ficarem de pé, e a distância entre os lugares é mais ou menos a metade da real.
  // mao: true = mão única no sentido em que os pontos estão escritos; canteiro = largura do canteiro do meio (duas pistas)
  { nome: 'Av. Dom Aureliano Matos', tipo: 'avenida', w: 12, principal: true, mao: true, pts: [[-134, -341], [-130, -280], [-130, -240], [-127, -200], [-122, -168], [-116, -102], [-113.5, -60], [-112, 0], [-112, 150], [-113, 250], [-114, 400], [-114, 481], [-116, 570], [-121, 674], [-124, 700]], fim: [[-187, 1694], [-193, 1753], [-203, 1780], [-216, 1802], [-238, 1827], [-264, 1849], [-300, 1872], [-342, 1892], [-380, 1903], [-414, 1908], [-455, 1909], [-492, 1908]] }, // sai reto para a CE-265, passando por cima da rotatória
  { nome: 'Rua Cel. Antônio Joaquim', tipo: 'avenida', w: 12, principal: true, mao: true, ini: [[-380, 1931], [-351, 1935], [-317, 1930], [-274, 1927], [-222, 1922], [-158, 1914], [-128, 1907], [-103, 1898], [-77, 1883], [-58, 1862], [-46, 1836], [-39, 1804], [-38, 1774], [-37, 1726], [-38, 1640], [-40, 1540]], pts: [[-42, 600], [-42, 560], [-44, 481], [-45, 405], [-45, 252], [-44.5, 150], [-40, 96]], fim: [[-48, 100], [-48, 42], [-50, 31]] },
  { nome: 'Rua Cel. Serafim Chaves', tipo: 'rua', w: 9, principal: true, mao: true, pts: novo([[-62, 31], [46.3, 31]]) }, // passa do lado sul da igreja
  // Parte 61: a Cônego Bessa é de paralelepípedo da Matriz até a Anísio Batista e de asfalto daí para cima (fotos de rua)
  { nome: 'Rua Cônego Bessa', tipo: 'avenida', w: 10, principal: true, mao: true, pedraEm: [0, 12], velhas: [[-70.2, -113], [-90, -152], [-95.8, -181], [-98.9, -216], [-99.4, -240]], pts: novo([[46.3, 31], [45.5, 6], [43.5, -2], [38, -6.5], [0, -8], [-7, -11], [-14, -18], [-24, -33], [-42, -58], [-66, -103], [-81, -123], [-98.7, -139.5], [-115.6, -168.9], [-132.5, -204.9], [-142.4, -258.4], [-147.7, -322.9], [-148.5, -367.2]]) },
  { nome: 'Rua Sabino Roberto de Freitas', tipo: 'avenida', w: 12, principal: true, pts: [[-99.4, -240], [-98.7, -280], [-98.3, -340]], fim: [[-145, -610], [-143, -690], [-137.5, -748], [-129, -785], [-119, -813], [-108, -845], [-99, -884], [-95, -916], [-94, -992], [-91, -1050], [-55.7, -1238]] }, // Parte 60: curva conferida no satélite
  { nome: 'Praça Maria José de Freitas', tipo: 'rua', asfalto: true, w: 7, pts: novo([[-131, -815], [-135, -835], [-140, -860], [-142, -888]]) },
  { nome: 'Rua Pedro Coelho', tipo: 'rua', asfalto: true, w: 7.5, pts: novo([[-215, -890], [-142, -888], [-98, -884], [-46, -880], [-26, -877]]) },
  { tipo: 'avenida', w: 8, mao: true, pts: [[-99.4, -240], [-130, -240]] }, // a volta: quem chega do norte entra aqui para descer a avenida
  { nome: 'Rua Sabino Roberto de Freitas', tipo: 'avenida', w: 12, principal: true, pts: novo([[-55.7, -1238], [-98,-1322]]) },
  { nome: 'Rua Cel. Serafim Chaves', tipo: 'avenida', w: 15, canteiro: 3, pts: novo([[-217, 14], [-170, 15], [-87, 16]]) },
  { nome: 'Rua Cel. Serafim Chaves', tipo: 'rua', w: 9, principal: true, pts: novo([[-87, 16], [-72, 27.5], [-62, 31]]) }, // contorna o Santo Cruzeiro
  // Parte 61: Malveira pelo satélite: asfalto na volta da praça da Câmara, paralelepípedo no miolo e asfalto de novo do mercado para cima
  { nome: 'Rua Cel. Malveira', tipo: 'rua', w: 7, mao: true, asfalto: true, pedraEm: [5, 11], velhas: [[-112, 116], [-138, 117], [-144, 108], [-145.5, 62], [-145, 33], [-148, -40], [-143, -109], [-142, -136], [-140, -169]], pts: novo([[-170, 205], [-200, 205], [-212, 202], [-216.5, 184], [-219.5, 165], [-219.5, 138], [-218, 100.4], [-217, 42.9], [-217, 14], [-221.5, -35.8], [-218, -83], [-213.8, -126], [-213.6, -146], [-212.7, -168], [-209.9, -236.2]]) }, // pedraEm = do ponto tal ao ponto tal é paralelepípedo
  { nome: 'Av. Cel. Francisco Remígio', tipo: 'rua', w: 6, asfalto: true, velhas: [], pts: novo([[-170, 143], [-195, 139], [-219.5, 138], [-249, 138], [-278.6, 141]]) },
  { nome: 'Av. Cel. Francisco Remígio', tipo: 'rua', w: 6, asfalto: true, velhas: [], pts: novo([[-219.5, 162], [-253, 162], [-278, 164]]) },
  { nome: 'Rua Cap. João Enéas', tipo: 'rua', w: 6, asfalto: true, velhas: [[-146.5, -69], [-114, -70]], pts: novo([[-218, -83], [-173.4, -84]]) },
  { tipo: 'rua', w: 6, asfalto: true, velhas: [], pts: novo([[-213.8, -126], [-196, -123.4], [-175.6, -121.5]]) },
  // Parte 59: a Dom Aureliano segue depois da Raimundo Felipe, a José Agostinho sai da Inácio Mendes e sobe até a Manfredo (satélite)
  { nome: 'Av. Dom Aureliano Matos', tipo: 'rua', asfalto: true, w: 9, pts: novo([[-201, -563], [-201, -596], [-202, -643], [-206, -673], [-207, -704]]) },
  { tipo: 'rua', w: 6.5, pts: novo([[-203, -652], [-147, -658]]) },
  { nome: 'Rua José Agostinho Nogueira', tipo: 'rua', w: 6.5, pts: novo([[-247, -563], [-248, -587], [-257, -598], [-282, -598], [-287, -616], [-290, -677], [-292, -737], [-294, -808]]) },
  { nome: 'Rua Inácio Mendes', tipo: 'rua', w: 7, pts: [[-165, -341], [-162, -267], [-176, -244], [-184.5, -169], [-185, -106], [-186.5, 40], [-186, 97], [-182, 150], [-178.5, 248], [-174.5, 338], [-171, 402]] },
  { nome: 'Travessa Patrício Roberto', tipo: 'rua', w: 7, pts: [[-184.5, -169], [-94, -172]] },
  { tipo: 'rua', w: 6, pts: [[-184.5, -169]], fim: [[-346, -185], [PONTES[3].x + 30, PONTES[3].z - 10], [PONTES[3].x + 10.5, PONTES[3].z]] }, // desce para a pontezinha da Ilha
  { nome: 'Rua Anísio Batista', tipo: 'rua', w: 6.5, pts: [[-142, -132], [-80, -133]] },
  { tipo: 'rua', w: 6.5, pts: [[-185, -106], [-143, -104]] },
  { nome: 'Rua Professor Ricarte', tipo: 'rua', w: 8, pts: [[-78.5, -129], [-11.5, -159], [71, -182], [104, -192], [134, -203], [152, -205.5], [220, -203]] },
  { nome: 'Rua Prof. Joaquim Menezes', tipo: 'rua', w: 8, pts: [[-75, -280], [-41, -210], [-7.4, -158], [48, -68.6], [88, -9], [92, 27], [93.5, 92]] },
  { nome: 'Rua José Osterne Júnior', tipo: 'avenida', w: 11, pts: [[24.6, -248], [79.5, -186], [115, -103], [141, -14.5], [132.6, 74], [128.5, 92], [111, 150], [96.5, 252], [97.5, 338]] },
  { nome: 'Rua José Crisóstomo Sobrinho', tipo: 'rua', pedra: true, w: 9.5, pts: [[97.5, 338], [95.5, 482]] }, // da João Maria até a Clóvis é de pedra e tem outro nome
  { nome: 'Rua José Osterne Júnior', tipo: 'terra', barro: '#c9b48e', w: 8, pts: [[95.5, 482], [95, 640], [90, 760], [84, 840]] }, // da Clóvis para baixo é de barro
  { nome: 'Av. dos Expedicionários', tipo: 'avenida', dupla: true, w: 11, pts: [[24.6, -248], [5.7, -280], [1, -387], [3, -447], [3, -470]], fim: [[9,-925], [11,-1012], [22,-1050], [67,-1164], [114,-1272], [161,-1353], [205,-1440], [240,-1519]] },
  { nome: 'Rua Cel. José Estácio', tipo: 'rua', w: 8, pts: [[105, -270.5], [135, -204], [163, -124], [194, -20]] },
  { tipo: 'rua', w: 7, pts: [[91.5, -157.5], [144, -178.5], [158, -205]] }, // lado de baixo da Praça José Jerônimo
  { nome: 'Rua Jaime Leonel Chaves', tipo: 'rua', w: 8, pts: [[48, -68.6], [119.5, -100], [166, -125], [235.6, -127.6]] },
  { nome: 'Rua Cel. Serafim Chaves', tipo: 'rua', w: 8, pts: [[38, -16], [88, -9], [145, -14.5], [194, -19.5], [238, -22.5]] },
  { nome: 'Rua Padre Joaquim', tipo: 'rua', w: 7, pts: [[38.5, 27], [92, 27]] },
  { nome: 'Rua Camilo Brasiliense', tipo: 'rua', w: 8, ini: [[-283,282],[-246,280],[-204,279]], pts: [[-112, 152], [-44.5, 151], [31.8, 150], [111, 152], [171.6, 154], [235, 155]] },
  { nome: 'Av. Cel. Francisco Remígio', tipo: 'avenida', w: 19, canteiro: 6, cimento: true, principal: true, pts: [[-112, 92], [-39.8, 98]] },
  // a avenida abre em duas e a Igreja de Santo Antônio fica no meio: pista de cima (vai para o oeste) e pista de baixo (vai para o leste)
  { nome: 'Av. Cel. Francisco Remígio', tipo: 'avenida', w: 7, mao: true, asfalto: true, pts: [[42, 85.5], [-38.5, 85.5]] },
  { nome: 'Av. Cel. Francisco Remígio', tipo: 'avenida', w: 7, mao: true, asfalto: true, pts: [[-41.4, 110.5], [36.2, 110.5]] },
  { nome: 'Av. Cel. Francisco Remígio', tipo: 'avenida', w: 19, canteiro: 6, cimento: true, principal: true, pts: [[40.5, 98], [93.5, 92], [440, 92]] },
  { nome: 'Rua Sindulfo Chaves', tipo: 'rua', w: 9, principal: true, pts: [[38.5, 27], [42, 88], [37.5, 104], [34, 122], [31.8, 150], [19.5, 200], [20, 251], [20, 345], [20.5, 405], [17, 481]] },
  { nome: 'Rua Sindulfo Chaves', tipo: 'rua', pedra: true, w: 9, pts: [[17, 481], [17, 640], [24, 760], [27, 836]] },
  // Parte 65: José Nunes medida no satélite. Na frente da praça da rodoviária só ficou a pista de cima (a de baixo virou calçadão); da Sindulfo para o leste são duas pistas com canteiro estreito de pedrinha e árvore
  { nome: 'Rua Cel. José Nunes', tipo: 'rua', w: 8, gasto: true, asfalto: true, velhas: [[-214, 246], [-178.5, 248], [-113, 250], [-45, 252]], pts: novo([[-322, 518], [-267, 523], [-171, 527], [-50, 527]]) },
  { nome: 'Rua Cel. José Nunes', tipo: 'rua', w: 9, gasto: true, asfalto: true, velhas: [], pts: novo([[-50, 527], [51, 527]]) },
  { nome: 'Rua Cel. José Nunes', tipo: 'avenida', w: 15.5, canteiro: 1.9, pedrinha: true, gasto: true, velhas: [[-45, 251.5], [235, 251.5], [410, 262], [538, 264]], pts: novo([[50, 531], [395, 531], [780, 556], [962, 560]]) },
  { nome: 'Rua Cap. João Eduardo', tipo: 'rua', w: 8, pts: [[-44.7, 198], [19.5, 200], [104, 202], [159, 204], [235, 206]] },
  { nome: 'Rua João Maria de Freitas', tipo: 'rua', w: 8, principal: true, gasto: true, meio: 1, pts: [[-207, 337], [-113.7, 338], [-45, 338], [97.5, 338], [158, 340], [235, 341]] },
  { nome: 'Rua Padre Vicente', tipo: 'rua', w: 8, pts: [[-171, 402], [-114, 404], [-45, 404], [20.5, 406], [96.5, 407], [159, 407], [235, 408], [298, 408]] },
  { nome: 'Rua Joaquim Rodrigues dos Santos', tipo: 'rua', w: 8, pts: [[-114, 443], [-44.5, 443], [18.7, 443]] },
  // Parte 57: Brotolândia, Populares e Pitombeira medidas no satélite
  { nome: 'Rua Joaquim Rodrigues dos Santos', tipo: 'rua', pedra: true, w: 8, pts: novo([[186,976], [271,975], [392,973], [513,980], [661,985], [696,986]]) },
  { nome: 'Rua Engenheira Gerlêni de Castro', tipo: 'rua', w: 8, pts: novo([[270,1017], [411,1022], [502,1021]]) },
  { nome: 'Rua José Moreira Chaves', tipo: 'rua', w: 7, pts: novo([[1050, 1147], [1084, 1153], [1118, 1154], [1185, 1140]]) },
  { nome: 'Rua Vieira de Melo', tipo: 'rua', w: 7, pts: novo([[821,645], [840,648], [916,651], [943,653], [1016,655], [1052,654]]) },
  { nome: 'Rua João Maria de Freitas', tipo: 'rua', w: 7, pts: novo([[1053, 757], [1126, 756], [1230, 766], [1319, 788], [1505, 837], [1621, 866], [1732, 905]]) },
  { nome: 'Rua Luís Vicente Ferreira Lima', tipo: 'rua', w: 7, pts: novo([[1046, 868], [1149, 860]]) },
  { nome: 'Rua Antônio Lopes', tipo: 'rua', w: 6, pts: novo([[881,1398], [890,1471]]) },
  { nome: 'Rua José Satino', tipo: 'rua', w: 7, pts: [[20, 294], [97, 296]] },
  { nome: 'Av. Cel. Clóvis Alexandrino', tipo: 'avenida', w: 12, principal: true, pts: [[-114, 481], [17, 481], [95, 482], [235, 484], [500, 480]] },
  // Parte 56: ruas que faltavam no Centro e no João XXIII, medidas no satélite
  { nome: 'Rua Célio Santiago', tipo: 'rua', w: 8, pts: novo([[280,152], [281,78], [282,4], [281,-28]]) },
  { nome: 'Rua Cremilde Osterne', tipo: 'rua', w: 7, pts: novo([[280,81], [355,76], [405,76]]) },
  { nome: 'Travessa Mário Fernandes', tipo: 'rua', w: 6, pts: novo([[230,154], [234,296]]) },
  { nome: 'Travessa Raimundo Fidélis', tipo: 'rua', w: 6, pts: novo([[104,738], [105,852]]) },
  { nome: 'Rua André Costa', tipo: 'rua', w: 7, pts: novo([[491,229], [615,232]]) },
  { nome: 'Rua Francisco da Silva Luz', tipo: 'rua', w: 7, pts: novo([[623,199], [672,203], [786,209], [833,210], [940,212]]) },
  { nome: 'Rua João Gomes de Moura', tipo: 'rua', w: 7, pts: novo([[833,276], [948,283]]) },
  { tipo: 'rua', w: 7, pts: novo([[734,265], [828,264]]) },
  { nome: 'Travessa Maria Honorato', tipo: 'rua', w: 6, pts: novo([[430,530], [444,602], [445,687], [449,751]]) },
  { nome: 'Rua Célio Santiago', tipo: 'rua', pedra: true, w: 8, pts: [[179.6, 92], [171.6, 154], [159, 204], [160, 252], [158, 340], [159, 407], [160, 482]] },
  { nome: 'Rua Nair Holanda Maia', tipo: 'rua', w: 8, pts: [[160, 482], [160, 698]] },
  { nome: 'Rua Cândido Olímpio', tipo: 'terra', barro: '#c9b48e', w: 8, pts: [[160, 698], [160, 952]] },
  { nome: 'Rua Estevam Remígio', tipo: 'rua', w: 9, principal: true, pts: [[203, -345], [206, -307], [220, -203], [235.6, -127.6], [238, -22], [235, 40], [235, 251.5]], velhas: [[203, -345], [206, -307], [220, -203], [235.6, -127.6], [238, -22], [235, 40], [235, 341]] }, // Parte 65: para na José Nunes (no satélite, dali até a João Maria é quarteirão fechado)
  { nome: 'Rua José Satino', tipo: 'rua', pedra: true, w: 7, velhas: [], pts: novo([[284, 631], [362, 627], [444, 625]]) }, // vai da Célio Santiago até a Tv. Maria Honorato
  { nome: 'Rua Sousa Andrade', tipo: 'rua', w: 9, pedra: true, principal: true, pts: [[235, 341], [235, 946]] },
  { nome: 'Rua Manoel Saraiva', tipo: 'rua', w: 8, pedra: true, pts: [[-130, -280], [-98.7, -280], [208.5, -281]] },
  { nome: 'Rua Raimundo Felipe Neto', tipo: 'rua', w: 8, pts: [[-165, -341], [-98.3, -340], [103, -338]] },
  { nome: 'Rua Raimundo Felipe Neto', tipo: 'rua', pedra: true, w: 12.5, canteiro: 1.8, pedrinha: true, verde: 2, velhas: [[103, -338], [203, -345]], pts: novo([[121, -557], [192, -562], [329, -572]]) }, // Parte 68: canteiro de grama com nim (fotos de março de 2024)
  { nome: 'Rua Padre Custódio', tipo: 'rua', w: 8, pts: [[-98, -204], [-46.7, -224], [25, -247.6], [105, -270.5]] },
  // rua de pedra tosca na frente da rodoviária (sai em frente à Hey! Burguer e dá a volta até a Cel. Antônio Joaquim)
  { tipo: 'calcamento', w: 7.6, presa: [-45, 338, -68], pts: [[-3, 402.1], [-3, 318], [-3, 294], [-4.6, 288.8], [-9, 286], [-15, 285.6], [-45, 285.6]] },
  { tipo: 'terra', w: 6, pts: ca([16, -33], [132, -33]) }, // travessa atrás do largo da caixa d'água

  // ---------- João XXIII e Monsenhor Otávio (leste do Centro) ----------
  { nome: 'Rua Cel. Serafim Chaves', tipo: 'rua', w: 8, pts: [[237.5, -22.5]], fim: [[580,0], [634,-5], [691,-8], [755,-10], [841,-12], [903,-13], [976,-17]] },
  { nome: 'Av. Cel. Francisco Remígio', tipo: 'rua', w: 9, asfalto: true, pts: [[440, 92], [500, 98], [553, 128]], fim: [[1194,240], [1303,272], [1393,297], [1499,326], [1607,360], [1713,384], [1782,388]] },
  { nome: 'Rua Camilo Brasiliense', tipo: 'rua', pedra: true, w: 8, pts: [[235, 155], [346, 156], [403, 159], [548, 164]], fim: [[1176,368], [1311,402], [1459,437], [1581,471], [1692,494], [1738,496]] },
  { nome: 'Rua Cap. João Eduardo', tipo: 'rua', pedra: true, w: 8, pts: [[235, 206], [543, 215]], fim: [[1161,447], [1320,477], [1500,523], [1680,568], [1731,582]] },
  { nome: 'Rua Cel. José Nunes', tipo: 'rua', w: 9, gasto: true, asfalto: true, dupla: true, velhas: [], pts: novo([[962, 560], [1062, 561]]) },
  { nome: 'Rua João Maria de Freitas', tipo: 'rua', w: 8, gasto: true, asfalto: true, meio: 1, pts: [[235, 341], [360, 345], [534, 346]] },
  { nome: 'Rua Joaquim Evaristo Gadelha', tipo: 'rua', w: 8, pts: [[324, -594], [322, -548], [318, -491], [318, -436], [318, -385], [318, -279]], fim: [[614,-306], [642,-186], [640,-168], [639,-67], [638,3], [631,78], [620,155], [613,307], [598,430], [606,539]] }, // para no Campo Florestal
  { nome: 'Rua Napoleão Nunes Maia', tipo: 'rua', w: 8, principal: true, ini: [[609,757], [612,863], [614,893], [615,993], [612,1097]], pts: [[326, 482], [328, 520], [314, 588]], fim: [[551,1486], [568,1551], [575,1604], [589,1660], [598,1714], [618,1777]], velhas: [[300, 343.1], [303, 408], [326, 482], [328, 520], [314, 588], [306, 640]] },
  { nome: 'Rua Francisco Bandeira', tipo: 'rua', w: 8, ini: [[504,752], [505,852], [506,896], [503,990], [505,1063]], pts: [[283, 482], [284, 535], [285, 588], [286, 640]], fim: [[494,1573], [496,1611], [492,1692], [487,1777]] },
  { nome: 'Rua José Brito', tipo: 'rua', w: 7, pts: [[494, 263], [484, 290], [475, 345], [474, 408]], fim: [[902,864], [906,927], [917,1004], [926,1067], [943,1158], [942,1239]] },
  { nome: 'Rua Dr. Gaspar de Oliveira', tipo: 'avenida', w: 10, pts: [[424, -513], [424, -385], [427, -279], [436, -203], [440, -116], [440, 92], [435, 155], [430, 209], [428, 262], [429, 345], [432, 408], [427, 481], [425, 535], [428, 588]], fim: [[810,1417], [815,1452], [845,1473], [883,1485]] },
  { nome: 'Rua Lopes Maranhão', tipo: 'rua', w: 8, pts: [[372, -564], [371, -491], [372, -385], [373, -279]], fim: [[730,-301], [751,-219], [761,-177], [758,-114], [755,-40], [750,21], [749,94], [747,159], [733,233], [730,309], [725,421], [710,552]] },
  // Parte 65: a Lopes Maranhão também para na José Nunes (do outro lado é a escola)
  { nome: 'Rua Cândido Gadelha', tipo: 'rua', w: 8, pts: [[371, 345], [370, 408], [376, 482], [377, 535], [374, 588]] },
  { nome: 'Rua Augusto Fidélis', tipo: 'rua', w: 7, pts: [[286, 92], [286, 155]], fim: [[493,344], [493,417], [482,523]] },
  { nome: 'Rua Augusto Fidélis', tipo: 'rua', w: 7, pts: [[266, -435], [266, -338], [266, -279], [274, -203]], fim: [[509,-170], [512,-79], [514,-4], [516,61], [511,152]] },
  { nome: 'Rua Mixico Nonato', tipo: 'rua', w: 7, ini: [[938,-684]], pts: [[471, -338], [476, -279], [490, -203], [500, -112], [500, 98], [504, 155], [500, 213], [494, 263], [500, 345], [499, 408]] },
  { nome: 'Rua Luís Vicente Ferreira Lima', tipo: 'rua', w: 8, pts: [[298, 408], [533.5, 408]] },
  // ---------- Brotolândia, Socorro, Pitombeira e Populares (sul da Clóvis Alexandrino) ----------
  { tipo: 'rua', w: 8, pts: [[-228, 535], [-114.9, 535]] }, // na quadra das lojas de carro (Cândido José de Sousa) não passa rua
  { nome: 'Rua Climério Osterine', tipo: 'terra', barro: '#c9b48e', w: 6, pts: [[17, 535], [235, 535]] },
  { nome: 'Rua Climério Osterine', tipo: 'rua', w: 8, pts: [[235, 535], [468, 535]] },
  { nome: 'Rua Climério Osterine', tipo: 'rua', w: 8, pts: novo([[-178, 1231], [-42, 1232], [8, 1234], [45, 1245]]) }, // passa na esquina da Edson Veículos (satélite)
  { nome: 'Rua Valderez Gurgel', tipo: 'rua', w: 8, pts: novo([[-344, 1336], [-271, 1339], [-193, 1341], [-98, 1347], [-41, 1350], [8, 1354], [45, 1363]]), velhas: [[-228, 588], [17, 588]] },
  { nome: 'Rua Valderez Gurgel', tipo: 'terra', barro: '#c9b48e', w: 7.5, pts: [[17, 588], [235, 588]] },
  { nome: 'Rua Valderez Gurgel', tipo: 'rua', w: 8, pts: [[235, 588], [418, 588]], fim: [[813,1377], [904,1397], [973,1412], [1053,1433], [1187,1473], [1253,1494]] }, // desce na diagonal por trás do estádio
  { nome: 'Rua Cosme Damião da Silva', tipo: 'rua', w: 8, pts: [[-45, 640], [300, 640]] },
  { nome: 'Rua Cosme Damião da Silva', tipo: 'rua', w: 8, pts: novo([[966,1507], [1088,1541], [1154,1561], [1312,1608], [1449,1674], [1538,1724]]) },
  { nome: 'Rua Antônio de Castro Sobrinho', tipo: 'rua', w: 8, pts: [[-122, 698], [17, 698]] },
  { nome: 'Rua Antônio de Castro Sobrinho', tipo: 'terra', barro: '#c9b48e', w: 7.5, pts: [[17, 698], [235, 698]] },
  { nome: 'Rua Antônio de Castro Sobrinho', tipo: 'rua', w: 8, pts: [[235, 698], [305, 698]] },
  { nome: 'Rua Francisco Augusto de Oliveira', tipo: 'rua', w: 8, ini: [[-196, 1761], [-132, 1761], [-37, 1763]], pts: [[17, 762], [84, 762]], fim: [[289,1763], [324,1774], [374,1776], [389,1759], [390,1721], [390,1683]] },
  { nome: 'Rua Cândido Olímpio', tipo: 'terra', barro: '#c9b48e', w: 7, pts: novo([[291,1674], [386,1684], [486,1686], [590,1680]]) },
  { nome: 'Rua Erbas Cavalcante', tipo: 'calcamento', w: 7, pts: novo([[-121, 1910], [-105, 1915], [-90, 1916], [-35, 1916], [15, 1916], [62, 1914]]) }, // passa na frente do Pinheiro
  { nome: 'Rua Erbas Cavalcante', tipo: 'terra', barro: '#c9b48e', w: 8, pts: [[27, 836], [160, 838], [235, 838]] },
  { nome: 'Rua Erbas Cavalcante', tipo: 'rua', w: 8, pts: [[235, 838], [418, 838]] },
  // Limoeirinho: a Nicolau Rodrigues sobe da rotatória (a João Adolfo liga ela na avenida)
  { nome: 'Rua Nicolau Rodrigues', tipo: 'rua', w: 9, asfalto: true, ini: [[-388, 1913.5], [-379, 1893], [-376, 1867], [-372, 1829], [-368, 1768], [-361, 1700], [-354, 1640]], pts: [[-228, 588], [-228, 535], [-226, 481], [-220, 402], [-212, 337], [-214, 246]] },
  { nome: 'Rua João Adolfo', tipo: 'rua', w: 8, pts: novo([[-359, 1680], [-271, 1682], [-186, 1686]]) },
  { tipo: 'rua', w: 8, pts: [[-226, 481], [-114, 481]] },
  { tipo: 'rua', w: 7, pts: [[-220, 402], [-171, 402]] },
  // Bom Jesus: ruazinhas de terra do lado sul da CE-265
  { tipo: 'terra', w: 6, ini: [[-592, 1909], [-594, 1980]], pts: [[-430, 900], [-430, 960], [-340, 972]], fim: [[-484, 2197], [-444, 2232]] },
  { tipo: 'terra', w: 6, pts: [[-640, 858], [-645, 980], [-560, 1100], [-430, 960]] },
  // ---------- Santa Luzia e Bom Nome (nordeste) ----------
  // forma tirada do OpenStreetMap (© colaboradores do OpenStreetMap), quadra por quadra
  { nome: 'Rua Jaime Leonel Chaves', tipo: 'rua', w: 8, pts: [[235.6, -127.6]], fim: [[469,-168], [543,-168], [640,-168], [716,-171], [766,-173], [876,-168], [963,-170], [1048,-168], [1112,-172]] },
  { nome: 'Rua Francisco das Chagas Celedônio', tipo: 'rua', w: 8, pts: [[220, -203], [274, -203]], fim: [[610,-314], [730,-318], [833,-318], [950,-306], [1063,-303], [1157,-298], [1215,-312], [1192,-372], [1179,-446]] },
  { nome: 'Rua Manoel Saraiva', tipo: 'rua', pedra: true, w: 8, pts: [[208.5, -281], [266, -279], [427, -279], [476, -279]], fim: [[1048,-440], [1179,-446], [1296,-450], [1411,-475], [1662,-502], [1953,-554], [2060,-580], [2164,-600]] },
  { nome: 'Rua Raimundo Felipe Neto', tipo: 'rua', w: 8, pts: [[203, -345], [220, -339], [266, -338], [424, -338], [471, -338]], fim: [[1052,-556], [1133,-552], [1239,-543], [1316,-546]] },
  { nome: 'Rua Raimundo Remígio', tipo: 'rua', w: 8, pts: [[203, -385], [266, -385], [318, -385], [372, -385], [424, -385]], fim: [[912,-664], [938,-684], [993,-689], [1056,-691], [1145,-697], [1248,-699], [1345,-700], [1395,-689], [1559,-643], [1617,-631]] },
  { nome: 'Rua Manfredo de Oliveira', tipo: 'rua', w: 8, asfalto: true, ini: [[-340,-805], [-294,-808], [-218,-816], [-124,-817], [-36,-812], [7,-805], [103,-798], [188,-799], [222,-793], [299,-794]], pts: [[203, -435], [266, -435], [318, -436], [371, -436], [424, -436]] },
  { nome: 'Rua Francisco Holanda Oliveira', tipo: 'rua', w: 8, ini: [[9,-913], [103,-909], [145,-904], [278,-901]], pts: [[203, -491], [318, -491], [371, -491], [424, -486], [463, -484]] },
  { nome: 'Rua Cel. José Estácio', tipo: 'rua', pedra: true, w: 7.5, velhas: [], pts: novo([[126,-423], [121,-442], [118.5,-500], [120.5,-557]]) }, // Parte 69: faltava este pedaço, da Padre Custódio até a Felipe Neto
  { nome: 'Rua Cônego Mizael Alves', tipo: 'rua', pedra: true, w: 8, pts: novo([[116,-564], [124,-670], [127,-764], [124,-808], [120,-941], [116,-1002], [123,-1045], [136,-1183], [135,-1226]]) },
  { nome: 'Rua José Hamilton de Oliveira', tipo: 'rua', pedra: true, w: 8, pts: novo([[224,-298], [229,-322], [221,-407], [221,-526]]) },
  { nome: 'Rua José Hamilton de Oliveira', tipo: 'rua', pedra: true, w: 13, canteiro: 1.9, pedrinha: true, verde: 1, pts: novo([[221,-526], [231,-606], [231,-688], [224,-791]]) }, // Parte 68: duas pistas com canteiro, nim e poste em V
  { nome: 'Rua José Hamilton de Oliveira', tipo: 'rua', pedra: true, w: 8, pts: novo([[224,-791], [232,-866], [239,-988], [236,-1043], [237,-1145], [244,-1161]]) },
  { nome: 'Rua Benjamin de Oliveira', tipo: 'rua', w: 7, pts: novo([[-26, -814], [-28, -922], [-33, -971]]) },
  { nome: 'Rua Benjamin de Oliveira', tipo: 'rua', asfalto: true, w: 7, pts: novo([[-94.3, -965], [-62, -967.5], [-33, -971], [-21, -983], [-12, -998], [12.8, -1019]]) } /* Parte 62: a ligação da Sabino com a Expedicionários */,
  { nome: 'Rua Raimundo Remígio', tipo: 'terra', barro: '#cbb691', w: 7, pts: novo([[126,-671], [142,-668], [231,-669.3]]) }, // esse pedaço é de terra, com mato dos dois lados (satélite)
  { nome: 'Rua Raimundo Remígio', tipo: 'rua', pedra: true, w: 8, pts: novo([[231,-669.3], [283,-670], [325,-667]]) },
  { nome: 'Rua Estevam Remígio', tipo: 'rua', pedra: true, w: 8, pts: [[203, -345], [203, -625]] },
  // ---------- Luís Alves de Freitas, que o povo chama de Roçado (noroeste, na beira do rio) ----------
  { nome: 'Rua Cláudio Benevides', tipo: 'rua', w: 8, pts: novo([[-240,-994], [-199,-996], [-105,-992], [-91,-991]]) },
  { nome: 'Rua João Lopes de Assis', tipo: 'rua', w: 8, pts: novo([[-228,-1163], [-117,-1165], [-88,-1163], [16,-1162], [67,-1164]]) },
  { nome: 'Rua Francisco Nunes Guerreiro', tipo: 'rua', w: 8, ini: [[11,-1012], [87,-1018], [218,-1019], [241,-1019], [329,-1022]], pts: [[203, -546], [322, -548], [372, -548], [391, -547]] },
  { nome: 'Rua César Augusto Cassimiro', tipo: 'rua', w: 8, pts: [[-150, -580]], fim: [[-106,-1098], [-89,-1097]] },
  { tipo: 'rua', w: 8, ini: [[-218,-818]], pts: [[-150, -470], [-150, -640], [-47, -645]] },
  // Parte 57: Bom Nome e Boa Fé (nordeste e norte), medidas no satélite
  { nome: 'Rua Antônio Ribeiro de Castro', tipo: 'rua', w: 9, asfalto: true, pts: novo([[938,-684], [984,-765], [1037,-846], [1060,-881], [1111,-954], [1140,-1022], [1170,-1035], [1260,-1088], [1337,-1154], [1426,-1230], [1479,-1271], [1665,-1394], [1851,-1542]]) },
  { nome: 'Rua Ver. Raimundo Nonato de Moura', tipo: 'rua', pedra: true, w: 7, pts: novo([[700,-1249], [817,-1252], [957,-1246], [1056,-1253], [1191,-1253], [1270,-1254], [1330,-1253], [1418,-1240]]) },
  { nome: 'Rua Maria Assunção de Freitas', tipo: 'rua', pedra: true, w: 7, pts: novo([[116,-1164], [140,-1162], [274,-1164], [355,-1174], [499,-1173], [623,-1176], [715,-1177], [774,-1176], [902,-1171], [963,-1172], [1048,-1181], [1162,-1176]]) },
  { nome: 'Av. Dep. Franklin Godim Chaves', tipo: 'terra', w: 7, pts: novo([[512,-1394], [626,-1403], [759,-1400], [956,-1387], [1054,-1388], [1143,-1394], [1230,-1393], [1315,-1394], [1368,-1393]]) },
  { nome: 'Rua Leôncio Aníbal', tipo: 'rua', pedra: true, w: 7, pts: novo([[621,-1414], [724,-1417], [1032,-1420], [1156,-1423], [1229,-1422]]) },
  { nome: 'Rua Vicente de Paula Freitas', tipo: 'rua', pedra: true, w: 7, pts: novo([[1154,-1030], [1174,-1136], [1192,-1210], [1202,-1271], [1230,-1393]]) },
  { nome: 'Rua Antônio Gonzaga', tipo: 'rua', pedra: true, w: 6, pts: novo([[1182,-1044], [1204,-1130], [1219,-1194], [1234,-1246]]) },
  { nome: 'Rua Otílio Pereira da Silva', tipo: 'rua', pedra: true, w: 6, pts: novo([[1231,-1072], [1254,-1170], [1267,-1246]]) },
  { nome: 'Rua José Gomes Neto', tipo: 'rua', pedra: true, w: 7, pts: novo([[1290,-1114], [1317,-1210], [1344,-1299], [1368,-1393]]) },
  { nome: 'Rua Luís Sales Bandeira', tipo: 'rua', pedra: true, w: 7, pts: novo([[960,-1034], [962,-1160], [958,-1244]]) },
  { nome: 'Rua Luís Sales Bandeira', tipo: 'rua', pedra: true, w: 7, pts: novo([[959,-1037], [955,-1011], [953,-918]]) },
  { tipo: 'rua', pedra: true, w: 6, pts: novo([[1048,-1036], [1049,-1109], [1050,-1182], [1056,-1254]]) },
  { nome: 'Rua Dr. Gaspar de Oliveira', tipo: 'rua', pedra: true, w: 7, pts: novo([[824,-1028], [826,-1075], [833,-1164], [817,-1252]]) },
  { nome: 'Rua Lopes Maranhão', tipo: 'rua', pedra: true, w: 8, pts: novo([[711,-1033], [714,-1094], [715,-1177], [700,-1249], [712,-1306], [746,-1398]]) },
  { nome: 'Rua Joaquim Evaristo Gadelha', tipo: 'rua', pedra: true, w: 8, pts: novo([[584,-1026], [580,-1106], [583,-1170], [600,-1265], [607,-1387], [599,-1542], [603,-1754], [601, -1898], [584, -1946]]) },
  { nome: 'Rua Augusto Fidélis', tipo: 'rua', pedra: true, w: 7, pts: novo([[460,-937], [472,-1015], [471,-1217], [484,-1342], [481, -1485], [481, -1762], [480, -1796.5]]) },
  // Parte 63: ruas da Boa Fé que faltavam em volta da Expedicionários (satélite)
  { nome: 'Rua Augusto Fidélis', tipo: 'rua', pedra: true, w: 7, pts: novo([[482.5, -1799.5], [485, -1836], [482, -1899]]) },
  { nome: 'Rua Sizinando dos Santos', tipo: 'rua', pedra: true, w: 6, pts: novo([[483, -1800], [519, -1801], [602.5, -1806]]) },
  { nome: 'Rua Felipe Alves de Freitas', tipo: 'rua', pedra: true, w: 7, pts: novo([[549, -1892], [521, -1898], [482, -1899], [434, -1902], [355, -1906]]) },
  { nome: 'Rua José Ferreira Sombra', tipo: 'rua', pedra: true, w: 7, pts: novo([[111, -1259], [60, -1262], [15, -1266], [-22, -1269], [-71, -1271]]) },
  { nome: 'Rua Estevão Remígio', tipo: 'rua', pedra: true, w: 8, pts: novo([[357,-1177], [356,-1262], [360,-1363], [365,-1357], [365, -1509], [362, -1640], [354, -1669]]) },
  { nome: 'Rua Vital Alves de Freitas', tipo: 'rua', pedra: true, w: 8, pts: novo([[299, -1620], [318, -1643], [333, -1671], [340, -1705], [342, -1750], [350, -1830], [364,-2008], [346,-2184], [327,-2306]]) },
  { nome: 'Acesso da Boa Fé', tipo: 'rua', pedra: true, w: 6, pts: novo([[251,-1402], [244,-1519]]) },
  { nome: 'Rua Raimundo Mendes Guerreiro', tipo: 'rua', pedra: true, w: 7, pts: novo([[481, -1722], [539, -1728], [616, -1727], [834,-1726], [970,-1731]]) },
  { nome: 'Rua Clodoveu Peixoto', tipo: 'terra', w: 7, pts: novo([[663, -2073], [700, -2061], [776, -2054], [893,-2057], [1087,-2064]]) },
  { nome: 'Rua Manuel Luiz de Freitas', tipo: 'rua', pedra: true, w: 7, pts: novo([[349,-2232], [536,-2255], [724,-2246]]) },
  { nome: 'Av. dos Expedicionários', tipo: 'avenida', dupla: true, w: 11, pts: novo([[240, -1519], [264, -1577], [307, -1628], [353, -1669], [400, -1708], [452, -1764], [483, -1800], [542, -1881], [584, -1946], [612, -1987], [646, -2042], [671, -2088], [690, -2136], [728, -2232], [762, -2332], [767, -2360]]) },
  { nome: 'CE-358', tipo: 'avenida', w: 12, principal: true, pts: novo([[-98,-1322], [-108,-1498], [-105,-1670], [-94,-1732], [-89,-1803], [-77,-1888], [-62,-2008], [-52,-2125], [-42,-2195], [-25,-2289]]) },
  { nome: 'Rua José Augusto da Silva', tipo: 'rua', pedra: true, w: 7, pts: novo([[-694,-1733], [-362,-1726], [-318,-1717], [-217,-1712], [-112,-1706]]) },
  { nome: 'Beco do Sucesso', tipo: 'terra', w: 5, pts: novo([[-333,-1473], [-186,-1467], [-112,-1463]]) },
  { nome: 'Rua Raimundo Craveiro', tipo: 'rua', pedra: true, w: 8, pts: novo([[-352,-1312], [-346,-1417], [-347,-1502], [-345,-1615], [-347,-1680], [-347,-1694], [-349,-1864], [-346,-1997], [-332,-2162]]) },
  { nome: 'Rua Valdelírio Holanda Mendes', tipo: 'rua', pedra: true, w: 7, pts: novo([[-75,-1858], [62,-1859], [228,-1865], [349,-1867]]) },
  { nome: 'Rua José de Castro Maia', tipo: 'terra', w: 7, pts: novo([[-742,-1888], [-513,-1878], [-290,-1879], [-227,-1906], [-83,-1907]]) },
  { nome: 'Rua José de Castro Maia', tipo: 'rua', pedra: true, w: 7, pts: novo([[-62,-1912], [37,-1910]]) },
  { nome: 'Rua Marina Mendes', tipo: 'rua', pedra: true, w: 7, pts: novo([[-742,-1834], [-562,-1842], [-386,-1833], [-293,-1858], [-91,-1854]]) },
  { nome: 'Rua Dina Mendes', tipo: 'rua', pedra: true, w: 7, pts: novo([[-784,-2005], [-612,-2002], [-468,-2005], [-365,-2008], [-236,-2007], [-167,-2007], [-68,-2005]]) },
  { nome: 'Rua Francisco Siqueira de Lima', tipo: 'rua', pedra: true, w: 7, pts: novo([[-795,-2138], [-583,-2134], [-370,-2130], [-309,-2111], [-169,-2128], [-53,-2127]]) },
  { nome: 'Rua Luís Errera Campos', tipo: 'rua', pedra: true, w: 7, pts: novo([[-154,-2188], [-47,-2185]]) },
  { nome: 'Rua José Brito', tipo: 'terra', w: 7, pts: novo([[-25,-2289], [52,-2293], [144,-2294], [231,-2292]]) },
  { nome: 'Rua Francisco Carneiro Araújo', tipo: 'rua', pedra: true, w: 8, pts: novo([[-583,-1252], [-586,-1396], [-658,-1520], [-688,-1650], [-727,-1829], [-783,-1934], [-801,-2096], [-804,-2213]]) },
  { nome: 'Rua Teresinha Ivo Freitas', tipo: 'rua', pedra: true, w: 7, pts: novo([[-998,-1680], [-910,-1662], [-791,-1634], [-683,-1613]]) },
  { nome: 'Rua Francisco Araújo', tipo: 'rua', pedra: true, w: 7, pts: novo([[-990,-1552], [-820,-1528], [-660,-1518]]) },
  // Oeste do cemitério (Limoeirinho)
  { nome: 'Rua João Maria', tipo: 'rua', pedra: true, w: 7, pts: novo([[-534,973], [-478,973], [-421,969], [-349,969], [-293,965]]) },
  { nome: 'Rua Expedita Barros Silva', tipo: 'rua', pedra: true, w: 7, pts: novo([[-543,972], [-534,1105]]) },
  { nome: 'Rua Expedita Barros Silva', tipo: 'rua', pedra: true, w: 7, pts: novo([[-530,1107], [-485,1124], [-420,1124], [-356,1119], [-297,1118], [-250,1120]]) },

  // ---------- Cidade Alta e Antônio Holanda: as ruas de verdade (forma e nome do OpenStreetMap, © colaboradores do OpenStreetMap) ----------
  // Av. Manoel Fidélis Maia: de pedra, colada na CE-265, separada dela só pela faixa de mato com nim
  { nome: 'Av. Manoel Fidélis Maia', tipo: 'rua', w: 9, pts: ca([20, FID], [518, FID], [1090, FID], [1322, FID]) },
  { tipo: 'rua', w: 7, pts: ca([132, -20], [518, -20]) }, // a marginal do lado norte
  { tipo: 'terra', w: 7, pts: ca([645, -20], [1040, -20]) },
  { nome: 'Rua Maria José Chaves de Almeida', tipo: 'rua', w: 8, pts: ca([20, MJ], [516, MJ], [826, MJ]) },
  { nome: 'Rua Rosa Tereza de Jesus', tipo: 'rua', w: 8, pts: ca([20, RT], [514, RT], [824, RT]) },
  { nome: 'Rua Raimundo Nonato da Silva', tipo: 'rua', w: 8, pts: ca([20, RN], [512, RN], [750, 189], [1089, 195]) },
  { nome: 'Rua Valdeci Ferreira de Araújo', tipo: 'rua', w: 8, pts: ca([712, 188], [732, 226], [775, VF], [1088, VF], [1158, 268]) },
  { nome: 'Rua Francisco Holanda Martins', tipo: 'rua', w: 8, pts: ca([20, 0], [20, RN], [8, 270], [-2, 440]) },
  { nome: 'Rua Dep. Joaquim Bento', tipo: 'rua', w: 8, pts: ca([128, 0], [124, RN], [114, 268], [104, 440]) },
  { tipo: 'rua', w: 8, pts: ca([209, 0], [205, RN]) },
  { nome: 'Rua Adolfo Casimiro', tipo: 'rua', w: 8, pts: ca([290, 0], [286, RN], [262, 272], [222, 440]) },
  { tipo: 'rua', w: 8, pts: ca([8, 270], [114, 268], [262, 272]) },
  // conjunto de casas iguais nos fundos (satélite)
  { tipo: 'rua', w: 7, pts: ca([4, 344], [109, 344], [152, 347]) }, { tipo: 'rua', w: 7, pts: ca([1, 392], [107, 392], [150, 395]) }, { tipo: 'rua', w: 7, pts: ca([-2, 440], [104, 440], [148, 443]) }, { tipo: 'rua', w: 7, pts: ca([152, 347], [150, 395], [148, 443]) },
  { tipo: 'rua', w: 8, pts: ca([18, 206], [118, 206], [272, 206]) },
  { tipo: 'rua', w: 8, pts: ca([368, 0], [364, RN]) },
  { nome: 'Rua Adolfo Casimiro', tipo: 'rua', w: 8, pts: ca([443, FID], [437, MJ], [430, RN]) }, // na quina do posto de saúde (sobe até a avenida)
  { tipo: 'rua', w: 8, pts: ca([794, FID], [788, 190]) }, // Parte 50: ruas que faltavam, vistas no satélite
  { nome: 'Rua Vila São Sebastião', tipo: 'rua', w: 7, pts: ca([1005, FID], [1003, 193]) },
  { tipo: 'rua', w: 7, pts: ca([1033, FID], [1031, 194]) },
  { tipo: 'rua', w: 7, pts: ca([164, -20], [164, -176]) },
  { nome: 'Rua Raimundo Tomás de Aquino', tipo: 'avenida', w: 16, canteiro: 4, pts: ca([518, 0], [512, RN]) },
  { nome: 'Rua João Conrado Guimarães', tipo: 'rua', w: 8, pts: ca([645, 0], [641, RN]) },
  { nome: 'Rua Caetano Emílio de Oliveira', tipo: 'rua', w: 8, pts: ca([757, 0], [748, 189]) },
  { nome: 'Rua Pedro Batista de Oliveira', tipo: 'rua', w: 8, pts: ca([828, 0], [823, 190], [820, VF]) },
  { nome: 'Rua José Amâncio de Moura', tipo: 'rua', w: 8, pts: ca([980, FID], [978, 193]) },
  { tipo: 'rua', w: 8, pts: ca([1090, 0], [1089, 195], [1088, VF]) },
  { nome: 'Rua Alberto Guimarães Malveira', tipo: 'rua', w: 8, pts: ca([1090, 98], [1200, 122], [1275, 148]) },
  { tipo: 'rua', w: 8, pts: ca([1089, 195], [1160, 206], [1232, 238]) },
  { nome: 'Rua Napoleão', tipo: 'rua', w: 8, pts: ca([1322, 0], [1275, 148], [1232, 238], [1158, 268], [1142, 300]) },
  { tipo: 'terra', w: 6, pts: ca([1142, 300], [1110, 330]) },
  { tipo: 'rua', w: 8, pts: ca([1212, FID], [1160, 206], [1158, 268]) },
  { tipo: 'rua', w: 8, pts: ca([1378, 0], [1392, 70], [1540, 112]) }, // as casas antes do abatedouro
  // lado norte
  { nome: 'Rua José Bento Filho', tipo: 'rua', w: 8, pts: ca([16, 0], [16, -76], [64, -150], [132, -176]) },
  { nome: 'Travessa Francisco Holanda Martins', tipo: 'rua', w: 8, pts: ca([132, 0], [132, -176]) },
  { tipo: 'rua', w: 8, pts: ca([132, -76], [196, -76]) },
  { tipo: 'rua', w: 8, pts: ca([196, 0], [196, -76], [198, -176]) },
  { tipo: 'rua', w: 8, pts: ca([132, -176], [198, -176], [300, -168]) },
  { nome: 'Travessa João Felício Costa', tipo: 'rua', w: 8, pts: ca([196, -76], [430, -76]) },
  { nome: 'Rua Casimira Nunes de Andrade', tipo: 'rua', w: 8, pts: ca([197, -122], [475, -120], [480, -76], [518, -76]) },
  { tipo: 'rua', w: 8, pts: ca([290, 0], [290, -122], [300, -168]) },
  { tipo: 'rua', w: 8, pts: ca([397, 0], [397, -122]) },
  { nome: 'Rua João Conrado Guimarães', tipo: 'rua', w: 8, pts: ca([518, 0], [518, -76], [645, -78], [860, -78]) },
  { tipo: 'rua', w: 8, pts: ca([645, 0], [645, -78]) },
  { tipo: 'rua', w: 8, pts: ca([760, 0], [760, -120]) },
  { tipo: 'terra', w: 6, pts: ca([760, -120], [790, -190], [900, -205]) },

  // ---------- Sítio Ilha: a Estrada da Várzea (terra) sai da CE-265 logo depois da ponte (lado esquerdo),
  // atravessa a várzea e o riacho (pontezinha) e chega na Ilha, que fica colada no Centro (a pontezinha passa sobre o riacho) ----------
  { nome: 'Estrada da Várzea', tipo: 'terra', w: 7, principal: true,
    pts: [[-740, 852], [-712, 740], [-640, 610], [-578, 530], [-560, 440], [-545, 365], [-480, 230], [-450, 90], [-420, 0], [-340, -60]], fim: [[-551, -145], [PONTES[3].x - 36, PONTES[3].z - 3], [PONTES[3].x - 10.5, PONTES[3].z]] },
  { tipo: 'terra', w: 6, pts: [[-420, 0], [-520, 30]] },
  { tipo: 'terra', w: 6, pts: [[-340, -60], [-330, 120], [-465, 165]] },
];

// Continuação das estradas para fora da área jogável (só desenho: ninguém dirige lá)
export const ESTRADAS_FORA = [
  { tipo: 'avenida', w: 12, pts: [[-2100, 985], [-2240, 1022]] },
  { tipo: 'avenida', w: 12, pts: [[-2325, 880], [-2240, 1022], [-2195, 1200], [-2230, 1500]] },
  { tipo: 'avenida', w: 12, pts: novo([[-25, -2289], [-31, -2372], [-39, -2526]]) },
  { tipo: 'avenida', w: 12, pts: novo([[-512, 2570], [-560, 2760], [-600, 2950]]) },
  { tipo: 'avenida', w: 12, pts: novo([[MUNDO.x1, PONTE.z], [MUNDO.x1 + 200, PONTE.z + 6], [MUNDO.x1 + 400, PONTE.z + 25]]) },
  { tipo: 'terra', w: 7, pts: beiraRio(-1304, -2100) },
  { tipo: 'avenida', w: 12, pts: novo([[1178, -2356], [1020, -2540], [900, -2700]]) },
  { tipo: 'terra', w: 6, pts: novo([[X(1110), ZCA + 330], [X(1060), ZCA + 570], [X(1010), ZCA + 780]]) },
];

// pátios de pedra tosca (só desenho)
const PATIOS = [{ w: 19, presa: [-45, 338, -68], pts: [[-27.8, 304], [-27.8, 385]] }, { w: 6, presa: [-45, 338, -68], pts: [[3.6, 289], [3.6, 358]] }];

// ---------- do mapa antigo para o tamanho de verdade ----------
const VELHAS = [], estica = (e) => {
  e.v0 = e.pts?.novo ? [e.pts[0][0] > -900 ? e.pts[0][0] : -2000, e.pts[0][0] > -900 ? 20 : 950] : e.pts?.[0] || [R.x, R.z]; const P0 = e.velhas || e.pts; const W0 = e.w + (e.principal && e.tipo !== 'terra' ? 1 : 0); if (e.velhas) for (let i = 1; i < P0.length; i++) VELHAS.push({ ax: P0[i - 1][0], az: P0[i - 1][1], bx: P0[i][0], bz: P0[i][1], w: W0 }); if (!e.pts || e.pts.novo) return;
  const w = e.w + (e.principal && e.tipo !== 'terra' ? 1 : 0); if (!e.presa) for (let i = 1; i < e.pts.length; i++) VELHAS.push({ ax: e.pts[i - 1][0], az: e.pts[i - 1][1], bx: e.pts[i][0], bz: e.pts[i][1], w });
  if (e.presa) { const [a, b] = E(e.presa[0], e.presa[1]), dx = a - e.presa[0], dz = b - e.presa[1] + (e.presa[2] || 0); e.pts = e.pts.map(([x, z]) => [x + dx, z + dz]); return; }
  e.pts = linha(e.pts, 0.35, (x, z) => (Math.hypot(x - R.x, z - R.z) <= R.r + 1.5 ? [ROTATORIA.x + x - R.x, ROTATORIA.z + z - R.z] : E(x, z)));
  if (e.ini) e.pts = [...e.ini, ...e.pts]; if (e.fim) e.pts = [...e.pts, ...e.fim]; // pedaços medidos no satélite (medida nova)
};
for (const l of [ESTRADAS, ESTRADAS_FORA, PATIOS]) l.forEach(estica);
// as duas pontas da pontezinha da Ilha encostam na ponte (ela não estica)
{ const p = PONTES[3], [a, b] = E(-227, -108), [c, d] = E(-249, -108); for (const e of ESTRADAS) { const u = e.pts?.[e.pts.length - 1]; if (!u) continue; if (Math.hypot(u[0] - a, u[1] - b) < 1) e.pts.push([p.x + 10.5, p.z]); else if (Math.hypot(u[0] - c, u[1] - d) < 1) e.pts.push([p.x - 10.5, p.z]); } }
ruasVelhas(VELHAS);

// Transforma o anel em pontos
for (const e of ESTRADAS) {
  if (e.anel) {
    e.pts = [];
    for (let i = 0; i <= 40; i++) {
      const a = (i / 40) * Math.PI * 2;
      e.pts.push([e.anel.x + Math.cos(a) * e.anel.r, e.anel.z + Math.sin(a) * e.anel.r]);
    }
  }
  // os caminhos principais ficam um pouco mais largos
  if (e.principal && e.tipo !== 'terra') e.w += 1;
}

// Lista de trechos, para saber a distância até a rua mais próxima
export const TRECHOS = [];
for (const e of ESTRADAS) {
  for (let i = 0; i < e.pts.length - 1; i++) {
    const [ax, az] = e.pts[i], [bx, bz] = e.pts[i + 1];
    const dx = bx - ax, dz = bz - az;
    TRECHOS.push({ ax, az, bx, bz, w: e.w, e, i, dx, dz, L2: dx * dx + dz * dz || 1 });
  }
}

// ---------- grade espacial (o mapa cresceu: nada de varrer todos os trechos a cada quadro) ----------
const CEL = 20, MARGEM = 52;   // cada célula guarda os trechos a até ~50 m dela
const grade = new Map();
for (const t of TRECHOS) {
  const x0 = Math.floor((Math.min(t.ax, t.bx) - MARGEM) / CEL), x1 = Math.floor((Math.max(t.ax, t.bx) + MARGEM) / CEL);
  const z0 = Math.floor((Math.min(t.az, t.bz) - MARGEM) / CEL), z1 = Math.floor((Math.max(t.az, t.bz) + MARGEM) / CEL);
  for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) {
    // só guarda se o trecho passa mesmo perto da célula
    const cx = (i + 0.5) * CEL, cz = (j + 0.5) * CEL;
    const u = Math.max(0, Math.min(1, ((cx - t.ax) * t.dx + (cz - t.az) * t.dz) / t.L2));
    if (Math.hypot(cx - t.ax - t.dx * u, cz - t.az - t.dz * u) > MARGEM + CEL * 0.71) continue;
    const k = i * 100003 + j;
    let l = grade.get(k); if (!l) grade.set(k, (l = [])); l.push(t);
  }
}
const VAZIO = [];
// trechos que passam a até ~50 m de (x, z)
export function trechosPerto(x, z) { if (F.on) return fora(trechosPerto, x, z); return grade.get(Math.floor(x / CEL) * 100003 + Math.floor(z / CEL)) || VAZIO; }

// distância até a beira da rua mais próxima (999 = nenhuma rua a menos de ~50 m)
export function distRua(x, z) {
  if (F.on) return fora(distRua, x, z);
  let melhor = 999;
  for (const t of trechosPerto(x, z)) {
    const u = Math.max(0, Math.min(1, ((x - t.ax) * t.dx + (z - t.az) * t.dz) / t.L2));
    const d = Math.hypot(x - (t.ax + u * t.dx), z - (t.az + u * t.dz)) - t.w / 2;
    if (d < melhor) melhor = d;
  }
  return melhor;
}

// algum trecho de outra estrada a menos de (w/2 + folga) deste ponto? (cruzamentos)
export function pertoDeOutra(x, z, e, folga = 4) {
  if (F.on) return fora(pertoDeOutra, x, z, e, folga);
  for (const t of trechosPerto(x, z)) {
    if (t.e === e) continue;
    const u = Math.max(0, Math.min(1, ((x - t.ax) * t.dx + (z - t.az) * t.dz) / t.L2));
    if (Math.hypot(x - (t.ax + u * t.dx), z - (t.az + u * t.dz)) < t.w / 2 + folga) return true;
  }
  return false;
}

// grade grossa (100 m) para sortear um ponto de rua a uma certa distância (trânsito, pedestres e polícia)
const CG = 100, gradeG = new Map();
for (const t of TRECHOS) {
  const n = Math.max(1, Math.ceil(Math.sqrt(t.L2) / 25));
  const vistos = new Set();
  for (let k = 0; k <= n; k++) {
    const x = t.ax + t.dx * k / n, z = t.az + t.dz * k / n, key = Math.floor(x / CG) * 100003 + Math.floor(z / CG);
    if (vistos.has(key)) continue; vistos.add(key);
    let l = gradeG.get(key); if (!l) gradeG.set(key, (l = [])); l.push(t);
  }
}
// sorteia um ponto numa rua (filtro(e) decide quais servem) entre dmin e dmax de (cx, cz)
// ponto do asfalto mais perto (chegada de quem vai de carro ou caminhão): se já está na rua, fica onde está
export function naRua(x, z, larg = 5, max = 90) {
  if (distRua(x, z) <= -1) return [x, z]; let m = null;
  for (const e of ESTRADAS) { if (e.anel || e.tipo === 'calcamento' || e.w < larg) continue; for (let i = 0; i < e.pts.length - 1; i++) { const [ax, az] = e.pts[i], [bx, bz] = e.pts[i + 1], L2 = (bx - ax) ** 2 + (bz - az) ** 2 || 1, u = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / L2)), px = ax + (bx - ax) * u, pz = az + (bz - az) * u, d = Math.hypot(x - px, z - pz); if (d < max && (!m || d < m.d)) { m = { d, p: e.canteiro && d > 0.1 ? [px + (x - px) / d * e.w / 4, pz + (z - pz) / d * e.w / 4] : [px, pz] }; } } }
  return m ? m.p : [x, z];
}
export function sortearPontoDeRua(cx, cz, dmin, dmax, filtro = null, rnd = Math.random, tentativas = 24) {
  const lista = [];
  const i0 = Math.floor((cx - dmax) / CG), i1 = Math.floor((cx + dmax) / CG);
  const j0 = Math.floor((cz - dmax) / CG), j1 = Math.floor((cz + dmax) / CG);
  for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
    const l = gradeG.get(i * 100003 + j);
    if (l) for (const t of l) if (!filtro || filtro(t.e)) lista.push(t);
  }
  if (!lista.length) return null;
  for (let k = 0; k < tentativas; k++) {
    const t = lista[Math.floor(rnd() * lista.length)], f = rnd();
    const x = t.ax + t.dx * f, z = t.az + t.dz * f, d = Math.hypot(x - cx, z - cz);
    if (d >= dmin && d <= dmax) return { e: t.e, i: t.i, f, x, z };
  }
  return null;
}

function alturaRua(x, z) {
  const c = chao(x, z);
  return Math.max(c.h, alturaTerreno(x, z));
}

// Faixa (fita) que acompanha o terreno
function fita(pts, w, dy, cor, posArr, corArr, uvArr, tracejado = false, rua = null, mergulha = null) { // mergulha(x, z): passa por baixo da outra rua no cruzamento; rua: a pintura some dentro dos cruzamentos
  const amostras = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1];
    const L = Math.hypot(bx - ax, bz - az);
    const n = Math.max(1, Math.ceil(L / 3));
    for (let k = 0; k < n; k++) amostras.push([ax + (bx - ax) * k / n, az + (bz - az) * k / n, i]);
  }
  amostras.push([...pts[pts.length - 1], pts.length - 2]);
  const c = new THREE.Color(cor);
  let dist = 0;
  const lu = w / 4;
  // normal de cada amostra (média dos dois lados: as curvas ficam sem rachadura)
  const nrm = amostras.map((p, i) => {
    const a = amostras[Math.max(0, i - 1)], b = amostras[Math.min(amostras.length - 1, i + 1)];
    const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1;
    return [-dz / L * w / 2, dx / L * w / 2];
  });
  const alt = amostras.map((p) => alturaRua(p[0], p[1]) + dy - (mergulha && mergulha(p[0], p[1]) ? 0.07 : 0));
  for (let i = 0; i < amostras.length - 1; i++) {
    const a = amostras[i], b = amostras[i + 1];
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    if ((tracejado && Math.floor(i / 2) % 2 === 1) || (rua && pertoDeOutra((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, rua, 0.4))) { dist += L; continue; }
    const [nax, naz] = nrm[i], [nbx, nbz] = nrm[i + 1];
    const ya = alt[i], yb = alt[i + 1];
    posArr.push(
      a[0] + nax, ya, a[1] + naz, b[0] + nbx, yb, b[1] + nbz, a[0] - nax, ya, a[1] - naz,
      a[0] - nax, ya, a[1] - naz, b[0] + nbx, yb, b[1] + nbz, b[0] - nbx, yb, b[1] - nbz,
    );
    for (let k = 0; k < 6; k++) corArr.push(c.r, c.g, c.b);
    const va = dist / 4, vb = (dist + L) / 4;
    uvArr.push(0, va, 0, vb, lu, va, lu, va, 0, vb, lu, vb);
    dist += L;
  }
}

// pedra tosca: pedras escuras de todo tamanho, encaixadas, com areia no meio (como na frente da rodoviária)
function texturaPedra() {
  const n = 512, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d');
  let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  g.fillStyle = '#a8987c'; g.fillRect(0, 0, n, n);
  for (let k = 0; k < 2500; k++) { g.fillStyle = r() < 0.5 ? 'rgba(80,70,50,.25)' : 'rgba(220,205,170,.25)'; g.fillRect(r() * n, r() * n, 2, 2); }
  const C = 17, L = n / C;
  for (let j = 0; j < C; j++) for (let i = 0; i < C; i++) {
    const x = (i + 0.5 + (j % 2) * 0.5 + (r() - 0.5) * 0.45) * L, y = (j + 0.5 + (r() - 0.5) * 0.45) * L, m = 5 + Math.floor(r() * 3), a0 = r() * 6, v = 62 + r() * 52, rr = L * (0.4 + r() * 0.16), el = 0.75 + r() * 0.5;
    const pts = []; for (let k = 0; k < m; k++) { const a = a0 + k / m * 6.283, q = rr * (0.8 + r() * 0.35); pts.push([Math.cos(a) * q * el, Math.sin(a) * q / el]); }
    for (const [ox, oy] of [[0, 0], [n, 0], [-n, 0], [0, n], [0, -n]]) for (const [d, cor] of [[2, 'rgba(50,42,30,.55)'], [0, `rgb(${v},${v + 3},${v + 9})`]]) { g.fillStyle = cor; g.beginPath(); pts.forEach(([a, b], k) => (k ? g.lineTo(x + ox + a + d, y + oy + b + d) : g.moveTo(x + ox + a + d, y + oy + b + d))); g.fill(); }
    g.strokeStyle = `rgba(${v + 45},${v + 46},${v + 50},.5)`; g.lineWidth = 1.2; g.beginPath(); pts.slice(0, 3).forEach(([a, b], k) => (k ? g.lineTo(x + a, y + b) : g.moveTo(x + a, y + b))); g.stroke();
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

function malha(pos, cor, uv, offset, mapa, rugosidade = 0.9, fundo = 0) { // fundo: quantos metros vai do claro ao escuro da textura (relevo)
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(cor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  const mt = new THREE.MeshStandardMaterial({
    vertexColors: true, map: mapa || null, roughness: rugosidade, metalness: 0, envMapIntensity: 0.5,
    // empurra a rua um pouco para o fundo (e o chão de terra mais ainda): ninguém briga com ninguém e o pé não some no asfalto
    polygonOffset: true, polygonOffsetFactor: 3 - offset, polygonOffsetUnits: (3 - offset) * 2,
  });
  if (fundo) mt.onBeforeCompile = (sh) => { sh.uniforms.uFundo = { value: fundo }; sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uFundo; // rua').replace('#include <map_fragment>', '#include <map_fragment>\nfloat claro = dot(sampledDiffuseColor.rgb, vec3(0.33)); alt = claro * uFundo; gasto = (claro - 0.35) * 0.45;'); comRelevo(sh); };
  const m = new THREE.Mesh(g, luzDoCeu(mt));
  m.receiveShadow = true;
  return m;
}

// rua de bairro em Limoeiro é de paralelepípedo (visto nas fotos da Pitombeira, João XXIII, Bom Nome, Roçado e Boa Fé);
// no Centro só as de asfalto que aparecem no mapa como principais ou as que têm mão marcada
export const dePedra = (e) => e.pedra || e.tipo === 'rua' && !e.asfalto && !e.principal && !e.mao && !(Math.abs(e.v0[0]) < 236 && e.v0[1] > -285 && e.v0[1] < 260 && e.nome);
function texturaParalelepipedo() { // pedras cinza-claras em fileira, juntas de areia, algumas falhadas
  const n = 512, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d');
  let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  g.fillStyle = '#b3a284'; g.fillRect(0, 0, n, n); for (let k = 0; k < 3000; k++) { g.fillStyle = r() < 0.5 ? 'rgba(90,78,55,.3)' : 'rgba(226,210,176,.3)'; g.fillRect(r() * n, r() * n, 2, 2); }
  const F = 26, h = n / F; // fileiras (4 m de rua por desenho)
  for (let j = 0; j < F; j++) { const m = 15, w = n / m, d = (j % 2) * w / 2 + (r() - 0.5) * 6;
    for (let i = 0; i < m; i++) { const x = i * w + d + 1.5 + r() * 1.5, y = j * h + 1.5 + r() * 1.5, a = w - 3.5 - r() * 3, b = h - 3.5 - r() * 2, v = 132 + r() * 48, q = r(); if (q < 0.015) continue; const areia = q > 0.8 ? 14 : 4;
      for (const ox of [0, -n]) { g.fillStyle = 'rgba(60,50,35,.55)'; g.beginPath(); g.roundRect(x + ox, y + 1.5, a, b, 3); g.fill(); g.fillStyle = `rgb(${v + areia},${v + areia * 0.6},${v - areia * 0.6})`; g.beginPath(); g.roundRect(x + ox, y, a, b, 3); g.fill(); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(x + ox + 2, y + 1, a - 4, 1.5); } } }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

// quanto a rua (ou a calçada) é mais alta que o chão de terra neste ponto
export function alturaPiso(x, z) { const d = distRua(x, z); return d <= 0 ? 0.07 : d < 2 ? 0.05 : 0; }

// está dentro da pista de outra rua? (só das que passam no filtro)
function naPistaDe(x, z, e, filtro) { for (const t of trechosPerto(x, z)) { if (t.e === e || (e.nome && t.e.nome === e.nome) || !filtro(t.e)) continue; const u = Math.max(0, Math.min(1, ((x - t.ax) * t.dx + (z - t.az) * t.dz) / t.L2)); if (Math.hypot(x - t.ax - u * t.dx, z - t.az - u * t.dz) < t.w / 2 - 0.2) return true; } return false; }
const DE_CARRO = (o) => o.tipo !== 'terra' && o.tipo !== 'calcamento', DE_ASFALTO = (o) => DE_CARRO(o) && !dePedra(o);

export function criarEstradas(cena, tex) {
  const nova = () => ({ p: [], c: [], u: [] });
  const pedra = nova(), par = nova();
  for (const p of PATIOS) fita(p.pts, p.w, 0.035, '#ffffff', pedra.p, pedra.c, pedra.u);
  const calc = nova(), terra = nova(), asf = nova(), faixa = nova();
  for (const e of [...ESTRADAS, ...ESTRADAS_FORA]) {
    if (e.tipo === 'terra') fita(e.pts, e.w, 0.05, e.barro || '#b98f5e', terra.p, terra.c, terra.u);
    else if (e.tipo === 'calcamento') fita(e.pts, e.w, 0.06, '#ffffff', pedra.p, pedra.c, pedra.u);
    else {
      // asfalto novo nos caminhos principais (mais escuro); calçada só nas ruas com casa
      if (!e.anel) fita(e.pts, e.w + 4, 0.05, '#d9d2c2', calc.p, calc.c, calc.u, false, null, (x, z) => naPistaDe(x, z, e, DE_CARRO)); // calçada
      const [p0, p1] = e.pedraEm || [0, 0], partes = e.pedraEm ? [[e.pts.slice(0, p0 + 1), false], [e.pts.slice(p0, p1 + 1), true], [e.pts.slice(p1), false]].filter((q) => q[0].length > 1) : [[e.pts, dePedra(e)]];
      for (const [pts, pedraAqui] of partes) {
        if (pedraAqui) fita(pts, e.w, 0.07, '#ffffff', par.p, par.c, par.u, false, null, (x, z) => naPistaDe(x, z, e, DE_ASFALTO));
        else fita(pts, e.w, 0.07, e.gasto ? '#8a857b' : e.principal ? '#4f5055' : '#5d5e63', asf.p, asf.c, asf.u);
        if (e.pedraEm && pedraAqui) continue; // rua de pedra não tem faixa pintada
        if (e.dupla) { for (const s of [-0.17, 0.17]) fita(deslocar(pts, s), 0.13, 0.09, '#e0b52a', faixa.p, faixa.c, faixa.u, false, e); for (const s of [-1, 1]) fita(deslocar(pts, s * (e.w / 2 - 1.3)), 0.14, 0.09, '#d9d9d4', faixa.p, faixa.c, faixa.u, false, e); } // faixa dupla amarela e a beira branca, como na foto
        else if (e.tipo === 'avenida' && !e.anel && !e.canteiro) fita(pts, e.mao ? 0.2 : 0.35, 0.09, e.mao ? '#eeeeea' : '#f2c230', faixa.p, faixa.c, faixa.u, true, e);
        if (e.meio) { const pp = []; for (let i = 1; i < pts.length; i++) for (let k = i > 1 ? 1 : 0; k <= 24; k++) pp.push([pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * k / 24, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * k / 24]); const O = pp.filter((p) => p[0] < -55), Lt = pp.filter((p) => p[0] > 55); if (O.length > 1) for (const s of [-0.17, 0.17]) fita(deslocar(O, s), 0.13, 0.09, '#dba92f', faixa.p, faixa.c, faixa.u, false, e); if (Lt.length > 1) fita(Lt, 0.16, 0.09, '#d2a83e', faixa.p, faixa.c, faixa.u, true, e); } // João Maria: faixa dupla até a Antônio Joaquim, tracejada depois
        if (e.gasto && (e.meio || e.canteiro)) for (const s of [-1, 1]) fita(deslocar(pts, s * (e.w / 2 - 0.45)), 0.95, 0.086, '#a8977a', asf.p, asf.c, asf.u); // areia que junta na beira do asfalto
        if (e.canteiro && e.pedrinha && !e.verde) for (const s of [-1, 1]) fita(deslocar(pts, s * (e.canteiro / 2 + 0.45)), 0.13, 0.09, '#dcdcd6', faixa.p, faixa.c, faixa.u, false, e);
        if (e.principal && e.tipo === 'avenida') { // faixas brancas da beira nos caminhos principais
          for (const s of [-1, 1]) fita(deslocar(pts, s * (e.w / 2 - 0.6)), 0.22, 0.09, '#eeeeea', faixa.p, faixa.c, faixa.u, false, e);
        }
      }
    }
  }
  // ciclofaixa vermelha da CE-265 na Cidade Alta, do lado da Av. Manoel Fidélis Maia
  { const S = ESTRADAS.find((e) => e.nome === 'Rua Sindulfo Chaves'); for (const s of [-0.16, 0.16]) fita(deslocar(S.pts, s), 0.12, 0.09, '#e0b52a', faixa.p, faixa.c, faixa.u, false, S); } // faixa dupla amarela da Sindulfo
  // ciclofaixa da Dom Aureliano, do lado leste (existe desde a obra nova: fotos de julho de 2026)
  for (const [a, b] of [[178, 290], [299, 520], [534, 734], [748, 865], [879, 970], [985, 1116]]) { const x = (z) => z < 288 ? -170 : -170 - 3 * Math.min(1, (z - 288) / 576), P = (o) => [a, 288, 576, 864, b].filter((z, i, A) => z >= a && z <= b && A.indexOf(z) === i).sort((p, q) => p - q).map((z) => [x(z) + o, z]); fita(P(5.9), 0.16, 0.09, '#eeeeea', faixa.p, faixa.c, faixa.u); fita(P(5.72), 0.14, 0.09, '#c4394a', faixa.p, faixa.c, faixa.u); fita(P(4.32), 0.16, 0.09, '#eeeeea', faixa.p, faixa.c, faixa.u); fita(P(4.5), 0.14, 0.09, '#c4394a', faixa.p, faixa.c, faixa.u); }
  fita([[X(65), ZCA + 7.4], [X(1347), ZCA + 7.4]], 2.4, 0.075, '#a2424e', asf.p, asf.c, asf.u); fita([[X(65), ZCA + 6.1], [X(1347), ZCA + 6.1]], 0.3, 0.09, '#eeeeea', faixa.p, faixa.c, faixa.u, true);
  cena.add(malha(calc.p, calc.c, calc.u, 1, tex.calcada, 0.85, 0.02));
  cena.add(malha(terra.p, terra.c, terra.u, 2, tex.terra, 1, 0.035));
  cena.add(malha(pedra.p, pedra.c, pedra.u, 3, texturaPedra(), 0.95, 0.07));
  cena.add(malha(par.p, par.c, par.u, 3, texturaParalelepipedo(), 0.95, 0.07));
  cena.add(malha(asf.p, asf.c, asf.u, 3, tex.asfalto, 0.8, 0.03));
  cena.add(malha(faixa.p, faixa.c, faixa.u, 4, null, 0.6));
}

function deslocar(pts, d) {
  return pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1;
    return [p[0] - dz / L * d, p[1] + dx / L * d];
  });
}
