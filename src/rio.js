// Rio Jaguaribe, a ponte e a Barragem das Pedrinhas (passagem molhada com queda d'água)
import * as THREE from 'three';
import { rioX, BARRAGEM, PONTES, alturaPonte, AGUA_ACIMA, AGUA_ABAIXO, AGUA_BANABUIU, AGUA_VARZEA, BANABUIU, BRACO, RIACHO, alturaTerreno } from './terreno.js';
import { PECA } from './construtor.js';
import { rng } from './util.js';
import { placa } from './placas.js';
import { addCaixa } from './colisao.js';

function texturaAgua(listras) {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = listras ? '#9fd0e4' : '#3d8fb0';
  g.fillRect(0, 0, 128, 256);
  const r = rng(7);
  for (let i = 0; i < (listras ? 160 : 60); i++) {
    g.fillStyle = listras ? `rgba(255,255,255,${0.4 + r() * 0.6})` : `rgba(180,225,240,${0.15 + r() * 0.25})`;
    if (listras) g.fillRect(r() * 128, r() * 256, 3 + r() * 8, 40 + r() * 120);
    else g.fillRect(r() * 128, r() * 256, 10 + r() * 30, 2 + r() * 3);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Faixa de água que acompanha o rio
function faixaAgua(z0, z1, y, mat) {
  const pos = [], uv = [];
  const n = Math.ceil(Math.abs(z1 - z0) / 6);
  const w = 46;
  for (let i = 0; i < n; i++) {
    const za = z0 + (z1 - z0) * i / n, zb = z0 + (z1 - z0) * (i + 1) / n;
    const xa = rioX(za), xb = rioX(zb);
    pos.push(xa - w, y, za, xb - w, y, zb, xa + w, y, za, xa + w, y, za, xb - w, y, zb, xb + w, y, zb);
    uv.push(0, za / 20, 0, zb / 20, 4, za / 20, 4, za / 20, 0, zb / 20, 4, zb / 20);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat);
  m.receiveShadow = true;
  return m;
}

// Faixa de água seguindo uma linha (Banabuiú e riacho da várzea)
function aguaLinha(pts, meia, y, mat) {
  const amostras = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1];
    const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 6));
    for (let k = 0; k < n; k++) amostras.push([ax + (bx - ax) * k / n, az + (bz - az) * k / n]);
  }
  amostras.push(pts[pts.length - 1]);
  const pos = [], uv = [];
  let dist = 0;
  const lado = (i) => {
    const a = amostras[Math.max(0, i - 1)], b = amostras[Math.min(amostras.length - 1, i + 1)];
    const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1;
    return [-dz / L * meia, dx / L * meia];
  };
  for (let i = 0; i < amostras.length - 1; i++) {
    const a = amostras[i], b = amostras[i + 1], [nax, naz] = lado(i), [nbx, nbz] = lado(i + 1);
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const va = dist / 20, vb = (dist + L) / 20; dist += L;
    const A1 = [a[0] + nax, y, a[1] + naz], A2 = [a[0] - nax, y, a[1] - naz], B1 = [b[0] + nbx, y, b[1] + nbz], B2 = [b[0] - nbx, y, b[1] - nbz];
    pos.push(...A1, ...B1, ...A2, ...A2, ...B1, ...B2);
    uv.push(0, va, 0, vb, 2, va, 2, va, 0, vb, 2, vb);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat);
  m.material.side = THREE.DoubleSide;
  m.receiveShadow = true;
  return m;
}

