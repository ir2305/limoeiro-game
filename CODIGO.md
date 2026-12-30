# Guia do código — Limoeiro do Norte (jogo estilo GTA SA)

Leia este arquivo antes de mexer no jogo: ele diz onde fica cada coisa, para não precisar ler tudo.
Regras do dono (Isaac): só mudar o jogo quando ele mandar; sempre procurar bugs e travamentos; referência = GTA San Andreas;
manter o mapa real de Limoeiro e o jeito brasileiro; carros sem logos/marcas; jogo roda em PC e celular (precisa ser leve).
Pedidos guardados: PENDENCIAS.md. Fotos/prints de referência: referencias/ (nos prints do Google Maps do Isaac o NORTE fica à ESQUERDA).

## Como roda
- Three.js r160, ES modules com importmap no `index.html`, sem build. Entrada: `src/main.js`.
- Coordenadas: metros, **+x = leste, +z = sul**, y = altura. Matriz perto da origem. Escala do mapa ~1 m = 5 m reais entre lugares.
- Publicação: artifact do claude.ai (slug a9e98e32-…) e GitHub ir2305/limoeiro-game (branch main).

## Teste automático (headless)
`(python3 -m http.server PORTA &) ; python3 /tmp/t_jogo.py PORTA "<js>" "SHOT:nome" ...` — cada argumento é JS avaliado
quando `window.jogo` existir; `SHOT:nome` salva /tmp/nome.png. Poucos quadros por chamada (o renderizador de software perde o contexto).
API de teste em `window.jogo` (fim do main.js): `ir(x,z,yaw,pitch,dist)`, `quadro(dt)`, `tecla(code,on)`, `entrar()`, `arma(i)`,
`estado()`, `mapa(on)`, `_jog()`, `_vei()`, `_veics()`, `_ped()`, `_ctl()`, `_cic()`, `_fotoEm(x,y,z,tx,ty,tz)`, `_foto(dx,dy,dz)`,
`_info()`, `_aereo`, `_entrada()`, `_voadora()`, `_alvoVoa()`, `procurado(n)`, `hora(h)`.
Medir desempenho: `jogo.ir(40,60,Math.PI,0.35,4.6)`, 5 quadros, depois média de 20 (`performance.now`). Referência ~26–34 ms.

## Mapa e mundo
| Arquivo | O que tem |
|---|---|
| `terreno.js` | `MUNDO` (área jogável), `BORDA`, rios (`BANABUIU`, `BRACO`, `RIACHO`, Jaguaribe `rioX(z)`), `CE265` (estrada principal) e `zCE265(x)`, `ROTATORIA`, `BARRAGEM`, `PONTES` (com arco, `semGuarda`), `CIDADE_ALTA`, `alturaTerreno`, `nivelAgua`, **`chao(x,z)`** (altura e se dá para pisar; consulta `PLATAFORMAS` e pontes), `criarTerreno`. |
| `rio.js` | Água dos rios, pontes desenhadas, barragem com lâmina d'água. |
| `estradas.js` | `ESTRADAS` (todas as ruas: nome, tipo rua/avenida/terra/calcamento, largura, `principal`, pts), `ESTRADAS_FORA`, grade espacial: `distRua`, `trechosPerto`, `pertoDeOutra`, `sortearPontoDeRua`. |
| `bairros.js` | `BAIRROS`, `bairroEm(x,z)` (nome do bairro), casas (`casa()`, `CASAS`), cadeiras (`ASSENTOS` = lugares onde moradores sentam), caixa d'água, Sítio Ilha + vila da Ilha (`sitio()`), carnaúbas, placas de bairro, pichações. |
| `centro.js` | Praça Cel. José Osterne: `PRACA`, `CATEDRAL` (frente para o oeste), `CRUZEIRO`, `ADRO` (patamar +0,9 m, degraus, balaustrada com assentos), leque branco/vermelho; Mercado, Coluna da Hora, corredor de lojas. Registra `PLATAFORMAS` do adro e da praça. |
| `marcos.js` | Rodoviária, praça e igreja da Cidade Alta, Areninha, IFCE, abatedouro, lojas de moto (sem marca), hamburguerias, rotatória. |
| `detalhes.js` | Postes e fios, placas azuis de rua, orelhões, mato, meio-fio/faixas, horizonte (serras que acompanham a câmera). |
| `minimapa.js` | Minimapa e mapa grande (zoom/arrastar), rótulos dos rios e ícones. |
| `colisao.js` | `addCaixa`, `addCaixaGirada` (caixa girada real para batida), `bate`, `bateParede`, `livre`, `reservar`, `livreDeTudo`, `CAIXAS`. Tecla **B** no jogo desenha as caixas. |
| `construtor.js` | `Construtor` (junta peças por célula/material; `det: true` = some de longe), `PECA` (formas), `local()` (posicionar girado), `setor`. |
| `lugares.js` | Lugares feitos pelas fotos (22/12): rodoviária, Hey! Burguer, Escola Normal, travessa a pé, Praça do Xadrez, comércio da Matriz, caixa d'água + Bar do Genival + casa da tia, praça/posto de saúde/igreja/posto/abatedouro da Cidade Alta. |
| `carroreal.js` | `carroReal(medidas, cor)`: lataria moldada (contorno x altura), vidros, faróis assentados (`pecas(q)`), porta que abre, interior e rodas. As medidas (SAPAO, UNINHO, ESCADA, SEDA, PICAPE) ficam em frota.js. Caminhões e moto ainda são do jeito antigo. |
| `plantas.js` | Árvores, flamboyant, palmeira, carnaúba, moita, flores: cartões de folha com recorte (material `copa`). |
| `carroleve.js` | `carroLeve(tipo, cor, fazer)`: cada modelo de carro é montado uma vez e fundido em poucas peças; `longe` = versão simples. Cor de pintura do molde é `#12f4a7`. |
| `ambiente.js` | `luzDoCeu(mat)` (luz do céu barata em material fosco; `uAmb` muda com a hora) e `sombraBarata()`. |

## Personagens
| Arquivo | O que tem |
|---|---|
| `jogador.js` | `Jogador`: andar/correr (`ent.forca` do joystick, `sprint` do ✕), mira (`mirando`, `alvoTrava`), guarda, golpe, `sentarCarro`, `montar` (moto/bike), `voar` (voadora). |
| `rocketbox.js` | Bonecos Rocketbox (MIT): animações, `ik2`, camadas (`posCamadas`, `posLuta`: arma baixa, guarda, combos, voadora), `sentarCarroRB` + `ASSENTO_CARRO` (banco/volante/pedais por tipo), `montarRB`. |
| `pessoas.js` | Pedestres (`criarPedestres`: vida 100, `atingir(q,dx,dz,dano,derruba)`, reaparecem perto do jogador), `sentar`. |
| `npc.js` | Ciclistas. `policia.js`: polícia, viaturas, estrelas. |

## Veículos e armas
| Arquivo | O que tem |
|---|---|
| `veiculos.js` | `TIPOS`, `Veiculo` (dirigir, colisão, dano por pancada, zerinho, `empinarMoto`), interior (volante/painel/bancos). |
| `frota.js` | Modelos: Sapão, Uninho da Escada, popular, Bob Esponja, Vintão, Caçambão. |
| `transito.js` | Trânsito (motos com garupa, reaparecem perto). |
| `arma.js` | `ARMAS` (dano em pontos de vida, `cabeca`, luneta/mira holográfica), tiro, combo de soco/taco/facão. |

