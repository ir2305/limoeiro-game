# Jogo de Limoeiro

Jogo de mundo aberto em 3D (estilo low-poly) ambientado em **Limoeiro do Norte – CE**, feito por partes.

## Parte 1 – O mapa ✅

- **Centro**: Catedral N. Sra. da Conceição, Praça da Matriz (com coreto), Mercado Público e Coluna da Hora (o relógio mostra a hora de verdade)
- **Cidade Alta**: planalto com ladeira, casas e caixa d'água
- **Bom Nome** e **Luiz Alves**: bairros residenciais
- **Sítio Ilha**: do outro lado do rio, com plantações, casas de sítio, cercas e carnaúbas
- **Rio Jaguaribe** com ponte
- **Barragem das Pedrinhas**: passagem molhada com queda d'água e pedras no rio
- Ciclistas andando pelas ruas, placas dos bairros e minimapa que gira com a câmera

## Controles

| Tecla | Ação |
|---|---|
| W A S D | andar |
| Shift | correr |
| Espaço | pular |
| Mouse (clique na tela) | olhar em volta |
| Rodinha | zoom da câmera |
| Esc | soltar o mouse |

## Como rodar

O jogo roda direto no navegador, sem instalar nada. Como usa módulos JavaScript, precisa ser aberto por um servidor
(não funciona clicando duas vezes no `index.html`):

- **GitHub Pages**: Settings → Pages → Branch `main` / pasta `/ (root)` → Save. O link fica `https://ir2305.github.io/limoeiro-game/`
- **No PC**: `python -m http.server` dentro da pasta e abrir `http://localhost:8000`

## Organização do código

```
index.html          tela do jogo (HUD, minimapa, tela de carregamento)
lib/                Three.js (motor 3D)
src/main.js         liga tudo: cena, luz, céu, loop do jogo
src/terreno.js      altura do chão, Rio Jaguaribe, onde dá para pisar
src/estradas.js     ruas, avenidas e estradas de terra
src/rio.js          água, ponte e Barragem das Pedrinhas
src/centro.js       Catedral, Praça, Mercado, Coluna da Hora
src/bairros.js      nomes dos bairros, casas, comércio, árvores, Sítio Ilha
src/npc.js          ciclistas
src/jogador.js      personagem
src/controles.js    teclado, mouse e toque
src/minimapa.js     minimapa
src/colisao.js      paredes (para não atravessar casas)
src/construtor.js   junta as peças para o jogo ficar leve
src/placas.js       placas e letreiros
```

## Próximas partes

- Parte 2: veículos (carro, moto, bicicleta) e entrar/sair deles
- Parte 3: dinheiro, missões e polícia
