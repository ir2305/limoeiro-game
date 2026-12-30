// O que faz as ruas do Centro parecerem as de verdade: canteiro no meio das avenidas de duas pistas, seta de mão única
// pintada no chão, faixa de pedestre e semáforo nos cruzamentos onde existem, pracinhas e prédios conhecidos.
// Ruas, nomes e mão: © colaboradores do OpenStreetMap.
import { cenaDe, E, em, novo, QUADROS, velho } from './esticar.js';
import * as THREE from 'three';
import { PECA, local } from './construtor.js';
import { ESTRADAS, distRua, pertoDeOutra } from './estradas.js';
import { chao, alturaTerreno, PLATAFORMAS, CANTEIROS } from './terreno.js';
import { addCaixa, addCaixaGirada, reservar, bate } from './colisao.js';
import { letreiro, placa } from './placas.js';
import { arvoreRedonda, nim, carnauba, palmeira, flores, moita } from './plantas.js';
import { sombraCasa, sombraRedonda } from './sombras.js';
import { registrarLampada } from './luzes.js';
import { rng } from './util.js';

const piso = (x, z) => Math.max(chao(x, z).h, alturaTerreno(x, z)) + 0.07; // topo do asfalto

// ---------- canteiro central ----------
// Av. Cel. Francisco Remígio: calçadão de cimento no meio, árvore em caixa de alvenaria, banco branco e poste de dois braços curvos
function canteiroDeCimento(cons, r, ax, az, dx, dz, ry, ini, fim, h) {
  const C = PECA.caixa;
  for (let q = ini + 4, k = 0; q < fim - 3; q += 6.5, k++) {
    const x = ax + dx * q, z = az + dz * q;
    if (k % 3 === 1) {
      cons.add(PECA.cilindroFino, '#d5d7d6', x, h, z, { sx: 0.15, sy: 8.2, sz: 0.15 }); addCaixa(x - 0.18, z - 0.18, x + 0.18, z + 0.18); registrarLampada(x, h + 8, z);
      for (const s of [-1, 1]) { cons.add(C, '#d5d7d6', x - dz * s * 0.6, h + 8.35, z + dx * s * 0.6, { sx: 0.1, sy: 0.1, sz: 1.35, ry: ry + Math.PI / 2, rx: s * 0.4 }); cons.add(C, '#d5d7d6', x - dz * s * 1.75, h + 8.6, z + dx * s * 1.75, { sx: 0.1, sy: 0.1, sz: 1.2, ry: ry + Math.PI / 2 }); cons.add(C, '#fff3c4', x - dz * s * 2.5, h + 8.5, z + dx * s * 2.5, { sx: 0.5, sy: 0.14, sz: 0.5, ry, mat: 'lampada' }); }
      const bx = x + dx * 2.6 - dz * 1.6, bz = z + dz * 2.6 + dx * 1.6; cons.add(C, '#f1efe8', bx, h + 0.18, bz, { sx: 0.35, sy: 0.4, sz: 2.4, ry }); cons.add(C, '#e2ded2', bx, h + 0.56, bz, { sx: 0.55, sy: 0.08, sz: 2.6, ry }); addCaixa(bx - (Math.abs(dx) > 0.5 ? 1.3 : 0.3), bz - (Math.abs(dx) > 0.5 ? 0.3 : 1.3), bx + (Math.abs(dx) > 0.5 ? 1.3 : 0.3), bz + (Math.abs(dx) > 0.5 ? 0.3 : 1.3));
    } else {
      cons.add(C, '#e9e6dc', x, h + 0.1, z, { sx: 2, sy: 0.5, sz: 2, ry }); cons.add(C, '#6f6148', x, h + 0.12, z, { sx: 1.6, sy: 0.5, sz: 1.6, ry });
      if (k % 9 === 5) palmeira(cons, x, z, r, h + 0.4); else if (r() < 0.45) arvoreRedonda(cons, x, z, r, 0.78, h + 0.4); else nim(cons, x, z, r, h + 0.4);
    }
  }
}
// Cel. José Nunes: canteiro estreito de pedrinha com faixa avermelhada, capim na junta, árvore redonda em fila e poste de dois braços em V
function canteiroDePedrinha(cons, r, ax, az, dx, dz, ry, ini, fim, h, W, verde = 0) {
  const C = PECA.caixa; for (let q = ini + 3, k = 0; q < fim - 2; q += 7.4 + r(), k++) {
    const x = ax + dx * q, z = az + dz * q; if (!verde) cons.add(C, k % 2 ? '#8e6656' : '#8f9a58', x + dx * 3.5, h - 0.15, z + dz * 3.5, { sx: W - 0.55, sy: 0.336, sz: k % 2 ? 0.55 : 1.5, ry });
    if (verde && k % 3 === 1) moita(cons, x + dx * 3.4, z + dz * 3.4, r); if (verde !== 2 && k % 4 === 2) { cons.add(PECA.cilindroFino, '#a9b0b4', x, h, z, { sx: 0.15, sy: 8, sz: 0.15 }); addCaixa(x - 0.18, z - 0.18, x + 0.18, z + 0.18); registrarLampada(x, h + 8, z); for (const s of [-1, 1]) { cons.add(C, '#a9b0b4', x - dz * s * 0.65, h + 8.3, z + dx * s * 0.65, { sx: 0.1, sy: 0.1, sz: 1.5, ry: ry + Math.PI / 2, rx: s * 0.45 }); cons.add(C, '#fff3c4', x - dz * s * 1.7, h + 8.6, z + dx * s * 1.7, { sx: 0.35, sy: 0.12, sz: 0.9, ry: ry + Math.PI / 2, mat: 'lampada' }); } }
    else { nim(cons, x, z, r, h + 0.1); addCaixa(x - 0.14, z - 0.14, x + 0.14, z + 0.14); }
  }
}
function canteiros(cons, r) {
  for (const e of ESTRADAS) {
    if (!e.canteiro) continue;
    const W = e.canteiro;
    for (let i = 0; i < e.pts.length - 1; i++) {
      const [ax, az] = e.pts[i], [bx, bz] = e.pts[i + 1], L = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / L, dz = (bz - az) / L, ry = Math.atan2(dx, dz);
      // abre o canteiro nos cruzamentos: junta os pedaços de 2 m que não estão perto de outra rua
      let ini = null;
      for (let t = 0; t <= L + 2; t += 2) {
        const livre = t <= L && !pertoDeOutra(ax + dx * t, az + dz * t, e, 5.5) && t > 1 && t < L - 1;
        if (livre) { if (ini === null) ini = t; continue; }
        if (ini === null) continue;
        const fim = t - 2, C = fim - ini; if (C < W + 1.5) { ini = null; continue; } // curto demais: a peça ficava com comprimento zero e a tela piscava preta
       
        const mx = ax + dx * (ini + C / 2), mz = az + dz * (ini + C / 2), h = piso(mx, mz);
        const P = (g, cor, oy, w, comp, alt) => { cons.add(PECA.caixa, cor, mx, h + oy, mz, { sx: w, sy: alt, sz: comp, ry }); for (const s of [-1, 1]) cons.add(PECA.disco, cor, mx + dx * s * comp / 2, h + oy, mz + dz * s * comp / 2, { sx: w / 2, sy: alt, sz: w / 2 }); void g; };
        P(0, '#e6e0d2', -0.15, W, C - W, 0.3); P(0, e.pedrinha && !e.verde ? '#b4ae9f' : e.cimento ? '#c6bda9' : '#8c9b58', -0.15, W - 0.5, C - W, 0.33);
        CANTEIROS.push({ x: mx, z: mz, dx, dz, comp: C / 2 - 0.3, larg: W / 2, y: h + 0.18 });
        if (e.pedrinha) { canteiroDePedrinha(cons, r, ax, az, dx, dz, ry, ini, fim, h, W, e.verde); ini = null; continue; }
        if (e.cimento) { canteiroDeCimento(cons, r, ax, az, dx, dz, ry, ini, fim, h); ini = null; continue; }
        for (let q = ini + 3, k = 0; q < fim - 2; q += 4.5 + r() * 1.5, k++) {
          const x = ax + dx * q, z = az + dz * q, t2 = k % 4;
          if (t2 === 1) { // poste com duas luminárias
            cons.add(PECA.cilindroFino, '#9aa0a6', x, h, z, { sx: 0.14, sy: 8, sz: 0.14 });
            for (const s of [-1, 1]) { cons.add(PECA.caixa, '#9aa0a6', x - dz * s * 1.1, h + 7.9, z + dx * s * 1.1, { sx: 0.1, sy: 0.1, sz: 2.2, ry: ry + Math.PI / 2 }); cons.add(PECA.caixa, '#fff3c4', x - dz * s * 2.2, h + 7.75, z + dx * s * 2.2, { sx: 0.4, sy: 0.16, sz: 0.8, ry: ry + Math.PI / 2, mat: 'lampada' }); }
            registrarLampada(x, h + 7.5, z); addCaixa(x - 0.18, z - 0.18, x + 0.18, z + 0.18);
          } else if (t2 === 3) { if (r() < 0.5) palmeira(cons, x, z, r, h); else arvoreRedonda(cons, x, z, r, 0.62, h); }
          else { moita(cons, x, z, r); flores(cons, ['#d24a6a', '#f2c230', '#e86e2c'][k % 3], x + dx * 1.6, h + 0.18, z + dz * 1.6, 0.6); }
        }
        ini = null;
      }
    }
  }
}

