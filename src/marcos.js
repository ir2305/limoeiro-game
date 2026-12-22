// Lugares conhecidos de Limoeiro: rodoviária, hamburguerias, campo de futebol,
// praça e areninha da Cidade Alta e o IFCE
import * as THREE from 'three';
import { PECA, local } from './construtor.js';
import { chao, ROTATORIA, ZCA, X } from './terreno.js';
import { addCaixa, addCaixaGirada, reservar } from './colisao.js';
import { letreiro, placa } from './placas.js';
import { arvoreRedonda, flamboyant, flores, coroaDePalmeira } from './plantas.js';
import { casa } from './bairros.js';
import { sombraCasa } from './sombras.js';
import { rng } from './util.js';

// Rodoviária: mais para o sul, no caminho da rotatória (Rua Sindulfo Chaves), com espaço em volta
export const CAMPO = { x: 267, z: 301 }; // Campo Florestal, a leste da Rua Estevam Remígio
// Cidade Alta (ao longo da CE-265): praça no meio, do lado direito de quem vai para o Centro (sul),
// a Igreja do Divino Espírito Santo duas ruas atrás dela, e o abatedouro depois da curva suave, antes da ponte
export const ARENINHA = { x: X(690), z: ZCA + 178 };
export const IFCE = { x: X(574), z: ZCA + 200 };
// lojas de moto (concessionárias sem nome) na Av. Dom Aureliano Matos, entre a rotatória e a Matriz
export const LOJAS_MOTO = [
  { x: -27.5, z: 398, ry: -Math.PI / 2, cor: '#c1121f', cor2: '#ffffff' },
  { x: -61, z: 224, ry: Math.PI / 2, cor: '#1d4e89', cor2: '#e9eef5' },
  { x: -60.5, z: 501, ry: Math.PI / 2, cor: '#d62828', cor2: '#1b1b1b' },
];
export const HAMBURGUERIAS = [];

// hamburguerias pertinho da rodoviária
function hamburguerias(cons, cena, r) {
  const lojas = [
    { nome: 'TRIO BOMBA LANCHES', x: 33, z: 268, ry: -Math.PI / 2, cores: ['#2a9d8f', '#ffffff'] },
    { nome: 'BAGUETES E PASTÉIS', x: 33, z: 281, ry: -Math.PI / 2, cores: ['#ffb703', '#3a2410'] },
    { nome: 'BURGUER DA PRAÇA', x: 33, z: 312, ry: -Math.PI / 2, cores: ['#1d3557', '#ffffff'] },
  ];
  for (const l of lojas) {
    reservar(l.x - 6, l.z - 6, l.x + 6, l.z + 6);
    casa(cons, l.x, l.z, l.ry, 10, 11, r, true, cena, -1, l.nome, l.cores);
    HAMBURGUERIAS.push(l);
    // mesinhas na calçada
    const s = Math.sin(l.ry), c = Math.cos(l.ry);
    for (const k of [-3, 3]) {
      const mx = l.x + s * 7.2 + c * k, mz = l.z + c * 7.2 - s * k;
      const h = chao(mx, mz).h;
      cons.add(PECA.cilindroFino, '#dddddd', mx, h, mz, { sx: 0.06, sy: 0.75, sz: 0.06 });
      cons.add(PECA.cilindro, l.cores[0], mx, h + 0.75, mz, { sx: 0.45, sy: 0.05, sz: 0.45 });
      cons.add(PECA.cilindroFino, '#dddddd', mx, h, mz, { sx: 0.04, sy: 2.4, sz: 0.04 });
      cons.add(PECA.cone, l.cores[0], mx, h + 2.2, mz, { sx: 1.3, sy: 0.5, sz: 1.3 }); // guarda-sol
    }
  }
}

