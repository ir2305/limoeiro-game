// Detalhes que deixam a cidade mais real: postes com fios, mato, meio-fio,
// faixa de pedestre e a Chapada do Apodi no horizonte
import * as THREE from 'three';
import { ESTRADAS, distRua, pertoDeOutra } from './estradas.js';
import { chao, alturaTerreno, rioX, MUNDO, distRios, distVarzea } from './terreno.js';
import { PECA } from './construtor.js';
import { addCaixa, livreDeTudo, bate } from './colisao.js';
import { rng } from './util.js';
import { letreiro } from './placas.js';
import { luzDeFolha } from './plantas.js';

// (usa a grade espacial das ruas: o mapa grande tem muitos trechos)
const pertoDeCruzamento = (x, z, e, folga = 4) => pertoDeOutra(x, z, e, folga);

// ---------- Postes de energia com fios ----------
export function criarPostesEFios(cena, cons) {
  const r = rng(909);
  const fios = [];
  const ALT = 8.6;
  for (const e of ESTRADAS) {
    if (e.tipo === 'calcamento' || e.anel) continue;
    for (let i = 0; i < e.pts.length - 1; i++) {
      const [ax, az] = e.pts[i], [bx, bz] = e.pts[i + 1];
      const L = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / L, dz = (bz - az) / L;
      const lado = e.tipo === 'avenida' ? -1 : 1; // avenida já tem postes de luz do outro lado
      const off = e.tipo === 'terra' ? e.w / 2 + 2.5 : e.w / 2 + 1.75;
      let anterior = null;
      for (let t = 6; t < L - 4; t += 32) {
        const x = ax + dx * t - dz * off * lado, z = az + dz * t + dx * off * lado;
        const c = chao(x, z);
        if (!c.ok || pertoDeCruzamento(x, z, e, 2) || !livreDeTudo(x - 0.3, z - 0.3, x + 0.3, z + 0.3, 0.1)) { anterior = null; continue; }
        // poste de concreto com cruzeta
        // poste de concreto afinando para cima, com base mais grossa e manchas de chuva
        cons.add(PECA.cilindro, '#aaa69c', x, c.h, z, { sx: 0.2, sy: ALT * 0.45, sz: 0.2 });
        cons.add(PECA.cilindro, '#a6a298', x, c.h + ALT * 0.45, z, { sx: 0.15, sy: ALT * 0.55, sz: 0.15 });
        cons.add(PECA.cilindro, '#8f8b82', x, c.h, z, { sx: 0.24, sy: 0.6, sz: 0.24 });
        cons.add(PECA.caixa, '#f2f2f0', x, c.h + 2.2, z, { sx: 0.32, sy: 0.25, sz: 0.32, det: true }); // plaquinha de numeração
        // cabos de telefone/internet presos mais embaixo, com caixinha de emenda
        cons.add(PECA.caixa, '#3b3d40', x, c.h + 5.8, z, { sx: 0.35, sy: 0.08, sz: 0.35, det: true });
        const ry = Math.atan2(dx, dz) + Math.PI / 2;
        cons.add(PECA.caixa, '#8a8478', x, c.h + ALT - 0.5, z, { sx: 2, sy: 0.12, sz: 0.12, ry });
        const pontas = [-0.9, 0, 0.9].map((k) => [x + Math.cos(ry) * k, c.h + ALT - 0.38, z - Math.sin(ry) * k]);
        for (const [px, py, pz] of pontas) cons.add(PECA.cilindroFino, '#e8e4da', px, py - 0.02, pz, { sx: 0.05, sy: 0.16, sz: 0.05 });
        if (r() < 0.2) { // transformador com isoladores e chave
          const tx = x + dz * 0.42 * lado, tz = z - dx * 0.42 * lado, ty = c.h + ALT - 2.8;
          cons.add(PECA.cilindro, '#7f868c', tx, ty, tz, { sx: 0.38, sy: 1.0, sz: 0.38, mat: 'metal' });
          cons.add(PECA.disco, '#6d7378', tx, ty + 1.0, tz, { sx: 0.4, sy: 0.06, sz: 0.4, mat: 'metal' });
          for (const k of [-0.18, 0, 0.18]) cons.add(PECA.cilindroFino, '#d9e3e6', tx + Math.cos(ry) * k, ty + 1.05, tz - Math.sin(ry) * k, { sx: 0.04, sy: 0.22, sz: 0.04, det: true });
          cons.add(PECA.caixa, '#555a5e', x, ty - 0.2, z, { sx: 0.5, sy: 0.1, sz: 0.5 });
        }
        addCaixa(x - 0.2, z - 0.2, x + 0.2, z + 0.2);
        const baixo = [0, 1, 2, 3].map((k) => [x + dz * 0.12 * lado, c.h + 5.85 - k * 0.11, z - dx * 0.12 * lado]);
        if (anterior) { for (let k = 0; k < 3; k++) fios.push([anterior[k], pontas[k], 0.9]); for (let k = 0; k < 4; k++) fios.push([anterior[3 + k], baixo[k], 1.1 + k * 0.18]); }
        anterior = [...pontas, ...baixo];
      }
    }
  }
  // fios com barriga (curva para baixo no meio)
  const pos = [];
  for (const [a, b, barriga] of fios) {
    const n = 10;
    for (let k = 0; k < n; k++) {
      const t0 = k / n, t1 = (k + 1) / n;
      const p = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(Math.PI * t) * barriga, a[2] + (b[2] - a[2]) * t];
      pos.push(...p(t0), ...p(t1));
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const linhas = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#1e1e1e', transparent: true, opacity: 0.75 }));
  cena.add(linhas);
}

// ---------- Placas azuis com nome da rua nas esquinas e orelhões ----------
export function criarPlacasDeRua(cena, cons) {
  const r = rng(321), modelos = new Map();
  let n = 0;
  for (const e of ESTRADAS) {
    if (!e.nome || e.tipo === 'terra' || e.tipo === 'calcamento') continue;
    for (const outra of ESTRADAS) {
      if (outra === e || outra.tipo === 'terra' || outra.tipo === 'calcamento' || n > 60) continue;
      for (const [px, pz] of [outra.pts[0], outra.pts[outra.pts.length - 1]]) {
        // a outra rua começa/termina em cima desta: é uma esquina
        let perto = false, dir = [1, 0];
        for (let i = 0; i < e.pts.length - 1; i++) {
          const [ax, az] = e.pts[i], [bx, bz] = e.pts[i + 1], qx = bx - ax, qz = bz - az, L2 = qx * qx + qz * qz;
          const u = Math.max(0, Math.min(1, ((px - ax) * qx + (pz - az) * qz) / L2));
          if (Math.hypot(px - (ax + u * qx), pz - (az + u * qz)) < e.w / 2 + 1) { perto = true; const L = Math.sqrt(L2); dir = [qx / L, qz / L]; }
        }
        if (!perto) continue;
        const nx = -dir[1], nz = dir[0], lado = r() < 0.5 ? 1 : -1;
        const x = px + nx * (e.w / 2 + 1.4) * lado + dir[0] * 6, z = pz + nz * (e.w / 2 + 1.4) * lado + dir[1] * 6;
        const c = chao(x, z);
        if (!c.ok || distRua(x, z) < 0.6 || !livreDeTudo(x - 0.2, z - 0.2, x + 0.2, z + 0.2, 0)) continue;
        cons.add(PECA.cilindroFino, '#3a3c40', x, c.h, z, { sx: 0.05, sy: 2.9, sz: 0.05, mat: 'metal' });
        const ry = Math.atan2(dir[0], dir[1]) + Math.PI / 2;
        if (!modelos.has(e.nome)) { const m0 = letreiro(cena, [e.nome.toUpperCase()], 0, -50, 0, 0, 1.5, 0.36, { fundo: '#1f4e9b', cor: '#ffffff', borda: true }); m0.material.side = THREE.DoubleSide; cena.remove(m0); modelos.set(e.nome, m0); }
        const pl = modelos.get(e.nome).clone(); pl.position.set(x, c.h + 2.75, z); pl.rotation.y = ry; cena.add(pl);
        addCaixa(x - 0.1, z - 0.1, x + 0.1, z + 0.1);
        n++;
      }
    }
  }
  // orelhões azuis no Centro
  for (const [x, z] of [[-40, 30], [33, -40], [-40, -160], [46, 100], [-90, 160], [110, -40]]) {
    const c = chao(x, z); if (!c.ok || distRua(x, z) < 0.8) continue; // orelhão nunca no meio da pista
    cons.add(PECA.cilindroFino, '#3a3c40', x, c.h, z, { sx: 0.06, sy: 2.2, sz: 0.06, mat: 'metal' });
    cons.add(PECA.bola, '#2a6fb5', x, c.h + 2.25, z + 0.1, { sx: 0.55, sy: 0.7, sz: 0.55 });
    cons.add(PECA.caixa, '#e0e0e0', x, c.h + 1.35, z + 0.15, { sx: 0.3, sy: 0.45, sz: 0.15, det: true });
    addCaixa(x - 0.3, z - 0.3, x + 0.3, z + 0.3);
  }
}

// ---------- Mato e capim ----------
function texturaCapim() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 64;
  const g = c.getContext('2d');
  const r = rng(5);
  for (let i = 0; i < 26; i++) {
    const x = 6 + r() * 52, h = 24 + r() * 38, curva = (r() - 0.5) * 16;
    g.strokeStyle = `rgb(${110 + r() * 60},${130 + r() * 50},${50 + r() * 30})`;
    g.lineWidth = 2 + r() * 2;
    g.beginPath(); g.moveTo(x, 64); g.quadraticCurveTo(x + curva * 0.4, 64 - h * 0.6, x + curva, 64 - h); g.stroke();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function criarMato(cena, qtd = 9000) {
  const r = rng(321);
  const geo = new THREE.BufferGeometry();
  const P = [], U = [];
  for (let k = 0; k < 3; k++) {
    const a = k / 3 * Math.PI, c = Math.cos(a) * 0.6, s = Math.sin(a) * 0.6;
    P.push(-c, 0, -s, c, 0, s, c, 1, s, -c, 0, -s, c, 1, s, -c, 1, -s);
    U.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1);
  }
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(new Array(P.length / 3).fill(0).flatMap(() => [0, 1, 0]), 3));
  const mat = luzDeFolha(new THREE.MeshStandardMaterial({ map: texturaCapim(), alphaTest: 0.4, side: THREE.DoubleSide, roughness: 1, envMapIntensity: 0.6 }), 128, 0.09);
  const celulas = new Map(), CEL = 120; // em pedaços: só o capim perto de você é desenhado
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3(), cor = new THREE.Color();
  let n = 0;
  const W = MUNDO.x1 - MUNDO.x0 - 20, H = MUNDO.z1 - MUNDO.z0 - 20;
  for (let i = 0; i < qtd * 8 && n < qtd; i++) {
    const x = MUNDO.x0 + 10 + r() * W, z = MUNDO.z0 + 10 + r() * H;
    const c = chao(x, z);
    if (!c.ok) continue;
    // o mapa ficou 4x maior: o capim fica onde o povo anda (perto das ruas e dos rios), senão some no campo
    const dRua0 = distRua(x, z);
    const dr = Math.min(distRios(x, z), distVarzea(x, z) + 15);
    if (dRua0 > 45 && dr > 60) continue;
    const rural = x > rioX(z) || dr < 70 || Math.hypot(x, z) > 330;
    if (!rural && r() > 0.25) continue;
    if (distRua(x, z) < 0.8 || bate(x, z, 0.4) || !livreDeTudo(x, z, x, z, 0)) continue; // nada de capim nascendo no piso das praças
    const s = 0.5 + r() * 0.8;
    e.set(0, r() * Math.PI, 0); q.setFromEuler(e);
    m.compose(v.set(x, c.h - 0.05, z), q, sc.set(s, s * (0.7 + r() * 0.6), s));
    const k = Math.floor(x / CEL) + ',' + Math.floor(z / CEL);
    let l = celulas.get(k); if (!l) celulas.set(k, (l = []));
    l.push([m.clone(), new THREE.Color().setHSL(0.17 + r() * 0.08, 0.25 + r() * 0.2, 0.62 + r() * 0.2)]);
    n++;
  }
  const malhas = [];
  for (const l of celulas.values()) {
    const im = new THREE.InstancedMesh(geo, mat, l.length);
    l.forEach(([mm, c], i) => { im.setMatrixAt(i, mm); im.setColorAt(i, c); });
    im.receiveShadow = true; im.matrixAutoUpdate = false; im.visible = false; im.computeBoundingSphere(); cena.add(im); malhas.push(im);
  }
  return (cx, cz, raio) => { for (const im of malhas) { const c = im.boundingSphere.center; im.visible = Math.hypot(c.x - cx, c.z - cz) < raio + 60; } };
}