// ---------- pintura do chão: setas de mão única, faixas e linha de parar ----------
function fitas(cena) {
  const pos = [];
  // quadradinho deitado no asfalto: centro, meio comprimento ao longo de (dx, dz) e meia largura
  const quad = (x, z, dx, dz, c, w) => { const y = piso(x, z) + 0.022, p = (a, b) => [x + dx * a - dz * b, y, z + dz * a + dx * b]; pos.push(...p(-c, -w), ...p(-c, w), ...p(c, w), ...p(-c, -w), ...p(c, w), ...p(c, -w)); };
  const tri = (x, z, dx, dz, c, w) => { const y = piso(x, z) + 0.022, p = (a, b) => [x + dx * a - dz * b, y, z + dz * a + dx * b]; pos.push(...p(0, -w), ...p(0, w), ...p(c, 0)); };
  const seta = (x, z, dx, dz) => { quad(x, z, dx, dz, 1.1, 0.12); tri(x + dx * 1.1, z + dz * 1.1, dx, dz, 1.3, 0.42); };
  for (const e of ESTRADAS) {
    if (!e.mao && !e.canteiro) continue;
    for (let i = 0; i < e.pts.length - 1; i++) {
      const [ax, az] = e.pts[i], [bx, bz] = e.pts[i + 1], L = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / L, dz = (bz - az) / L;
      for (let t = 9; t < L - 5; t += e.mao ? 34 : 46) {
        const x = ax + dx * t, z = az + dz * t; if (pertoDeOutra(x, z, e, 3)) continue;
        if (e.mao) for (const o of e.w > 9.5 ? [-e.w / 4, e.w / 4] : [0]) seta(x - dz * o, z + dx * o, dx, dz);
        else for (const s of [-1, 1]) seta(x - dz * s * (e.w / 4 + 0.7), z + dx * s * (e.w / 4 + 0.7), dx * s, dz * s);
      }
    }
  }
  return { quad, fim() {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.computeBoundingSphere();
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#e9e8e2', roughness: 0.8, envMapIntensity: 0.4, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }));
    m.receiveShadow = true; m.matrixAutoUpdate = false; cena.add(m);
  } };
}

