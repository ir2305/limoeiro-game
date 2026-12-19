// Os bairros: nomes, casas, comércio, árvores, postes e placas
import { PECA, local } from './construtor.js';
import { chao, alturaTerreno, rioX, BARRAGEM, CIDADE_ALTA, PONTES, distBanabuiu, distJaguaribe, distVarzea, distRios } from './terreno.js';
import { ESTRADAS, distRua } from './estradas.js';
import { addCaixa, addCaixaGirada, livreDeTudo, reservar } from './colisao.js';
import { placa, letreiro } from './placas.js';
import { arvoreRedonda } from './centro.js';
import { rng } from './util.js';
import { sombraCasa, sombraRedonda } from './sombras.js';
import { registrarLampada } from './luzes.js';

export const BAIRROS = [
  { nome: 'Centro', x: 0, z: -40, cor: '#e9c46a' },
  { nome: 'Cidade Alta', x: -370, z: 95, cor: '#e07a5f' },
  { nome: 'Sítio Ilha', x: -320, z: -200, cor: '#5c9b45' },
  { nome: 'Roçado', x: 262, z: 30, cor: '#6aa6d6' },
  { nome: 'Bom Nome', x: 262, z: 215, cor: '#8ab17d' },
  { nome: 'Barragem das Pedrinhas', x: BARRAGEM.x, z: BARRAGEM.z, cor: '#3d8fb0' },
];

export function bairroEm(x, z) {
  if (Math.hypot(x - BARRAGEM.x, z - BARRAGEM.z) < 70) return 'Barragem das Pedrinhas';
  if (distJaguaribe(x, z) < 30) return 'Rio Jaguaribe';
  if (x > rioX(z)) return 'Beira do Jaguaribe';
  if (distBanabuiu(x, z) < 30) return 'Rio Banabuiú';
  if (distVarzea(x, z) < 16) return 'Riacho da Ilha';
  if (x < -185 && z < -90) return 'Sítio Ilha';
  if (x < -185) return 'Cidade Alta';
  if (x >= -112 && x <= 182 && z >= -228 && z <= 218) return 'Centro';
  if (x > 182 && z > -100 && z < 130) return 'Roçado';
  if (x > 182 && z >= 130 && z < 320) return 'Bom Nome';
  return 'Limoeiro do Norte';
}

const PAREDES = ['#f5f1e6', '#efe6d2', '#fbf8f0', '#f2d16b', '#f4a7b9', '#9fd3e6', '#b9e3a6', '#ffffff', '#f6c28b', '#c9b6e4', '#f7e7b4', '#8ecae6', '#f28482', '#e9f5db', '#ffd166'];
const PORTAS = ['#6b3e26', '#2f6f4f', '#2c4f8a', '#8a2c2c', '#4d4d4d'];
const LOJAS = ['FARMÁCIA', 'MERCADINHO', 'BICICLETARIA', 'PADARIA', 'ÓTICA', 'LANCHONETE', 'CALÇADOS', 'CONFECÇÕES', 'PAPELARIA',
  'SORVETERIA', 'BARBEARIA', 'AÇAÍ', 'ARMAZÉM', 'MAT. DE CONSTRUÇÃO', 'PIZZARIA', 'ELETRO', 'CELULARES', 'TECIDOS'];

function escurecer(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.floor(((n >> 16) & 255) * f), g = Math.floor(((n >> 8) & 255) * f), b = Math.floor((n & 255) * f);
  return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
}

