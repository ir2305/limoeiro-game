// Vegetação: árvore, flamboyant, palmeira-imperial, carnaúba e moita.
// A copa é feita de "cartões" com desenho de folhas recortadas (como nos jogos): parece folha de verdade,
// balança no vento e usa bem menos triângulos que as bolas de antes.
import { F, em } from './esticar.js';
const solto = (x, z, f) => em([x - 0.5, x + 0.5, z - 0.5, z + 0.5], f); // planta com medida antiga: anda inteira
import * as THREE from 'three';
import { rng } from './util.js';
import { luzDoCeu } from './ambiente.js';
import { chao } from './terreno.js';
import { addCaixa } from './colisao.js';
import { sombraRedonda } from './sombras.js';
import { PECA } from './construtor.js';

const uVento = { value: 0 };
export function vento(t) { uVento.value = t; }

// ---------- desenho das folhas (4 quadros: ramo, flores, folha de palmeira, leque da carnaúba) ----------
function textura(N) {
  const c = document.createElement('canvas'); c.width = c.height = N;
  const g = c.getContext('2d', { willReadFrequently: true }), r = rng(77), Q = N / 2, k = Q / 256;
  const quadro = (qx, qy, f) => { g.save(); g.beginPath(); g.rect(qx * Q + 1, qy * Q + 1, Q - 2, Q - 2); g.clip(); g.translate(qx * Q, qy * Q); g.scale(k, k); f(); g.restore(); };
  const folha = (x, y, L, w, a, cor) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = cor; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(L * 0.45, -w, L, 0); g.quadraticCurveTo(L * 0.45, w, 0, 0); g.fill(); g.restore(); };
  const verde = (l) => `rgb(${Math.round(l * (0.8 + r() * 0.16))},${Math.round(l)},${Math.round(l * (0.55 + r() * 0.12))})`;
  quadro(0, 0, () => { // ramo cheio de folhas pequenas: escuras atrás, claras na frente
    for (let i = 0; i < 430; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * 96; folha(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, 20 + r() * 14, 6 + r() * 3.5, a + (r() - 0.5) * 2, verde(95 + i / 430 * 130 + r() * 25)); }
  });
  quadro(1, 0, () => { // cacho de flores
    for (let i = 0; i < 90; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * 100; folha(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, 22, 6, a, 'rgb(70,92,48)'); }
    for (let i = 0; i < 260; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * 104, l = 150 + r() * 105; g.fillStyle = `rgb(${l | 0},${l | 0},${l * 0.95 | 0})`; g.beginPath(); for (let p = 0; p < 4; p++) { const b = p * 1.57 + i; g.ellipse(128 + Math.cos(a) * d + Math.cos(b) * 5, 128 + Math.sin(a) * d + Math.sin(b) * 5, 6.5, 4.2, b, 0, 7); } g.fill(); }
  });
  quadro(0, 1, () => { // folha de palmeira: nervura no meio e folíolos caindo dos dois lados (a base fica embaixo)
    g.strokeStyle = 'rgb(170,175,110)'; g.lineWidth = 5; g.beginPath(); g.moveTo(128, 254); g.lineTo(128, 6); g.stroke();
    for (let y = 244; y > 4; y -= 3.2) { const t = (250 - y) / 246, L = 118 * Math.pow(Math.sin(Math.PI * Math.min(1, t * 0.86 + 0.12)), 0.7); for (const s of [-1, 1]) { const a = s > 0 ? -0.55 - t * 0.35 : Math.PI + 0.55 + t * 0.35; folha(128, y, L * (0.86 + r() * 0.16), 3.6, a + (r() - 0.5) * 0.14, verde(120 + r() * 110)); } }
  });
  quadro(1, 1, () => { // leque da carnaúba
    for (let i = 0; i < 46; i++) { const a = -Math.PI / 2 + (i / 45 - 0.5) * 4.3; folha(128, 168, 112 + r() * 34, 6.4, a + (r() - 0.5) * 0.05, verde(125 + (i % 3) * 32 + r() * 40)); }
    g.fillStyle = 'rgb(150,165,95)'; g.fillRect(125, 168, 6, 86);
  });
  g.fillStyle = 'rgb(120,140,70)'; g.fillRect(0, 0, 10 * k, 10 * k); // quadradinho cheio, para o miolo escuro da copa
  // onde é transparente, pinta de verde (senão a borda da folha fica com contorno preto)
  const d = g.getImageData(0, 0, N, N).data;
  for (let i = 0; i < d.length; i += 4) if (d[i + 3] < 8) { const fl = (i / 4) % N >= Q && i / 4 / N < Q; d[i] = fl ? 190 : 118; d[i + 1] = fl ? 190 : 140; d[i + 2] = fl ? 180 : 74; }
  const t = new THREE.DataTexture(new Uint8Array(d.buffer.slice(0)), N, N); t.colorSpace = THREE.SRGBColorSpace;
  t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true;
  return t;
}