// cruzamentos: braços da rua que saem do ponto (x, z) -> [direção para fora, largura, chega carro por ele?]
function bracos(x, z) {
  const l = [];
  for (const e of ESTRADAS) {
    if (e.anel || e.tipo === 'terra' || e.tipo === 'calcamento') continue;
    for (let i = 0; i < e.pts.length - 1; i++) {
      const [ax, az] = e.pts[i], [bx, bz] = e.pts[i + 1], qx = bx - ax, qz = bz - az, L = Math.hypot(qx, qz), u = ((x - ax) * qx + (z - az) * qz) / (L * L), uc = Math.max(0, Math.min(1, u));
      if (Math.hypot(x - ax - qx * uc, z - az - qz * uc) > 5) continue;
      if ((1 - uc) * L > 14) l.push({ e, dx: qx / L, dz: qz / L, w: e.w, entra: !e.mao });
      if (uc * L > 14) l.push({ e, dx: -qx / L, dz: -qz / L, w: e.w, entra: true });
    }
  }
  return l.filter((b, i) => l.findIndex((c) => c.dx * b.dx + c.dz * b.dz > 0.95) === i);
}
// até onde vai o miolo do cruzamento, seguindo um braço
const saida = (x, z, b) => { let t = 4; while (t < 22 && pertoDeOutra(x + b.dx * t, z + b.dz * t, b.e, 0.8)) t += 0.5; return t; };

const FAIXAS = [[-112, 151.5], [-112, 338], [-45, 338], [-44.5, 198], [20, 251.5], [97, 251.5], [40, 98], [128.5, 92], [-116, -102], [-70.2, -113], [20, 338], [235, 92]].map(([x, z]) => E(x, z)).concat([[-170, 15], [-50, 31], [46.3, 31]]);
const SEMAFOROS = [[-122, -170], [-112, 92], [-44.5, 151], [-45, 251.5], [-98.7, -280], [-114, 481], [440, 92]].map(([x, z]) => E(x, z));