export function criarRio(cena, cons, tex) {
  const texRio = tex.aguaNormal;
  texRio.repeat.set(1.5, 1.5);
  const matRio = new THREE.MeshStandardMaterial({
    color: '#2b7d9c', roughness: 0.06, metalness: 0.15, normalMap: texRio, normalScale: new THREE.Vector2(0.45, 0.45),
    transparent: true, opacity: 0.9, envMapIntensity: 1.3,
  });
  const bz = BARRAGEM.z, meia = BARRAGEM.larg / 2;
  // o Jaguaribe corre para o norte: acima da barragem (sul) a água fica alta, abaixo (norte) baixa
  // (os rios continuam para fora da área jogável, até onde a vista alcança)
  cena.add(faixaAgua(-1150, bz - meia + 0.5, AGUA_ABAIXO, matRio));
  cena.add(faixaAgua(bz + meia - 0.5, 1340, AGUA_ACIMA, matRio));
  cena.add(aguaLinha(BANABUIU, 25.5, AGUA_BANABUIU, matRio));
  cena.add(aguaLinha(BRACO, 25.5, AGUA_BANABUIU, matRio));
  cena.add(aguaLinha(RIACHO, 4.5, AGUA_VARZEA, matRio));

  // ---------- Barragem das Pedrinhas ----------
  const bx = BARRAGEM.x;
  const concreto = '#a8a59c';
  // muro da barragem (por onde passam carros e pessoas)
  cons.add(PECA.caixa, concreto, bx, -4.9, bz, { sx: 88, sy: 4.8 + BARRAGEM.topo, sz: BARRAGEM.larg });
  // degrau de concreto do lado de baixo, onde a água bate
  cons.add(PECA.caixa, '#8f8c84', bx, -4.8, bz - meia - 1.5, { sx: 60, sy: 4.8 + AGUA_ABAIXO + 0.4, sz: 3 });
  // balizadores brancos e pretos nas bordas (como em passagem molhada)
  for (let i = -38; i <= 38; i += 4) {
    for (const s of [-1, 1]) {
      const z = bz + s * (meia - 0.4);
      cons.add(PECA.caixa, '#f4f4f0', bx + i, BARRAGEM.topo, z, { sx: 0.35, sy: 0.9, sz: 0.35 });
      cons.add(PECA.caixa, '#222222', bx + i, BARRAGEM.topo + 0.9, z, { sx: 0.36, sy: 0.25, sz: 0.36 });
      addCaixa(bx + i - 0.2, z - 0.2, bx + i + 0.2, z + 0.2);
    }
  }

  // passagem molhada: a água do rio corre por cima de toda a passagem, uns 25 cm de altura
  const texLamina = texturaAgua(false);
  texLamina.repeat.set(10, 1.5);
  const matLamina = new THREE.MeshPhongMaterial({ map: texLamina, color: '#bfe3ef', transparent: true, opacity: 0.62, shininess: 120, depthWrite: false, side: THREE.DoubleSide });
  const yL = BARRAGEM.topo + BARRAGEM.lamina;
  const lamina = new THREE.Mesh(new THREE.PlaneGeometry(82, BARRAGEM.larg + 0.6).rotateX(-Math.PI / 2), matLamina);
  lamina.position.set(bx, yL, bz);
  lamina.renderOrder = 2;
  cena.add(lamina);
  // borda da água entrando (lado de cima) com a mesma altura
  const borda = new THREE.Mesh(new THREE.PlaneGeometry(82, yL - AGUA_ACIMA + 0.1), matLamina);
  borda.position.set(bx, (yL + AGUA_ACIMA) / 2, bz + meia + 0.3);
  cena.add(borda);

  // queda d'água
  const texQueda = texturaAgua(true);
  texQueda.repeat.set(5, 1);
  const altQueda = BARRAGEM.topo + BARRAGEM.lamina - AGUA_ABAIXO;
  const queda = new THREE.Mesh(new THREE.PlaneGeometry(80, altQueda + 0.4),
    new THREE.MeshLambertMaterial({ map: texQueda, emissive: '#5a8fa3', emissiveIntensity: 0.5, transparent: true, opacity: 0.96, side: THREE.DoubleSide, depthWrite: false }));
  queda.position.set(bx, AGUA_ABAIXO + altQueda / 2, bz - meia - 0.8);
  queda.rotation.x = 0.3;
  cena.add(queda);

  // espuma na base da queda
  const espumas = [];
  const matEspuma = new THREE.MeshLambertMaterial({ color: '#ffffff', transparent: true, opacity: 0.8 });
  const geoEspuma = new THREE.IcosahedronGeometry(1, 0);
  const r = rng(42);
  for (let i = 0; i < 110; i++) {
    const m = new THREE.Mesh(geoEspuma, matEspuma);
    const s = 0.5 + r() * 1.1;
    m.scale.set(s * 1.6, s * 0.5, s);
    m.position.set(bx - 38 + r() * 76, AGUA_ABAIXO + 0.05, bz - meia - 2 - r() * 5);
    m.userData = { fase: r() * 6.28, base: m.position.y };
    cena.add(m);
    espumas.push(m);
  }

  // as "pedrinhas": pedras no rio abaixo da barragem
  for (let i = 0; i < 70; i++) {
    const z = bz - meia - 6 - r() * 90;
    const x = rioX(z) + (r() - 0.5) * 40;
    const s = 0.6 + r() * 2.2;
    cons.add(PECA.pedra, r() < 0.5 ? '#6e675d' : '#857c6e', x, AGUA_ABAIXO - 0.2, z, { sx: s * 1.3, sy: s * 0.7, sz: s, ry: r() * 6 });
  }

  placa(cena, ['BARRAGEM DAS PEDRINHAS', 'Rio Jaguaribe'], bx - 54, bz + 9, 0, { w: 9, h: 2.6, fundo: '#7a4a1e' });
  placa(cena, ['BARRAGEM DAS PEDRINHAS', 'Rio Jaguaribe'], bx + 54, bz - 9, Math.PI, { w: 9, h: 2.6, fundo: '#7a4a1e' });

  // ---------- Pontes ----------
  // dir = direção do comprimento; o piso faz um arco (sem degrau nas cabeceiras), montado em pedaços inclinados.
  // A pontezinha da Ilha é estreita e não tem guarda-corpo (só um meio-fio baixo)
  for (const p of PONTES) {
    const [ux, uz] = p.dir;
    const em = (ao, at) => [p.x + ux * ao - uz * at, p.z + uz * ao + ux * at];
    const ry = Math.atan2(-uz, ux); // peças com o comprimento (sx) ao longo de dir
    const esp = p.semGuarda ? 0.45 : 1.2;
    const N = Math.max(6, Math.round(p.comp / 6)), passo = p.comp / N;
    for (let i = 0; i < N; i++) {
      const a0 = -p.comp / 2 + i * passo, a1 = a0 + passo, y0 = alturaPonte(p, a0), y1 = alturaPonte(p, a1);
      const [cx, cz] = em((a0 + a1) / 2, 0), incl = Math.atan2(y1 - y0, passo), ym = (y0 + y1) / 2;
      const L = Math.hypot(passo, y1 - y0) + 0.05;
      cons.add(PECA.caixa, p.semGuarda ? '#a9a49a' : '#b9b5ab', cx, ym - esp + (p.semGuarda ? 0.07 : -0.12), cz, { sx: L, sy: esp, sz: p.larg, ry, rz: incl }); // 12 cm abaixo: o asfalto passa por cima
      for (const s of [-1, 1]) {
        const [gx, gz] = em((a0 + a1) / 2, s * (p.larg / 2 - (p.semGuarda ? 0.12 : 0.3)));
        if (p.semGuarda) cons.add(PECA.caixa, '#cfcabd', gx, ym - 0.02, gz, { sx: L, sy: 0.14, sz: 0.24, ry, rz: incl });
        else cons.add(PECA.caixa, '#d8d4ca', gx, ym - 0.05, gz, { sx: L, sy: 1.15, sz: 0.4, ry, rz: incl });
      }
    }
    if (!p.semGuarda) for (const s of [-1, 1]) { // parede de colisão do guarda-corpo
      if (Math.abs(ux) > 0.999 || Math.abs(uz) > 0.999) {
        const [ax, az] = em(-p.comp / 2, s * (p.larg / 2 - 0.3)), [bx, bz] = em(p.comp / 2, s * (p.larg / 2 - 0.3));
        addCaixa(Math.min(ax, bx) - 0.25, Math.min(az, bz) - 0.25, Math.max(ax, bx) + 0.25, Math.max(az, bz) + 0.25);
      } else for (let a = -p.comp / 2; a < p.comp / 2; a += 0.6) { // ponte diagonal: pedacinhos
        const [cx, cz] = em(a + 0.3, s * (p.larg / 2 - 0.25));
        addCaixa(cx - 0.3, cz - 0.3, cx + 0.3, cz + 0.3);
      }
    }
    for (let i = -p.comp / 2 + 12; i <= p.comp / 2 - 12; i += 15) { // pilares
      const [cx, cz] = em(i, 0);
      const h = alturaTerreno(cx, cz), y = alturaPonte(p, i) - esp;
      if (h < y - 0.5) cons.add(PECA.cilindro, '#9c988f', cx, h - 1, cz, { sx: p.semGuarda ? 0.4 : 1.3, sy: y - h + 1, sz: p.semGuarda ? 0.4 : 1.3 });
    }
    if (p.nome) {
      const [sx, sz] = em(-p.comp / 2 - 8, -p.larg / 2 - 4);
      placa(cena, [p.nome], sx, sz, ry, { w: 8, h: 1.4 });
    }
  }

  let t = 0;
  return function atualizar(dt) {
    t += dt;
    texRio.offset.set(Math.sin(t * 0.1) * 0.05, -t * 0.05);
    texLamina.offset.y = -t * 0.9; // correnteza atravessando a passagem (sul → norte)
    texQueda.offset.y = t * 1.4;
    for (const e of espumas) e.position.y = e.userData.base + Math.sin(t * 3 + e.userData.fase) * 0.12;
  };
}
