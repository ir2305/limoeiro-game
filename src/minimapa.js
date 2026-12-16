// Minimapa no canto da tela (gira junto com a câmera, estilo GTA)
import { TAM, alturaTerreno, nivelAgua, rioX, PONTE } from './terreno.js';
import { ESTRADAS } from './estradas.js';
import { BAIRROS, bairroEm } from './bairros.js';
import { CAIXAS } from './colisao.js';
import { CATEDRAL, MERCADO, COLUNA, PRACA } from './centro.js';
import { BARRAGEM } from './terreno.js';

const RES = 1024, ESC = RES / TAM; // pixels por metro
const m2p = (v) => (v + TAM / 2) * ESC;

const CORES_BAIRRO = Object.fromEntries(BAIRROS.map((b) => [b.nome, b.cor]));

export function criarMinimapa(canvas) {
  // desenha o mapa inteiro uma vez
  const base = document.createElement('canvas');
  base.width = base.height = RES;
  const g = base.getContext('2d');
  const img = g.createImageData(RES, RES);
  const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const cache = {};
  for (let j = 0; j < RES; j += 2) for (let i = 0; i < RES; i += 2) {
    const x = i / ESC - TAM / 2, z = j / ESC - TAM / 2;
    let cor;
    if (alturaTerreno(x, z) < nivelAgua(z) + 0.2) cor = [70, 150, 200];
    else {
      const b = bairroEm(x, z);
      const c = cache[b] || (cache[b] = hex(CORES_BAIRRO[b] || '#c9b58a'));
      const k = b === 'Limoeiro do Norte' || b === 'Rio Jaguaribe' ? 0.0 : 0.35;
      cor = [c[0] * k + 214 * (1 - k), c[1] * k + 196 * (1 - k), c[2] * k + 150 * (1 - k)];
    }
    for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
      const p = ((j + b) * RES + i + a) * 4;
      img.data[p] = cor[0]; img.data[p + 1] = cor[1]; img.data[p + 2] = cor[2]; img.data[p + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  // prédios
  g.fillStyle = 'rgba(90,70,60,0.35)';
  for (const c of CAIXAS) if ((c.x1 - c.x0) * (c.z1 - c.z0) > 20) g.fillRect(m2p(c.x0), m2p(c.z0), (c.x1 - c.x0) * ESC, (c.z1 - c.z0) * ESC);
  // ruas
  g.lineCap = 'round'; g.lineJoin = 'round';
  for (const e of ESTRADAS) {
    g.strokeStyle = e.tipo === 'terra' ? '#a77d4e' : e.tipo === 'avenida' ? '#ffffff' : '#f2efe8';
    g.lineWidth = e.w * ESC * (e.tipo === 'avenida' ? 1.2 : 1);
    g.beginPath();
    e.pts.forEach(([x, z], i) => (i ? g.lineTo(m2p(x), m2p(z)) : g.moveTo(m2p(x), m2p(z))));
    g.stroke();
  }
  // ponte e barragem
  g.fillStyle = '#9a9a9a';
  g.fillRect(m2p(PONTE.x - PONTE.comp / 2), m2p(PONTE.z - PONTE.larg / 2), PONTE.comp * ESC, PONTE.larg * ESC);
  g.fillStyle = '#6f6f6f';
  g.fillRect(m2p(BARRAGEM.x - 42), m2p(BARRAGEM.z - 4.5), 84 * ESC, 9 * ESC);
  g.fillStyle = '#7fbf5a';
  g.fillRect(m2p(PRACA.x0), m2p(PRACA.z0), (PRACA.x1 - PRACA.x0) * ESC, (PRACA.z1 - PRACA.z0) * ESC);
  // ícones
  const icone = (x, z, cor, letra) => {
    g.fillStyle = cor; g.beginPath(); g.arc(m2p(x), m2p(z), 13, 0, 7); g.fill();
    g.strokeStyle = '#fff'; g.lineWidth = 3; g.stroke();
    g.fillStyle = '#fff'; g.font = 'bold 15px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(letra, m2p(x), m2p(z) + 1);
  };
  icone(CATEDRAL.x, CATEDRAL.z, '#3d6fb4', '✝');
  icone(MERCADO.x, MERCADO.z, '#c0662b', 'M');
  icone(COLUNA.x, COLUNA.z - 10, '#6a4c93', '◷');
  icone(BARRAGEM.x, BARRAGEM.z - 22, '#1f5f8b', '≈');
  // nomes dos bairros
  g.font = 'bold 26px sans-serif'; g.textAlign = 'center';
  for (const b of BAIRROS) {
    if (b.nome === 'Barragem das Pedrinhas') continue;
    g.lineWidth = 5; g.strokeStyle = 'rgba(255,255,255,0.9)'; g.fillStyle = '#2b2b2b';
    const y = b.nome === 'Centro' ? 60 : 0;
    g.strokeText(b.nome.toUpperCase(), m2p(b.x), m2p(b.z + y)); g.fillText(b.nome.toUpperCase(), m2p(b.x), m2p(b.z + y));
  }
  g.save(); g.translate(m2p(rioX(150) + 4), m2p(150)); g.rotate(Math.PI / 2 + 0.2);
  g.font = 'italic bold 20px sans-serif'; g.fillStyle = '#1d4e7a'; g.fillText('Rio Jaguaribe', 0, 0); g.restore();

  const ctx = canvas.getContext('2d');
  const R = canvas.width / 2;
  const metros = 230; // largura visível
  return function desenhar(px, pz, yaw, giroJogador) {
    const s = canvas.width / (metros * ESC);
    ctx.save();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.beginPath(); ctx.arc(R, R, R - 2, 0, 7); ctx.clip();
    ctx.fillStyle = '#c9b58a'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.translate(R, R);
    ctx.rotate(yaw);
    ctx.scale(s, s);
    ctx.drawImage(base, -m2p(px), -m2p(pz));
    ctx.restore();
    // seta do jogador
    ctx.save();
    ctx.translate(R, R);
    ctx.rotate(yaw - giroJogador + Math.PI);
    ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#111'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, -11); ctx.lineTo(8, 8); ctx.lineTo(0, 4); ctx.lineTo(-8, 8); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
    // norte
    ctx.save(); ctx.translate(R, R); ctx.rotate(yaw);
    ctx.fillStyle = '#c1121f'; ctx.font = 'bold 15px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.beginPath(); ctx.arc(0, -(R - 14), 10, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.fillText('N', 0, -(R - 14) + 1);
    ctx.restore();
    ctx.beginPath(); ctx.arc(R, R, R - 2, 0, 7); ctx.lineWidth = 4; ctx.strokeStyle = '#111'; ctx.stroke();
  };
}
