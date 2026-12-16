// Objetos soltos na rua que voam quando você bate: cones, lixeiras, cadeiras e mesas de plástico, caixas
import * as THREE from 'three';
import { mergeGeometries } from '../lib/jsm/BufferGeometryUtils.js';
import { ESTRADAS, TRECHOS } from './estradas.js';
import { chao } from './terreno.js';
import { bate, livreDeTudo } from './colisao.js';
import { bairroEm } from './bairros.js';
import { rng } from './util.js';

const M = (cor, rug = 0.6) => new THREE.MeshStandardMaterial({ color: cor, roughness: rug });
const juntar = (pecas) => {
  const geos = pecas.map(([g]) => { const n = g.index ? g.toNonIndexed() : g; n.deleteAttribute('uv'); return n; });
  const m = new THREE.Mesh(mergeGeometries(geos, true), pecas.map(([, mat]) => mat));
  m.castShadow = true; m.receiveShadow = true;
  return m;
};
const caixa = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
const cil = (r1, r2, h, y, n = 10) => new THREE.CylinderGeometry(r1, r2, h, n).translate(0, y, 0);

const MAT = {
  laranja: M('#ff6b1a', 0.5), branco: M('#f4f4f4', 0.5), verde: M('#2e7d4f', 0.55), tampa: M('#245f3c', 0.55),
  vermelho: M('#d62828', 0.45), azul: M('#1d5fbf', 0.45), plasticoBranco: M('#f2f2ee', 0.45), papelao: M('#b98b57', 0.9),
};

const MODELOS = {
  cone: () => ({ malha: juntar([[cil(0.04, 0.2, 0.7, 0.35, 12), MAT.laranja], [cil(0.12, 0.15, 0.12, 0.32, 12), MAT.branco], [caixa(0.42, 0.04, 0.42, 0, 0.02, 0), MAT.laranja]]), r: 0.25, massa: 0.5 }),
  lixeira: () => ({ malha: juntar([[cil(0.27, 0.23, 0.85, 0.425, 12), MAT.verde], [cil(0.29, 0.29, 0.08, 0.88, 12), MAT.tampa]]), r: 0.3, massa: 1.5 }),
  cadeira: (cor) => {
    const m = cor === 'branca' ? MAT.plasticoBranco : MAT.vermelho;
    return {
      malha: juntar([[caixa(0.46, 0.05, 0.44, 0, 0.45, 0), m], [caixa(0.46, 0.42, 0.05, 0, 0.68, -0.2), m],
        ...[[-0.2, -0.19], [0.2, -0.19], [-0.2, 0.19], [0.2, 0.19]].map(([x, z]) => [caixa(0.04, 0.45, 0.04, x, 0.225, z), m])]),
      r: 0.28, massa: 0.6,
    };
  },
  mesa: (cor) => {
    const m = cor === 'branca' ? MAT.plasticoBranco : MAT.vermelho;
    return {
      malha: juntar([[caixa(0.75, 0.04, 0.75, 0, 0.72, 0), m],
        ...[[-0.32, -0.32], [0.32, -0.32], [-0.32, 0.32], [0.32, 0.32]].map(([x, z]) => [caixa(0.05, 0.7, 0.05, x, 0.35, z), m])]),
      r: 0.42, massa: 1.2,
    };
  },
  caixas: () => ({ malha: juntar([[caixa(0.6, 0.45, 0.45, 0, 0.225, 0), MAT.papelao], [caixa(0.45, 0.35, 0.4, 0.05, 0.625, 0.02), MAT.papelao]]), r: 0.35, massa: 0.8 }),
};

function perto_de_cruzamento(x, z, e) {
  for (const tr of TRECHOS) {
    if (tr.e === e) continue;
    const qx = tr.bx - tr.ax, qz = tr.bz - tr.az, QL = qx * qx + qz * qz;
    const u = Math.max(0, Math.min(1, ((x - tr.ax) * qx + (z - tr.az) * qz) / QL));
    if (Math.hypot(x - (tr.ax + u * qx), z - (tr.az + u * qz)) < tr.w / 2 + 3) return true;
  }
  return false;
}