// ---------- semáforo ----------
function semaforos(cena, cons, fita) {
  const cab = [], lista = [];
  for (const [x, z] of SEMAFOROS) {
    const B = bracos(x, z); if (B.length < 3) continue;
    const s = { x, z, braco: [], t: (x * 0.37 + z * 0.11) % 24 }; if (s.t < 0) s.t += 24;
    const eixo = B[0];
    for (const b of B) {
      const t = saida(x, z, b), grupo = Math.abs(b.dx * eixo.dx + b.dz * eixo.dz) > 0.7 ? 0 : 1;
      if (!b.entra) continue;
      // poste do lado direito de quem chega, com o braço por cima da pista
      const lx = b.dz, lz = -b.dx; // direita de quem anda para o cruzamento (direção -b)
      let px = x + b.dx * (t + 1) + lx * (b.w / 2 + 0.9), pz = z + b.dz * (t + 1) + lz * (b.w / 2 + 0.9);
      for (let k = 0; k < 10 && distRua(px, pz) < 0.4; k++) { px += b.dx * 0.5; pz += b.dz * 0.5; } // esquina torta: o poste recua até a calçada
      const h = chao(px, pz).h, al = Math.min(4.4, b.w / 2);
      if (bate(px, pz, 0.3)) continue;
      cons.add(PECA.cilindroFino, '#3b3f44', px, h, pz, { sx: 0.13, sy: 5.6, sz: 0.13, mat: 'metal' });
      cons.add(PECA.caixa, '#3b3f44', px - lx * al / 2, h + 5.45, pz - lz * al / 2, { sx: 0.12, sy: 0.12, sz: al, ry: Math.atan2(lx, lz), mat: 'metal' });
      addCaixa(px - 0.15, pz - 0.15, px + 0.15, pz + 0.15);
      const ry = Math.atan2(b.dx, b.dz); // a cara do semáforo olha para quem vem
      for (const [cx, cz, cy] of [[px - lx * al, pz - lz * al, h + 4.75], [px, pz, h + 2.6]]) {
        const L = local(cons, cx, cy, cz, ry);
        L(PECA.caixa, '#191b1e', 0, 0, 0, { sx: 0.42, sy: 1.2, sz: 0.3 });
        for (const k of [0, 1, 2]) { L(PECA.caixa, '#0c0d0e', 0, 0.36 + k * 0.38, 0.24, { sx: 0.34, sy: 0.05, sz: 0.24, det: true }); cab.push({ s, grupo, k, x: cx + Math.sin(ry) * 0.165, y: cy + 0.21 + k * 0.38, z: cz + Math.cos(ry) * 0.165, ry }); }
      }
      fita.quad(x + b.dx * (t + 2.4) + lx * (b.e.mao ? 0 : b.w / 4), z + b.dz * (t + 2.4) + lz * (b.e.mao ? 0 : b.w / 4), b.dx, b.dz, 0.2, (b.e.mao ? b.w / 2 : b.w / 4) - 0.5); // linha de parar
      s.braco.push({ dx: b.dx, dz: b.dz, t, w: b.w, grupo });
    }
    lista.push(s);
  }
  const im = new THREE.InstancedMesh(new THREE.CircleGeometry(0.13, 14), new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }), Math.max(1, cab.length)), M = new THREE.Matrix4();
  im.count = cab.length; im.frustumCulled = false;
  cab.forEach((c, i) => { im.setMatrixAt(i, M.makeRotationY(c.ry).setPosition(c.x, c.y, c.z)); im.setColorAt(i, new THREE.Color('#111')); }); cena.add(im);
  const ACESA = ['#19ff6a', '#ffc21a', '#ff2a1c'], APAG = ['#06280f', '#2c2205', '#2c0705'], cor = new THREE.Color();
  // ciclo de 24 s: grupo 0 verde 9 s, amarelo 2 s, tudo vermelho 1 s; depois o grupo 1
  const luz = (s, g) => { const t = (s.t + (g ? 12 : 0)) % 24; return t < 9 ? 0 : t < 11 ? 1 : 2; };
  let ant = '';
  return {
    lista,
    atualizar(dt) {
      let k = ''; for (const s of lista) { s.t = (s.t + dt) % 24; s.luz = [luz(s, 0), luz(s, 1)]; k += s.luz.join(''); }
      if (k === ant) return; ant = k;
      cab.forEach((c, i) => im.setColorAt(i, cor.set((c.s.luz[c.grupo] === c.k ? ACESA : APAG)[c.k]))); im.instanceColor.needsUpdate = true;
    },
    // carro em (x, z) andando em (dx, dz): quantos metros faltam para a linha com sinal fechado (99 = pode ir)
    parar(x, z, dx, dz) {
      for (const s of lista) {
        const ox = x - s.x, oz = z - s.z; if (Math.abs(ox) > 45 || Math.abs(oz) > 45 || !s.luz) continue;
        for (const b of s.braco) {
          if (-(dx * b.dx + dz * b.dz) < 0.8 || s.luz[b.grupo] === 0) continue;
          const ao = ox * b.dx + oz * b.dz, at = Math.abs(-ox * b.dz + oz * b.dx); if (at > b.w / 2 + 1) continue;
          const falta = ao - (b.t + 4.6); if (falta > -1.5 && falta < 22 && !(s.luz[b.grupo] === 1 && falta < 5)) return Math.max(0, falta);
        }
      }
      return 99;
    },
  };
}
function faixasDePedestre(fita) {
  for (const [x, z] of [...FAIXAS, ...SEMAFOROS]) for (const b of bracos(x, z)) {
    const t = saida(x, z, b) + 0.6, cx = x + b.dx * (t + 0.2), cz = z + b.dz * (t + 0.2);
    for (let o = -b.w / 2 + 0.7; o < b.w / 2 - 0.3; o += 0.95) { if (b.e.canteiro && Math.abs(o) < b.e.canteiro / 2 - 0.6 && 0) continue; fita.quad(cx - b.dz * o, cz + b.dx * o, b.dx, b.dz, 1.25, 0.24); }
  }
}

// ---------- pracinhas: piso claro, canteiros, bancos e árvores ----------
function pracinha(cons, cena, nome, P, r, arv = 4) {
  const xs = P.map((p) => p[0]), zs = P.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs), cx = xs.reduce((a, b) => a + b) / P.length, cz = zs.reduce((a, b) => a + b) / P.length, h = chao(cx, cz).h;
  const forma = (k, cor, alt) => { const s = new THREE.Shape(P.map(([x, z]) => new THREE.Vector2(cx + (x - cx) * k, -(cz + (z - cz) * k)))); cons.addPronta(new THREE.ExtrudeGeometry(s, { depth: 0.3 + alt, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, h - 0.3, 0), cor, cx, cz); };
  for (let i = 0; i < P.length; i++) { const [ax, az] = P[i], [bx, bz] = P[(i + 1) % P.length], n = Math.ceil(Math.hypot(bx - ax, bz - az) / 4); for (let k = 0; k <= n; k++) { const x = ax + (bx - ax) * k / n, z = az + (bz - az) * k / n; for (const f of [0.95, 0.6, 0.25]) { const qx = cx + (x - cx) * f, qz = cz + (z - cz) * f; reservar(qx - 1.8, qz - 1.8, qx + 1.8, qz + 1.8); } } }
  forma(1, '#e9e3d5', 0.12); forma(0.97, '#cdb99a', 0.14); forma(0.55, '#e4dccb', 0.27); forma(0.52, '#8c9b58', 0.3);
  PLATAFORMAS.push({ x0, x1, z0, z1, y: h + 0.14, poli: P });
  for (let k = 0; k < arv; k++) { const a = k / arv * 6.283 + 0.6; const p = P[Math.floor(k * P.length / arv) % P.length]; arvoreRedonda(cons, cx + (p[0] - cx) * 0.4 + Math.cos(a), cz + (p[1] - cz) * 0.4 + Math.sin(a), r, 0.85, h + 0.25); }
  for (let k = 0; k < 5; k++) flores(cons, ['#d24a6a', '#f2c230', '#e86e2c'][k % 3], cx + (r() - 0.5) * 5, h + 0.3, cz + (r() - 0.5) * 5);
  for (let i = 0; i < P.length; i++) { const [ax, az] = P[i], [bx, bz] = P[(i + 1) % P.length], L = Math.hypot(bx - ax, bz - az); if (L < 9) continue; const mx = cx + ((ax + bx) / 2 - cx) * 0.74, mz = cz + ((az + bz) / 2 - cz) * 0.74, ry = Math.atan2(bx - ax, bz - az) + Math.PI / 2; cons.add(PECA.caixa, '#d8d2c4', mx, h + 0.14, mz, { sx: 2, sy: 0.42, sz: 0.5, ry }); addCaixaGirada(mx, mz, 2, 0.5, ry); }
  const [px, pz] = [cx + (P[0][0] - cx) * 0.86, cz + (P[0][1] - cz) * 0.86];
  cons.add(PECA.cilindroFino, '#2c2c2c', px, h, pz, { sx: 0.09, sy: 4, sz: 0.09 }); cons.add(PECA.bola, '#fff4cf', px, h + 4.1, pz, { sx: 0.34, sy: 0.34, sz: 0.34, mat: 'lampada' }); registrarLampada(px, h + 4, pz);
  if (nome) placa(cena, [nome], cx, cz, Math.atan2(P[1][0] - P[0][0], P[1][1] - P[0][1]) + Math.PI / 2, { w: 4.2, h: 0.75, alt: 1.0, fundo: '#2a6f3f' });
}