// Janela com moldura branca e vidro que reflete o céu
function janela(L, lx, ly, fz, w, h, grade = false) {
  L(PECA.caixa, '#f4f1ea', lx, ly - 0.09, fz - 0.01, { sx: w + 0.22, sy: h + 0.18, sz: 0.1 });
  L(PECA.caixa, '#26384a', lx, ly, fz + 0.02, { sx: w, sy: h, sz: 0.1, mat: 'vidro' });
  L(PECA.caixa, '#d9d4c8', lx, ly - 0.14, fz + 0.06, { sx: w + 0.3, sy: 0.07, sz: 0.18 }); // peitoril
  if (grade) { // grade de ferro na janela
    for (let k = -2; k <= 2; k++) L(PECA.caixa, '#2b2b2b', lx + k * w / 5, ly, fz + 0.1, { sx: 0.03, sy: h, sz: 0.03, mat: 'metal' });
    L(PECA.caixa, '#2b2b2b', lx, ly + h / 2, fz + 0.1, { sx: w, sy: 0.03, sz: 0.03, mat: 'metal' });
  }
}

// Uma casa: frente olhando para a rua
export function casa(cons, cx, cz, ry, w, d, r, comercio, cena, lojaIdx, nomeLoja = null, coresLoja = null) {
  const cs = [[-w / 2, -d / 2], [w / 2, -d / 2], [-w / 2, d / 2], [w / 2, d / 2]];
  const c = Math.cos(ry), s = Math.sin(ry);
  let hmin = 1e9, hmax = -1e9;
  for (const [a, b] of cs) {
    const h = alturaTerreno(cx + a * c + b * s, cz - a * s + b * c);
    hmin = Math.min(hmin, h); hmax = Math.max(hmax, h);
  }
  const y0 = hmin - 0.15, desn = hmax - hmin;
  const L = local(cons, cx, y0, cz, ry);
  const parede = PAREDES[Math.floor(r() * PAREDES.length)];
  const sobrado = !comercio && r() < 0.2; // casa de dois andares com varanda
  const andares = comercio ? 1 + Math.floor(r() * 3) : sobrado ? 2 : 1;
  const h = desn + (comercio ? 3.6 * andares + 0.4 : sobrado ? 6.6 : 3.4 + r() * 0.8);
  L(PECA.caixa, parede, 0, 0, 0, { sx: w, sy: h, sz: d });
  L(PECA.caixa, escurecer(parede, 0.75), 0, 0, 0, { sx: w + 0.06, sy: desn + 0.7, sz: d + 0.06 });
  const telhaColonial = !comercio && r() < 0.82;
  if (telhaColonial) {
    // telhado de barro de duas águas (o mais comum nas fotos aéreas de Limoeiro)
    const telha = ['#c4673f', '#b5573b', '#cf7447', '#a84c33', '#d08050'][Math.floor(r() * 5)];
    const rh = 1.5 + r() * 0.7;
    if (r() < 0.6) { // cumeeira paralela à rua: água caindo para a frente
      L(PECA.duasAguas, telha, 0, h, 0, { sx: d + 1.0, sy: rh, sz: w + 0.5, ry: Math.PI / 2 });
      for (const sd of [-1, 1]) L(PECA.duasAguas, parede, sd * (w / 2 - 0.03), h, 0, { sx: d, sy: rh * d / (d + 1), sz: 0.06, ry: Math.PI / 2 });
    } else { // oitão virado para a rua
      L(PECA.duasAguas, telha, 0, h, 0, { sx: w + 0.8, sy: rh, sz: d + 0.9 });
      for (const sd of [-1, 1]) L(PECA.duasAguas, parede, 0, h, sd * (d / 2 - 0.03), { sx: w, sy: rh * w / (w + 0.8), sz: 0.06 });
    }
    L(PECA.caixa, '#ffffff', 0, h - 0.25, 0, { sx: w + 0.12, sy: 0.25, sz: d + 0.12 }); // beiral pintado
  } else {
    L(PECA.caixa, parede, 0, h, 0, { sx: w, sy: 0.7, sz: d });
    L(PECA.caixa, '#ffffff', 0, h + 0.55, d / 2 + 0.02, { sx: w, sy: 0.2, sz: 0.1 });
    if (!comercio && r() < 0.35) L(PECA.cilindro, '#2f5fa0', w * 0.2, h + 0.7, -d * 0.2, { sx: 0.7, sy: 1.2, sz: 0.7 }); // caixa d'água
  }
  const fz = d / 2 + 0.04, base = desn;
  if (comercio) {
    L(PECA.caixa, '#8c9096', 0, base + 0.05, fz, { sx: w * 0.75, sy: 2.8, sz: 0.08, mat: 'metal' }); // porta de enrolar
    L(PECA.caixa, ['#d62828', '#2a9d8f', '#e76f51', '#457b9d', '#f4a261'][Math.floor(r() * 5)], 0, base + 3, fz + 0.8, { sx: w * 0.9, sy: 0.15, sz: 1.6, rx: -0.15 });
    for (let a = 1; a < andares; a++)
      for (const lx of [-w * 0.25, w * 0.25]) janela(L, lx, base + 3.6 * a + 1, fz, 1.4, 1.5);
    if (lojaIdx >= 0 || nomeLoja) {
      const [px, pz] = L.pos(0, fz + 0.06);
      const [fundo, cor] = coresLoja || [['#1d3557', '#ffffff', '#c1121f', '#2a9d8f'][lojaIdx % 4], lojaIdx % 4 === 1 ? '#c1121f' : '#ffffff'];
      letreiro(cena, [nomeLoja || LOJAS[lojaIdx % LOJAS.length]], px, y0 + base + 3.55, pz, ry, Math.min(w * 0.85, nomeLoja ? 7 : 6), nomeLoja ? 0.95 : 0.75, { fundo, cor });
    }
  } else {
    const lp = (r() < 0.5 ? -1 : 1) * w * 0.22;
    L(PECA.caixa, PORTAS[Math.floor(r() * PORTAS.length)], lp, base + 0.05, fz, { sx: 1.1, sy: 2.2, sz: 0.08 });
    const temGrade = r() < 0.55;
    janela(L, -lp * 1.4, base + 1.1, fz, 1.4, 1.2, temGrade);
    if (w > 8) janela(L, -lp * 0.3, base + 1.1, fz, 1.2, 1.2, temGrade);
    if (sobrado) { // andar de cima: janelas, porta da varanda, sacada com grade
      janela(L, -lp * 1.4, base + 4.3, fz, 1.4, 1.2);
      L(PECA.caixa, '#26384a', lp, base + 3.5, fz + 0.03, { sx: 1.2, sy: 2.1, sz: 0.08, mat: 'vidro' });
      L(PECA.caixa, '#d8d2c4', lp, base + 3.25, fz + 0.65, { sx: 2.6, sy: 0.18, sz: 1.3 });
      L(PECA.caixa, '#2b2b2b', lp, base + 3.43, fz + 1.28, { sx: 2.6, sy: 0.05, sz: 0.05, mat: 'metal' });
      L(PECA.caixa, '#2b2b2b', lp, base + 4.35, fz + 1.28, { sx: 2.6, sy: 0.05, sz: 0.05, mat: 'metal' });
      for (let k = -4; k <= 4; k++) L(PECA.caixa, '#2b2b2b', lp + k * 0.3, base + 3.43, fz + 1.28, { sx: 0.03, sy: 0.92, sz: 0.03, mat: 'metal' });
    }
    if (r() < 0.3) { // ar-condicionado na parede
      L(PECA.caixa, '#f2f2f0', -lp * 1.4, base + 2.25, fz + 0.2, { sx: 0.8, sy: 0.45, sz: 0.35 });
      L(PECA.caixa, '#9aa0a6', -lp * 1.4, base + 2.3, fz + 0.38, { sx: 0.6, sy: 0.25, sz: 0.02, mat: 'metal' });
    }
    if (r() < 0.25) { // antena parabólica no telhado
      const ax = w * 0.3 * (r() < 0.5 ? 1 : -1);
      L(PECA.cilindroFino, '#9aa0a6', ax, h, -d * 0.2, { sx: 0.04, sy: telhaColonial ? 1.6 : 1, sz: 0.04 });
      L(PECA.cone, '#e8e8e8', ax, h + (telhaColonial ? 1.5 : 0.9), -d * 0.2, { sx: 0.45, sy: 0.18, sz: 0.45, rx: -1.1 });
    }
    if (r() < 0.35) { // muro baixo com portão
      L(PECA.caixa, '#efe9dc', 0, base, fz + 1.6, { sx: w, sy: 1.1, sz: 0.2 });
      L(PECA.caixa, '#555', lp, base, fz + 1.62, { sx: 1.4, sy: 1.3, sz: 0.22 });
    }
  }
  addCaixaGirada(cx, cz, w, d, ry);
  sombraCasa(cx, cz, w, d, ry);
}