## Tela, controles, gráfico
- `controles.js` (teclado/joystick; Shift+W empina moto), `toque.js` (botões do celular), `graficos.js` (qualidade leve/alta/ultra, celular, resolução dinâmica, céu, névoa, dia/noite em `definirHora`), `som.js`, `particulas.js` (fumaça, faíscas, sangue), `gps.js`, `placas.js`, `sombras.js`, `luzes.js`.
- `main.js` (grande): cria tudo, laço `quadro(dt)`, câmera (`posicionarCamera`), trava de mira, entrada no carro (`entrar`/`atualizarEntrada`/`assumir`), roubo, voadora, dano/explosão de veículos (`danificar`), vida/polícia/morte, HUD, mapa, API de teste.

## Cuidados
- Mudou rua ou rio? Confira pontes (`PONTES`), casas perto (`bairros.js`), postes/placas (`detalhes.js`) e o minimapa.
- Coisas que andam nas ruas leem `ESTRADAS` (trânsito, pedestres, polícia, GPS).
- Nada de varrer listas grandes a cada quadro: use as grades (`trechosPerto`, colisão por células).
- Depois de mexer: `node --check` nos arquivos, teste headless, medir ms por quadro, olhar prints.

## Desempenho (Parte 22): não desfazer
- A geometria da cidade solta os vetores depois de ir para a placa de vídeo: não dá para fazer raycast nem ler vértices dela.
- Peça miúda leva `det: true` (some de longe). Luz de noite entra no grupo `gNoite`; clarão (tiro, sirene, explosão) usa `luzEvento`.
- `alturaPiso` (estradas.js) é o chão de verdade: asfalto +7 cm, calçada +5 cm.
- `laterais()` (bairros.js) põe janelas, tijolo e propaganda só nos lados e fundos que ficam à vista.

## Regras novas (Parte 23)
- Animação: todos os passos andam na mesma fase (`fasePasso`); nunca usar o mesmo clipe em dois nomes sem clonar (a pessoa desliza sem mexer as pernas).
- Polícia: `crime(pontos, tipo, vitima)`; sem policial nem testemunha não dá estrela; testemunha (`q.ligar`, estado 'liga') liga e dá para impedir.
- Armas: `coice`, `sobe` (câmera) e `bomba` em ARMAS; peças móveis em `userData` do modelo (ferrolho, pente, bomba, trinco, tambor).

## Parte 24
- `estradas.js`: `mao: true` = mão única na ordem dos pontos; `canteiro` = largura do canteiro do meio. `ruascentro.js`: canteiros, setas, faixas, semáforos (`semaforos.parar(x,z,dx,dz)`), pracinhas e prédios públicos (`predio`). Não pôr rua nova sem conferir os lugares fixos.
- `lugares.js`: `girado(cons, f)` roda 90 graus tudo que é criado dentro (rodoviária, Hey, Escola Normal). As coordenadas dentro dessas funções são as antigas; fora, use `RODOVIARIA`/`HEY`.
- `PLATAFORMAS` aceita `poli` (piso com a forma de um polígono). `livreGirado` testa casa em rua inclinada.
- `placas.js`: `letreiro` só põe na fila; `montarLetreiros` junta tudo em folhas (não devolve malha).
- `transito.js`: `virar` monta o caminho novo (curva + faixa); `pos.dono` diz de quem é o obstáculo; `pos.bici` = ciclista.

## Parte 25
- `casasreais.js`: tipos de casa (muro, sobradoSacada, tijoloEmCima, telheiro, mureta, casarao, armazem) e `MISTURA` por tipo de bairro. `casa(..., estilo)` usa um deles.
- `bairros.js`: `bairroEm`, `SIMPLES` e `VAZIO` (chance de terreno vazio). `estradas.js`: `CONTORNO` e `dePedra(e)` (rua de paralelepípedo). `plantas.js`: `nim`.

## Parte 26
- `src/saida.js`: atacarejo, Pinheiro, gramado das carnaúbas e a função `posto()` (lista POSTOS). `src/ruasreais.js`: ruas casa por casa. `lado()` dá `casa/muro/vazio/nims` ao longo da rua; `fachada()` monta por letras (g garagem, G porta de aço, V vitrine, p porta, j janela, b porta de sacada). Lote que não coube vai para `SOBROU`.
- Saída: ROTATORIA (-238,843). A Cidade Alta foi deslocada (-330 em x, +860 em z). MUNDO agora x -1780..1100, z -750..1250. Rios e riacho redesenhados; a CE-265 só cruza uma ponte.
- `cimento: true` na estrada = canteiro de calçadão (Remígio). Aviso do bairro: #aviso em cima, 1,3 s.
- Nada de muro fino atravessando rua: o teste VAR precisa de raio 0,62 para enxergar.
- Lugares da Cidade Alta: usar sempre x/z relativos à constante do lugar, nunca número solto.

## Parte 27
- Cidade Alta: `X(px)` e `ZCA` em terreno.js (px = coluna do mapa zoom 17, centro -5.15,-38.14; 0,62 m por px). Em estradas.js, `ca([px, metros ao sul], ...)`. A CE-265 é reta (z = 950) dentro do bairro. Distância de uma quadra à outra é esticada no sentido norte-sul para caber casa.
- `src/cidadealta.js`: Av. Manoel Fidélis Maia (lado sul), beira norte da pista, faixas de mato com nim, ginásio e piscina do IFCE.
- casas(): agora testa também o meio da casa (antes uma rua estreita podia passar por dentro dela).

## Parte 28
- `src/missoes.js`: dinheiro (localStorage `limoeiro-dinheiro`), painel, marcas no chão (`PONTOS`), entregas, táxi/mototáxi, corrida por arcos, frete e moto roubada. Fala com o jogo só pelo objeto X passado em main.js.
- `src/pizzarias.js`: fachadas (criadas ANTES de criarRuasReais, para reservar o lote) e salas por dentro, fora do mapa (x 2400+, z 2400), sobre `PLATAFORMAS`.
- Entrar/sair: `fotoEmPe` + `misturar` misturam a pose em pé com a sentada. `sair(true)` é instantâneo (explosão, teleporte); `sair()` anima; acima de 7 m/s o jogador rola e se machuca.
- Destino de missão (`marcarDestino(p, true)`) não some sozinho ao chegar.

## Parte 29
- `src/pegada.js`: como a mão segura a arma. `CABO` (onde fica o cabo de cada arma), `APOIO` (mão esquerda) e `CORONHA`; medidas em [f, u] no espaço da arma. A arma fica presa na PALMA (`p.suporte`), não no pulso. Arma nova = pôr as medidas ali.
- `posFogo` (rocketbox.js) monta a pose da arma de fogo; `pegaCorpo` a do facão, taco e punho. `armarPessoa(p, id)` arma um NPC.
- Saque: `arma.estado.saque` → `jogador.saqueK` (0 a 1). A arma só aparece/some no meio (0,5) e não atira durante o saque.
- `src/gangues.js`: turmas, brigas, parceiros, guerra por bairro. Membro = agente de pedestre com `estado: 'gangue'` e `q.vive`. Salvo em `limoeiro-gangue`. `npcAtira` evita que tiro de NPC vire crime do jogador.
- `pedestres.remover` agora solta a memória dos ossos (antes vazava textura).