// ---------- prédio público simples: corpo, faixa colorida, janelas, porta de vidro e letreiro ----------
function predio(cons, cena, o) {
  const { x, z, ry = 0, w, d, h: A = 4.6, cor = '#f3efe6', faixa = '#2c5a8a', nome, telha = true } = o, h = chao(x, z).h - 0.1, c = Math.abs(Math.cos(ry)), s = Math.abs(Math.sin(ry)), L = local(cons, x, h, z, ry), f = d / 2;
  reservar(x - (w * c + d * s) / 2, z - (w * s + d * c) / 2, x + (w * c + d * s) / 2, z + (w * s + d * c) / 2);
  L(PECA.caixa, cor, 0, 0, 0, { sx: w, sy: A, sz: d }); L(PECA.caixa, faixa, 0, 0, 0, { sx: w + 0.06, sy: 0.9, sz: d + 0.06 }); L(PECA.caixa, faixa, 0, A - 0.1, 0, { sx: w + 0.3, sy: 0.4, sz: d + 0.3 });
  if (telha) L(PECA.duasAguas, '#b4583c', 0, A + 0.3, 0, { sx: d + 1, sy: d * 0.16, sz: w + 0.8, ry: Math.PI / 2, mat: 'telha' });
  for (const [g, comp, prof] of [[0, w, d], [Math.PI, w, d], [Math.PI / 2, d, w], [-Math.PI / 2, d, w]]) {
    const F = local(cons, x, h, z, ry + g), n = Math.floor((comp - 1) / 3.4);
    for (let and = 0; and * 3.4 + 3.2 < A; and++) for (let k = 0; k < n; k++) { const lx = (k + 0.5 - n / 2) * comp / n; if (!g && !and && Math.abs(lx) < 2.6) continue; F(PECA.caixa, '#f7f4ec', lx, 1.35 + and * 3.4, prof / 2 + 0.02, { sx: 1.8, sy: 1.4, sz: 0.08 }); F(PECA.caixa, '#26384a', lx, 1.45 + and * 3.4, prof / 2 + 0.05, { sx: 1.6, sy: 1.2, sz: 0.06, mat: 'vidro' }); }
  }
  L(PECA.caixa, '#1d2a35', 0, 0.1, f + 0.05, { sx: 3.4, sy: 2.6, sz: 0.06, mat: 'vidro' }); L(PECA.caixa, faixa, 0, 3.0, f + 1.1, { sx: 6, sy: 0.3, sz: 2.4 }); for (const q of [-2.7, 2.7]) L(PECA.caixa, cor, q, 0, f + 2, { sx: 0.3, sy: 3, sz: 0.3 });
  L(PECA.caixa, '#cfc8b8', 0, 0, f + 1.2, { sx: 6.4, sy: 0.16, sz: 2.6 });
  const lw = Math.min(w * 0.7, 9), lh = nome.length > 1 ? 1.3 : 0.85, [px, pz] = L.pos(0, f + 0.3); letreiro(cena, nome, px, h + A - 0.1 - lh / 2, pz, ry, lw, lh, { fundo: cor, cor: faixa });
  addCaixaGirada(x, z, w, d, ry); sombraCasa(x, z, w, d, ry); registrarLampada(...(([a, b]) => [a, h + 3.4, b])(L.pos(0, f + 2)));
  return L;
}