export function criarObjetos(cena) {
  const r = rng(2468);
  const lista = [];
  const add = (tipo, x, z, ry, cor) => {
    const c = chao(x, z);
    if (!c.ok) return;
    const m = MODELOS[tipo](cor);
    m.malha.position.set(x, c.h, z);
    m.malha.rotation.y = ry;
    cena.add(m.malha);
    lista.push({ tipo, ...m, pos: m.malha.position, vel: new THREE.Vector3(), giro: new THREE.Vector3(), ativo: false, caido: false });
  };

  for (const e of ESTRADAS) {
    if (e.tipo !== 'rua' && e.tipo !== 'avenida') continue;
    for (let i = 0; i < e.pts.length - 1; i++) {
      const [ax, az] = e.pts[i], [bx, bz] = e.pts[i + 1];
      const L = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / L, dz = (bz - az) / L;
      for (let t = 10 + r() * 20; t < L - 8; t += 22 + r() * 40) {
        if (lista.length > 150) break;
        const lado = r() < 0.5 ? 1 : -1;
        const off = e.w / 2 + 1.6;
        const x = ax + dx * t - dz * off * lado, z = az + dz * t + dx * off * lado;
        if (perto_de_cruzamento(x, z, e) || !livreDeTudo(x - 0.6, z - 0.6, x + 0.6, z + 0.6, 0.2)) continue;
        const ry = Math.atan2(dx, dz);
        const centro = bairroEm(x, z) === 'Centro';
        const q = r();
        if (centro && q < 0.35) {
          // mesinha de lanchonete com cadeiras
          const cor = r() < 0.5 ? 'vermelha' : 'branca';
          const nx = -dz * lado, nz = dx * lado; // em direção à rua
          const mx = x - nx * 0.2, mz = z - nz * 0.2;
          add('mesa', mx, mz, ry, cor);
          add('cadeira', mx + dx * 0.75, mz + dz * 0.75, ry - Math.PI / 2, cor);
          add('cadeira', mx - dx * 0.75, mz - dz * 0.75, ry + Math.PI / 2, cor);
        } else if (q < 0.55) add('lixeira', x, z, ry);
        else if (q < 0.7) add('caixas', x, z, r() * 6);
        else if (q < 0.85) add('cone', x - dz * -lado * 1.6, z + dx * -lado * 1.6, r() * 6);
        else add('lixeira', x, z, ry);
      }
    }
  }
  // cones na barragem e na ponte
  return {
    lista,
    // bater com veículo ou chutar andando
    empurrar(x, z, vx, vz, raio, forca = 1) {
      const vel = Math.hypot(vx, vz);
      for (const o of lista) {
        if (Math.abs(o.pos.x - x) > raio + 1 || Math.abs(o.pos.z - z) > raio + 1) continue;
        const dx = o.pos.x - x, dz = o.pos.z - z, d = Math.hypot(dx, dz);
        if (d > raio + o.r || o.vel.lengthSq() > vel * vel) continue;
        const nx = dx / (d || 1), nz = dz / (d || 1);
        const k = forca / o.massa;
        o.vel.set(vx * 0.9 * k + nx * vel * 0.5, Math.min(9, 1.5 + vel * 0.3 * k), vz * 0.9 * k + nz * vel * 0.5);
        o.giro.set((Math.random() - 0.5) * vel * 1.2, (Math.random() - 0.5) * vel, (Math.random() - 0.5) * vel * 1.2);
        o.ativo = true; o.caido = vel > 4;
        o.bateuAgora = vel;
      }
    },
    atualizar(dt, aoQuicar) {
      for (const o of lista) {
        if (!o.ativo) continue;
        o.vel.y -= 20 * dt;
        const nx = o.pos.x + o.vel.x * dt, nz = o.pos.z + o.vel.z * dt;
        if (bate(nx, nz, o.r * 0.5)) { o.vel.x *= -0.4; o.vel.z *= -0.4; } else { o.pos.x = nx; o.pos.z = nz; }
        o.pos.y += o.vel.y * dt;
        o.malha.rotation.x += o.giro.x * dt; o.malha.rotation.y += o.giro.y * dt; o.malha.rotation.z += o.giro.z * dt;
        const h = chao(o.pos.x, o.pos.z).h;
        if (o.pos.y <= h) {
          o.pos.y = h;
          if (o.vel.y < -3) aoQuicar?.(o.pos.x, o.pos.y, o.pos.z);
          o.vel.y = o.vel.y < -1.5 ? -o.vel.y * 0.35 : 0;
          o.vel.x *= 0.7; o.vel.z *= 0.7; o.giro.multiplyScalar(0.6);
          if (o.vel.lengthSq() < 0.05) {
            // assenta no chão: em pé ou deitado
            o.ativo = false; o.vel.set(0, 0, 0);
            const rot = o.malha.rotation;
            const deitado = o.caido && o.tipo !== 'caixas';
            rot.x = deitado ? Math.PI / 2 : 0; rot.z = 0;
            if (deitado) o.pos.y = h + o.r * 0.6;
          }
        }
      }
    },
  };
}