## Parte 30: o mapa abre por partes (`src/mundo.js`)
- `cons.add` não cria mais malha: só anota uma ficha (forma, posição, cor). `mundo.js` monta as malhas em volta da câmera e apaga as que ficaram para trás.
- Três camadas: LONGE (blocos de 300 m, versão simples), PERTO (quadras de 75 m, completas) e MIUDEZA (50 m, peças com `det: true`). A simples só some quando a completa está pronta (`recortar`).
- Peça aparece de longe se tem corpo (`grande` em `anotar`). Forma nova com muitos lados: pôr uma versão simples em `formasSimples`.
- Distâncias por qualidade: `raios()` em main.js. Tempo por quadro: `mundo.trabalhar(ms)`. Teleporte: pôr `lodT = 0`.
- Uma forma passada para `cons.add` não pode ser alterada depois (ela é lida mais tarde).
- Memória da cidade no celular: de 255 MB para cerca de 70 MB.

## Parte 31: duas rodas novas, batidas e radar da polícia
- `src/duasrodas.js` monta as motos (rua, trilha, motoneta) e a bicicleta; `carroleve.js` separa guidão e pedal (`partes`).
- Batida (`veiculos.js`): `levar` = impulso + giro + pulo + capota; `apanhou` = registra a pancada que veio de OUTRO veículo (`leve` impede o quadro seguinte de apagar). Bicicleta e moto vazia voam e o carro perde só 3 a 14%.
- `tTrava`: acelerando preso numa quina por 0,4 s, o veículo escapa meio palmo para o lado livre.
- Carro que acerta o jogador: bloco `tAtrop` no `main.js`. Voo e queda: `saindo.tipo === 'voa'`.
- Entrar no carro: `entrada` (anda, abre, senta, fecha); Shift ou ✕ = pressa.
- Polícia: `policia.js` só "vê" com linha de visão, checada a cada 0,25 s. `busca` = último lugar visto; `radar()` alimenta o minimapa (borda pisca = estão vendo; círculo azul = procurando). Sumiu o tempo todo: zera as estrelas.
- `CANTEIROS` (terreno.js): altura do canteiro das avenidas; antes pé e pneu ficavam enterrados.

## Parte 32: comércio de Limoeiro como ponto de referência
- `ferramentas/comercio.py` (lista com rua, lado, posição no mapa real, nome parecido, cores) gera `src/dadoscomercio.js`. Rodar: `python3 ferramentas/comercio.py src/dadoscomercio.js` (precisa de bai.py, final.py e ruas.py em /tmp/osm).
- `src/comercio.js` coloca cada loja no lado certo e na ordem real; `prio` escolhe o lugar primeiro, `em` fixa a posição na rua, `icone` aparece no mapa. Roda depois de `criarPrediosDoCentro`. Teste: `jogo._lojas()` (LOJAS_REAIS e FORA = não coube).
- Nomes parecidos, sem logo. Nada de nome de morador nem número de casa.

## Parte 33: João Maria de Freitas, Clóvis (oeste), Dom Aureliano pelas fotos e relevo
- `ruasreais.js`: `joaoMaria()` e `clovisOeste()` (casa por casa, fotos de 2024). `testeira: true` na `fachada` = letreiro em caixa saltada.
- `terreno.js` `aterro(x, z)`: a CE-265 fica mais alta que os lados (0,45 m na Cidade Alta, 2,2 m perto da ponte do Banabuiú, ~1,3 m até a rotatória). `relevo.js`: guard-rail e placas da cabeceira. Ciclofaixa vermelha na Cidade Alta em `criarEstradas`.
- `jogo._lojas().SOBROU` = lotes que não couberam.

## Parte 34: Campo Florestal, Demacia, praça da fonte, Igreja de Santo Antônio e telhados de barro
- `src/lugares2.js`: `campoFlorestal` (limites em `MATO`, `matoN`, `matoS` no terreno.js; a Rua Joaquim Evaristo para na mata), `demacia`, `pracaDaFonte` (piso segue a beira das duas pistas com `distRua`; `FONTE`; `jato` = gotas na placa de vídeo), `igrejaSantoAntonio` (chamada em ruasreais.js; adro alto e escada em `PLATAFORMAS`).
- `telhadoEscondido` (casasreais.js): telha de barro atrás da platibanda em ~86% dos prédios de teto reto. `laje: true` na `fachada` deixa o teto reto.

## Parte 35: Matriz no lugar certo, Santo Antônio no meio da Remígio e mais sete lugares
- `estradas.js`: a Av. Francisco Remígio agora são quatro pedaços com o mesmo nome: oeste (até a Cel. Antônio Joaquim), pista de cima (mão para o oeste), pista de baixo (mão para o leste) e leste. No meio fica a igreja (`igrejaSantoAntonio`), o larguinho da estátua e o `dispensario` (lugares2.js). A Cel. Antônio Joaquim entorta e chega na Serafim em x -31.
- `comercio.js`: `pos: [x, z]` no extra da loja marca o ponto da rua (Bons Amigos e Nosso Pet) e essas lojas entram primeiro.
- `src/lugares3.js`: `bomNome`, `policlinica`, `forum`, `diocesano`, `bandeirao`, `crea`, `churrascaria`; ícones em `LUGARES3`. Rodam antes de `criarComercio` e `criarBairros` (reservam o lote).
- A Av. do Contorno foi um pouco para o leste entre z 470 e 835 para caber o estádio; a Climério Osterine acaba na Dr. Gaspar.
- Ajuste (22/12, 21:50): sem funil. As duas pistas da Remígio ao lado da igreja são retas (z 85,5 e 110,5) e a avenida dos dois lados foi inclinada para o eixo bater com o da igreja (z 98). Nunca criar peça com tamanho zero: a normal vira NaN e o brilho espalha preto na tela.
- Quadra em frente à Santo Antônio (22/12, 22:27): `bancoDoBrasil` e `postoImperio` em lugares3.js. O posto tem `proprio: true` em POSTOS (saida.js): só o lugar serve para a oficina e o ícone, o desenho é próprio. O antigo POSTO DO CENTRO virou casas e o prédio de azulejo azul e branco (ruasreais.js).

## Parte 36
- `src/lugares4.js`: Seminário (com torre do relógio), Praça do Seminário, Hospital São Camilo (no lugar do antigo São Raimundo), Polo Sushi (no lugar real do sushi da Rua Camilo Brasiliense) e `enfeitarCidadeAlta` (parabólica, calçada de piso, nim em canteiro branco, cacto, bananeira). Ícones em `LUGARES4`.
- `src/sertao.js`: vegetação daqui (jurema, juazeiro, algaroba, mandacaru, palma, mata ciliar, aguapé). Usa sorteio próprio. As plantas estão no fim de `plantas.js`.
- `terreno.js` `aterro`: altura da CE-265 (0,55 a 1,25 m na Cidade Alta e até 2,7 m antes da ponte); barro vermelho na beira em `corChao`.
- `bairros.js` `PAREDES_CA`: cores das casas da Cidade Alta pelas fotos.