// Câmara Municipal, igual à foto: dois andares brancos com moldura azul-clara, sacada no meio, balaústre, brasão e águia em cima
function camaraMunicipal(cons, cena, x, z) {
  const W = 16, D = 13, ry = Math.PI / 2, az = '#86b7e0', br = '#f3f4f2', h = chao(x, z).h - 0.1, L = local(cons, x, h, z, ry), f = D / 2, B = 0.5, A2 = 4.3, H = 8.4, C = PECA.caixa;
  reservar(x - D / 2, z - W / 2 - 1, x + D / 2 + 3, z + W / 2 + 1);
  for (let k = 0; k < 3; k++) L(C, '#8fa3b5', 0, 0, 0.9 - k * 0.3, { sx: W + 1 - k * 0.3, sy: 0.17 * (k + 1), sz: D + 2.6 - k * 0.6 });
  L(C, br, 0, 0, 0, { sx: W, sy: B + H, sz: D }); L(C, az, 0, B, 0, { sx: W + 0.08, sy: 1, sz: D + 0.08 }); L(C, az, 0, B + H - 0.75, 0, { sx: W + 0.4, sy: 0.18, sz: D + 0.4 }); L(C, br, 0, B + H - 0.55, 0, { sx: W + 0.3, sy: 0.35, sz: D + 0.3 }); L(C, az, 0, B + H - 0.2, 0, { sx: W + 0.6, sy: 0.2, sz: D + 0.6 });
  for (const s of [-1, 1]) for (const t of [-1, 1]) L(C, az, s * (W / 2 - 0.2), B, t * (D / 2 - 0.2), { sx: 0.5, sy: H - 0.7, sz: 0.5 });
  const vao = (F, X, y, w, a, zf, pt) => { F(C, az, X, y - (pt ? 0 : 0.22), zf + 0.02, { sx: w + 0.55, sy: a + (pt ? 0.32 : 0.54), sz: 0.12 }); F(C, az, X, y + a + 0.32, zf + 0.06, { sx: w + 0.95, sy: 0.16, sz: 0.3 }); F(C, pt ? '#3b2a20' : '#dfe3e2', X, y, zf + 0.09, { sx: w, sy: a, sz: 0.05 }); if (!pt) for (let k = 1; k < 7; k++) F(C, '#b9c0c0', X, y + k * a / 7, zf + 0.12, { sx: w, sy: 0.04, sz: 0.02, det: true }); };
  for (const X of [-6.2, -3.3, 3.3, 6.2]) { vao(L, X, B + A2 + 1, 1.35, 1.9, f, false); if (Math.abs(X) > 5) vao(L, X, B, 1.3, 2.7, f, true); else vao(L, X, B + 1.1, 1.35, 1.7, f, false); }
  for (const g of [Math.PI / 2, -Math.PI / 2]) { const F = local(cons, x, h, z, ry + g); for (const X of [-4.3, -1.45, 1.45, 4.3]) { vao(F, X, B + A2 + 1, 1.2, 1.9, W / 2, false); vao(F, X, B + 1.1, 1.2, 1.7, W / 2, false); } }
  // entrada: colunas, arco e a sacada com a placa
  L(C, az, 0, B, f + 0.02, { sx: 2.5, sy: 3.6, sz: 0.14 }); L(C, '#1d1712', 0, B, f + 0.1, { sx: 1.7, sy: 2.7, sz: 0.06 }); L(PECA.disco, '#26384a', 0, B + 2.75, f + 0.02, { sx: 0.85, sy: 0.12, sz: 0.85, rx: Math.PI / 2 }); for (const s of [-1, 1]) { L(PECA.cilindro, br, s * 1.45, B, f + 0.35, { sx: 0.2, sy: 3.4, sz: 0.2 }); L(C, az, s * 1.45, B, f + 0.35, { sx: 0.52, sy: 0.4, sz: 0.52 }); }
  L(C, br, 0, B + 3.5, f + 0.5, { sx: 3.8, sy: 0.35, sz: 1.1 }); L(C, '#23262a', 0, B + 3.85, f + 0.98, { sx: 3.2, sy: 1, sz: 0.06 }); L(C, '#23262a', -1.6, B + 3.85, f + 0.5, { sx: 0.06, sy: 1, sz: 1 }); L(C, '#23262a', 1.6, B + 3.85, f + 0.5, { sx: 0.06, sy: 1, sz: 1 }); vao(L, 0, B + A2 + 0.1, 1.5, 2.6, f, true); L(PECA.duasAguas, br, 0, B + A2 + 3.15, f + 0.12, { sx: 3.4, sy: 0.8, sz: 0.3 });
  const [px, pz] = L.pos(0, f + 1.03); letreiro(cena, ['CÂMARA MUNICIPAL', 'LIMOEIRO DO NORTE'], px, h + B + 4.35, pz, ry, 3, 0.8, { fundo: '#23262a', cor: '#e8d9a8' });
  // balaústre em volta, brasão no meio e a águia
  const top = B + H; const bal = (F, c, zf) => { F(C, az, 0, top + 1.0, zf, { sx: c, sy: 0.16, sz: 0.36 }); F(C, br, 0, top, zf, { sx: c, sy: 0.16, sz: 0.32 }); for (let k = -c / 2 + 0.5; k < c / 2 - 0.3; k += 0.42) F(PECA.cilindroFino, br, k, top + 0.14, zf, { sx: 0.11, sy: 0.88, sz: 0.11 }); for (const s of [-1, -0.42, 0.42, 1]) F(C, br, s * (c / 2 - 0.2), top, zf, { sx: 0.5, sy: 1.3, sz: 0.46 }); };
  bal(L, W, f - 0.2); for (const g of [Math.PI / 2, -Math.PI / 2]) bal(local(cons, x, h, z, ry + g), D, W / 2 - 0.2);
  L(C, br, 0, top, f - 0.15, { sx: 3, sy: 1.3, sz: 0.5 }); L(PECA.redondo, br, 0, top + 1.3, f - 0.4, { sx: 1.5, sy: 0.5, sz: 1.5, rx: Math.PI / 2 }); L(PECA.redondo, az, 0, top + 1.3, f + 0.08, { sx: 1.15, sy: 0.06, sz: 1.15, rx: Math.PI / 2 }); L(PECA.redondo, '#e0b84a', 0, top + 1.3, f + 0.13, { sx: 0.85, sy: 0.05, sz: 0.85, rx: Math.PI / 2 }); L(PECA.redondo, '#2a7d4f', 0, top + 1.3, f + 0.17, { sx: 0.6, sy: 0.05, sz: 0.6, rx: Math.PI / 2 }); L(PECA.redondo, '#1f4e9b', 0, top + 1.3, f + 0.21, { sx: 0.32, sy: 0.05, sz: 0.32, rx: Math.PI / 2 });
  L(PECA.bola, '#8d9aa5', 0, top + 3.1, f - 0.1, { sx: 0.28, sy: 0.5, sz: 0.35 }); L(PECA.bola, '#8d9aa5', 0, top + 3.65, f + 0.08, { sx: 0.17, sy: 0.19, sz: 0.24 }); for (const s of [-1, 1]) L(C, '#8d9aa5', s * 0.15, top + 3.25, f - 0.15, { sx: 0.5, sy: 1.15, sz: 0.12, rz: -s * 0.95 }); for (const s of [-1, 1]) L(PECA.bola, az, s * (W / 2 - 0.25), top + 1.55, f - 0.2, { sx: 0.24, sy: 0.4, sz: 0.24 });
  for (const s of [-1, 0, 1]) L(PECA.cilindroFino, '#26282b', -5.6 + s * 1.3, 0.4, f + 2, { sx: 0.05, sy: s ? 6.2 : 7.4, sz: 0.05 });
  addCaixaGirada(x, z, W, D, ry); sombraCasa(x, z, W, D, ry); registrarLampada(...(([a, b]) => [a, h + 3.6, b])(L.pos(0, f + 2)));
}