// Campo de futebol de terra batida com grama nas bordas
function campo(cons, r) {
  const { x, z } = CAMPO;
  const h = chao(x, z).h;
  reservar(x - 26, z - 21, x + 26, z + 21);
  cons.add(PECA.caixa, '#7da344', x, h - 0.25, z, { sx: 52, sy: 0.33, sz: 41 });
  cons.add(PECA.caixa, '#b59466', x, h - 0.2, z, { sx: 46, sy: 0.33, sz: 32 });
  const linha = (lx, lz, sx, sz) => cons.add(PECA.caixa, '#f2f2ee', x + lx, h + 0.1, z + lz, { sx, sy: 0.04, sz });
  linha(0, -15.8, 44, 0.25); linha(0, 15.8, 44, 0.25); linha(-21.8, 0, 0.25, 31.6); linha(21.8, 0, 0.25, 31.6); linha(0, 0, 0.25, 31.6);
  for (const s of [-1, 1]) {
    const gx = x + s * 21.8;
    cons.add(PECA.caixa, '#ffffff', gx, h, z - 3, { sx: 0.15, sy: 2.2, sz: 0.15 });
    cons.add(PECA.caixa, '#ffffff', gx, h, z + 3, { sx: 0.15, sy: 2.2, sz: 0.15 });
    cons.add(PECA.caixa, '#ffffff', gx, h + 2.2, z, { sx: 0.15, sy: 0.15, sz: 6.15 });
    addCaixa(gx - 0.2, z - 3.2, gx + 0.2, z - 2.8); addCaixa(gx - 0.2, z + 2.8, gx + 0.2, z + 3.2);
  }
  // arquibancada simples
  for (let i = 0; i < 3; i++) cons.add(PECA.caixa, '#bdb7aa', x, h, z + 17 + i * 0.8, { sx: 30, sy: 0.45 + i * 0.45, sz: 0.8 });
  addCaixa(x - 15, z + 16.5, x + 15, z + 19.5);
}

// Cidade Alta: praça, areninha e o IFCE
function cidadeAlta(cons, cena, r) {
  {
    // Areninha (campinho de grama sintética com alambrado)
    const { x, z } = ARENINHA;
    const h = chao(x, z).h;
    reservar(x - 15, z - 9, x + 15, z + 9);
    cons.add(PECA.caixa, '#2f9e4f', x, h - 0.15, z, { sx: 28, sy: 0.3, sz: 16 });
    cons.add(PECA.caixa, '#ffffff', x, h + 0.16, z, { sx: 0.2, sy: 0.02, sz: 15 });
    for (const [ax, az, sx, sz] of [[0, -8, 28, 0.08], [0, 8, 28, 0.08], [-14, 0, 0.08, 16], [14, 0, 0.08, 16]]) {
      cons.add(PECA.caixa, '#7c8a96', x + ax, h, z + az, { sx, sy: 4, sz, mat: 'metal' });
      addCaixa(x + ax - sx / 2 - 0.1, z + az - sz / 2 - 0.1, x + ax + sx / 2 + 0.1, z + az + sz / 2 + 0.1);
    }
    for (const s of [-1, 1]) { // traves e refletores
      cons.add(PECA.caixa, '#ffffff', x + s * 13, h, z, { sx: 0.12, sy: 2, sz: 4 });
      cons.add(PECA.cilindroFino, '#8a8f95', x + s * 14.5, h, z - 8.5, { sx: 0.12, sy: 9, sz: 0.12 });
      cons.add(PECA.caixa, '#f7f2d0', x + s * 14.5, h + 9, z - 8.5, { sx: 1.2, sy: 0.5, sz: 0.4, mat: 'lampada' });
    }
    placa(cena, ['ARENINHA', 'Luiz Ferreira de Araújo'], x, z - 9.6, Math.PI, { w: 6, h: 1.4, alt: 1.6, fundo: '#1d4e89' });
  }
  {
    // IFCE - Centro de Referência Cidade Alta (prédio, pista de atletismo e campo)
    const { x, z } = IFCE;
    const h = chao(x, z).h;
    reservar(x - 28, z - 34, x + 28, z + 52);
    const L = local(cons, x, h - 0.1, z - 25, 0);
    L(PECA.caixa, '#f4f1ea', 0, 0, 0, { sx: 34, sy: 6.5, sz: 12 });
    L(PECA.caixa, '#1f8a45', 0, 6.2, 0, { sx: 34.4, sy: 0.6, sz: 12.4 });
    L(PECA.caixa, '#c1121f', -15, 0, 6.05, { sx: 2.5, sy: 6.5, sz: 0.1 });
    for (let lx = -12; lx <= 12; lx += 4) { L(PECA.caixa, '#26384a', lx, 1.2, 6.05, { sx: 2.2, sy: 1.3, sz: 0.08, mat: 'vidro' }); L(PECA.caixa, '#26384a', lx, 4, 6.05, { sx: 2.2, sy: 1.3, sz: 0.08, mat: 'vidro' }); }
    addCaixa(x - 17, z - 31, x + 17, z - 19);
    sombraCasa(x, z - 25, 34, 12, 0);
    letreiro(cena, ['IFCE', 'Centro de Referência Cidade Alta'], x, h + 5.2, z - 18.85, 0, 9, 1.4, { fundo: '#ffffff', cor: '#1f8a45' });
    // pista de atletismo (oval) com campo no meio
    const pz = z + 18, hp = chao(x, pz).h;
    cons.add(PECA.caixa, '#b4513a', x, hp - 1.2, pz, { sx: 26, sy: 1.35, sz: 40 });
    cons.add(PECA.cilindro, '#b4513a', x, hp - 1.2, pz - 20, { sx: 13, sy: 1.35, sz: 13 });
    cons.add(PECA.cilindro, '#b4513a', x, hp - 1.2, pz + 20, { sx: 13, sy: 1.35, sz: 13 });
    cons.add(PECA.caixa, '#3f9a4a', x, hp - 1.1, pz, { sx: 19, sy: 1.3, sz: 38 });
    for (let i = -2; i <= 2; i++) cons.add(PECA.caixa, '#f2f2ee', x + 11.2 + i * 0.01, hp + 0.16, pz, { sx: 0.08, sy: 0.02, sz: 40 });
  }
}