## Parte 37
- `src/lugares5.js`: quadra das lojas de carro e moto (AJ entre Clóvis e Limério Osterne), dos dois lados. `NAS_LOJAS` = carros e motos à venda (de verdade, entram na frota em `veiculos.js`).
- `src/lugares4.js` `emporioSushi`: refeito pelas fotos (salão de tijolinho à direita, pátio, salas no fundo) + as duas vizinhas até a esquina.
- `ferramentas/comercio.py`: 2ª leva de comércio (prints `c0` a `c8`, rua `*` = a mais perto do alfinete, lado `?` = calculado).
- Rua z=535 não atravessa mais a quadra da RR; Posto Limoeiro foi para x -61,5 z 612.

## Parte 38
- `vagas.js`: moto e bicicleta parada (casas, lojas, hospital) = veículo de verdade que só existe perto do jogador. `vaga(tipo, cor, x, z, ang)`.
- `frota.js`: `onibus`, `onibusAzul`, `ambulancia` (tipos em `veiculos.js`, banco em `rocketbox.js`).
- `samu.js`: ambulância. Fases vem, corre, cuida, volta, some. Dirige pela rota do GPS (`tracar`/`seguir`).
- `veiculos.js` `dirigir`: a roda da frente aponta e a traseira vem atrás (`DIRECAO` = quanto vira e quanto o pneu segura). Batida abaixo de 4 m/s é só encostão (`levar`, fator `mole`).
- `transito.js`: a frente do carro segue o caminho (`ia.F`) e a traseira é puxada; rua sem saída faz meia-volta em arco.
- `som.js`: `pneu`, `arFreio`, `sireneSamu` e marchas no motor. `marcaspneu.js`: risco preto no chão.
- `evaristo.js`: Rua Joaquim Evaristo Gadelha perto da Manfredo. Ruas do nordeste (Santa Luzia, Bom Nome, Monsenhor) com a forma do OpenStreetMap (`/tmp/osm/ne.py` tinha os pontos).

## Parte 39
- `sons/`: gravações livres (ver `CREDITOS.txt`). `som.js`: motor = várias gravações em rotações diferentes misturadas (`MOTOR`), `vizinhos` = motor dos 2 veículos do trânsito mais perto. Cada arquivo tem três voltas do laço, toca a do meio.
- `primeira.js`: primeira pessoa (tecla V / botão 1ª PESSOA). Dentro do carro o corpo do carro some e aparece `cabine(v)`; a cabeça do boneco fica encolhida.
- `veiculos.js`: moto com giro limitado (1,75 rad/s) e `rumoDaRua` (soltou a direção, ela endireita no rumo da rua). `controles.js`: joystick com curva suave no volante.
- Ônibus parados dentro do pátio da rodoviária.
- Ruas do João XXIII, Pitombeira e Populares na forma do OpenStreetMap (`estradas.js`): Evaristo Gadelha até o Campo Florestal, Napoleão Nunes Maia, Cândido Gadelha, Francisco Bandeira, José Brito, Mixico Nonato até o fim, Dr. Gaspar e Lopes Maranhão tortas como são. Posto São Luís foi para x 350.

## Parte 40
- Som da moto: `ferramentas/sommoto.py` monta os laços de uma gravação real (ml-motorcycles, MIT) e da marcha lenta (CC0). Em `som.js`, o giro da moto anda preso na velocidade, com 5 marchas; `carga` = acelerador.
- Direção da moto: `DIRECAO` [0,6; 16,5], limite 2,35 rad/s, resposta em ~0,17 s; amortecedor (`ySua`, `pSua`); joystick na vertical só conta acima de 0,4 no volante.
- La Chefia na Clóvis Alexandrino (207, 499), colada no Posto Imperial (181, 506), esquina com a Nair Holanda Maia. Nomes de ruas acertados: Nair Holanda Maia, Sousa Andrade, Climério Osterine, Valderez Gurgel.

## Parte 41
- Som por tipo de moto: `ferramentas/sonsmotos.py` faz `moto*` (rua), `biz*`, `trilha*`, `esporte*`. Em `som.js`: `ESTILO` (tipo de moto -> som), `cortar` (corte de giro), `pipocar`, `turbina` e `pente` (assobio do caminhão na troca de marcha).
- `ent.queimar` (acelerador + freio): pneu canta parado, virando faz zerinho (carro, moto e caminhão). Na moto, ○/Espaço + acelerar = `corte` (corta giro).
- `duasrodas.js`: moto `esportiva` (uma na Matriz, x -17,9 z 23,9). `new Veiculo(..., estilo)`.
- `primeira.js` `atras`: bancos, carroceria e o que fica atrás do motorista; `passageiros`: gente sentada congelada numa malha (`assar`).
- `missoes.js` `entrega`: fases `fe` 0 vindo, 1 chega, 2 pega, 3 paga; `g.ir`, `g.leva`, `g.espera` movem o cliente.

## Parte 42
- La Chefia na esquina oeste da Clóvis com a Nair Holanda (144,8; 504), do outro lado da rua do Posto Imperial (181; 506,5). `galpoes` em pizzarias.js: galpões brancos de porta de enrolar para o oeste e boxes de bloco na Nair Holanda.
- Escala medida: as distâncias do jogo são de 42% a 62% das reais (Matriz-Rodoviária: 310 m no jogo, 707 m de verdade).

## Parte 43
- `quadras.js` + `dadosquadras.js`: casas, muros e terrenos vazios no lugar de verdade (Brotolândia e Socorro, x 24 a 231, z 488 a 831). Gerado por `ferramentas/quadras.py` (pixel da imagem de satélite z19 -> jogo, `qd.py`). `quadraPronta` impede casa sorteada. Tipos: `f` (fachada), `muro`, `galpao`, `chacara`.
- Ruas de barro (`barro` = cor): José Osterne da Clóvis para baixo, Climério, Valderez, Antônio de Castro, Cândido Olímpio e Erbas Cavalcante. Chão verde nessa parte.

## Parte 44
- `dadoscomercio.js`: 3ª leva (196 pontos reais, `ferramentas/com3.py`). `bairros.js` não inventa mais nome de loja; porta de enrolar sorteada fica sem placa. `comercio.js` não empurra loja a mais de 32 m (45/80 com prioridade): melhor ficar de fora do que no lugar errado.
- `quadras.js`: 5º campo do terreno = fica vazio (reservado das casas sorteadas).
- `policia.js` `crime(p)`: menos de 1 ponto não gera ligação e esfria (0,05/s). Bater em carro comum = nada. Viatura: só pancada forte.
- `veiculos.js`: moto com mais aderência (23), alivia o motor na curva fechada e fecha a curva com ○/Espaço.
- `onibus.js`: porta na direita, caminho de entrada, corredor (`noBus` em main.js; C / botão CORREDOR).
- main.js `escapar()`: tiro no escape (F, clique ou TIRO na moto); som em `som.tiroEscape`.