// Galpão das Frutas: telhado alto em pilares, bancas de fruta embaixo (aberto dos lados)
function galpaoDasFrutas(cons, cena, x, z, w, d, r) {
  const h = chao(x, z).h; reservar(x - w / 2, z - d / 2, x + w / 2, z + d / 2);
  cons.add(PECA.caixa, '#bdb7aa', x, h - 0.2, z, { sx: w, sy: 0.35, sz: d }); PLATAFORMAS.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, y: h + 0.15 });
  for (const a of [-1, 1]) for (let k = 0; k < 4; k++) { const px = x + a * (w / 2 - 0.5), pz = z - d / 2 + 0.6 + k * (d - 1.2) / 3; cons.add(PECA.caixa, '#d9d3c5', px, h, pz, { sx: 0.4, sy: 4.4, sz: 0.4 }); cons.add(PECA.caixa, '#2a7d4f', px, h, pz, { sx: 0.44, sy: 1.2, sz: 0.44 }); addCaixa(px - 0.22, pz - 0.22, px + 0.22, pz + 0.22); }
  cons.add(PECA.duasAguas, '#8f979c', x, h + 4.4, z, { sx: w + 1.4, sy: 1.7, sz: d + 1.4, mat: 'metal' });
  for (let i = -1; i <= 1; i++) for (let k = 0; k < 3; k++) {
    const bx = x + i * 4.2, bz = z - d / 2 + 3 + k * (d - 6) / 2; if (Math.abs(i * 4.2) > w / 2 - 1.8) continue;
    cons.add(PECA.caixa, '#7a5a3a', bx, h + 0.15, bz, { sx: 1.3, sy: 0.75, sz: 2.6 }); addCaixa(bx - 0.65, bz - 1.3, bx + 0.65, bz + 1.3);
    for (let q = 0; q < 4; q++) { cons.add(PECA.caixa, '#b98a55', bx, h + 0.9, bz - 0.95 + q * 0.63, { sx: 1.2, sy: 0.14, sz: 0.58 }); for (let n = 0; n < 6; n++) cons.add(PECA.bola, ['#f2a01e', '#d62828', '#8fb339', '#f4d35e'][(q + k + i + 4) % 4], bx - 0.42 + (n % 3) * 0.42, h + 1.02, bz - 1.08 + q * 0.63 + Math.floor(n / 3) * 0.28, { sx: 0.16, sy: 0.15, sz: 0.14, det: true }); }
  }
  letreiro(cena, ['GALPÃO DAS FRUTAS'], x - w / 2 - 0.75, h + 4.3, z, -Math.PI / 2, 6, 0.8, { fundo: '#f4efe2', cor: '#2a7d4f' }); letreiro(cena, ['GALPÃO DAS FRUTAS'], x + w / 2 + 0.75, h + 4.3, z, Math.PI / 2, 6, 0.8, { fundo: '#f4efe2', cor: '#2a7d4f' }); sombraCasa(x, z, w, d, 0); registrarLampada(x, h + 4, z);
}