// a luz usa a direção da copa (não a do cartão): a árvore fica redonda e macia, sem cartão preto do lado de trás
// de longe a árvore é uma foto; no meio do caminho as duas se misturam em pontinhos, uma sumindo e a outra aparecendo
export const uFaixa = { value: new THREE.Vector2(120, 150) };
export const PONTOS = 'float pontinho() { return fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715)))); }';
export function luzDeFolha(mat, N, balanco = 0.05, some = false) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uVento = uVento;
    if (some) { sh.uniforms.uFaixa = uFaixa; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform vec2 uFaixa; varying float vFoto;').replace('#include <fog_vertex>', '#include <fog_vertex>\nvFoto = smoothstep(uFaixa.x, uFaixa.y, length(worldPosition.xz - cameraPosition.xz));').replace('#include <worldpos_vertex>', 'vec4 worldPosition = modelMatrix * vec4(transformed, 1.0);');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vFoto; ' + PONTOS).replace('#include <map_fragment>', 'if (vFoto > 0.0 && pontinho() < vFoto) discard;\n#include <map_fragment>'); }
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uVento;')
      .replace('#include <project_vertex>', `#ifdef USE_INSTANCING
          vec3 vw = (instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz; float vk = position.y;
        #else
          vec3 vw = position; float vk = 1.0;
        #endif
        transformed.xz += vk * ${balanco.toFixed(3)} * vec2(sin(uVento * 1.4 + vw.x * 0.4 + vw.y), cos(uVento * 1.1 + vw.z * 0.4 + vw.y * 0.7));
        #include <project_vertex>`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <map_fragment>', `#include <map_fragment>
        { vec2 q = vMapUv * ${N.toFixed(1)}, a = dFdx(q), b = dFdy(q); diffuseColor.a *= 1.0 + max(0.0, 0.5 * log2(max(dot(a, a), dot(b, b)))) * 0.35; // de longe a copa não fica rala
          vec3 fN = normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition))); diffuseColor.a *= smoothstep(0.03, 0.22, abs(dot(fN, normalize(vViewPosition)))); } // cartão visto de quina some`)
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal); nonPerturbedNormal = normal;');
  };
  return luzDoCeu(mat);
}
export function materialCopa(leve) {
  const N = leve ? 512 : 1024;
  return luzDeFolha(new THREE.MeshStandardMaterial({ map: textura(N), vertexColors: true, alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.85, metalness: 0, envMapIntensity: 0.6 }), N, 0.05, true);
}