// Concessionária de moto: fachada de vidro, faixa colorida (sem nome nem marca) e motos expostas na frente
function motoExposta(cons, x, h, z, ry, cor) {
  const c = Math.cos(ry), s = Math.sin(ry);
  const P = (peca, cr, lx, ly, lz, o) => cons.add(peca, cr, x + lx * c + lz * s, h + ly, z - lx * s + lz * c, { ...o, ry: ry + (o.ry || 0) });
  for (const lz of [-0.65, 0.65]) P(PECA.disco, '#1c1c1c', 0, 0.32, lz, { sx: 0.32, sy: 0.1, sz: 0.32, rz: Math.PI / 2 });
  P(PECA.caixa, cor, 0, 0.45, 0.1, { sx: 0.3, sy: 0.35, sz: 0.9 });       // tanque/carenagem
  P(PECA.caixa, '#1d1d1d', 0, 0.78, -0.25, { sx: 0.28, sy: 0.1, sz: 0.6 }); // banco
  P(PECA.caixa, '#9aa0a6', 0, 0.3, -0.1, { sx: 0.22, sy: 0.25, sz: 0.5, mat: 'metal' }); // motor
  P(PECA.caixa, '#3a3c40', 0, 0.55, 0.6, { sx: 0.05, sy: 0.55, sz: 0.05, rx: 0.35, mat: 'metal' }); // garfo
  P(PECA.caixa, '#3a3c40', 0, 1.05, 0.5, { sx: 0.7, sy: 0.04, sz: 0.04, mat: 'metal' }); // guidão
  P(PECA.caixa, '#f4f4f2', 0, 0.95, 0.62, { sx: 0.2, sy: 0.15, sz: 0.1 }); // farol
}
function lojasDeMoto(cons, cena, r) {
  const CORES_MOTO = ['#c1121f', '#1d1f24', '#1d4e89', '#f4f4f2', '#e9c46a', '#2a7d4f'];
  for (const l of LOJAS_MOTO) {
    const W = 18, D = 16, h = chao(l.x, l.z).h - 0.1;
    const c = Math.abs(Math.cos(l.ry)), s = Math.abs(Math.sin(l.ry));
    const hw = (W * c + D * s) / 2, hd = (W * s + D * c) / 2;
    reservar(l.x - hw, l.z - hd, l.x + hw, l.z + hd);
    const L = local(cons, l.x, h, l.z, l.ry);
    L(PECA.caixa, '#f1f1ef', 0, 0, -1, { sx: W, sy: 6.4, sz: D - 2 });               // salão
    L(PECA.caixa, '#d9dadc', 0, -0.05, 0, { sx: W, sy: 0.2, sz: D });                 // piso
    L(PECA.caixa, '#26384a', 0, 0.15, D / 2 - 2.02, { sx: W - 1.2, sy: 4.3, sz: 0.08, mat: 'vidro' }); // vitrine
    for (const lx of [-W / 2 + 0.3, -3, 3, W / 2 - 0.3]) L(PECA.caixa, '#c9ccd0', lx, 0, D / 2 - 2, { sx: 0.4, sy: 4.6, sz: 0.4, mat: 'metal' });
    L(PECA.caixa, l.cor, 0, 4.5, D / 2 - 1.9, { sx: W + 0.4, sy: 1.6, sz: 0.4 });     // faixa colorida (sem letreiro)
    L(PECA.caixa, l.cor2, 0, 4.9, D / 2 - 1.66, { sx: W * 0.55, sy: 0.5, sz: 0.06 });
    L(PECA.caixa, l.cor, 0, 6.4, -1, { sx: W + 0.2, sy: 0.5, sz: D - 1.8 });
    L(PECA.caixa, '#f4f4f2', 0, 3.2, D / 2 - 0.8, { sx: W, sy: 0.15, sz: 2.6 });       // marquise
    // totem colorido na calçada
    L(PECA.caixa, l.cor, W / 2 - 1, 0, D / 2 + 1.2, { sx: 0.9, sy: 5, sz: 0.3 });
    L(PECA.caixa, l.cor2, W / 2 - 1, 3.6, D / 2 + 1.36, { sx: 0.6, sy: 0.6, sz: 0.04 });
    // motos: na calçada (em fila) e dentro da loja
    for (let k = 0; k < 5; k++) {
      const [mx, mz] = L.pos(-W / 2 + 2 + k * 2.6, D / 2 - 0.6);
      motoExposta(cons, mx, h + 0.05, mz, l.ry + 0.5, CORES_MOTO[(k + Math.floor(r() * 6)) % 6]);
    }
    for (let k = 0; k < 4; k++) {
      const [mx, mz] = L.pos(-W / 2 + 3 + k * 3.8, D / 2 - 4.5);
      motoExposta(cons, mx, h + 0.15, mz, l.ry - 0.4, CORES_MOTO[(k * 2 + 1) % 6]);
    }
    addCaixaGirada(...L.pos(0, -1.5), W, D - 3, l.ry);
    sombraCasa(...L.pos(0, -1), W, D - 2, l.ry);
  }
}

