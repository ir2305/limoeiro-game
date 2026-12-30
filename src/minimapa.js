// Minimapa no canto da tela (gira junto com a câmera, estilo GTA) e o mapa grande
import { N } from './esticar.js';
import { LOJAS_REAIS } from './comercio.js';
import { MUNDO, alturaTerreno, nivelAgua, rioX, PONTES, BARRAGEM, MATO, matoN, matoS } from './terreno.js';
import { HAMBURGUERIAS, IFCE, ARENINHA, LOJAS_MOTO } from './marcos.js';
import { RODOVIARIA, PRACA_CA, IGREJA_CA, ABATEDOURO, CAIXA_DAGUA, HEY, XADREZ, POSTO } from './lugares.js';
import { ESTRADAS, ESTRADAS_FORA } from './estradas.js';
import { BAIRROS, bairroEm } from './bairros.js';
import { CAIXAS } from './colisao.js';
import { LUGARES6 } from './evaristo.js';
import { LUGARES5 } from './lugares5.js';
import { LUGARES4 } from './lugares4.js';
import { LUGARES3 } from './lugares3.js';
import { CATEDRAL, MERCADO, COLUNA, PRACA_FORMA, PRACA_COLUNA } from './centro.js';
import { PREDIOS } from './ruascentro.js';
import { PONTOS } from './missoes.js';
import { LINHA, PONTO_CORRIDA } from './pista.js';
import { LANCHONETES } from './pizzarias.js';
import { BARBEARIAS } from './barbearia.js';
import { ACADEMIAS } from './academia.js';
import { BOATE } from './boate.js';
import { HOSPITAL } from './acertos.js';
import { ATACAREJO, PINHEIRO, POSTOS } from './saida.js';

// o desenho é um quadrado que cobre o mundo todo (que é retangular) e um pouco da borda
const MARGEM = 140;
const TAM = Math.max(MUNDO.x1 - MUNDO.x0, MUNDO.z1 - MUNDO.z0) + 2 * MARGEM;
const CX = (MUNDO.x0 + MUNDO.x1) / 2, CZ = (MUNDO.z0 + MUNDO.z1) / 2;
const RES = matchMedia('(pointer: coarse)').matches ? 2048 : 3072, ESC = RES / TAM; // pixels por metro
const m2p = (v) => (v - CX + TAM / 2) * ESC;  // x do mundo -> pixel
const m2q = (v) => (v - CZ + TAM / 2) * ESC;  // z do mundo -> pixel

const CORES_BAIRRO = Object.fromEntries(BAIRROS.map((b) => [b.nome, b.cor]));