// ---------- a foto das árvores (Parte 71) ----------
// Tira 8 fotos em volta de cada copa, com as próprias folhas do jogo, e guarda todas numa imagem só.
export function fotoDasArvores(renderer, mapa, leve) {
  const V = 8, L = FOTOS.length, Q = leve ? 64 : 128, W = V * Q, A = 2048 / 128 * Q; void A; const Hh = Math.pow(2, Math.ceil(Math.log2(L))) * Q, alvo = new THREE.WebGLRenderTarget(W, Hh, { depthBuffer: true }), cena = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 20);
  const mat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { m: { value: mapa } }, vertexShader: 'attribute float sombra; varying vec2 vU; varying float vS; void main() { vU = uv; vS = sombra; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform sampler2D m; varying vec2 vU; varying float vS; void main() { vec4 c = texture2D(m, vU); if (c.a < 0.42) discard; vec3 k = c.rgb * vS; gl_FragColor = vec4(mix(k * 12.92, 1.055 * pow(k, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, k)), 1.0); }' });
  const medidas = [], antes = renderer.getRenderTarget(), cor = renderer.getClearColor(new THREE.Color()), alfa = renderer.getClearAlpha(), auto = renderer.autoClear; renderer.setRenderTarget(alvo); renderer.setClearColor('#000000', 0); renderer.clear(); renderer.autoClear = false;
  FOTOS.forEach((geo, n) => {
    const P = geo.attributes.position; let r = 0, y0 = 1e9, y1 = -1e9; for (let i = 0; i < P.count; i++) { r = Math.max(r, Math.hypot(P.getX(i), P.getZ(i))); y0 = Math.min(y0, P.getY(i)); y1 = Math.max(y1, P.getY(i)); }
    r *= 1.02; const cy = (y0 + y1) / 2, h = (y1 - y0) / 2 * 1.02; medidas.push({ r, h, cy }); Object.assign(cam, { left: -r, right: r, top: h, bottom: -h }); cam.updateProjectionMatrix(); const M = new THREE.Mesh(geo, mat); M.frustumCulled = false; cena.add(M);
    for (let v = 0; v < V; v++) { const a = v * Math.PI * 2 / V; cam.position.set(Math.cos(a) * 8, cy, Math.sin(a) * 8); cam.lookAt(0, cy, 0); alvo.viewport.set(v * Q, n * Q, Q, Q); alvo.scissor.set(v * Q, n * Q, Q, Q); alvo.scissorTest = true; renderer.setRenderTarget(alvo); renderer.render(cena, cam); }
    cena.remove(M);
  });
  const px = new Uint8Array(W * Hh * 4); renderer.readRenderTargetPixels(alvo, 0, 0, W, Hh, px); renderer.setRenderTarget(antes); renderer.setClearColor(cor, alfa); renderer.autoClear = auto; alvo.dispose(); mat.dispose();
  // no transparente vai a cor média da copa, senão a borda fica preta quando a foto diminui
  for (let n = 0; n < L; n++) for (let v = 0; v < V; v++) { const s = [0, 0, 0]; let k = 0; const cada = (f) => { for (let y = n * Q; y < (n + 1) * Q; y++) for (let x = v * Q; x < (v + 1) * Q; x++) f((y * W + x) * 4); }; cada((i) => { if (px[i + 3] > 9) { k++; s[0] += px[i]; s[1] += px[i + 1]; s[2] += px[i + 2]; } }); cada((i) => { if (px[i + 3] <= 9) for (let u = 0; u < 3; u++) px[i + u] = s[u] / (k || 1); }); }
  const t = new THREE.DataTexture(px, W, Hh); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.needsUpdate = true;
  const f = new THREE.MeshStandardMaterial({ map: t, vertexColors: true, alphaTest: 0.42, roughness: 0.85, metalness: 0, envMapIntensity: 0.6, side: THREE.DoubleSide });
  f.onBeforeCompile = (sh) => {
    sh.uniforms.uFaixa = uFaixa;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform vec2 uFaixa; attribute vec4 dado; varying float vFoto; varying vec2 vQ; varying vec3 vLado, vOlha;')
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(0.0, 1.0, 0.0);')
      .replace('#include <begin_vertex>', `int qv = gl_VertexID & 3; vQ = vec2(qv == 1 || qv == 2 ? 1.0 : -1.0, qv > 1 ? 1.0 : -1.0);
        vec2 dv = cameraPosition.xz - position.xz; float dd = max(length(dv), 0.01); dv /= dd; vFoto = smoothstep(uFaixa.x, uFaixa.y, dd); vOlha = vec3(dv.x, 0.0, dv.y); vLado = vec3(dv.y, 0.0, -dv.x);
        float vista = mod(floor((atan(dv.y, dv.x) + dado.z) / ${(Math.PI * 2 / V).toFixed(6)} + 0.5), ${V}.0);
        vec3 transformed = position; if (vFoto > 0.0) transformed += vLado * vQ.x * dado.x + vec3(0.0, vQ.y * dado.y, 0.0);
        vMapUv = (vec2(vista, dado.w) + 0.5 + vQ * 0.485) / vec2(${V}.0, ${(Hh / Q).toFixed(1)});`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vFoto; varying vec2 vQ; varying vec3 vLado, vOlha; ' + PONTOS)
      .replace('#include <map_fragment>', `if (vFoto < 1.0 && pontinho() >= vFoto) discard;
        #include <map_fragment>
        { vec2 q = vMapUv * vec2(${W}.0, ${Hh}.0), a = dFdx(q), b = dFdy(q); diffuseColor.a *= 1.0 + max(0.0, 0.5 * log2(max(dot(a, a), dot(b, b)))) * 0.35; diffuseColor.rgb *= 1.1; }`)
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n{ vec3 nw = vLado * vQ.x + vec3(0.0, vQ.y * 1.1 + 0.32, 0.0) + vOlha * sqrt(max(0.05, 1.0 - dot(vQ, vQ))); normal = normalize((viewMatrix * vec4(nw, 0.0)).xyz); nonPerturbedNormal = normal; }');
  };
  luzDoCeu(f); f.userData.medidas = medidas; f.userData.faixa = uFaixa; return f;
}