export const PREDIOS = { camara: { x: -157.5, z: 92 }, fafidam: { x: -150, z: 176 }, delegacia: { x: 113, z: 300 }, cemiterio: { x: -166, z: 426 } };
// Teatro Municipal: recuado no terreno de mato da esquina da José Nunes com a José Osterne (fotos de rua de março de 2024 e satélite).
// Concreto claro manchado, bloco do palco mais alto, plateia comprida e uma varanda de pilar azul em cada ponta. Está fechado, sem uso.
export function criarTeatro(cena, cons) {
  const r = rng(565), C = PECA.caixa, X = 145.5, W = 27, h = chao(X, 577).h, cor = '#d5d2c7', az = '#86a9cc', T = [[587.3, 589.8, 6.6, 23], [579.3, 587.3, 9.8, W], [569.6, 579.3, 8.2, W], [565.2, 569.6, 6.7, 24]]; // [de z, até z, altura, largura]
  cons.add(C, '#93a058', 151.5, h - 0.3, 582, { sx: 41, sy: 0.335, sz: 49 }); // mato em volta
  cons.add(C, '#b9b3a4', X, h - 0.3, 577, { sx: W + 2.4, sy: 0.42, sz: 29.6 });
  for (const [a, b, A, w] of T) {
    const z = (a + b) / 2, d = b - a; cons.add(C, cor, X, h, z, { sx: w, sy: A, sz: d }); cons.add(C, '#c3bfb2', X, h + A, z, { sx: w + 0.14, sy: 0.16, sz: d + 0.14 }); cons.add(C, '#8b877c', X, h, z, { sx: w + 0.05, sy: 0.5, sz: d + 0.05 });
    for (const s of [-1, 1]) for (let k = 0; k < d / 1.1; k++) { const c = 0.8 + r() * r() * 3.4; cons.add(C, k % 2 ? '#bdb9ad' : '#c7c3b7', X + s * (w / 2 + 0.012), h + A - c, a + 0.4 + r() * (d - 0.8), { sx: 0.02, sy: c, sz: 0.2 + r() * 0.5, det: true }); } // escorrido da chuva
    addCaixa(X - w / 2, a, X + w / 2, b); reservar(X - w / 2 - 0.5, a - 0.5, X + w / 2 + 0.5, b + 0.5);
  }
  for (const [z0, z1, s, w] of [[561.9, 565.2, -1, 24], [589.8, 592.2, 1, 23]]) { // as duas varandas
    const z = (z0 + z1) / 2, f = s < 0 ? z0 + 0.4 : z1 - 0.4, y = s < 0 ? 5.6 : 5.5; cons.add(C, cor, X, h + y, z, { sx: w, sy: 1.1, sz: z1 - z0 }); cons.add(C, '#c8c3b5', X, h - 0.2, z, { sx: w, sy: 0.36, sz: z1 - z0 });
    for (let k = 0; k < 8; k++) { const x = X - w / 2 + 0.5 + k * (w - 1) / 7; cons.add(C, az, x, h, f, { sx: 0.42, sy: y, sz: 0.42 }); addCaixa(x - 0.21, f - 0.21, x + 0.21, f + 0.21); }
    reservar(X - w / 2, z0, X + w / 2, z1);
  }
  // frente: vidro escuro, porta fechada, cobogó em cima e o nome
  for (let k = 0; k < 7; k++) { const x = X - 10.2 + k * 3.4, porta = k > 1 && k < 5; cons.add(C, porta ? '#5b6a78' : '#2a333b', x, h + (porta ? 0.16 : 1), 565.16, { sx: 2.5, sy: porta ? 2.9 : 2.1, sz: 0.1 }); cons.add(C, az, x, h + 3.15, 565.15, { sx: 2.7, sy: 0.14, sz: 0.14 }); for (let q = 0; q < 4; q++) cons.add(C, '#8f8b80', x - 0.9 + q * 0.6, h + 4.1, 565.15, { sx: 0.38, sy: 0.55, sz: 0.08, det: true }); }
  letreiro(cena, ['TEATRO MUNICIPAL'], X, h + 6.15, 561.82, Math.PI, 11, 0.85, { fundo: cor, cor: '#2f5f94' });
  for (const s of [-1, 1]) for (const q of [566.8, 568]) cons.add(C, '#2a333b', X + s * 12.02, h + 1.9, q, { sx: 0.06, sy: 1.3, sz: 0.5 });
  for (const s of [-1, 1]) cons.add(C, '#8a8f6a', X + s * (W / 2 + 0.02), h + 0.1, 577.6, { sx: 0.08, sy: 1.9, sz: 1.7 });
  carnauba(cons, 154, 546.5, r, chao(154, 546.5).h); for (let k = 0; k < 13; k++) moita(cons, k < 9 ? 160.6 + r() * 8 : 133 + r() * 36, k < 9 ? 560 + r() * 42 : 594.5 + r() * 9, r);
  sombraCasa(X, 577.5, W, 30, 0); reservar(131.5, 558.5, 171.5, 606);
}
export function criarPrediosDoCentro(cena, cons) { criarTeatro(cenaDe(cena), cons); velho(() => predios(cenaDe(cena), cons)); }
function predios(cena, cons) {
  const r = rng(777), Q = PREDIOS;
  // o teatro é medido no satélite: criarTeatro
  // o Hospital Regional agora fica no quarteirão certo: acertos.js (Parte 64)
  em([-166, -148, 81, 103], () => camaraMunicipal(cons, cena, Q.camara.x, Q.camara.z), null, { q: [-76, 57.5] });
  QUADROS.push({ caixa: [-173, -118, 155, 197], q: [-22, 138] }); // FAFIDAM: ver acertos.js (lado oeste da avenida)
  em([104, 119, 291, 309], () => predio(cons, cena, { ...Q.delegacia, ry: -Math.PI / 2, w: 18, d: 12, h: 4.4, cor: '#eef0f2', faixa: '#1f2f4a', nome: ['DELEGACIA'], telha: false }));
  em([-137, -119, -97, -75], () => galpaoDasFrutas(cons, cena, -130, -86, 12.5, 20, r), null, { q: [-74.6, -19.5] });
  em([-120, -105, -228, -181], () => pracinha(cons, cena, null, [[-119, -227], [-117.5, -182], [-105.5, -182], [-109, -227]], r, 4));
  // o cemitério agora é o de acertos.js, no tamanho de verdade
}
export function criarRuasDoCentro(cena, cons) {
  const r = rng(4040); canteiros(cons, r);
  const fita = fitas(cena); faixasDePedestre(fita); const sem = semaforos(cena, cons, fita); fita.fim();
  return sem;
}
void distRua; void sombraRedonda;
