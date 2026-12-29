// Partículas: poeira, fumaça de pneu e faíscas de batida
import * as THREE from 'three';

const MAX = 1400;

export function criarParticulas(cena) {
  const pos = new Float32Array(MAX * 3), cor = new Float32Array(MAX * 3), alfa = new Float32Array(MAX), tam = new Float32Array(MAX);
  const vel = new Float32Array(MAX * 3), vida = new Float32Array(MAX), vidaMax = new Float32Array(MAX), cresce = new Float32Array(MAX), grav = new Float32Array(MAX);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('cor', new THREE.BufferAttribute(cor, 3));
  g.setAttribute('alfa', new THREE.BufferAttribute(alfa, 1));
  g.setAttribute('tam', new THREE.BufferAttribute(tam, 1));
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { escala: { value: innerHeight / 2 }, luz: { value: 1 } }, // luz: de noite a poeira e a fumaça escurecem; fogo e faísca não
    vertexShader: `
      attribute vec3 cor; attribute float alfa, tam; varying vec3 vCor; varying float vAlfa, vGiro;
      uniform float escala, luz;
      void main(){ float fogo = step(0.5, cor.r - cor.b); vCor = cor * mix(luz, 1.0, fogo); vAlfa = alfa * mix(0.6, 1.0, fogo); vGiro = dot(cor, vec3(7.0)) + float(gl_VertexID) * 1.7; vec4 mv = modelViewMatrix * vec4(position,1.0);
        gl_PointSize = tam * escala / -mv.z; vAlfa *= smoothstep(0.5, 2.6, -mv.z); gl_Position = projectionMatrix * mv; }`, // colada na câmera a poeira some (não tapa a visão)
    fragmentShader: `
      varying vec3 vCor; varying float vAlfa, vGiro;
      void main(){ vec2 q = gl_PointCoord - 0.5; float a = atan(q.y, q.x) + vGiro;
        float d = length(q) * (1.0 + 0.16 * sin(a * 3.0) + 0.1 * sin(a * 5.0 + vGiro)); if (d > 0.5) discard; // borda irregular: nuvem, não bola
        float k = smoothstep(0.5, 0.0, d); gl_FragColor = vec4(vCor * (0.8 + 0.3 * k), vAlfa * k * (1.6 - 0.6 * k)); }`,
  });
  const pts = new THREE.Points(g, m);
  pts.frustumCulled = false;
  cena.add(pts);
  let prox = 0;
  const c = new THREE.Color();

  const emitir = (x, y, z, vx, vy, vz, corHex, duracao, tamanho, aumento = 1, gravidade = 0) => {
    const i = prox; prox = (prox + 1) % MAX;
    pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z;
    vel[i * 3] = vx; vel[i * 3 + 1] = vy; vel[i * 3 + 2] = vz;
    c.set(corHex); cor[i * 3] = c.r; cor[i * 3 + 1] = c.g; cor[i * 3 + 2] = c.b;
    vida[i] = vidaMax[i] = duracao; tam[i] = tamanho; cresce[i] = aumento; grav[i] = gravidade;
  };

  const api = {
    poeira(x, y, z, forca = 1) {
      for (let k = 0; k < 2; k++) emitir(x + (Math.random() - 0.5) * 0.6, y + 0.2, z + (Math.random() - 0.5) * 0.6,
        (Math.random() - 0.5) * 1.5, 0.6 + Math.random() * 0.8, (Math.random() - 0.5) * 1.5, '#c8a67a', 1.2 + Math.random() * 0.6, 0.9 * forca, 2.2, -0.3);
    },
    agua(x, y, z, forca = 1) {
      const n = Math.round(5 + forca * 16); for (let k = 0; k < n; k++) { const a = Math.random() * 6.28, v = (0.4 + Math.random()) * (0.6 + forca); emitir(x + Math.cos(a) * 0.25, y + 0.05, z + Math.sin(a) * 0.25, Math.cos(a) * v, (1 + Math.random() * 2) * (0.6 + forca * 0.8), Math.sin(a) * v, '#dcebf0', 0.45 + Math.random() * 0.35, 0.16 + 0.14 * forca, 1.2, 9); }
    },
    fumaca(x, y, z) {
      emitir(x + (Math.random() - 0.5) * 0.3, y + 0.15, z + (Math.random() - 0.5) * 0.3,
        (Math.random() - 0.5) * 0.8, 0.8 + Math.random() * 0.6, (Math.random() - 0.5) * 0.8, '#e8e8e8', 1.4 + Math.random() * 0.5, 0.8, 3, -0.4);
    },
    // fumacinha que sai do cano e lasca de reboco (ou terra) onde a bala bate
    fumacaTiro(x, y, z, dx, dy, dz) { const v = 0.5 + Math.random() * 1.3; emitir(x + dx * 0.08, y + dy * 0.08, z + dz * 0.08, dx * v + (Math.random() - 0.5) * 0.25, dy * v + 0.25, dz * v + (Math.random() - 0.5) * 0.25, '#c9c9c6', 0.35 + Math.random() * 0.45, 0.1, 5, -0.25); },
    lasca(x, y, z, nx, ny, nz, terra, k = 1) { const L = Math.hypot(nx, ny, nz) || 1; nx /= L; ny /= L; nz /= L; for (let i = 0; i < 7 * k; i++) { const v = 1 + Math.random() * 3; emitir(x + nx * 0.04, y + ny * 0.04, z + nz * 0.04, nx * v + (Math.random() - 0.5) * 2, ny * v + 0.8 + Math.random() * 1.6, nz * v + (Math.random() - 0.5) * 2, terra ? '#8f7a5c' : ['#d9d0c0', '#b7ab98', '#8c8072'][i % 3], 0.35 + Math.random() * 0.3, 0.035 + Math.random() * 0.035, 0, 9); } for (let i = 0; i < 2; i++) emitir(x + nx * 0.06, y + ny * 0.06, z + nz * 0.06, nx * (0.5 + i * 0.5), 0.35 + ny * 0.5, nz * (0.5 + i * 0.5), terra ? '#b39a74' : '#cfc6b6', 0.5 + Math.random() * 0.3, 0.16 * Math.sqrt(k), 3.2, -0.1); },
    faiscas(x, y, z, forca) {
      const n = Math.min(40, 8 + forca * 2);
      for (let k = 0; k < n; k++) {
        const a = Math.random() * Math.PI * 2, v = 3 + Math.random() * 6;
        emitir(x, y, z, Math.cos(a) * v, 2 + Math.random() * 5, Math.sin(a) * v, Math.random() < 0.5 ? '#ffd166' : '#ff9f1c', 0.35 + Math.random() * 0.3, 0.18, 0.5, 14);
      }
      for (let k = 0; k < 6; k++) api.poeira(x, y - 0.3, z, 1.2);
    },
    // cacos de vidro, farol e plástico que voam na batida
    cacos(x, y, z, n) {
      for (let k = 0; k < n; k++) { const a = Math.random() * Math.PI * 2, v = 1.5 + Math.random() * 5; emitir(x, y + Math.random() * 0.4, z, Math.cos(a) * v, 1.5 + Math.random() * 3.5, Math.sin(a) * v, ['#dfeef2', '#a9c6cf', '#e8f4f6', '#2a2b2e', '#8c2020'][k % 5], 0.7 + Math.random() * 0.5, 0.07 + Math.random() * 0.06, 0, 12); }
      for (let k = 0; k < 3; k++) api.fumaca(x, y, z);
    },
    fogo(x, y, z, forca = 1) {
      emitir(x + (Math.random() - 0.5) * 1.2, y, z + (Math.random() - 0.5) * 1.2, (Math.random() - 0.5) * 0.8, 2 + Math.random() * 2, (Math.random() - 0.5) * 0.8,
        Math.random() < 0.5 ? '#ffb020' : '#ff5a10', 0.5 + Math.random() * 0.4, 1.1 * forca, 1.5, -2);
    },
    // labareda do escapamento: língua de fogo curta para trás e um pouco de fumaça
    chama(x, y, z, dx, dz, k = 1) {
      for (let i = 0; i < 9 * k; i++) { const v = 1 + Math.random() * 7 * k; emitir(x + dx * i * 0.03, y, z + dz * i * 0.03, dx * v + (Math.random() - 0.5) * 0.7, 0.2 + Math.random() * 0.6, dz * v + (Math.random() - 0.5) * 0.7, ['#fff1a8', '#ffb020', '#ff5a10'][i % 3], 0.1 + Math.random() * 0.12, 0.3 + 0.25 * k, 1.5, -1); }
      api.fumaca(x + dx * 0.3, y, z + dz * 0.3);
    },
    fumacaPreta(x, y, z) {
      emitir(x + (Math.random() - 0.5) * 0.6, y, z + (Math.random() - 0.5) * 0.6, (Math.random() - 0.5) * 0.6, 1.4 + Math.random(), (Math.random() - 0.5) * 0.6,
        Math.random() < 0.5 ? '#2a2a2a' : '#4a4a4a', 2.2 + Math.random(), 1.2, 2.5, -0.6);
    },
    explosao(x, y, z) {
      for (let k = 0; k < 70; k++) {
        const a = Math.random() * Math.PI * 2, v = 4 + Math.random() * 10, up = 3 + Math.random() * 9;
        emitir(x, y, z, Math.cos(a) * v, up, Math.sin(a) * v, ['#fff1a8', '#ffb020', '#ff5a10', '#d62828'][k % 4], 0.6 + Math.random() * 0.6, 1.6 + Math.random() * 1.4, 3, 4);
      }
      for (let k = 0; k < 40; k++) {
        const a = Math.random() * Math.PI * 2, v = 2 + Math.random() * 5;
        emitir(x, y + 1, z, Math.cos(a) * v, 2 + Math.random() * 4, Math.sin(a) * v, '#3a3a3a', 2.5 + Math.random() * 1.5, 2.5, 4, -0.5);
      }
      api.faiscas(x, y + 0.5, z, 30);
    },
    // cartucho da bala: pula para o lado e cai
    capsula(x, y, z, lx, lz, cor) { emitir(x, y, z, lx * (1.4 + Math.random() * 0.7), 1.6 + Math.random() * 0.7, lz * (1.4 + Math.random() * 0.7), cor, 0.6, 0.045, 0, 9); },
    // ferimento: jato na direção da pancada, gotas que caem e deixam mancha
    ferida(x, y, z, dx = 0, dz = 0, forca = 1) {
      const n = Math.round(9 * forca);
      for (let k = 0; k < n; k++) { const v = 1.2 + Math.random() * 3.2 * forca; emitir(x, y, z, dx * v + (Math.random() - 0.5) * 1.5, 0.4 + Math.random() * 1.9, dz * v + (Math.random() - 0.5) * 1.5, Math.random() < 0.5 ? '#5c0808' : '#7d0f0f', 0.4 + Math.random() * 0.35, 0.07 + Math.random() * 0.08, 0.4, 10); }
      emitir(x, y, z, dx * 0.8, 0.3, dz * 0.8, '#6e0b0b', 0.28, 0.34 * Math.sqrt(forca), 2.2, 1); // névoa
    },
    // acerto em gente: borrifo vermelho-escuro curto (sem exagero)
    sangue(x, y, z, dx = 0, dz = 0, forca = 1) {
      const n = Math.round(5 * forca);
      for (let k = 0; k < n; k++) emitir(x, y, z, dx * 2 + (Math.random() - 0.5) * 1.6, 0.5 + Math.random() * 1.5, dz * 2 + (Math.random() - 0.5) * 1.6,
        Math.random() < 0.5 ? '#6e0b0b' : '#8f1414', 0.35 + Math.random() * 0.25, 0.12 + Math.random() * 0.08, 0.6, 9);
    },
    respingo(x, y, z) {
      emitir(x + (Math.random() - 0.5) * 3, y, z + (Math.random() - 0.5) * 1.5, (Math.random() - 0.5) * 1.5, 1.5 + Math.random() * 2, 1 + Math.random() * 1.5, '#e6f4fa', 0.9, 0.5, 1.8, 6);
    },
    luz(v) { m.uniforms.luz.value = v; },
    atualizar(dt) {
      for (let i = 0; i < MAX; i++) {
        if (vida[i] <= 0) { alfa[i] = 0; continue; }
        vida[i] -= dt;
        vel[i * 3 + 1] -= grav[i] * dt;
        pos[i * 3] += vel[i * 3] * dt; pos[i * 3 + 1] += vel[i * 3 + 1] * dt; pos[i * 3 + 2] += vel[i * 3 + 2] * dt;
        vel[i * 3] *= 1 - dt * 1.5; vel[i * 3 + 2] *= 1 - dt * 1.5;
        const t = vida[i] / vidaMax[i];
        alfa[i] = Math.min(1, t * 2) * 0.75;
        tam[i] += cresce[i] * dt * 0.5;
      }
      g.attributes.position.needsUpdate = true;
      g.attributes.alfa.needsUpdate = true;
      g.attributes.tam.needsUpdate = true;
      g.attributes.cor.needsUpdate = true;
      m.uniforms.escala.value = innerHeight / 2;
    },
  };
  return api;
}