// Coloca casas dos dois lados de cada rua
function casas(cons, cena) {
  const r = rng(77);
  let loja = 0;
  for (const e of ESTRADAS) {
    if (e.tipo === 'terra' || e.tipo === 'calcamento') continue;
    for (let i = 0; i < e.pts.length - 1; i++) {
      const [ax, az] = e.pts[i], [bx, bz] = e.pts[i + 1];
      const L = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / L, dz = (bz - az) / L;
      const nx = -dz, nz = dx;
      for (const lado of [-1, 1]) {
        let t = 2 + r() * 3;
        while (t < L - 2) {
          const px = ax + dx * t, pz = az + dz * t;
          const bairro = bairroEm(px, pz);
          const centro = bairro === 'Centro';
          // lotes compridos, como os de verdade: a casa vai até o fundo do quintal
          const w = centro ? 7 + r() * 5 : 7 + r() * 3.5;
          const d = centro ? 13.5 + r() * 3.5 : 11 + r() * 5;
          const off = e.w / 2 + 2.3 + (centro ? 0 : 1.2 + r() * 1.5) + d / 2;
          const cx = px + dx * w / 2 + nx * lado * off, cz = pz + dz * w / 2 + nz * lado * off;
          const ry = Math.atan2(-nx * lado, -nz * lado);
          const bc = bairroEm(cx, cz);
          const urbano = !['Sítio Ilha', 'Rio Jaguaribe', 'Rio Banabuiú', 'Riacho da Ilha', 'Beira do Jaguaribe', 'Barragem das Pedrinhas'].includes(bc) && alturaTerreno(cx, cz) > -0.3;
          const cc = Math.cos(ry), ss = Math.sin(ry);
          const cantos = [[-w / 2, -d / 2], [w / 2, -d / 2], [-w / 2, d / 2], [w / 2, d / 2]].map(([a, b]) => [cx + a * cc + b * ss, cz - a * ss + b * cc]);
          const xs = cantos.map((p) => p[0]), zs = cantos.map((p) => p[1]);
          let ok = urbano && chao(cx, cz).ok && r() > 0.06;
          if (ok) for (const [qx, qz] of cantos) if (!chao(qx, qz).ok || distRua(qx, qz) < 2.2) { ok = false; break; }
          if (ok) {
            const hs = cantos.map(([qx, qz]) => alturaTerreno(qx, qz));
            if (Math.max(...hs) - Math.min(...hs) > 2.2) ok = false;
          }
          if (ok && !livreDeTudo(Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs), 0.15)) ok = false;
          if (ok) {
            const comercio = (centro && r() < 0.55) || (e.tipo === 'avenida' && r() < 0.4);
            casa(cons, cx, cz, ry, w, d, r, comercio, cena, comercio && r() < 0.45 ? loja++ : -1);
          }
          t += w + (centro ? 0.1 : r() < 0.25 ? 2.5 + r() * 3 : 0.3);
        }
      }
    }
  }
}