// ---------- Meio-fio e faixa de pedestre ----------
function deslocar(pts, d) {
  return pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1;
    return [p[0] - dz / L * d, p[1] + dx / L * d];
  });
}

export function criarMeioFioEFaixas(cena, cons) {
  const r = rng(77);
  for (const e of ESTRADAS) {
    if (e.tipo !== 'rua' && e.tipo !== 'avenida') continue;
    for (const lado of [-1, 1]) {
      const pts = deslocar(e.pts, lado * (e.w / 2 + 0.12));
      for (let i = 0; i < pts.length - 1; i++) {
        const [ax, az] = pts[i], [bx, bz] = pts[i + 1];
        const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(L / 6));
        for (let k = 0; k < n; k++) {
          const t = (k + 0.5) / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t;
          if (pertoDeCruzamento(x, z, e, 0.6) || !chao(x, z).ok) continue;
          const h = Math.max(chao(x, z).h, alturaTerreno(x, z));
          cons.add(PECA.caixa, (k % 2) ? '#d8d3c6' : '#cfc9bb', x, h - 0.05, z, { sx: 0.24, sy: 0.25, sz: L / n + 0.02, ry: Math.atan2(bx - ax, bz - az) });
        }
      }
    }
  }
  // faixas de pedestre no Centro
  const faixas = [[-10, 40, 0, 12], [75, 40, 0, 12], [-45, -40, 1, 12], [-45, 120, 1, 12], [40, -80, 1, 8], [-2, 95, 0, 8], [-45, -125, 1, 12]];
  for (const [x, z, giro, largura] of faixas) {
    // giro = 0: rua corre em x, faixas atravessam em z
    for (let k = -2; k <= 2; k++) {
      const px = x + (giro === 0 ? k * 0.9 : 0), pz = z + (giro === 0 ? 0 : k * 0.9);
      const h = chao(px, pz).h;
      cons.add(PECA.caixa, '#f2f2ee', px, h + 0.03, pz, { sx: giro === 0 ? 0.5 : largura - 2, sy: 0.06, sz: giro === 0 ? largura - 2 : 0.5 });
    }
  }
  return r;
}