export function criarMinimapa(canvas) {
  // desenha o mapa inteiro uma vez (o chão numa imagem menor, depois ampliada)
  const base = document.createElement('canvas');
  base.width = base.height = RES;
  const g = base.getContext('2d');
  const P = RES / 512, RP = RES / P;
  const chaoCv = document.createElement('canvas'); chaoCv.width = chaoCv.height = RP;
  const gc = chaoCv.getContext('2d');
  const img = gc.createImageData(RP, RP);
  const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const cache = {};
  for (let j = 0; j < RP; j++) for (let i = 0; i < RP; i++) {
    const x = (i + 0.5) * P / ESC + CX - TAM / 2, z = (j + 0.5) * P / ESC + CZ - TAM / 2;
    let cor;
    if (alturaTerreno(x, z) < nivelAgua(x, z) + 0.2) cor = [70, 150, 200];
    else {
      const b = bairroEm(x, z);
      const c = cache[b] || (cache[b] = hex(CORES_BAIRRO[b] || '#c9b58a'));
      const k = CORES_BAIRRO[b] && b !== 'Barragem das Pedrinhas' ? 0.35 : 0.0;
      cor = [c[0] * k + 214 * (1 - k), c[1] * k + 196 * (1 - k), c[2] * k + 150 * (1 - k)];
      if (b === 'Saindo de Limoeiro') cor = cor.map((v) => v * 0.86);
    }
    const p = (j * RP + i) * 4;
    img.data[p] = cor[0]; img.data[p + 1] = cor[1]; img.data[p + 2] = cor[2]; img.data[p + 3] = 255;
  }
  gc.putImageData(img, 0, 0);
  g.imageSmoothingEnabled = true;
  g.drawImage(chaoCv, 0, 0, RES, RES);
  // limite da área jogável (tracejado)
  g.setLineDash([18, 12]); g.strokeStyle = 'rgba(80,60,40,0.55)'; g.lineWidth = 4;
  g.strokeRect(m2p(MUNDO.x0), m2q(MUNDO.z0), (MUNDO.x1 - MUNDO.x0) * ESC, (MUNDO.z1 - MUNDO.z0) * ESC);
  g.setLineDash([]);
  // prédios
  g.fillStyle = 'rgba(90,70,60,0.35)';
  for (const c of CAIXAS) if ((c.x1 - c.x0) * (c.z1 - c.z0) > 20) g.fillRect(m2p(c.x0), m2q(c.z0), (c.x1 - c.x0) * ESC, (c.z1 - c.z0) * ESC);
  // ruas (os caminhos principais com borda, mais fortes)
  g.lineCap = 'round'; g.lineJoin = 'round';
  const linha = (e) => { g.beginPath(); e.pts.forEach(([x, z], i) => (i ? g.lineTo(m2p(x), m2q(z)) : g.moveTo(m2p(x), m2q(z)))); g.stroke(); };
  for (const e of [...ESTRADAS, ...ESTRADAS_FORA]) if (e.principal || e.tipo === 'avenida') {
    g.strokeStyle = '#8a7a5c'; g.lineWidth = e.w * ESC * 1.2 + 4; linha(e);
  }
  for (const e of [...ESTRADAS, ...ESTRADAS_FORA]) {
    g.strokeStyle = e.tipo === 'terra' ? '#a77d4e' : e.principal ? '#fff6d8' : e.tipo === 'avenida' ? '#ffffff' : '#f2efe8';
    g.lineWidth = Math.max(3, e.w * ESC * (e.tipo === 'avenida' || e.principal ? 1.2 : 1));
    linha(e);
  }
  // pista de motocross: o traçado inteiro em laranja
  g.beginPath(); LINHA.forEach(([x, z], i) => { if (i % 6 === 0) (i ? g.lineTo(m2p(x), m2q(z)) : g.moveTo(m2p(x), m2q(z))); }); g.closePath(); g.strokeStyle = '#ffffff'; g.lineWidth = 9 * ESC + 4; g.stroke(); g.strokeStyle = '#e2612a'; g.lineWidth = 9 * ESC; g.stroke();
  // pontes e barragem
  for (const p of PONTES) {
    g.save(); g.translate(m2p(p.x), m2q(p.z)); g.rotate(Math.atan2(p.dir[1], p.dir[0]));
    g.fillStyle = p.semGuarda ? '#b9a27a' : '#9a9a9a';
    g.fillRect(-p.comp / 2 * ESC, -p.larg / 2 * ESC, p.comp * ESC, p.larg * ESC);
    g.restore();
  }
  g.fillStyle = '#6f6f6f';
  g.fillRect(m2p(BARRAGEM.x - 42), m2q(BARRAGEM.z - 4.5), 84 * ESC, 9 * ESC);
  g.fillStyle = '#7fbf5a';
  g.beginPath(); PRACA_FORMA.forEach(([x, z], i) => (i ? g.lineTo(m2p(x), m2q(z)) : g.moveTo(m2p(x), m2q(z)))); g.fill();
  for (const q of [PRACA_COLUNA]) g.fillRect(m2p(q.x0), m2q(q.z0), (q.x1 - q.x0) * ESC, (q.z1 - q.z0) * ESC);
  for (const [q, w, d] of [[PRACA_CA, 26, 27], [XADREZ, 40, 15], [{ x: N(-13, 271)[0], z: N(-13, 271)[1] }, 53, 21]]) g.fillRect(m2p(q.x - w / 2), m2q(q.z - d / 2), w * ESC, d * ESC);
  g.fillStyle = '#4fae5a';
  g.fillStyle = '#2f7a3a'; g.beginPath(); [[MATO.x0, matoN(MATO.x0)], [MATO.x1, matoN(MATO.x1)], [MATO.x1, matoS(MATO.x1)], [MATO.x0, matoS(MATO.x0)]].forEach(([x, z], i) => (i ? g.lineTo(m2p(x), m2q(z)) : g.moveTo(m2p(x), m2q(z)))); g.fill(); g.fillStyle = '#4fae5a';
  g.fillRect(m2p(ARENINHA.x - 14), m2q(ARENINHA.z - 8), 28 * ESC, 16 * ESC);
  // ícones
  const icone = (x, z, cor, letra, r = 13) => {
    g.fillStyle = cor; g.beginPath(); g.arc(m2p(x), m2q(z), r, 0, 7); g.fill();
    g.strokeStyle = '#fff'; g.lineWidth = 3; g.stroke();
    g.fillStyle = '#fff'; g.font = `bold ${Math.round(r * 1.15)}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(letra, m2p(x), m2q(z) + 1);
  };
  icone(CATEDRAL.x, CATEDRAL.z, '#3d6fb4', '✝');
  icone(...N(-16.4, 98), '#c08a2e', '✝', 11); icone(MATO.px, (matoN(MATO.px) + matoS(MATO.px)) / 2, '#1f5e2c', '♣', 12); icone(...N(251, 356), '#17181a', 'DM', 10); icone(...N(-184, 829), '#2f8fc4', '♥', 11); // Santo Antônio, Campo Florestal, Demacia e praça da fonte
  for (const l of [...LUGARES3, ...LUGARES4, ...LUGARES5, ...LUGARES6]) icone(l[0], l[1], l[2], l[3], l[3].length > 1 ? 10 : 12);
  icone(MERCADO.x, MERCADO.z, '#c0662b', 'M');
  icone(COLUNA.x, COLUNA.z - 10, '#6a4c93', '◷');
  icone(BARRAGEM.x, BARRAGEM.z - 22, '#1f5f8b', '≈');
  icone(RODOVIARIA.x, RODOVIARIA.z, '#2b7a4b', 'R');
  icone(IFCE.x, IFCE.z, '#1f8a45', 'IF');
  icone(IGREJA_CA.x, IGREJA_CA.z, '#3d6fb4', '✝', 11);
  icone(CAIXA_DAGUA.x, CAIXA_DAGUA.z, '#6c757d', '▣', 11);
  icone(ABATEDOURO.x, ABATEDOURO.z, '#8a2c2c', 'A', 11);
  for (const l of LOJAS_MOTO) icone(l.x, l.z, '#d1495b', 'MO', 10);
  icone(HEY.x, HEY.z, '#1a1a1b', 'H!', 12); icone(XADREZ.x, XADREZ.z, '#5b2c20', '♞', 11); icone(POSTO.x, POSTO.z, '#c1121f', 'P', 10);
  for (const h of HAMBURGUERIAS) icone(h.x, h.z, '#c1121f', 'H', 10);
  icone(HOSPITAL.x, HOSPITAL.z, '#1f8a57', '+', 13); icone(PREDIOS.delegacia.x, PREDIOS.delegacia.z, '#1f2f4a', 'D', 10); icone(PREDIOS.camara.x, PREDIOS.camara.z, '#1d4e89', 'C', 10); icone(145.5, 577, '#7d2230', 'T', 10);
  icone(ATACAREJO.x, ATACAREJO.z, '#1f3f8f', 'A', 12); icone(PINHEIRO.x, PINHEIRO.z, '#e2612a', 'P', 12); for (const p of POSTOS) icone(p.x, p.z, '#2a7d4f', '⛽', 9);
  for (const l of LOJAS_REAIS) if (l.icone) icone(l.x, l.z, l.cor === '#f4dc1f' ? '#b8960a' : l.cor, l.icone, 9);
  for (const p of PONTOS) icone(p.x, p.z, p.cor, p.letra, 10); for (const q of Object.values(BARBEARIAS)) icone(...q.porta, '#1d3f8f', '✂', 10); for (const q of Object.values(ACADEMIAS)) icone(...q.porta, '#b8860b', 'AC', 10); icone(...BOATE.porta, '#a0208a', '♫', 13); icone(...LANCHONETES.chefia.porta, '#7a2438', '🍕', 10); icone(...LANCHONETES.forno.porta, '#c2502c', '🍕', 10);
  // setas de mão única e canteiros
  g.fillStyle = '#6f8f4a'; for (const e of ESTRADAS) if (e.canteiro) { g.strokeStyle = '#7f9f58'; g.lineWidth = 2; linha(e); }
  for (const e of ESTRADAS) if (e.mao) for (let i = 0; i < e.pts.length - 1; i++) { const [ax, az] = e.pts[i], [bx, bz] = e.pts[i + 1], L = Math.hypot(bx - ax, bz - az); for (let t = 20; t < L; t += 55) { g.save(); g.translate(m2p(ax + (bx - ax) * t / L), m2q(az + (bz - az) * t / L)); g.rotate(Math.atan2(bz - az, bx - ax)); g.fillStyle = '#7a6a4a'; g.beginPath(); g.moveTo(5, 0); g.lineTo(-3, -3.4); g.lineTo(-3, 3.4); g.fill(); g.restore(); } }
  // nomes das ruas do Centro (aparecem quando aproxima)
  g.font = 'bold 8.5px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const postos = [];
  for (const e of ESTRADAS) { if (!e.nome || (Math.abs(e.v0[0]) > 260 && e.v0[0] > -1100) || e.anel) continue; let mel = 0, k = 0; for (let i = 0; i < e.pts.length - 1; i++) { const L = Math.hypot(e.pts[i + 1][0] - e.pts[i][0], e.pts[i + 1][1] - e.pts[i][1]); if (L > mel) { mel = L; k = i; } } if (mel * ESC < 40) continue; const [ax, az] = e.pts[k], [bx, bz] = e.pts[k + 1]; let a = Math.atan2(bz - az, bx - ax); if (a > Math.PI / 2 || a < -Math.PI / 2) a += Math.PI; const f = 0.42, x = m2p(ax + (bx - ax) * f), y = m2q(az + (bz - az) * f); if (postos.some(([p, q]) => Math.hypot(p - x, q - y) < 26)) continue; postos.push([x, y]); g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = '#4a3f2c'; g.fillText(e.nome.replace('Rua ', 'R. ').replace('Travessa', 'Tv.'), 0, 0); g.restore(); }
  g.font = '11px sans-serif'; g.fillStyle = 'rgba(60,50,40,0.8)'; g.textAlign = 'left'; g.fillText('Ruas do Centro e da Cidade Alta: © colaboradores do OpenStreetMap', m2p(MUNDO.x0) + 8, m2q(MUNDO.z1) - 10); g.textAlign = 'center';
  // nomes dos bairros
  g.font = 'bold 24px sans-serif'; g.textAlign = 'center';
  for (const b of BAIRROS) {
    if (b.nome === 'Barragem das Pedrinhas') continue;
    g.lineWidth = 5; g.strokeStyle = 'rgba(255,255,255,0.9)'; g.fillStyle = '#2b2b2b';
    const y = b.nome === 'Centro' ? 330 : 0;
    g.strokeText(b.nome.toUpperCase(), m2p(b.x), m2q(b.z + y)); g.fillText(b.nome.toUpperCase(), m2p(b.x), m2q(b.z + y));
  }
  const rotulo = (txt, x, z, ang) => {
    g.save(); g.translate(m2p(x), m2q(z)); g.rotate(ang);
    g.font = 'italic bold 18px sans-serif'; g.fillStyle = '#1d4e7a'; g.textAlign = 'center'; g.fillText(txt, 0, 0); g.restore();
  };
  { const x = m2p(-980), y = m2q(2182); g.font = 'bold 22px sans-serif'; g.lineWidth = 6; g.strokeStyle = '#ffffff'; g.fillStyle = '#c2461a'; g.strokeText('PISTA DE MOTOCROSS', x, y); g.fillText('PISTA DE MOTOCROSS', x, y); }
  rotulo('Rio Jaguaribe', rioX(-250) + 40, -250, Math.atan2(1, -0.3));
  rotulo('Rio Banabuiú', ...N(-1500, 645), 0.03);
  rotulo('Rio Jaguaribe', ...N(-240, -420), Math.PI / 2 + 0.05); // depois do encontro dos rios
  rotulo('encontro dos rios', ...N(-1000, 640), 0);
  rotulo('Rio Jaguaribe', ...N(-905, 1090), Math.PI / 2 - 0.05); rotulo('Rio Jaguaribe', ...N(-720, 330), -1.0);

  const ctx = canvas.getContext('2d');
  const R = canvas.width / 2;
  const metros = 230; // largura visível

  const linhaRota = (g, rotaPts, largura) => {
    if (!rotaPts || rotaPts.length < 2) return;
    g.lineJoin = 'round'; g.lineCap = 'round';
    g.strokeStyle = 'rgba(0,0,0,0.45)'; g.lineWidth = largura + 3;
    g.beginPath(); rotaPts.forEach(([x, z], i) => (i ? g.lineTo(m2p(x), m2q(z)) : g.moveTo(m2p(x), m2q(z)))); g.stroke();
    g.strokeStyle = '#c86bff'; g.lineWidth = largura;
    g.stroke();
  };
  // áreas das gangues: círculo na cor de quem manda e um bonezinho na base
  let zonas = [];
  const pintarZonas = (g, k) => { for (const q of zonas) { g.globalAlpha = 0.2; g.fillStyle = q.cor; g.beginPath(); g.arc(m2p(q.x), m2q(q.z), q.r * ESC, 0, 7); g.fill(); g.globalAlpha = 0.75; g.strokeStyle = q.cor; g.lineWidth = 3 * k; g.stroke(); g.globalAlpha = 1;
    const x = m2p(q.base.x), y = m2q(q.base.z), r = 13 * k; g.fillStyle = q.cor; g.strokeStyle = '#fff'; g.lineWidth = 2.5 * k; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x - r * 0.1, y + r * 0.15, r * 0.52, Math.PI, 0); g.lineTo(x + r * 0.75, y + r * 0.15); g.lineTo(x + r * 0.75, y + r * 0.35); g.lineTo(x - r * 0.62, y + r * 0.35); g.fill(); } };
  const pino = (g, x, y, s) => {
    g.fillStyle = '#c86bff'; g.strokeStyle = '#fff'; g.lineWidth = 3 * s;
    g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x - 14 * s, y - 16 * s, x - 10 * s, y - 32 * s, x, y - 32 * s);
    g.bezierCurveTo(x + 10 * s, y - 32 * s, x + 14 * s, y - 16 * s, x, y); g.fill(); g.stroke();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y - 21 * s, 4.5 * s, 0, 7); g.fill();
  };

  function desenhar(px, pz, yaw, giroJogador, rotaPts, destino, pontos = null, radar = null) {
    const s = canvas.width / (metros * ESC);
    ctx.save();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.beginPath(); ctx.arc(R, R, R - 2, 0, 7); ctx.clip();
    ctx.fillStyle = '#c9b58a'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.translate(R, R);
    ctx.rotate(yaw);
    ctx.scale(s, s);
    ctx.translate(-m2p(px), -m2q(pz));
    ctx.drawImage(base, 0, 0); pintarZonas(ctx, 1);
    linhaRota(ctx, rotaPts, 7 / s * 0.9);
    if (radar) { // procurado: área onde a polícia está procurando (pisca) e o que cada policial enxerga
      const pis = 0.5 + 0.5 * Math.sin(radar.t * 7), X = m2p(radar.x), Y = m2q(radar.z);
      if (radar.some) { ctx.fillStyle = pis > 0.5 ? '#2f6bff' : '#6f97ff'; ctx.globalAlpha = 0.16 + pis * 0.2; ctx.beginPath(); ctx.arc(X, Y, radar.r * ESC, 0, 7); ctx.fill(); ctx.globalAlpha = 0.9; ctx.strokeStyle = '#2f6bff'; ctx.lineWidth = 2.5 / s; ctx.stroke(); const v = (radar.t * 0.45) % 1; ctx.globalAlpha = 0.6 * (1 - v); ctx.beginPath(); ctx.arc(X, Y, radar.r * ESC * v, 0, 7); ctx.stroke(); }
      for (const [wx, wz, a, L] of radar.cones) { const x = m2p(wx), y = m2q(wz), b = Math.atan2(Math.cos(a), Math.sin(a)); ctx.globalAlpha = radar.some ? 0.5 : 0.32; ctx.fillStyle = radar.some ? '#9fc0ff' : '#ff8a8a'; ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, L * ESC, b - 0.55, b + 0.55); ctx.closePath(); ctx.fill(); }
      ctx.globalAlpha = 1;
    }
    ctx.restore();
    // destino (fica na borda se estiver longe)
    if (destino) {
      const dx = (destino[0] - px) * ESC * s, dz = (destino[1] - pz) * ESC * s;
      const c = Math.cos(yaw), sn = Math.sin(yaw);
      let x = dx * c - dz * sn, y = dx * sn + dz * c;
      const d = Math.hypot(x, y), lim = R - 20;
      if (d > lim) { x *= lim / d; y *= lim / d; }
      pino(ctx, R + x, R + y + 10, 0.8);
    }
    // pontos extras (polícia, gente brava)
    if (pontos) for (const [wx, wz, cor] of pontos) {
      const dx = (wx - px) * ESC * s, dz = (wz - pz) * ESC * s;
      const c = Math.cos(yaw), sn = Math.sin(yaw);
      let x = dx * c - dz * sn, y = dx * sn + dz * c;
      const d = Math.hypot(x, y), lim = R - 10;
      if (d > lim) { x *= lim / d; y *= lim / d; }
      ctx.fillStyle = cor; ctx.strokeStyle = '#111'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(R + x, R + y, 5.5, 0, 7); ctx.fill(); ctx.stroke();
    }
    // estão vendo você: a borda do mapa pisca vermelho e azul, igual giroflex
    if (radar && !radar.some) { const az = Math.floor(radar.t * 5) % 2; ctx.lineWidth = 9; for (const k of [0, 1]) { ctx.strokeStyle = (k ^ az) ? '#ff2a2a' : '#2a5bff'; ctx.globalAlpha = 0.85; ctx.beginPath(); ctx.arc(R, R, R - 6, k * Math.PI - Math.PI / 2, k * Math.PI + Math.PI / 2); ctx.stroke(); } ctx.globalAlpha = 1; }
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
  }

  // ---------- mapa grande (tela cheia), com zoom e arrastar ----------
  let vista = { x: 0, y: 0, lado: 1 };
  const zm = { zoom: 1, cx: CX, cz: CZ, w: 1, h: 1 }; // cx/cz: ponto do mundo no meio da tela
  const limitar = () => {
    zm.zoom = Math.max(1, Math.min(8, zm.zoom));
    const meia = TAM / 2 * (1 - 1 / zm.zoom);
    zm.cx = Math.max(CX - meia, Math.min(CX + meia, zm.cx)); zm.cz = Math.max(CZ - meia, Math.min(CZ + meia, zm.cz));
  };
  let marco = null; const noMarco = (x, y) => (marco && x > marco[0] && x < marco[2] && y > marco[1] && y < marco[3] ? [...PONTO_CORRIDA] : null);
  function desenharGrande(cv, px, pz, giro, rotaPts, destino, amigos = []) {
    const dpr = Math.min(devicePixelRatio, 2);
    const w = cv.clientWidth, h = cv.clientHeight;
    zm.w = w; zm.h = h;
    if (cv.width !== Math.round(w * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
    const g = cv.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.fillStyle = '#c9b58a'; g.fillRect(0, 0, w, h);
    limitar();
    const lado = Math.min(w, h) * 0.96 * zm.zoom;
    vista = { x: w / 2 - ((zm.cx - CX) / TAM + 0.5) * lado, y: h / 2 - ((zm.cz - CZ) / TAM + 0.5) * lado, lado };
    g.save();
    g.translate(vista.x, vista.y);
    g.scale(lado / RES, lado / RES);
    g.imageSmoothingEnabled = zm.zoom < 3;
    g.drawImage(base, 0, 0);
    const k = 1 / Math.sqrt(zm.zoom); // ícones não crescem demais com o zoom
    pintarZonas(g, k); linhaRota(g, rotaPts, 7 * k);
    if (destino) pino(g, m2p(destino[0]), m2q(destino[1]), 1.6 * k);
    g.translate(m2p(px), m2q(pz));
    g.rotate(-giro + Math.PI);
    g.scale(k, k);
    g.fillStyle = '#fff'; g.strokeStyle = '#111'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(0, -20); g.lineTo(14, 14); g.lineTo(0, 7); g.lineTo(-14, 14); g.closePath(); g.fill(); g.stroke();
    g.restore();
    for (const [ax, az, cor, nome] of amigos) { const x = vista.x + m2p(ax) / RES * lado, y = vista.y + m2q(az) / RES * lado; g.fillStyle = cor; g.strokeStyle = '#111'; g.lineWidth = 3; g.beginPath(); g.arc(x, y, 8, 0, 7); g.stroke(); g.fill(); g.font = 'bold 14px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'bottom'; g.lineWidth = 4; g.strokeText(nome, x, y - 11); g.fillText(nome, x, y - 11); }
    { // a pista de motocross aparece em qualquer zoom; tocando nela o GPS leva até a largada
      const x = vista.x + m2p(PONTO_CORRIDA[0]) / RES * lado, y = vista.y + m2q(PONTO_CORRIDA[1]) / RES * lado, t = '🏁 MOTOCROSS'; g.font = 'bold 13px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; const L = g.measureText(t).width + 16;
      g.fillStyle = '#e2612a'; g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 7, y + 12); g.lineTo(x + 7, y + 12); g.closePath(); g.fill(); g.beginPath(); g.rect(x - L / 2, y + 11, L, 22); g.fill(); g.stroke(); g.fillStyle = '#fff'; g.fillText(t, x, y + 22.5); marco = [x - L / 2, y - 4, x + L / 2, y + 36];
    }
  }
  // posição tocada na tela -> lugar no mundo
  function telaParaMundo(cx, cy) {
    const u = (cx - vista.x) / vista.lado, v = (cy - vista.y) / vista.lado;
    if (u < 0 || u > 1 || v < 0 || v > 1) return null;
    return [u * TAM - TAM / 2 + CX, v * TAM - TAM / 2 + CZ];
  }
  // aproxima/afasta mantendo parado o ponto que está embaixo do dedo/mouse
  function zoomEm(sx, sy, fator) {
    const antes = telaParaMundo(sx, sy) || [zm.cx, zm.cz];
    zm.zoom *= fator; limitar();
    const lado = Math.min(zm.w, zm.h) * 0.96 * zm.zoom;
    zm.cx = antes[0] - (sx - zm.w / 2) / lado * TAM;
    zm.cz = antes[1] - (sy - zm.h / 2) / lado * TAM;
    limitar();
  }
  function arrastar(dx, dy) {
    const lado = Math.min(zm.w, zm.h) * 0.96 * zm.zoom;
    zm.cx -= dx / lado * TAM; zm.cz -= dy / lado * TAM; limitar();
  }
  function centrar(x, z, zoom) { zm.cx = x; zm.cz = z; if (zoom) zm.zoom = zoom; limitar(); }

  return { definirZonas(z) { zonas = z; }, desenhar, desenharGrande, noMarco, telaParaMundo, zoomEm, arrastar, centrar, zm };
}