// Miolo dos quarteirões: nas fotos aéreas de Limoeiro quase não há terreno vazio,
// é tudo telhado de barro e quintal com mangueira. Preenche o meio das quadras.
function quintais(cons, cena) {
  const r = rng(909);
  const urbanos = ['Centro', 'Cidade Alta', 'Bom Nome', 'Roçado', 'Limoeiro do Norte'];
  for (let x = -440; x <= 440; x += 9.5) for (let z = -440; z <= 440; z += 9.5) {
    const px = x + (r() - 0.5) * 2, pz = z + (r() - 0.5) * 2;
    if (!urbanos.includes(bairroEm(px, pz))) continue;
    const dr = distRua(px, pz);
    if (dr < 15 || dr > 48) continue;
    if (!chao(px, pz).ok || alturaTerreno(px, pz) < -0.3) continue;
    const t = r();
    if (t < 0.62) { // casa dos fundos
      const w = 6.5 + r() * 2, d = 7 + r() * 2, ry = Math.floor(r() * 4) * Math.PI / 2;
      const m = Math.max(w, d) / 2 + 0.3;
      if (!livreDeTudo(px - m, pz - m, px + m, pz + m, 0.1)) continue;
      let ok = true;
      for (const [a, b] of [[-m, -m], [m, -m], [-m, m], [m, m]]) if (!chao(px + a, pz + b).ok || distRua(px + a, pz + b) < 3) ok = false;
      if (ok) casa(cons, px, pz, ry, w, d, r, false, cena, -1);
    } else if (t < 0.9) { // quintal com árvore grande
      if (!livreDeTudo(px - 1, pz - 1, px + 1, pz + 1, 0.1)) continue;
      const h = chao(px, pz).h;
      cons.add(PECA.caixa, ['#8a8a4e', '#7d8a4a', '#9a8f5c'][Math.floor(r() * 3)], px, h - 0.12, pz, { sx: 8.5, sy: 0.16, sz: 8.5 });
      arvoreRedonda(cons, px, pz, r, 1.1 + r() * 0.4);
    }
  }
}