// ---------- Chapada do Apodi e serras no horizonte ----------
// Os anéis acompanham a câmera (nunca se chega neles) e ficam sempre depois do fim do chão detalhado.
// A névoa neles é limitada, para a silhueta da serra aparecer de longe.
export function criarHorizonte(cena) {
  const N = 160, aneis = [1080, 1220, 1360, 1520];
  const pos = [], cor = [];
  const altura = (a, k) => {
    const leste = Math.max(0, Math.cos(a)); // a chapada fica a leste
    const mesa = Math.pow(Math.min(1, leste * 1.6), 3);
    const serra = 16 + 11 * Math.sin(a * 5) + 7 * Math.sin(a * 11 + 1) + 4 * Math.sin(a * 23);
    const h = mesa * 85 + (1 - mesa) * serra;
    return k === 0 ? -4 : k === 1 ? h * 0.7 : k === 2 ? h : h * 0.85;
  };
  const cTopo = new THREE.Color('#7f8a5a'), cBase = new THREE.Color('#9c8a62'), cMesa = new THREE.Color('#8c7d5a'), c = new THREE.Color();
  const vert = (a, k) => {
    const R = aneis[k] + (k > 0 ? 25 * Math.sin(a * 7) : 0);
    const h = altura(a, k);
    c.copy(cBase).lerp(cTopo, Math.min(1, h / 40));
    if (Math.cos(a) > 0.5 && k > 1) c.lerp(cMesa, 0.5);
    return [[Math.cos(a) * R, h, Math.sin(a) * R], [c.r, c.g, c.b]];
  };
  for (let i = 0; i < N; i++) {
    const a0 = i / N * Math.PI * 2, a1 = (i + 1) / N * Math.PI * 2;
    for (let k = 0; k < aneis.length - 1; k++) {
      const v00 = vert(a0, k), v10 = vert(a1, k), v01 = vert(a0, k + 1), v11 = vert(a1, k + 1);
      for (const vv of [v00, v01, v10, v10, v01, v11]) { pos.push(...vv[0]); cor.push(...vv[1]); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(cor, 3));
  g.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide, envMapIntensity: 0.4 });
  mat.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <fog_fragment>', `#ifdef USE_FOG
      float fogFactor = 1.0 - exp(-fogDensity * fogDensity * vFogDepth * vFogDepth);
      gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, min(fogFactor, 0.8));
    #endif`);
  };
  const m = new THREE.Mesh(g, mat);
  m.frustumCulled = false;
  m.renderOrder = -1;
  cena.add(m);
  // chamar todo quadro: a serra vai junto com a câmera
  return (cam) => { m.position.set(cam.position.x, 0, cam.position.z); };
}
