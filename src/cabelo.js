// Cabelo e barba do jogador (Parte 54). A pessoa vem com um corte só; aqui o couro cabeludo é repintado na textura da cabeça
// (dá para fazer degradê de verdade) e o volume é feito de "cascas": várias camadas finas da própria cabeça, furadas por fio.
// Espaço da cabeça no modelo: x = lado, -y = frente, z = altura (queixo 0,72 · boca 0,76 · olho 0,84 · linha do cabelo 0,92 · topo ~0,98), em metros.
import * as THREE from 'three';

const sm = (a, b, x) => { const u = Math.max(0, Math.min(1, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
// cada corte: s = quanto de cabelo pintado na pele (0 careca, 1 fechado) e L = comprimento do fio em metros
const topo = (z) => sm(0.918, 0.952, z), frente = (y) => sm(0.045, -0.06, y);
export const CABELOS = [
  { id: 'natural', nome: 'Do jeito que é', preco: 15 },
  { id: 'degrade', nome: 'Degradê', preco: 25, s: (x, y, z) => 0.06 + 0.92 * sm(0.80, 0.905, z), L: (x, y, z) => 0.015 * topo(z) },
  { id: 'social', nome: 'Social', preco: 20, s: () => 0.92, L: (x, y, z) => 0.006 + topo(z) * (0.012 + 0.008 * frente(y)) },
  { id: 'topete', nome: 'Topete', preco: 30, s: (x, y, z) => 0.35 + 0.6 * sm(0.82, 0.9, z), L: (x, y, z) => 0.003 + topo(z) * (0.014 + 0.032 * frente(y)), tomba: [0, -0.35, 0.75] },
  { id: 'moicano', nome: 'Moicano', preco: 30, s: (x, y, z) => 0.3 + 0.7 * sm(0.034, 0.02, Math.abs(x)), L: (x, y, z) => 0.05 * sm(0.03, 0.012, Math.abs(x)) * sm(0.77, 0.86, z), tomba: [0, -0.1, 0.5] },
  { id: 'cacheado', nome: 'Cacheado', preco: 30, s: () => 1, L: (x, y, z) => 0.014 + 0.026 * topo(z), crespo: true },
  { id: 'black', nome: 'Black power', preco: 40, s: () => 1, L: (x, y, z) => 0.03 + 0.03 * sm(0.84, 0.93, z), crespo: true },
  { id: 'raspado', nome: 'Máquina zero', preco: 15, s: () => 0.55 },
  { id: 'careca', nome: 'Careca', preco: 15, s: () => 0.05 },
];
const bigode = (a, z) => sm(0.037, 0.026, a) * sm(0.7715, 0.7745, z) * sm(0.788, 0.784, z), boca = (a, z) => sm(0.9, 1.15, Math.hypot(a / 0.031, (z - 0.761) / 0.0105));
const cheia = (x, y, z) => { const a = Math.abs(x), q = 0.768 + Math.min(1.2, a / 0.082) ** 2 * 0.044, pe = 0.704 + sm(-0.085, 0, y) * 0.034; return Math.max(bigode(a, z), sm(q + 0.004, q - 0.005, z)) * sm(pe, pe + 0.012, z) * sm(0.012, 0.0, y) * boca(a, z); };
export const BARBAS = [
  { id: 'nenhuma', nome: 'Sem barba', preco: 10 },
  { id: 'rala', nome: 'Barba rala', preco: 10, m: cheia, s: 0.42 },
  { id: 'bigode', nome: 'Bigode', preco: 15, m: (x, y, z) => bigode(Math.abs(x), z), s: 0.9, L: 0.006 },
  { id: 'cavanhaque', nome: 'Cavanhaque', preco: 15, m: (x, y, z) => { const a = Math.abs(x); return Math.max(bigode(a, z), sm(0.036, 0.027, a) * sm(0.775, 0.77, z)) * boca(a, z) * sm(0.706, 0.716, z); }, s: 0.9, L: 0.009 },
  { id: 'cheia', nome: 'Barba cheia', preco: 20, m: cheia, s: 0.95, L: 0.013 },
];
export const CORES = [
  { id: 'natural', nome: 'Natural', preco: 0, c: [56, 38, 29] }, { id: 'preto', nome: 'Preto', preco: 15, c: [20, 18, 19] }, { id: 'castanho', nome: 'Castanho', preco: 20, c: [84, 50, 28] },
  { id: 'loiro', nome: 'Luzes loiras', preco: 35, c: [178, 132, 66] }, { id: 'platinado', nome: 'Nevado', preco: 40, c: [226, 220, 204] }, { id: 'ruivo', nome: 'Ruivo', preco: 30, c: [134, 52, 22] }, { id: 'azul', nome: 'Azul', preco: 40, c: [32, 74, 168] },
];

const CAMADAS = 14;
let fios = null;
function texturaDeFios() { // altura de cada fio: a camada k só aparece onde o fio é mais alto que ela. R = liso, G = crespo
  if (fios) return fios; const n = 256, d = new Uint8Array(n * n * 4); let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const pinta = (canal, qtd, r0, r1, h0) => { for (let i = 0; i < qtd; i++) { const cx = r() * n, cy = r() * n, R = r0 + r() * (r1 - r0), h = h0 + (1 - h0) * r(), k = Math.ceil(R); for (let b = -k; b <= k; b++) for (let a = -k; a <= k; a++) { const D = Math.hypot(a, b) / R; if (D > 1) continue; const o = ((((cy | 0) + b + n) % n) * n + (((cx | 0) + a + n) % n)) * 4 + canal; d[o] = Math.max(d[o], 255 * h * (1 - D * D * 0.75)); } } };
  pinta(0, 5200, 1.2, 2.4, 0.45); pinta(1, 1500, 3.5, 7.5, 0.82); for (let i = 3; i < d.length; i += 4) d[i] = 255;
  fios = new THREE.DataTexture(d, n, n); fios.wrapS = fios.wrapT = THREE.RepeatWrapping; fios.magFilter = THREE.LinearFilter; fios.minFilter = THREE.LinearMipmapLinearFilter; fios.generateMipmaps = true; fios.anisotropy = 4; fios.needsUpdate = true; return fios;
}

export function criarVisual(p, leve = false) {
  let H = null, F = null; p.modelo.traverse((m) => { if (!m.isMesh) return; if (/head/.test(m.material.name)) H = m; else if (/opacity/.test(m.material.name)) F = m; }); if (!H) return null;
  const N = leve ? 512 : 1024, g = H.geometry, P = g.attributes.position, U = g.attributes.uv, No = g.attributes.normal, I = g.index;
  const cv = document.createElement('canvas'); cv.width = cv.height = N; const cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(H.material.map.image, 0, 0, N, N); const orig = cx.getImageData(0, 0, N, N), O = orig.data;
  // onde fica, na cabeça, cada ponto da textura
  const pos = new Float32Array(N * N * 3), tem = new Uint8Array(N * N);
  for (let t = 0; t < I.count; t += 3) {
    const [a, b, c] = [I.getX(t), I.getX(t + 1), I.getX(t + 2)], ax = U.getX(a) * N, ay = U.getY(a) * N, bx = U.getX(b) * N, by = U.getY(b) * N, kx = U.getX(c) * N, ky = U.getY(c) * N, D = (by - ky) * (ax - kx) + (kx - bx) * (ay - ky); if (Math.abs(D) < 1e-6) continue;
    const x0 = Math.max(0, Math.floor(Math.min(ax, bx, kx)) - 1), x1 = Math.min(N - 1, Math.ceil(Math.max(ax, bx, kx)) + 1), y0 = Math.max(0, Math.floor(Math.min(ay, by, ky)) - 1), y1 = Math.min(N - 1, Math.ceil(Math.max(ay, by, ky)) + 1);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const u = ((by - ky) * (x + 0.5 - kx) + (kx - bx) * (y + 0.5 - ky)) / D, v = ((ky - ay) * (x + 0.5 - kx) + (ax - kx) * (y + 0.5 - ky)) / D, w = 1 - u - v, dentro = u >= 0 && v >= 0 && w >= 0; if (!dentro && (tem[y * N + x] === 2 || u < -0.25 || v < -0.25 || w < -0.25)) continue; const i = y * N + x; tem[i] = dentro ? 2 : 1; pos[i * 3] = P.getX(a) * u + P.getX(b) * v + P.getX(c) * w; pos[i * 3 + 1] = P.getY(a) * u + P.getY(b) * v + P.getY(c) * w; pos[i * 3 + 2] = P.getZ(a) * u + P.getZ(b) * v + P.getZ(c) * w; }
  }
  // couro cabeludo = parte escura acima da testa, em volta da orelha e na nuca (sobrancelha e olho ficam de fora)
  let M = new Float32Array(N * N); const lum = (i) => (O[i * 4] * 0.3 + O[i * 4 + 1] * 0.59 + O[i * 4 + 2] * 0.11) / 255, soma = [[0, 0, 0, 0], [0, 0, 0, 0]];
  for (let i = 0; i < N * N; i++) { if (!tem[i]) continue; const x = Math.abs(pos[i * 3]), y = pos[i * 3 + 1], z = pos[i * 3 + 2], l = lum(i); if (z < 0.69) continue;
    const reg = y > 0.03 ? sm(0.735, 0.755, z) : y > -0.035 ? sm(0.79, 0.8, z) : sm(0.888, 0.9, z), orelha = x > 0.085 && y > 0.012 && y < 0.075 && z < 0.87 && !(z > 0.835 && l < 0.33); if (!orelha) M[i] = reg * Math.max(sm(0.52, 0.38, l), z > 0.94 || (y > 0.05 && z > 0.8) ? 1 : 0);
    if (l > 0.5 && z > 0.87 && z < 0.9 && y < -0.05) { const s = soma[0]; s[0] += O[i * 4]; s[1] += O[i * 4 + 1]; s[2] += O[i * 4 + 2]; s[3]++; } if (l > 0.42 && z > 0.7 && z < 0.735 && y > 0.05) { const s = soma[1]; s[0] += O[i * 4]; s[1] += O[i * 4 + 1]; s[2] += O[i * 4 + 2]; s[3]++; } }
  { const q = Math.max(1, N >> 8), borra = (A) => { const B = new Float32Array(N * N); for (const [dx, src, dst] of [[1, A, B], [N, B, A]]) for (let i = 0; i < N * N; i++) { let s = 0, c = 0; for (let k = -q; k <= q; k++) { const j = i + k * dx; if (j >= 0 && j < N * N && tem[j]) { s += src[j]; c++; } } dst[i] = c ? s / c : 0; } }; borra(M); for (let i = 0; i < N * N; i++) M[i] = sm(0.12, 0.55, M[i]); }
  const M2 = new Float32Array(N * N); { const q = Math.round(N / 90), A = new Float32Array(N * N); for (const [dx, src, dst] of [[1, M, A], [N, A, M2]]) for (let i = 0; i < N * N; i++) { if (!tem[i]) continue; let v = 0; for (let k = -q; k <= q; k++) { const j = i + k * dx; if (j >= 0 && j < N * N && src[j] > v) v = src[j] * (1 - Math.abs(k) / (q + 2) * 0.25); } dst[i] = v; } for (let i = 0; i < N * N; i++) { const x = Math.abs(pos[i * 3]), y = pos[i * 3 + 1], z = pos[i * 3 + 2]; if (x > 0.086 && y > 0.015 && y < 0.07 && z < 0.85) M2[i] = M[i]; else M2[i] = sm(0.1, 0.75, M2[i]); } } // um pouco maior: apaga a sombra da raiz em volta do cabelo
  const pele = soma.map((s, k) => (s[3] ? [s[0] / s[3], s[1] / s[3], s[2] / s[3]] : [206, 158, 128])), ruido = new Float32Array(N * N); { let s = 11; for (let i = 0; i < N * N; i++) ruido[i] = (s = (s * 16807) % 2147483647) / 2147483647; }
  const mat = H.material.clone(), tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.flipY = false; tex.anisotropy = 4; tex.wrapS = tex.wrapT = H.material.map.wrapS; mat.map = tex; H.material = mat;
  let matF = null, cvF = null, oF = null; if (F) { cvF = document.createElement('canvas'); cvF.width = cvF.height = 512; const x = cvF.getContext('2d', { willReadFrequently: true }); x.drawImage(F.material.map.image, 0, 0, 512, 512); oF = x.getImageData(0, 0, 512, 512); matF = F.material.clone(); const t = new THREE.CanvasTexture(cvF); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 4; matF.map = t; F.material = matF; }
  const noTexel = (i, A) => A[Math.min(N - 1, Math.floor(U.getY(i) * N)) * N + Math.min(N - 1, Math.floor(U.getX(i) * N))];

  // cascas com os fios
  const mFio = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.62, metalness: 0, side: THREE.DoubleSide }); mFio.onBeforeCompile = (s) => {
    s.uniforms.fios = { value: texturaDeFios() }; s.uniforms.corFio = mFio.userData.cor;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 fio; varying vec4 vFio;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFio = fio;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D fios; uniform vec3 corFio; varying vec4 vFio;').replace('#include <color_fragment>', '#include <color_fragment>\nvec4 tf = texture2D(fios, vFio.xy); float hf = vFio.w > 0.5 ? tf.g : tf.r; if (hf < vFio.z) discard; diffuseColor.rgb = corFio * mix(0.38, 1.2, vFio.z) * (0.68 + 0.64 * fract(hf * 7.0));');
  };
  mFio.userData.cor = { value: new THREE.Color('#221712') };
  let casca = null;
  const fazerCasca = (comp, crespo, tomba) => { // comp(i) = comprimento no vértice i
    if (casca) { casca.removeFromParent(); casca.geometry.dispose(); casca = null; }
    const Lv = new Float32Array(P.count), cr = new Float32Array(P.count); let algum = false; for (let i = 0; i < P.count; i++) { const [l, c] = comp(i); Lv[i] = l; cr[i] = c ? 1 : 0; if (l > 0.0012) algum = true; } if (!algum) return;
    const mapa = new Map(), ids = [], tri = []; for (let t = 0; t < I.count; t += 3) { const v = [I.getX(t), I.getX(t + 1), I.getX(t + 2)]; if (Math.max(Lv[v[0]], Lv[v[1]], Lv[v[2]]) < 0.0012) continue; for (const k of v) { if (!mapa.has(k)) { mapa.set(k, ids.length); ids.push(k); } tri.push(mapa.get(k)); } }
    const n = ids.length, K = leve ? 9 : CAMADAS, ps = new Float32Array(n * K * 3), nr = new Float32Array(n * K * 3), fi = new Float32Array(n * K * 4), si = new Uint16Array(n * K * 4), sw = new Float32Array(n * K * 4), ix = [], SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, T = tomba || [0, 0, 0];
    for (let k = 0; k < K; k++) { const f = (k + 0.6) / K; for (let j = 0; j < n; j++) { const i = ids[j], o = k * n + j, x = P.getX(i), y = P.getY(i), z = P.getZ(i), nx = No.getX(i), ny = No.getY(i), nz = No.getZ(i), l = Lv[i]; let dx = nx + T[0] * f, dy = ny + T[1] * f, dz = nz + T[2] * f; const q = Math.hypot(dx, dy, dz) || 1;
      ps.set([x + dx / q * l * f, y + dy / q * l * f, z + dz / q * l * f], o * 3); nr.set([nx, ny, nz], o * 3);
      let a = x, b = y - 0.02, c = z - 0.87; const m = Math.abs(a) + Math.abs(b) + Math.abs(c) || 1; a /= m; b /= m; if (c < 0) { const a2 = (1 - Math.abs(b)) * (a < 0 ? -1 : 1), b2 = (1 - Math.abs(a)) * (b < 0 ? -1 : 1); a = a2; b = b2; } // desdobra a cabeça num quadrado, sem emenda no topo
      fi.set([a * 3.1, b * 3.1, l > 0.0012 ? f : 2, cr[i]], o * 4); for (let w = 0; w < 4; w++) { si[o * 4 + w] = SI.getComponent(i, w); sw[o * 4 + w] = SW.getComponent(i, w); } }
      for (const t of tri) ix.push(k * n + t); }
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(ps, 3)); G.setAttribute('normal', new THREE.BufferAttribute(nr, 3)); G.setAttribute('fio', new THREE.BufferAttribute(fi, 4)); G.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); G.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); G.setIndex(ix); G.computeBoundingSphere(); G.boundingSphere.radius *= 1.6;
    casca = new THREE.SkinnedMesh(G, mFio); casca.name = 'casca'; casca.bind(H.skeleton, H.bindMatrix); casca.frustumCulled = false; casca.receiveShadow = true; H.parent.add(casca); casca.position.copy(H.position); casca.quaternion.copy(H.quaternion); casca.scale.copy(H.scale);
  };

  const estado = { cabelo: 'natural', barba: 'nenhuma', cor: 'natural' };
  const aplicar = (v) => {
    Object.assign(estado, v); const C = CABELOS.find((q) => q.id === estado.cabelo) || CABELOS[0], B = BARBAS.find((q) => q.id === estado.barba) || BARBAS[0], K = CORES.find((q) => q.id === estado.cor) || CORES[0], cor = K.c, nat = C.id === 'natural', tinge = K.id !== 'natural';
    const im = cx.createImageData(N, N), D = im.data; D.set(O);
    for (let i = 0; i < N * N; i++) {
      if (!tem[i]) continue; const o = i * 4, x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2], m = M[i]; if (z < 0.69) continue;
      if ((nat ? m : M2[i]) > 0.01) {
        if (nat) { if (tinge) { const l = Math.min(1.5, lum(i) / 0.2); for (let k = 0; k < 3; k++) D[o + k] += (cor[k] * (0.35 + 0.6 * l) - D[o + k]) * m; } }
        else { const t = sm(-0.06, 0.09, y), s = Math.min(1, C.s(x, y, z)) , a = s >= 0.9 ? 0.93 : s * (0.55 + 0.75 * ruido[i]), b = 0.95 + 0.07 * ruido[(i * 7) % (N * N)]; const m2 = M2[i], ah = Math.min(0.97, a * 0.9) * m; for (let k = 0; k < 3; k++) { const p0 = (pele[0][k] + (pele[1][k] - pele[0][k]) * t * 0.7) * b, q = p0 + (cor[k] * 0.62 - p0) * ah; D[o + k] += (q - D[o + k]) * m2; } }
      }
      if (B.m && y < 0.02 && z < 0.85) { const q = B.m(x, y, z) * B.s; if (q > 0.01) { const a = Math.min(0.94, q * (B.s > 0.8 ? 0.9 + 0.1 * ruido[i] : 0.45 + 0.8 * ruido[i])); for (let k = 0; k < 3; k++) D[o + k] += (cor[k] * 0.62 - D[o + k]) * a; } }
    }
    cx.putImageData(im, 0, 0); tex.needsUpdate = true;
    if (F) { F.visible = nat; if (nat) { const x = cvF.getContext('2d'), q = x.createImageData(512, 512); q.data.set(oF.data); if (tinge) for (let i = 0; i < q.data.length; i += 4) { const l = Math.min(1.7, (q.data[i] * 0.3 + q.data[i + 1] * 0.59 + q.data[i + 2] * 0.11) / 45); for (let k = 0; k < 3; k++) q.data[i + k] = Math.min(255, cor[k] * (0.3 + 0.62 * l)); } x.putImageData(q, 0, 0); matF.map.needsUpdate = true; } }
    mFio.userData.cor.value.setRGB(cor[0] / 255, cor[1] / 255, cor[2] / 255, THREE.SRGBColorSpace);
    fazerCasca((i) => { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); if (z < 0.69) return [0, 0]; const b = B.L && y < 0.02 && z < 0.85 ? B.m(x, y, z) * B.L : 0, c = C.L ? noTexel(i, M) * C.L(x, y, z) : 0; return c > b ? [c, C.crespo] : [b, 0]; }, C.crespo, C.tomba);
  };
  return { estado, aplicar };
}