// Carnaúba: a palmeira típica do Vale do Jaguaribe
export function carnauba(cons, x, z, r, h0) {
  const h = h0 ?? chao(x, z).h;
  const alt = 7 + r() * 6;
  const incl = (r() - 0.5) * 0.15;
  cons.add(PECA.cilindroFino, '#7d6b55', x, h, z, { sx: 0.25, sy: alt, sz: 0.25, rz: incl });
  const tx = x - Math.sin(incl) * alt, ty = h + Math.cos(incl) * alt;
  const n = 9;
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2 + r();
    cons.add(PECA.folha, i % 2 ? '#6f8f4a' : '#7fa057', tx, ty - 0.2, z, { ry: a, rx: 1.0 + r() * 0.5, sx: 2.2, sy: 3.2, sz: 0.25 });
  }
  cons.add(PECA.bola, '#6a7f45', tx, ty, z, { sx: 0.7, sy: 0.7, sz: 0.7 });
  addCaixa(x - 0.3, z - 0.3, x + 0.3, z + 0.3);
  sombraRedonda(x, z, 2.2);
}

function arbusto(cons, x, z, r) {
  const h = chao(x, z).h, s = 0.7 + r() * 0.9;
  cons.add(PECA.bola, ['#7c8f45', '#94a35a', '#6d7f3d'][Math.floor(r() * 3)], x, h + s * 0.3, z, { sx: s * 1.3, sy: s * 0.8, sz: s });
}

function vegetacao(cons) {
  const r = rng(99);
  for (let i = 0; i < 5400; i++) {
    const x = (r() - 0.5) * 1010, z = (r() - 0.5) * 1010;
    const c = chao(x, z);
    if (!c.ok) continue;
    const dr = Math.min(distRios(x, z), distVarzea(x, z) + 20);
    const b = bairroEm(x, z);
    const dRua = distRua(x, z);
    if (dRua < 3) continue;
    const perto = dr < 70;
    let chance = 0.04;
    if (b === 'Sítio Ilha' || b === 'Beira do Jaguaribe') chance = 0.35;
    else if (perto) chance = 0.4;
    else if (b === 'Limoeiro do Norte') chance = 0.18;
    if (r() > chance) continue;
    if (!livreDeTudo(x - 1.2, z - 1.2, x + 1.2, z + 1.2, 0.5)) continue;
    const t = r();
    if (b === 'Sítio Ilha' || b === 'Beira do Jaguaribe' || perto) {
      if (t < 0.6) carnauba(cons, x, z, r);
      else if (t < 0.8) arvoreRedonda(cons, x, z, r, 0.9);
      else arbusto(cons, x, z, r);
    } else {
      if (t < 0.45) arvoreRedonda(cons, x, z, r, 0.8 + r() * 0.4);
      else if (t < 0.7) carnauba(cons, x, z, r);
      else arbusto(cons, x, z, r);
    }
  }
}

