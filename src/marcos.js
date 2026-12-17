// Lugares conhecidos de Limoeiro: rodoviária, hamburguerias, campo de futebol,
// praça e areninha da Cidade Alta e o IFCE
import * as THREE from 'three';
import { PECA, local } from './construtor.js';
import { chao } from './terreno.js';
import { addCaixa, addCaixaGirada, reservar } from './colisao.js';
import { letreiro, placa } from './placas.js';
import { arvoreRedonda, flamboyant } from './centro.js';
import { casa } from './bairros.js';
import { sombraCasa } from './sombras.js';
import { rng } from './util.js';

export const RODOVIARIA = { x: -2, z: 124 };
export const CAMPO = { x: 138, z: 122 };
export const PRACA_CA = { x: -320, z: 58 };
export const ARENINHA = { x: -280, z: 58 };
export const IFCE = { x: -300, z: 205 };
export const HAMBURGUERIAS = [];

// ônibus de viagem parado na plataforma
function onibus(cons, x, z, ry, cor) {
  const L = local(cons, x, chao(x, z).h, z, ry);
  L(PECA.caixa, '#f4f4f2', 0, 0.45, 0, { sx: 2.5, sy: 3.1, sz: 12 });
  L(PECA.caixa, cor, 0, 0.6, 0, { sx: 2.52, sy: 0.7, sz: 12.02 });
  L(PECA.caixa, cor, 0, 2.6, 0, { sx: 2.52, sy: 0.15, sz: 12.02 });
  L(PECA.caixa, '#1c2733', 0, 1.6, 0.3, { sx: 2.54, sy: 0.95, sz: 10.6, mat: 'vidro' });
  L(PECA.caixa, '#1c2733', 0, 1.2, 6.02, { sx: 2.3, sy: 1.8, sz: 0.06, mat: 'vidro' });
  for (const lz of [-4, 4]) for (const lx of [-1.15, 1.15]) L(PECA.cilindro, '#1a1a1a', lx, 0.55, lz, { sx: 0.5, sy: 0.3, sz: 0.5, rz: Math.PI / 2 });
  addCaixaGirada(x, z, 2.6, 12.2, ry);
}

function rodoviaria(cons, cena, r) {
  const { x, z } = RODOVIARIA;
  const h = chao(x, z).h;
  reservar(-39, 99, 36, 146);
  // pátio
  cons.add(PECA.caixa, '#cfcac0', x, h - 0.2, z, { sx: 74, sy: 0.34, sz: 46 });
  // prédio do terminal (com lanchonete e guichês)
  const L = local(cons, x, h - 0.1, z + 10, Math.PI); // frente para a plataforma (norte)
  L(PECA.caixa, '#f1efe6', 0, 0, 0, { sx: 40, sy: 5, sz: 12 });
  L(PECA.caixa, '#2c66b8', 0, 4.6, 0, { sx: 40.4, sy: 0.6, sz: 12.4 });
  for (let lx = -16; lx <= 16; lx += 4) L(PECA.caixa, '#26384a', lx, 0.9, 6.03, { sx: 2.6, sy: 2.2, sz: 0.08, mat: 'vidro' });
  addCaixa(x - 20, z + 4, x + 20, z + 16);
  sombraCasa(x, z + 10, 40, 12, 0);
  // cobertura da plataforma, com colunas
  cons.add(PECA.caixa, '#f4f3ef', x, h + 4.4, z - 2, { sx: 44, sy: 0.5, sz: 12 });
  cons.add(PECA.caixa, '#2c66b8', x, h + 4.9, z - 7.9, { sx: 44, sy: 1.3, sz: 0.25 }); // faixa azul na frente
  for (let lx = -20; lx <= 20; lx += 8) for (const lz of [-7, 3]) {
    cons.add(PECA.caixa, '#f4f3ef', x + lx, h, z + lz, { sx: 0.5, sy: 4.4, sz: 0.5 });
    cons.add(PECA.caixa, '#2c66b8', x + lx, h, z + lz, { sx: 0.56, sy: 0.9, sz: 0.56 });
    addCaixa(x + lx - 0.3, z + lz - 0.3, x + lx + 0.3, z + lz + 0.3);
  }
  for (let lx = -18; lx <= 18; lx += 9) { // bancos de espera
    cons.add(PECA.caixa, '#3a6fa0', x + lx, h, z + 1.5, { sx: 4, sy: 0.5, sz: 0.6 });
  }
  // baias e ônibus
  for (let i = 0; i < 4; i++) cons.add(PECA.caixa, '#f2f2ee', x - 15 + i * 10, h + 0.02, z - 12, { sx: 0.25, sy: 0.05, sz: 12 });
  onibus(cons, x - 10, z - 14, 0, '#1f7a4b');
  onibus(cons, x + 10, z - 14, 0, '#1d4e89');
  letreiro(cena, ['TERMINAL RODOVIÁRIO', 'LIMOEIRO DO NORTE'], x, h + 5.4, z + 3.75, Math.PI, 14, 1.5, { fundo: '#2c66b8', cor: '#ffffff' });
  letreiro(cena, ['RODOVIÁRIA DE LIMOEIRO DO NORTE'], x, h + 5.55, z - 8.06, Math.PI, 20, 1.1, { fundo: '#2c66b8', cor: '#ffffff' });
  // academia ao ar livre (aparelhos amarelos e azuis) na praça da rodoviária
  for (let i = 0; i < 4; i++) {
    const ax = x + 14 + (i % 2) * 4, az = z - 20 + Math.floor(i / 2) * 3.5;
    cons.add(PECA.cilindroFino, '#2c66b8', ax, h, az, { sx: 0.1, sy: 1.8, sz: 0.1 });
    cons.add(PECA.cilindroFino, '#2c66b8', ax + 1.4, h, az, { sx: 0.1, sy: 1.8, sz: 0.1 });
    cons.add(PECA.caixa, '#f2c230', ax + 0.7, h + 1.7, az, { sx: 1.6, sy: 0.12, sz: 0.12 });
    cons.add(PECA.caixa, '#f2c230', ax + 0.7, h + 0.5, az + 0.4, { sx: 0.6, sy: 0.1, sz: 0.5 });
    addCaixa(ax - 0.2, az - 0.3, ax + 1.6, az + 0.6);
  }
  // canteiros com árvores (praças em volta da rodoviária)
  for (const [ax, az] of [[-32, -18], [28, -18], [-32, 18], [28, 18]]) {
    cons.add(PECA.caixa, '#5b8f3e', x + ax, h, z + az, { sx: 9, sy: 0.4, sz: 7 });
    arvoreRedonda(cons, x + ax, z + az, r, 0.9, h + 0.3);
  }
}