// ---------- formas prontas (raio 1) ----------
const QD = { ramo: [0, 0], flor: [0.5, 0], palma: [0, 0.5], leque: [0.5, 0.5] };
class Forma {
  constructor() { this.p = []; this.n = []; this.u = []; this.s = []; this.i = []; }
  v(x, y, z, nx, ny, nz, u, v, s) { this.p.push(x, y, z); const L = Math.hypot(nx, ny, nz) || 1; this.n.push(nx / L, ny / L, nz / L); this.u.push(u, v); this.s.push(s); return this.s.length - 1; }
  fim() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('sombra', new THREE.Float32BufferAttribute(this.s, 1)); g.setIndex(this.i); return g; }
}
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _d = new THREE.Vector3(), _o = new THREE.Vector3();
function copa(sem, n, { quadro = 'ramo', chato = 0.78, ymin = -0.35, ymax = 1, tam = 1.02, miolo = true, dentro = 0.66 } = {}) {
  const r = rng(sem), F = new Forma(), [qu, qv] = QD[quadro];
  for (let k = 0; k < n; k++) {
    const y = ymin + (ymax - ymin) * ((k + 0.5) / n), a = k * 2.39996 + r() * 0.6, h = Math.sqrt(Math.max(0, 1 - y * y));
    _d.set(Math.cos(a) * h, y, Math.sin(a) * h);
    const rho = dentro + r() * 0.16; _o.set(_d.x * rho, _d.y * rho * chato, _d.z * rho);
    // plano do cartão: virado para fora, com um tombo ao acaso
    _a.set(_d.x + (r() - 0.5) * 1.3, _d.y + (r() - 0.5) * 1.3 + 0.2, _d.z + (r() - 0.5) * 1.3).normalize();
    _b.set(r() - 0.5, r() - 0.5, r() - 0.5).cross(_a).normalize(); const c = new THREE.Vector3().crossVectors(_a, _b), t = tam * (0.42 + r() * 0.14);
    const ids = [];
    for (const [x, yy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const px = _o.x + (_b.x * x + c.x * yy) * t, py = _o.y + (_b.y * x + c.y * yy) * t, pz = _o.z + (_b.z * x + c.z * yy) * t;
      const luz = 0.5 + 0.5 * Math.min(1, Math.max(0, (py / chato + 0.75) / 1.45));
      ids.push(F.v(px, py, pz, px, py * 1.2 + 0.32, pz, qu + (x * 0.485 + 0.5) * 0.5, qv + (yy * 0.485 + 0.5) * 0.5, luz * (0.92 + r() * 0.12)));
    }
    F.i.push(ids[0], ids[1], ids[2], ids[0], ids[2], ids[3]);
  }
  if (miolo) { // miolo escuro: não dá para ver o céu pelo meio da copa
    const g = new THREE.IcosahedronGeometry(0.62, 0), P = g.attributes.position, b0 = F.s.length;
    for (let i = 0; i < P.count; i++) F.v(P.getX(i), P.getY(i) * chato, P.getZ(i), P.getX(i), P.getY(i) + 0.3, P.getZ(i), 0.004, 0.004, 0.42), F.i.push(b0 + i);
  }
  return F.fim();
}
// palmeira: folhas compridas em arco, dobradas em V no meio
function coroaPalmeira(sem, n) {
  const r = rng(sem), F = new Forma(), S = 4;
  for (let k = 0; k < n; k++) {
    const a = k * 2.39996 + r() * 0.4, el = 1.15 - (k / n) * 1.5 + (r() - 0.5) * 0.2, L = 0.95 + r() * 0.15, dx = Math.cos(a), dz = Math.sin(a), lx = -dz, lz = dx;
    let x = 0, y = 0, e = el; let ant = null;
    for (let s = 0; s <= S; s++) {
      const t = s / S, w = 0.2, cai = 0.07 + 0.05 * t, px = dx * x, pz = dz * x, up = Math.cos(e), v = QD.palma[1] + 0.497 - t * 0.49, sm = 0.62 + 0.38 * t;
      const nx = -dx * Math.sin(e), nz = -dz * Math.sin(e);
      const ids = [F.v(px + lx * w, y - cai, pz + lz * w, nx + lx * 0.5, up + 0.3, nz + lz * 0.5, 0.004, v, sm), F.v(px, y, pz, nx, up + 0.3, nz, 0.25, v, sm), F.v(px - lx * w, y - cai, pz - lz * w, nx - lx * 0.5, up + 0.3, nz - lz * 0.5, 0.496, v, sm)];
      if (ant) for (const q of [0, 1]) F.i.push(ant[q], ant[q + 1], ids[q], ids[q], ant[q + 1], ids[q + 1]);
      ant = ids; x += Math.cos(e) * L / S; y += Math.sin(e) * L / S; e -= 0.5 + 0.12 * s;
    }
  }
  return F.fim();
}
// carnaúba: bola de leques espetados para todo lado
function coroaCarnauba(sem, n) {
  const r = rng(sem), F = new Forma();
  for (let k = 0; k < n; k++) {
    const y = -0.45 + 1.4 * (k + 0.5) / n, a = k * 2.39996 + r() * 0.5, h = Math.sqrt(Math.max(0.02, 1 - Math.min(1, y * y)));
    _d.set(Math.cos(a) * h, y, Math.sin(a) * h).normalize();
    _b.set(r() - 0.5, (r() - 0.5) * 0.6, r() - 0.5).cross(_d).normalize(); const L = 1.0 + r() * 0.15, w = 0.52, ids = [], m = y < 0 ? 0.62 : 0.95;
    for (const [x, t] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) {
      const px = _d.x * L * t + _b.x * w * x, py = _d.y * L * t + _b.y * w * x - 0.12 * t * t, pz = _d.z * L * t + _b.z * w * x;
      ids.push(F.v(px, py, pz, px, py + 0.45, pz, 0.75 + x * 0.246, 0.996 - t * 0.49, (0.6 + 0.4 * t) * m));
    }
    F.i.push(ids[0], ids[1], ids[2], ids[0], ids[2], ids[3]);
  }
  return F.fim();
}
const ARV = [1, 2, 3, 4].map((s) => copa(s * 13, 20)), ARV_D = [1, 2, 3].map((s) => copa(s * 31, 16, { miolo: false, tam: 0.7, dentro: 0.84 }));
const FLA = [5, 6].map((s) => copa(s * 17, 16, { chato: 0.5, ymin: -0.25, tam: 1.05 })), FLO = [7, 8].map((s) => copa(s * 19, 18, { quadro: 'flor', chato: 0.52, ymin: 0.0, miolo: false, tam: 0.85, dentro: 0.76 }));
const PAL = [9, 10].map((s) => coroaPalmeira(s * 7, 15)), CAR = [11, 12, 13].map((s) => coroaCarnauba(s * 5, 17));
const MOI = [14, 15].map((s) => copa(s * 3, 8, { chato: 0.8, ymin: 0, tam: 1.25, miolo: false, dentro: 0.4 }));
const FLOR = copa(99, 7, { quadro: 'flor', chato: 0.7, ymin: 0, tam: 1.2, miolo: false, dentro: 0.4 });

const FOTOS = [...ARV, ...FLA, ...FLO, ...PAL, ...CAR, ...MOI, FLOR]; FOTOS.forEach((g, i) => { g.userData.foto = i; });

const gastar = (r, n) => { for (let i = 0; i < n; i++) r(); }; // mantém o sorteio do resto da cidade igual
const de = (l, r) => l[Math.floor(r() * l.length) % l.length];

export function arvoreRedonda(cons, x, z, r, s = 1, h0) { if (F.on && !F.q) return solto(x, z, () => arvoreRedonda(cons, x, z, r, s, h0));
  const h = h0 ?? chao(x, z).h, tronco = 2.2 * s + r() * 1.2, inc = (r() - 0.5) * 0.12;
  const cor = ['#97ba5e', '#a6c869', '#86aa58'][Math.floor(r() * 3)], raio = (2.2 + r() * 1.4) * s, g = r() * 6.28;
  cons.add(PECA.cilindroFino, '#6b5038', x, h, z, { sx: 0.24 * s, sy: tronco + raio * 0.5, sz: 0.24 * s, rz: inc });
  cons.add(PECA.cilindroFino, '#5f4631', x, h - 0.05, z, { sx: 0.34 * s, sy: 0.7, sz: 0.34 * s });
  for (let i = 0; i < 3; i++) { const a = g + i * 2.1; cons.add(PECA.cilindroFino, '#5e4430', x, h + tronco * 0.75, z, { sx: 0.1 * s, sy: raio * 0.9, sz: 0.1 * s, rx: Math.sin(a) * 0.8, rz: Math.cos(a) * 0.8, det: true }); }
  const cy = h + tronco + raio * 0.62, o = { sx: raio * 1.12, sy: raio * 1.08, sz: raio * 1.12, ry: g, mat: 'copa' };
  cons.add(de(ARV, r), cor, x, cy, z, o);
  cons.add(de(ARV_D, r), cor, x, cy, z, { ...o, ry: g + 1, det: true });
  gastar(r, 106);
  addCaixa(x - 0.4 * s, z - 0.4 * s, x + 0.4 * s, z + 0.4 * s);
  sombraRedonda(x, z, raio * 1.1);
}
// Nim podado redondo na calçada: tronco escuro que abre em dois e copa cheia, baixa e larga
export function nim(cons, x, z, r, h) { if (F.on && !F.q) return solto(x, z, () => nim(cons, x, z, r, h)); if (h === undefined) h = chao(x, z).h; // sem altura, a árvore sumia
  const t = 2 + r() * 0.6, q = 1.55 + r() * 0.75, g = r() * 6.28, cor = ['#7fa84a', '#8db552', '#74a046', '#9cc05c'][Math.floor(r() * 4)];
  cons.add(PECA.cilindroFino, '#4d3a2b', x, h, z, { sx: 0.15, sy: t + 0.4, sz: 0.15, rz: (r() - 0.5) * 0.16 });
  for (const s of [-1, 1]) cons.add(PECA.cilindroFino, '#4d3a2b', x, h + t * 0.72, z, { sx: 0.08, sy: q, sz: 0.08, rx: Math.cos(g) * 0.7 * s, rz: Math.sin(g) * 0.7 * s, det: true });
  cons.add(de(ARV, r), cor, x, h + t + q * 0.62, z, { sx: q * 1.08, sy: q * 0.8, sz: q * 1.08, ry: g, mat: 'copa' });
  cons.add(PECA.caixa, '#8a7a5e', x, h - 0.1, z, { sx: 0.9, sy: 0.17, sz: 0.9 });
  addCaixa(x - 0.2, z - 0.2, x + 0.2, z + 0.2); sombraRedonda(x, z, q);
}
// Flamboyant: copa larga e baixa, verde por baixo e coberta de flor vermelha
export function flamboyant(cons, x, z, r, h0) { if (F.on && !F.q) return solto(x, z, () => flamboyant(cons, x, z, r, h0));
  const h = h0 ?? chao(x, z).h, t = 2.6 + r() * 0.8, raio = 3.4 + r() * 1.2, g = r() * 6.28;
  cons.add(PECA.cilindroFino, '#6a5140', x, h, z, { sx: 0.3, sy: t + 1.4, sz: 0.3 });
  for (let i = 0; i < 4; i++) { const a = g + i * 1.57; cons.add(PECA.cilindroFino, '#604838', x, h + t * 0.8, z, { sx: 0.12, sy: raio * 0.7, sz: 0.12, rx: Math.sin(a) * 1.05, rz: Math.cos(a) * 1.05 }); }
  const o = { sx: raio * 1.2, sy: raio * 1.2, sz: raio * 1.2, ry: g, mat: 'copa' };
  cons.add(de(FLA, r), '#93b45c', x, h + t + 1.5, z, o);
  cons.add(de(FLO, r), '#f04a26', x, h + t + 1.7, z, { ...o, ry: g + 2 });
  gastar(r, 28);
  addCaixa(x - 0.4, z - 0.4, x + 0.4, z + 0.4);
  sombraRedonda(x, z, raio * 1.2);
}
// palmeira-imperial: tronco cinza alto e liso
export function palmeira(cons, x, z, r, h0) { if (F.on && !F.q) return solto(x, z, () => palmeira(cons, x, z, r, h0));
  const h = h0 ?? chao(x, z).h, alt = 10 + r() * 3;
  cons.add(PECA.cilindro, '#b9b3a6', x, h, z, { sx: 0.3, sy: alt, sz: 0.3 });
  cons.add(PECA.cilindro, '#c7c0b1', x, h, z, { sx: 0.42, sy: 1, sz: 0.42 });
  cons.add(PECA.cilindro, '#6f9148', x, h + alt, z, { sx: 0.27, sy: 1.7, sz: 0.27 });
  coroaDePalmeira(cons, x, h + alt + 1.5, z, r, 4.4);
  gastar(r, 20);
  addCaixa(x - 0.35, z - 0.35, x + 0.35, z + 0.35);
  sombraRedonda(x, z, 2.6);
}
export function coroaDePalmeira(cons, x, y, z, r, L = 3.6) { cons.add(de(PAL, r), '#9cbd62', x, y, z, { sx: L, sy: L, sz: L, ry: r() * 6.28, mat: 'copa' }); }
// Carnaúba: a palmeira típica do Vale do Jaguaribe
export function carnauba(cons, x, z, r, h0) { if (F.on && !F.q) return solto(x, z, () => carnauba(cons, x, z, r, h0));
  const h = h0 ?? chao(x, z).h, alt = 7 + r() * 6, incl = (r() - 0.5) * 0.15;
  cons.add(PECA.cilindroFino, '#8a7760', x, h, z, { sx: 0.2, sy: alt, sz: 0.2, rz: incl });
  cons.add(PECA.cilindroFino, '#6d5c48', x, h, z, { sx: 0.27, sy: 1.6, sz: 0.27, rz: incl });
  cons.add(de(CAR, r), r() < 0.5 ? '#a6c078' : '#b3c886', x - Math.sin(incl) * alt, h + Math.cos(incl) * alt, z, { sx: 2.3, sy: 2.2, sz: 2.3, ry: r() * 6.28, mat: 'copa' });
  gastar(r, 15);
  addCaixa(x - 0.3, z - 0.3, x + 0.3, z + 0.3);
  sombraRedonda(x, z, 2.2);
}
export function moita(cons, x, z, r) { if (F.on && !F.q) return solto(x, z, () => moita(cons, x, z, r));
  const h = chao(x, z).h, s = 0.7 + r() * 0.9, i = Math.floor(r() * 3);
  cons.add(MOI[i % 2], ['#98a55e', '#a9b56e', '#8a9a55'][i], x, h, z, { sx: s * 1.25, sy: s * 1.15, sz: s * 1.1, ry: x * 7.3 + z, mat: 'copa' });
}
export function flores(cons, cor, x, y, z, s = 0.8) { cons.add(FLOR, cor, x, y, z, { sx: s, sy: s, sz: s, ry: x * 3.1 + z, mat: 'copa' }); }
export const FOLHAGEM = MOI; // para vasos e canteiros

// ---------- plantas do sertão (Parte 36) ----------
// Juazeiro: copa larga, fechada e verde-escura o ano todo, quase encostando no chão
export function juazeiro(cons, x, z, r, s = 1) { if (F.on && !F.q) return solto(x, z, () => juazeiro(cons, x, z, r, s));
  const h = chao(x, z).h, q = (2.9 + r() * 1.3) * s, t = 1.7 + r() * 0.6, g = r() * 6.28, cor = ['#6f9a46', '#668f42', '#7aa34e'][Math.floor(r() * 3)];
  cons.add(PECA.cilindroFino, '#5d4a38', x, h, z, { sx: 0.3 * s, sy: t + q * 0.4, sz: 0.3 * s, rz: (r() - 0.5) * 0.2 }); cons.add(PECA.cilindroFino, '#5d4a38', x, h + t * 0.6, z, { sx: 0.16, sy: q * 0.8, sz: 0.16, rx: 0.7, ry: g });
  cons.add(de(ARV, r), cor, x, h + t + q * 0.42, z, { sx: q * 1.25, sy: q * 0.82, sz: q * 1.2, ry: g, mat: 'copa' }); addCaixa(x - 0.4, z - 0.4, x + 0.4, z + 0.4); sombraRedonda(x, z, q * 1.2);
}
// Algaroba: dois ou três troncos tortos e copa rala, achatada, verde-amarelada
export function algaroba(cons, x, z, r) { if (F.on && !F.q) return solto(x, z, () => algaroba(cons, x, z, r));
  const h = chao(x, z).h, q = 2.4 + r() * 1.2, t = 2 + r() * 0.8, g = r() * 6.28; for (let i = 0; i < 3; i++) { const a = g + i * 2.1; cons.add(PECA.cilindroFino, '#6b5846', x, h - 0.1, z, { sx: 0.13, sy: t + 1, sz: 0.13, rx: Math.sin(a) * 0.38, rz: Math.cos(a) * 0.38, det: i === 2 }); }
  cons.add(de(FLA, r), r() < 0.5 ? '#a9ad62' : '#9aa75c', x, h + t + 0.7, z, { sx: q * 1.15, sy: q * 0.9, sz: q * 1.05, ry: g, mat: 'copa' }); addCaixa(x - 0.25, z - 0.25, x + 0.25, z + 0.25); sombraRedonda(x, z, q);
}
// Jurema e marmeleiro: arbusto alto de galho cinza saindo do chão
export function jurema(cons, x, z, r) { if (F.on && !F.q) return solto(x, z, () => jurema(cons, x, z, r));
  const h = chao(x, z).h, s = 1.2 + r() * 0.9, g = r() * 6.28; for (let i = 0; i < 4; i++) { const a = g + i * 1.57; cons.add(PECA.cilindroFino, '#81715f', x, h - 0.1, z, { sx: 0.05, sy: s * 0.95, sz: 0.05, rx: Math.sin(a) * 0.5, rz: Math.cos(a) * 0.5, det: i > 1 }); }
  cons.add(MOI[Math.floor(r() * 2)], ['#8f9650', '#a39f5a', '#7f8d48', '#b0a267'][Math.floor(r() * 4)], x, h + s * 0.45, z, { sx: s * 1.35, sy: s * 1.35, sz: s * 1.25, ry: g, mat: 'copa' });
}
// Mandacaru: coluna de gomos com braços que sobem
export function mandacaru(cons, x, z, r, s = 1, vaso = false) { if (F.on && !F.q) return solto(x, z, () => mandacaru(cons, x, z, r, s, vaso));
  const h = chao(x, z).h, a0 = (2.6 + r() * 1.6) * s, cor = r() < 0.5 ? '#5f8450' : '#6b8f58', g = r() * 6.28; if (vaso) cons.add(PECA.tambor, '#b5613c', x, h, z, { sx: 0.32, sy: 0.4, sz: 0.32 });
  cons.add(PECA.oito, cor, x, h, z, { sx: 0.17 * s, sy: a0, sz: 0.17 * s, ry: g }); const n = 2 + Math.floor(r() * 3);
  for (let i = 0; i < n; i++) { const a = g + i * 6.28 / n, y = a0 * (0.3 + r() * 0.25), d = (0.38 + r() * 0.15) * s, bx = x + Math.cos(a) * d, bz = z + Math.sin(a) * d; cons.add(PECA.caixa, cor, x + Math.cos(a) * d / 2, h + y, z + Math.sin(a) * d / 2, { sx: d, sy: 0.17 * s, sz: 0.17 * s, ry: -a }); cons.add(PECA.oito, cor, bx, h + y, bz, { sx: 0.12 * s, sy: a0 * (0.35 + r() * 0.3), sz: 0.12 * s, ry: a }); }
  addCaixa(x - 0.25 * s, z - 0.25 * s, x + 0.25 * s, z + 0.25 * s);
}
// Palma forrageira: raquetes verdes, uma saindo da outra
export function palma(cons, x, z, r) { if (F.on && !F.q) return solto(x, z, () => palma(cons, x, z, r));
  for (let k = 0; k < 3; k++) { const px = x + (r() - 0.5) * 2.4, pz = z + (r() - 0.5) * 2.4, h = chao(px, pz).h, g = r() * 6.28; let y = h - 0.05; for (let i = 0; i < 3; i++) { const q = 0.34 - i * 0.05; cons.add(PECA.bola, ['#7f9f5a', '#8aab62', '#769653'][i], px + (r() - 0.5) * 0.3 * i, y + q, pz + (r() - 0.5) * 0.3 * i, { sx: q, sy: q * 1.35, sz: 0.07, ry: g + i * 0.9, rz: (r() - 0.5) * 0.7 }); y += q * 1.6; } }
}
export function coqueiro(cons, x, z, r) { if (F.on && !F.q) return solto(x, z, () => coqueiro(cons, x, z, r));
  const h = chao(x, z).h, a = 7 + r() * 3.5, inc = (r() - 0.5) * 0.34; cons.add(PECA.cilindroFino, '#94846e', x, h, z, { sx: 0.17, sy: a, sz: 0.17, rz: inc }); cons.add(PECA.cilindroFino, '#7d6d58', x, h, z, { sx: 0.27, sy: 0.8, sz: 0.27, rz: inc });
  const tx = x - Math.sin(inc) * a, ty = h + Math.cos(inc) * a; coroaDePalmeira(cons, tx, ty, z, r, 3.3); for (let i = 0; i < 3; i++) cons.add(PECA.bola, '#86924a', tx + Math.cos(i * 2.1) * 0.28, ty - 0.35, z + Math.sin(i * 2.1) * 0.28, { sx: 0.16, sy: 0.19, sz: 0.16, det: true }); addCaixa(x - 0.25, z - 0.25, x + 0.25, z + 0.25); sombraRedonda(x, z, 2.3);
}
export function bananeira(cons, x, z, r) { if (F.on && !F.q) return solto(x, z, () => bananeira(cons, x, z, r));
  for (let k = 0; k < 3; k++) { const px = x + (r() - 0.5) * 1.7, pz = z + (r() - 0.5) * 1.7, h = chao(px, pz).h, a = 1.5 + r() * 0.9; cons.add(PECA.cilindroFino, '#8d9a5a', px, h, pz, { sx: 0.13, sy: a, sz: 0.13 }); cons.add(de(PAL, r), '#a7cf62', px, h + a, pz, { sx: 1.5, sy: 1.9, sz: 1.5, ry: r() * 6.28, mat: 'copa' }); } sombraRedonda(x, z, 1.5);
}
// Aguapé: folhas redondas boiando e umas flores lilás
export function aguape(cons, x, y, z, r) {
  for (let i = 0; i < 6; i++) cons.add(PECA.disco, ['#5f8f3f', '#6fa04a', '#7bab55'][i % 3], x + (r() - 0.5) * 4, y + 0.02 + i * 0.008, z + (r() - 0.5) * 6, { sx: 0.7 + r() * 0.9, sy: 0.09, sz: 0.9 + r() * 1.1, ry: r() * 6 });
  const px = x + (r() - 0.5) * 2, pz = z + (r() - 0.5) * 3; cons.add(MOI[0], '#8fbf5c', px, y - 0.05, pz, { sx: 1.1, sy: 0.4, sz: 1.3, ry: r() * 6, mat: 'copa' }); if (r() < 0.6) flores(cons, '#b08ad6', px, y + 0.25, pz, 0.5);
}