## Parte 45: mapa no tamanho real (LER ANTES DE MEXER EM COORDENADA)
- `src/esticar.js`. A cidade agora é 1 m = 1 m (Matriz não saiu do lugar: x -84..42, z -66..27 = igual). Campo até a Cidade Alta é encurtado (1,2).
- Lugares feitos à mão continuam com a MEDIDA ANTIGA dentro de `velho(() => ...)`; cada prédio vai inteiro com `em([x0,x1,z0,z1], fn, esquina?)`. `cenaDe(cena)` faz o mesmo com o que vai direto na cena.
- Medida antiga: listas de ruas em `estradas.js` (menos as com `novo()`/`ca()`), `dadoscomercio.js`, `dadosquadras.js`, lugares*.js, saida, pizzarias, evaristo, ruasreais, predios de ruascentro.
- Medida nova: Cidade Alta (`X(px)`, `ZCA`), bairros.js (casas), rios, pontes, tudo que roda com o jogo andando.
- Ponto antigo solto usado no jogo (missão, ícone): `N(x, z)` depois da cidade pronta; `E(x, z)` para cruzamento de rua. `lugaresnovos.js` muda as constantes dos lugares.
- `volta(X, Z)` = do novo para o antigo (só `bairroEm` e cor do chão).
- Testes: `/tmp/ob2.js` OB2() = caixa no meio da rua (tem que dar 0); CK() = portas, vagas, rotas.

## Parte 46: Matriz e Cidade Alta pelo satélite
- A Matriz agora é escrita direto na medida NOVA: PRACA_FORMA, ADRO, CATEDRAL, CRUZEIRO, ESC_* em centro.js, `novo(...)` nas ruas em volta (estradas.js), travessa e lojas do lado da praça (lugares.js). Origem: x = u - 68, z = v + 16.5 (u, v em metros a partir do Santo Cruzeiro, já girado 25,5 graus).
- Estrada com `ini`/`fim`: pedaços já na medida nova colados numa rua que ainda é da medida antiga.
- Cidade Alta: 1 px do levantamento = 1,487 m (era 1,19). FID 23, MJ 74, RT 126, RN 181, VF 245, conjunto dos fundos até ~440.
- `em(caixa, fn, esquina, [dx, dz])`: o 4o argumento pode ser um empurrãozinho em metros.

## Parte 47: Dom Aureliano, Antônio Joaquim e Sindulfo casa por casa
- `src/ruasprincipais.js`: `LADOS['DA O' | 'DA L' | 'AJ O' | 'AJ L' | 'SC O' | 'SC L']`, z 36 a 1112, MEDIDA NOVA. Linha = [z0, z1, cor, andares, extra]. Se um pedaço está ocupado, a casa encolhe; `NAO_COUBE_P` = o que ficou de fora. `loja('')` = placa lisa (nome que não deu para ler).
- `comercio.js` não põe loja nessas três ruas entre z 32 e 1112 (lista antiga ignorada ali).
- `ferramentas/geo.py`: `ll(x, z)` medida nova -> lat/lon e `px(lat, lon, X, Y)` pixel do satélite z19 -> medida nova (erro ~3 m). `ferramentas/notas_ruas47.md` = o que se vê em cada trecho das fotos.
- Lugares que estavam no canto errado e andaram: FAFIDAM (agora lado leste), Diocesano (frente na Dom Aureliano), Banco do Brasil, Hospital São Camilo, rodoviária (-68 m), Posto São Matheus (+29 m), Prefeitura.
- Celular: `ctl.dist = 3.6` (PC 4,6).

## Parte 48: saída, Pinheiro, Prefeitura e Edson Veículos
- `src/saidanova.js` (medida nova, nativo): atacarejo, Pinheiro com o gramado das carnaúbas, posto e pórtico da rotatória, segunda rotatória, Justiça Federal e vizinhos. `saida.js` ficou só com as constantes e a função `posto`.
- `ROTATORIA` = (-393,1926) r 13.5; segunda rotatória (oval, mão única) ≈ (-430,2165). A Av. do Contorno começa nela.
- Em `estradas.js`, `velhas` guarda o traçado antigo de uma rua refeita, para os prédios antigos continuarem andando certo. Em `em(...)`, `meio` aceita `{ q:[dx,dz] }` (empurrão exato). Pontos com `novo: true` não passam por `N()`.
- Rua Climério Osterine em z≈1231 (esquina da Edson Veículos) e Rua Valderez Gurgel em z≈1345 (esquina do posto). Prefeitura: `prefeitura()` em `ruasprincipais.js`.

## Parte 49: pulo, obstáculo, natação e motocross
- `src/acrobacia.js`: `planejar()` decide o que fazer com o que está na frente (mao / cima / escala / sobe; até 2,7 m); a altura vem de `topoEntre()`, que lê as fichas do `mundo`. Poses por IK (`poseAr`, `poseMao`, `poseEscala`, `poseNado`, `agachar`). `fundura(x,z)` = água em cima do chão.
- `jogador.js`: `manobra` (estado em curso), `nadando`, `preparo` (agachadinha antes do pulo), `pouso`. Dentro de prédio (`semAgua`) não pula parede.
- `veiculos.js`: `subirDescer()` + `voar()`: carro e moto do jogador voam em rampa e barranco; `ultimoPouso` tem a medida do salto. Cai se torto > 1 rad ou pancada > 16,5.
- `src/pista.js`: traçado, saltos, grade de alturas de 0,5 m ligada em `RELEVO.f` (terreno.js). Corrida `racha3`. Quatro motos de trilha em `MOTOS_DA_PISTA`.

## Parte 50: Cidade Alta na ordem de verdade
- `cidadealta.js`: tabelas `SUL` e `NORTE` = `[começo, fim, casa]` em METROS reais a partir da Rua Raimundo Tomás de Aquino (praça). `NA_CA(m, sul)` passa para o x do jogo; `RUAS_S`/`RUAS_N` casam cada esquina real com a do jogo.
- Conversão do satélite: metro = (longitude + 38,14321) × 110870. A CE-265 passa em lat -5,14911 na praça.
- Ruas novas em `estradas.js`: px 794, 1005, 1033 (sul) e 164 (norte); a Adolfo Casimiro (443) sobe até a avenida.
- Praça com 40 m de frente; posto de saúde e galpão amarelo mais para o lado do começo do bairro.

## Parte 51: subir muro por etapas e entrada da pista
- `acrobacia.js`: `roteiro()` monta a lista de momentos (agacha, salta, agarra, firma o pé, puxa, estica o braço, sobe a perna, pula); `momento()` passa por ela com curva sem parar; `poseMuro()` põe mãos e pés no muro por IK. `alta` (> 2,02 m, pendura), `media`, `baixa` (parado, duas mãos). Limite 2,95 m; alcance 1,5 m. Folha de árvore não conta como muro.
- Pista: a estrada de barro agora encosta na CE-265 (`Entrada da Pista`), placas, pórtico, bandeirolas e marcador MOTOCROSS no mapa grande (`noMarco`: tocar nele leva o GPS à largada).
- `placas.js`: placas com brilho próprio (leem na sombra); `umLado` = só a frente tem texto.