function postes(cons) {
  for (const e of ESTRADAS) {
    if (e.tipo !== 'avenida') continue;
    for (let i = 0; i < e.pts.length - 1; i++) {
      const [ax, az] = e.pts[i], [bx, bz] = e.pts[i + 1];
      const L = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / L, dz = (bz - az) / L;
      for (let t = 10; t < L; t += 32) {
        const x = ax + dx * t - dz * (e.w / 2 + 1.2), z = az + dz * t + dx * (e.w / 2 + 1.2);
        const c = chao(x, z);
        if (!c.ok || PONTES.some((p) => Math.hypot(x - p.x, z - p.z) < p.comp / 2 + 6)) continue;
        cons.add(PECA.cilindroFino, '#9aa0a6', x, c.h, z, { sx: 0.13, sy: 7.5, sz: 0.13 });
        cons.add(PECA.caixa, '#9aa0a6', x + dz * 1.2, c.h + 7.3, z - dx * 1.2, { sx: 0.12, sy: 0.12, sz: 2.4, ry: Math.atan2(dz, -dx) });
        cons.add(PECA.caixa, '#fff3c4', x + dz * 2.3, c.h + 7.1, z - dx * 2.3, { sx: 0.5, sy: 0.18, sz: 0.8, ry: Math.atan2(dz, -dx), mat: 'lampada' });
        registrarLampada(x + dz * 2.3, c.h + 6.8, z - dx * 2.3);
        addCaixa(x - 0.2, z - 0.2, x + 0.2, z + 0.2);
      }
    }
  }
}

// Caixa d'água da Cidade Alta
function caixaDagua(cons) {
  const x = -390, z = 165, h = chao(x, z).h;
  for (const [a, b] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) cons.add(PECA.caixa, '#d9d4c7', x + a, h, z + b, { sx: 0.6, sy: 14, sz: 0.6 });
  cons.add(PECA.cilindro, '#3f7cc0', x, h + 14, z, { sx: 4, sy: 5, sz: 4 });
  cons.add(PECA.cone, '#2f5f99', x, h + 19, z, { sx: 4.2, sy: 1.6, sz: 4.2 });
  addCaixa(x - 2.5, z - 2.5, x + 2.5, z + 2.5);
  reservar(x - 6, z - 6, x + 6, z + 6);
}