// hamburguerias pertinho da rodoviária
function hamburguerias(cons, cena, r) {
  const lojas = [
    { nome: 'HEY BURGUER', x: -59, z: 120, ry: Math.PI / 2, cores: ['#c1121f', '#ffd166'], parede: '#1b1b1b' },
    { nome: 'BURGUER DO VALE', x: -59, z: 134, ry: Math.PI / 2, cores: ['#ffb703', '#3a2410'] },
    { nome: 'SMASH BURGUER', x: 51, z: 112, ry: -Math.PI / 2, cores: ['#1d3557', '#ffffff'] },
    { nome: 'LANCHES & BURGUER', x: 51, z: 130, ry: -Math.PI / 2, cores: ['#2a9d8f', '#ffffff'] },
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
    const { x, z } = PRACA_CA;
    const h = chao(x, z).h;
    reservar(x - 15, z - 9, x + 15, z + 9);
    cons.add(PECA.caixa, '#dcd4c2', x, h - 0.2, z, { sx: 28, sy: 0.36, sz: 17 });
    cons.add(PECA.caixa, '#c9b79a', x, h, z, { sx: 28, sy: 0.2, sz: 2.5 });
    for (const s of [-1, 1]) {
      cons.add(PECA.caixa, '#5b8f3e', x + s * 8, h, z - 5, { sx: 9, sy: 0.4, sz: 4 });
      cons.add(PECA.caixa, '#5b8f3e', x + s * 8, h, z + 5, { sx: 9, sy: 0.4, sz: 4 });
      flamboyant(cons, x + s * 8, z - 5, r, h + 0.3);
      arvoreRedonda(cons, x + s * 8, z + 5, r, 0.85, h + 0.3);
      cons.add(PECA.caixa, '#f0ede6', x + s * 3, h, z - 2.4, { sx: 2.2, sy: 0.45, sz: 0.6 });
    }
    placa(cena, ['PRAÇA DA CIDADE ALTA'], x, z + 8.8, 0, { w: 6.5, h: 1.2, alt: 1.6, fundo: '#7a4a1e' });
  }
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

export function criarMarcos(cena, cons) {
  const r = rng(4321);
  rodoviaria(cons, cena, r);
  hamburguerias(cons, cena, r);
  campo(cons, r);
  cidadeAlta(cons, cena, r);
}