## Parte 52: moto, pernas no muro, bicicletas e táxi
- Moto (`veiculos.js`): `ESTILOS` dá arrancada, força e final para cada moto; `forcaMoto()` tem embreagem, marcha (mesmos pontos do som, `marchasDaMoto`), corte na troca e freio motor. A direção é uma mola (`vEst`) mais firme em alta; a inclinação sai da curva pedida (`wQuer`); limite do pneu 17,5 m/s²; na curva fechada só alivia até ~35 km/h. `merg` = garfo afundando. Piloto (`montarRB`): escorrega para dentro, abre o joelho, abaixa em alta.
- Muro (`acrobacia.js`): o pé sobe por trás da beira e passa no meio das mãos, joelho no peito; correndo, uma perna depois da outra, para a frente.
- Bicicletas: o trânsito calmo não derruba mais ciclista; eles andam na beira, desviam de carro parado e são no máximo 3 por rua perto de você; bicicleta caída some (`faxinaBikes`).
- Táxi (`taxi.js`): 3 carros brancos com letreiro (2 no celular). `trazerTaxi` manda um passar perto de vez em quando. H / botão ASSOBIAR chama, `ia.chamada` faz encostar, △/E abre os destinos, a corrida paga e leva com a tela escurecendo.

## Parte 53: destravar, sirene, tiro no veículo, mira, luta e voadora na moto
- `Veiculo.encostaEm()`: pessoa contra carro usa a forma do carro (os dois círculos deixavam um buraco no meio da ambulância). Se o jogador ficar dentro de algo, `jogador.js` leva para o lugar livre mais perto (`tPreso`, `saidaLivre`). Ambulância: escala e atravessa o teto (`roteiro`, fim > 1,5).
- Sirene: `v.sirene`; toque rápido em H/BI-BI liga e desliga, segurar é buzina. `atualizarTransito.sirene` faz o trânsito encostar.
- Tiro no veículo: `mirarNoVeiculo()` (main) acha a direção, `atirarMontado()` (rocketbox) põe o braço; Q/ARMA troca pistola, submetralhadora, revólver, nada.
- Mira a pé: câmera no ombro direito, `basePes()` planta os pés; cruz abre e fecha (`--g`). Luta: ginga em `posLuta`, combo de soco com 4 golpes (o 4º é chute e derruba).
- Voadora em moto de frente: `vo.monta` → `entrada` com `voo`. Descanso: `partes.descanso`, `cuidarDescanso()`.
- Táxi: `Marcar no mapa` (`noMapa`, `escolheu`). Celular: câmera a 2,75.

## Parte 54: barbearia e faxina
- `cabelo.js`: `criarVisual()` repinta a textura da cabeça (posição de cada texel na cabeça) e faz o volume com cascas furadas por fio (uma malha só). Tabelas `CABELOS`, `BARBAS`, `CORES`: para um corte novo, dar `s` (pintado) e `L` (comprimento). Guardado em `limoeiro-visual`.
- `barbearia.js`: seis barbearias reais (de `LOJAS_REAIS`), uma sala só em (2520, 2400), `criarCadeira()` com as fases escolhe, corta e espelho; câmera e passo próprios (`missoes.corte`).
- `corpo.js`: força, fôlego, disposição e bebida do jogador; `criarMusculo` engrossa o corpo. `ritmo.js`: painel de apertar no compasso (botão, faixa verde ou setas).
- `academia.js`: 8 academias reais, uma sala em (2570, 2400), `criarTreino()`. `boate.js`: fachada, sala em (2620, 2400), música feita na hora, bar, dança, conversa. `danca.js`: poses de dança.
- Salas aceitam `fundo` e `meia` (tamanho) além das lanchonetes.
- Faxina (`faxina`, `recolher`, `vendo` em main.js): sobra de acidente some fora da vista (18 s; bicicleta 10 s; muito longe 4 s; último veículo usado 240 s). Carro do trânsito é consertado e volta a rodar; estacionado volta para a vaga; cone volta para o lugar.

## Parte 56: conferência pelo satélite
- `dadoscomercio.js` agora é MEDIDA NOVA (x, z direto do satélite; não passa mais por `E`). Ruas novas em `estradas.js` com `novo()`, `ini` e `fim`.
- `acertos.js`: FAFIDAM (lado OESTE da Dom Aureliano), colégio velho com campo (lado leste), `GRANDES` (galpões), `TERRENOS` (vazios). `acertosAntes` reserva cedo; `acertosDepois` entra depois das lojas e encolhe o que não cabe (`NAO_COUBE_A`).
- `ferramentas/confere.js` = `TOP(lat, lon, m por pixel)` desenha o jogo visto de cima com o norte para cima, no mesmo enquadramento do satélite; `ferramentas/confere.py` = pixel do satélite -> jogo.

## Parte 57: relevo, bairros e casas de verdade na Brotolândia
- `desgaste.js`: `comRelevo(sh)`; cada material põe `alt` (metros) e `gasto` (rugosidade) ao lado da cor e o relevo sai das derivadas da tela, sumindo entre 14 e 60 m. `uRelevo` é 1 no gráfico alto e 0,8 no leve; o grão fino só existe fora do leve. (`relevo.js` é outra coisa: a chapada.)
- `terreno.js`: `MUNDO.z0` = -2360 (cabe a Boa Fé). `estradas.js`: `pedra: true` força calçamento.
- `ruasprincipais.js`: ruas novas em `FEITAS` (JC, CS, SA) e `FEITO_DE` (z onde começa o casa por casa; antes disso vale `dadoscomercio.js`). Loja com alfinete nesses trechos TEM de entrar em `LADOS`, senão some. Opções novas: `mat: 'tijolo'`, `grade`, `renda` (cobogó), `losango`, e `nim` em casa de muro.
- `acertos.js`: cemitério no tamanho real, praça das Populares, igreja de torre roxa, torre de telefone, mais `GRANDES` e `TERRENOS`; `foraDaRua` não deixa galpão entrar na pista.

## Parte 58: as três avenidas da Clóvis até perto da rotatória
- `ruasprincipais.js`: chaves DB, AB e SB (mesmas ruas de DA, AJ e SC, ao sul da Clóvis); `FEITO_ATE` diz onde acaba o casa por casa. `autos: 1` = loja de carro aberta (`patioDeCarros`); também `triangulos`, `churrasco`, `coqueiros`. Vírgula dupla em `LADOS` abre buraco na lista e o jogo não carrega.
- `lugares5.js`: `NAS_NOVAS` = carros parados nas lojas, já em medida nova.
- `saidanova.js`: A Construtora ficou menor (z 1719–1749); antes dela é a loja de carro.

## Parte 59: Dom Aureliano da Matriz para o norte
- `ruasprincipais.js`: chave DN (z de -556 a 5). `estradas.js`: a Dom Aureliano segue depois da Raimundo Felipe, Rua José Agostinho Nogueira nova e Manfredo mais comprida para o oeste. `acertos.js`: `pracaAssuncao` (na frente do banco) e `pracinhaQuadra`. `bairros.js`: contorno da cidade um pouco maior a noroeste; parede de loja não recebe mais "vende-se esta casa".

## Parte 60: Cônego Bessa e Sabino Roberto
- `ruasprincipais.js`: chaves CB (z -366 a -176), SR (z -990 a -366) e PF (lado oeste da praça). `altNome` agora vale (antes era ignorado) e placa de loja com sacada fica por baixo dela.
- `estradas.js`: curva da Sabino corrigida pelo satélite, Rua Pedro Coelho e a rua da Praça Maria José de Freitas novas. `acertos.js`: `pracaFreitas`, `igrejaGracas` (usa SAB, os mesmos pontos do eixo da rua). `saida.js`: posto novo em `POSTOS`.