// Sítio Ilha: plantações, casas de sítio e cercas (entre a Cidade Alta e o Banabuiú, depois do riacho)
function sitio(cons, cena) {
  const r = rng(555);
  const roca = [
    [-255, -150, 50, 50, '#5f8f3a'], [-360, -145, 60, 40, '#7aa548'], [-440, -230, 50, 60, '#4f8a36'],
    [-250, -245, 50, 70, '#8db55a'], [-350, -235, 60, 50, '#6c9a40'], [-350, -330, 80, 50, '#5f8f3a'],
  ];
  for (const [cx, cz, w, d, cor] of roca) {
    if (!chao(cx, cz).ok) continue;
    const h = chao(cx, cz).h;
    cons.add(PECA.caixa, '#8b6b45', cx, h - 0.3, cz, { sx: w, sy: 0.38, sz: d });
    for (let lx = -w / 2 + 1.5; lx < w / 2; lx += 3) cons.add(PECA.caixa, cor, cx + lx, h, cz, { sx: 1.3, sy: 0.9 + r() * 0.3, sz: d - 2 });
    reservar(cx - w / 2, cz - d / 2, cx + w / 2, cz + d / 2);
  }
  // casas de sítio com alpendre
  for (const [x, z, ry] of [[-286, -130, Math.PI / 2], [-314, -165, -Math.PI / 2], [-286, -215, Math.PI / 2], [-314, -290, -Math.PI / 2], [-400, -202, 0]]) {
    const h = chao(x, z).h - 0.15;
    const L = local(cons, x, h, z, ry);
    L(PECA.caixa, '#f6f3ea', 0, 0, 0, { sx: 11, sy: 3.6, sz: 8 });
    L(PECA.caixa, '#3a7d5c', 0, 0, 0, { sx: 11.06, sy: 0.7, sz: 8.06 });
    L(PECA.telhado, '#b5573b', 0, 3.6, 1.2, { sx: 12, sy: 2, sz: 11 });
    for (const lx of [-5, -1.7, 1.7, 5]) L(PECA.cilindroFino, '#ffffff', lx, 0, 5.3, { sx: 0.15, sy: 3.6, sz: 0.15 });
    L(PECA.caixa, '#3a7d5c', 0, 0, 4.05, { sx: 1.1, sy: 2.2, sz: 0.1 });
    L(PECA.caixa, '#3a7d5c', -3, 1, 4.05, { sx: 1.4, sy: 1.2, sz: 0.1 });
    L(PECA.caixa, '#3a7d5c', 3, 1, 4.05, { sx: 1.4, sy: 1.2, sz: 0.1 });
    addCaixaGirada(x, z, 11, 8, ry);
    sombraCasa(x, z, 11, 8, ry);
    reservar(x - 9, z - 9, x + 9, z + 9);
  }
  // cerca de madeira ao longo da Estrada da Ilha
  for (let z = -112; z > -300; z -= 3) {
    for (const s of [-1, 1]) {
      const x = -300 + s * 5;
      const c = chao(x, z);
      if (!c.ok || Math.abs(z + 190) < 6 || Math.abs(z + 270) < 6 || Math.abs(z + 130) < 8 || Math.abs(z + 165) < 8 || Math.abs(z + 215) < 8 || Math.abs(z + 290) < 8) continue;
      cons.add(PECA.caixa, '#7b5b3a', x, c.h, z, { sx: 0.18, sy: 1.3, sz: 0.18 });
      cons.add(PECA.caixa, '#8d6a45', x, c.h + 1, z + 1.5, { sx: 0.08, sy: 0.1, sz: 3 });
    }
  }
}

function placasDeBairro(cena) {
  const P = (linhas, x, z, ry, cor) => placa(cena, linhas, x, z, ry, { w: 6.5, h: 1.7, fundo: cor || '#17663a' });
  P(['CENTRO'], -125, 31, Math.PI / 2);
  P(['CENTRO'], -36, -240, 0);
  P(['CIDADE ALTA', 'Bairro Antônio Holanda'], -232, 31, Math.PI / 2);
  P(['SÍTIO ILHA'], -309, -60, 0);
  P(['ROÇADO'], 182, 31, -Math.PI / 2);
  P(['BOM NOME'], 182, 152, -Math.PI / 2);
  P(['BARRAGEM DAS PEDRINHAS', '↘'], 272, 292, 0, '#1f5f8b');
  P(['LIMOEIRO DO NORTE', 'Bem-vindo!'], -36, -420, 0, '#1f5f8b');
  P(['LIMOEIRO DO NORTE', 'Bem-vindo!'], -480, 31, Math.PI / 2, '#1f5f8b');
}

export function criarBairros(cena, cons) {
  caixaDagua(cons);
  sitio(cons, cena);
  postes(cons);
  placasDeBairro(cena);
  casas(cons, cena);
  quintais(cons, cena);
  vegetacao(cons);
}