// Rotatória da entrada do Centro: canteiro redondo com grama, flores e carnaúbas
function rotatoria(cons, cena, r) {
  const { x, z, r: R } = ROTATORIA, h = chao(x, z).h;
  reservar(x - R - 12, z - R - 12, x + R + 12, z + R + 12);
  cons.add(PECA.disco, '#d8d3c6', x, h - 0.1, z, { sx: R - 4, sy: 0.35, sz: R - 4 });   // meio-fio
  cons.add(PECA.disco, '#87965a', x, h - 0.05, z, { sx: R - 4.4, sy: 0.38, sz: R - 4.4 });
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; flores(cons, ['#e63946', '#f4a261', '#ffd166'][i % 3], x + Math.cos(a) * 8.5, h + 0.3, z + Math.sin(a) * 8.5); }
  for (const [a, b] of [[-3, -2], [3, 2], [0, 4]]) {
    const ph = 9 + r() * 3;
    cons.add(PECA.cilindroFino, '#7d6b55', x + a, h, z + b, { sx: 0.25, sy: ph, sz: 0.25 });
    coroaDePalmeira(cons, x + a, h + ph - 0.2, z + b, r);
    addCaixa(x + a - 0.3, z + b - 0.3, x + a + 0.3, z + b + 0.3);
  }
  addCaixa(x - 6, z - 6, x + 6, z + 6);
}

export function criarMarcos(cena, cons) {
  const r = rng(4321);
  rotatoria(cons, cena, r);
  hamburguerias(cons, cena, r);
  campo(cons, r);
  cidadeAlta(cons, cena, r);
  lojasDeMoto(cons, cena, r);
}