## Parte 61: resto da Cônego Bessa e Cel. Malveira
- `ruasprincipais.js`: chave nova `CM` (Malveira, z -237..206) e `CB` estendida até -22. Na CB o `eixo` aceita pedaço inclinado (0.8) e a largura do lote é corrigida pela inclinação. Opções novas: `cvt` (casarão do CVT) e `beira` (lote na ponta de outra rua). Em rua apertada, pôr o lote estreito primeiro na lista.
- `estradas.js`: `pedraEm: [i, j]` = do ponto i ao j a rua é de paralelepípedo, o resto é asfalto. NÃO partir a rua em dois objetos para trocar o piso: os carros empilham na emenda.
- Ruas novas pelo satélite: as duas pistas da Remígio a oeste da avenida (uma de cada lado da Câmara), a Cap. João Enéas no lugar certo e a passagem de z -124.
- `acertos.js`: `pracaCamara`, `pontoDeTaxi`, `barracas`. `centro.js`: mercado público no tamanho do quarteirão (`MERCADO_NOVO`). Câmara e Galpão das Frutas mudaram de lugar (`ruascentro.js`, com `q`).

## Parte 62: moto e Av. dos Expedicionários
- Moto (`veiculos.js`): `deitaMoto` = inclinação que cresce com a velocidade (teto 45°, esportiva 50°; devagar ~25°) e chega depois da curva (7,5 por segundo). Meio analógico vira de verdade (expoente 0,62 devagar até 0,82 em alta). Aderência 22,5, freio mais forte, perde menos velocidade na curva. Medidor: criar um `Veiculo`, chamar `dirigir` com a posição presa e contar o tempo até 90°.
- `ruasprincipais.js`: chave `XP` (Expedicionários, z -1183..-384). Muro aceita `barra` (faixa pintada embaixo), `fio` e `nome` (entra na lista de lojas). `estradas.js`: `dupla: true` = faixa dupla amarela. Rua nova ligando a Sabino à Expedicionários (Benjamin de Oliveira).

## Parte 63: Expedicionários até o fim
- `XP` agora vai de z -384 a -2365 (`eixo` com mínimo 0.6 nela, porque a rua corre em diagonal). Traçado refeito pelo satélite. Ruas novas da Boa Fé: José Ferreira Sombra, Felipe Alves, Sizinando, fim da Augusto Fidélis; Vital Alves entra em Y.
- `saida.js`: POSTO BOM PREÇO (posto aceita giro qualquer). `acertos.js`: `carnaubais` (polígonos com carnaúba) e campos em `TERRENOS`.

## Parte 64: hospital, rodoviária e Av. do Contorno
- `estradas.js`: `CONTORNO` agora é a lista medida no satélite (medida nova, x até 2167). Bloco "ruas de verdade do leste": Tenente Sebastião, Irene Vidal, Pedro Bastião, José Basílio, Joaquim Guerreiro, Pasta-Morros... `casas: true` numa rua de terra = tem casa dos dois lados. A Estrada do Jaguaribe só vai da Contorno até a ponte (o pedaço dentro da cidade não existia de verdade). `beiraRio(z0, z1)` = estrada pela margem.
- `terreno.js`: rio Jaguaribe por pontos (`RIOP`, medida nova), `MUNDO.x1` 2860. Barragem e ponte acompanham `rioX`.
- `bairros.js`: `CIDADE` segue a borda das casas, não mais a Contorno; entre as duas é mato (`sertao.js`).
- `acertos.js`: `hospital` (quarteirão inteiro) e `HOSPITAL` (ícone, porta onde o jogador acorda, vaga da ambulância). O antigo de `ruascentro.js` saiu.
- `lugares.js`: `leste` empurra um pedaço da rodoviária para o lado da Sindulfo; terminal com 27 m de largura.
- Corridas: `racha1` passa pela Tenente Sebastião (3,1 km); Volta do Contorno tem 6,9 km.

## Parte 65: Cel. José Nunes e João Maria de Freitas casa por casa
- `ruasprincipais.js`: quadras `JN N/S` e `JM N/S`, as primeiras de leste a oeste: a medida do lote é em x (`EIXO_X`, `eixoX`, `FEITO_X`). Fotos de março de 2024 (José Nunes de 580 a 790: 2012), anotadas em `ferramentas/notas_ruas65.md`. Opções novas de lote: `cobertura`, `carros`, `pilar`, `coqueiro`, `obraTras`, `quadra`, `escola`, `paineis`; vão em arco = letra `A` na `fachada`.
- `estradas.js`: `gasto` (asfalto claro com areia na beira), `meio` (faixa amarela da João Maria), `pedrinha` (canteiro estreito, `canteiroDePedrinha` em ruascentro.js). Na frente da praça da rodoviária só existe a pista de cima; a de baixo virou calçadão. Estevam Remígio e Lopes Maranhão agora param na José Nunes; José Satino vai da Célio Santiago à Tv. Maria Honorato.
- Campo Florestal: `MATO` vai até x 647. Fórum 29 m para o leste. Teatro Municipal: `criarTeatro` em ruascentro.js, recuado no terreno da esquina com a José Osterne (x 132–159, z 562–592), medido no satélite e na foto da rua lateral.

## Parte 66 — por dentro do carro, gente mais viva, buzina e socorro
- **Travada achada**: `pessoas.js` estado `liga` usava `q.ligar` já nulo quando `policia.zerar()` rodava no meio da ligação (jogador morreu/foi preso). Um erro no quadro matava o laço para sempre. Corrigido nos dois lados.
- `src/socorro.js`: o laço tem try/catch; anota o erro (localStorage `limoeiro-erros`), larga missão → sai do carro → rua, trata `webglcontextlost/restored` (refaz `mundo`, `gfx`) e guarda a volta (`limoeiro-volta`).
- `util.curto(d)`: ângulo mais curto sem `while`. Usar sempre este.
- Frete: chegada passa por `estradas.naRua()` (a da Boa Fé caía 40 m dentro de um terreno). Corridas também. `soltarPreso` em main.js tira veículo atolado.
- Trânsito: carro cara a cara com o seu parado passa por fora (`seu`/`ia.rodeia`); buzina faz andar (`atualizar.buzina`, `ia.apito`).
- `src/painel.js`: cabine da 1ª pessoa (painel, relógios em canvas, volante, retrovisor com imagem 384x160 a cada 3 quadros; no gráfico leve é parado, terço). `painelMoto` prende no guidão.
- `som.buzinar(tipo, ligada)`: chamada a cada quadro enquanto aperta.
- `src/vida.js`: estados novos `conversa`, `desvia`, `atravessa`, `curioso`; gestos em `rocketbox.js` (`p.gesto`: conversa, reclama, acena, filma, mexe). Sempre chamar `largar(q)` ao tirar alguém desses estados.

## Parte 67: armas, mira, recarga e corrida armado
- `src/armas3d.js`: modelos das armas (oficina: `perfil`, `torno`, `cano`...). Uma malha por material e por peça que se mexe; `userData` tem ferrolho, pente, bomba, trinco, tambor, cao e `ponta`. `p0` = lugar de descanso da peça.
- `src/efeitostiro.js`: clarão, risco da bala, furos (InstancedMesh), cartuchos e pentes que caem. NPC usa `EF.npc()`.
- `src/somtiro.js`: som de tiro e das peças montado em camadas e guardado. `som.tiro(tipo, distancia)`.
- `arma.espalha()` devolve a abertura em radianos; a mira na tela usa o MESMO número (o tiro cai dentro dela). Mira com X amarelo = parede entre o cano e o alvo (`estado.tapada`).
- `jogador.yawMira/pitchMira`: calculados em main.js para o cano apontar para o ponto do meio da tela.
- `posFogo` (rocketbox.js): três poses misturadas: mira, baixa (andando / correndo com o passo lido dos pés) e recarga (`RECARGA`, `LUGAR`). `p.abaixo` agacha, `p.encosta` levanta o cano na parede.
- Escopeta: `umPorUm` (um cartucho por vez, atirar interrompe). R recarrega, X abaixa; no celular, tocar na munição e botão ABAIXAR.

## Parte 68: Santa Luzia e o fim da João Maria / José Nunes
- `ruasprincipais.js`: chaves novas MO (Manfredo), RR (Raimundo Remígio), FN (Felipe Neto) em x; CZ (Cônego Mizael) e JH (José Hamilton) em z. JN vai até x 1062 e JM até 1122.
- `estradas.js`: `verde: 1` no canteiro = grama, nim e poste em V; `verde: 2` = sem poste. Felipe Neto e José Hamilton viraram duas pistas; Raimundo Remígio entre a Cônego e a José Hamilton é de terra.
- Rua com `pts: novo(...)` e nome, com |x| < 236, vira asfalto sozinha: para calçamento tem que pôr `pedra: true`.
- De onde veio cada rua: ferramentas/notas_ruas68.md.

## Parte 69: o resto da Santa Luzia
- Chaves novas em `ruasprincipais.js`: FH (Francisco Holanda) e MS (Manoel Saraiva) em x; ER (Estevam Remígio) e AF (Augusto Fidélis) em z. `FEITO_MAIS` = segundo trecho feito da mesma rua.
- Rua nova: José Estácio da Padre Custódio até a Felipe Neto (faltava).
- `casa({...})` usa `casa:` para a cor da casa e `muro:` para o muro (não `cor:`); sem isso o jogo não abria.
- Ao marcar uma rua como feita, as lojas de `dadoscomercio.js` somem dela: conferir com /tmp/nn69.js e pôr o nome na lista. A academia que dá para entrar é a loja de nome 'SELF ACADEMIA'.

## Parte 70: João XXIII
- Chaves novas em `ruasprincipais.js`: CA (Camilo Brasiliense) e JE (Cap. João Eduardo) em x; EG (Joaquim Evaristo) e LM (Lopes Maranhão) em z; AF ganhou o trecho de z 166 a 516.
- Rua de leste a oeste que também passa no Centro precisa de `FEITO_DE: 9999`, senão as lojas do Centro somem.
- Comparar peso com versão velha: `git archive COMMIT` numa pasta e outra porta. O med.sh sempre recopia o jogo para /tmp/novo, então trocar a pasta não serve.

## Parte 71: árvore de foto, corte do que está escondido e luz
- `plantas.js` `fotoDasArvores`: tira 8 fotos de cada copa e o `mundo.js` `fotos()` usa um cartão por árvore de longe. A troca 3D → foto é em pontinhos (`uFaixa`); a distância vem de `raios().foto`. Copa nova: pôr em `FOTOS`.
- `escondido.js`: linha do horizonte das casas em volta da câmera. `mundo.olhar(camera, dt)` roda a cada 2 quadros e marca `q.fora` (parede) e `q.foraC` (árvore). Caixa grande (PECA.caixa > 2,4 m) apoiada no chão conta como parede que tapa.
- `fatias.js`: chão e ruas em fatias de 460 m. Malha grande nova na cena entra sozinha se for criada antes de `fatiar(cena)`.
- `capricho.js`: névoa com clarão do sol, cortina/vitrine/luz de noite por janela (número guardado no alfa da cor) e peça miúda que some aos poucos.
- Testes: /tmp/dif.js (tela com corte x sem corte, tem que dar 0) e /tmp/mov.js (o mesmo andando e virando).

## Parte 72 — botão de virar a tela e jogo sem internet
- `src/virar.js` (primeiro import do main.js): com a tela em pé, gira o `body` 90° e corrige `innerWidth/innerHeight`, `clientX/clientY` (mouse, pointer e Touch) e `getBoundingClientRect`. O resto do código não sabe que está virado. Desliga sozinho se a tela deitar de verdade. Guarda a escolha em `limoeiro-virar`.
- CSS: use `calc(var(--lar)*N)` / `calc(var(--alt)*N)` no lugar de `Nvw` / `Nvh`, e `--bordaE/D/C` no lugar de `env(safe-area-…)`; `.retrato` no lugar de `@media (orientation:portrait)`.
- `ferramentas/semnet.mjs`: junta tudo em um `.html` só (~17 MB) que abre sem internet. `ESBUILD=…/esbuild/lib/main.js node ferramentas/semnet.mjs saida.html`. Refazer quando ele pedir a cópia nova.

## Parte 73 — tela de início
- `index.html` (bloco `#carregando`): 4 quadros (`tela/c*.webp` fundo, `tela/p*.webp` recorte) com CSS só de transform/opacity, para não parar enquanto o jogo monta. `window.carga.vai(p)` anda a barra (nunca volta), `carga.jogo()` = módulos chegaram, `carga.fim()` = 100% e apaga os quadros.
- Até 20% = arquivos `src/`+`lib/` que já chegaram (constante `ARQ`: atualizar se entrar ou sair módulo). De 20 a 80 = tempo medido de cada passo do `iniciar`; 80 a 92 = bonecos que chegaram; 95 a 99 = pedaços do mapa abertos.
- `respiro(passo)` (util.js): dá vez à tela no meio de laço comprido (casas, quintais, veículos agora são `async`).
- As artes são fotos do próprio jogo com contorno e cor chapada (OpenCV); fontes: `ferramentas/arte.py`.

## Parte 74 — jogar junto (src/amigos.js)
- Usa a capacidade `room` da página (`window.claude.use('room')`), declarada no artefato: `{room:{}, ui:{claims:'all'}}`. Sem ela (arquivo sem internet, link público) o botão AMIGOS nem aparece.
- Só `presence` (qualquer convidado pode; `emit` pediria permissão de editor): `j` = estado (posição, giro, veículo, arma, hora), `c` = últimas 4 falas. Manda no máximo 12x por segundo e nada quando está parado.
- O amigo é um `Jogador` movido pelos dados, 170 ms atrás para ficar liso. Carro que ele pega some do meu mapa; o que ele larga vira carro de verdade aqui.
- Não é dividido: trânsito, pedestres, polícia, missões, dano. Os dois se atravessam (sem batida entre eles).
- Teste com dois navegadores: sala de mentira por BroadcastChannel (mesmo formato de `room`).
