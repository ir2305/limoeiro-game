// Gráficos: céu realista, reflexos, brilho do sol, cores de cinema e texturas
import { uRelevo } from './desgaste.js';
import * as THREE from 'three';
import { EffectComposer } from '../lib/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from '../lib/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from '../lib/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from '../lib/jsm/postprocessing/OutputPass.js';
import { ShaderPass } from '../lib/jsm/postprocessing/ShaderPass.js';
import { GTAOPass } from '../lib/jsm/postprocessing/GTAOPass.js';
import { rng } from './util.js';
import { uAmb, sombraBarata } from './ambiente.js';

// ---------- Texturas feitas no código (sem baixar imagens) ----------
function ruidoRepetivel(n, celulas, seed) {
  const r = rng(seed);
  const g = [];
  for (let i = 0; i < celulas * celulas; i++) g.push(r());
  const v = (x, y) => g[((y % celulas + celulas) % celulas) * celulas + ((x % celulas + celulas) % celulas)];
  const out = new Float32Array(n * n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const fx = x / n * celulas, fy = y / n * celulas;
    const ix = Math.floor(fx), iy = Math.floor(fy);
    let tx = fx - ix, ty = fy - iy;
    tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty);
    const a = v(ix, iy), b = v(ix + 1, iy), c = v(ix, iy + 1), d = v(ix + 1, iy + 1);
    out[y * n + x] = (a + (b - a) * tx) + ((c + (d - c) * tx) - (a + (b - a) * tx)) * ty;
  }
  return out;
}

function fbm(n, seed, oitavas = [[4, 0.5], [8, 0.25], [16, 0.15], [64, 0.1]]) {
  const total = new Float32Array(n * n);
  oitavas.forEach(([c, peso], i) => {
    const o = ruidoRepetivel(n, c, seed + i * 17);
    for (let k = 0; k < total.length; k++) total[k] += o[k] * peso;
  });
  return total;
}

function paraTextura(c, repetir = true, cor = true) {
  const t = new THREE.CanvasTexture(c);
  if (repetir) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (cor) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function canvasDe(n, f) {
  const c = document.createElement('canvas');
  c.width = c.height = n;
  const g = c.getContext('2d');
  const img = g.createImageData(n, n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const [r, gg, b] = f(x, y);
    const p = (y * n + x) * 4;
    img.data[p] = r; img.data[p + 1] = gg; img.data[p + 2] = b; img.data[p + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return { c, g };
}

export function criarTexturas() {
  const n = 256;
  const r = rng(11);
  // chão de terra/grama seca
  const fc = fbm(n, 3);
  const chao = canvasDe(n, (x, y) => {
    const v = fc[y * n + x];
    const k = 200 + v * 70 + (r() - 0.5) * 22;
    return [k, k * 0.985, k * 0.94];
  });
  for (let i = 0; i < 260; i++) { // tufos e pedrinhas
    chao.g.fillStyle = r() < 0.6 ? 'rgba(90,110,50,0.35)' : 'rgba(120,100,80,0.4)';
    chao.g.fillRect(r() * n, r() * n, 1 + r() * 2.5, 1 + r() * 2.5);
  }
  // asfalto gasto: agregado, remendos retangulares, rachaduras finas e manchas de óleo
  const N2 = 512;
  const fa = fbm(N2, 5, [[8, 0.35], [32, 0.3], [128, 0.35]]);
  const asf = canvasDe(N2, (x, y) => {
    const k = 200 + fa[y * N2 + x] * 55 + (r() - 0.5) * 46;
    return [k, k, k * 1.02];
  });
  asf.g.filter = 'blur(2px)';
  for (let i = 0; i < 5; i++) { // remendos (asfalto novo um pouco mais escuro)
    asf.g.fillStyle = `rgba(${40 + r() * 20},${40 + r() * 20},44,${0.08 + r() * 0.07})`;
    asf.g.fillRect(r() * N2, r() * N2, 40 + r() * 120, 30 + r() * 80);
  }
  asf.g.filter = 'none';
  asf.g.strokeStyle = 'rgba(35,35,35,0.32)'; asf.g.lineWidth = 1;
  for (let i = 0; i < 12; i++) {
    asf.g.beginPath(); let x = r() * N2, y = r() * N2; asf.g.moveTo(x, y);
    for (let k = 0; k < 10; k++) { x += (r() - 0.5) * 30; y += (r() - 0.5) * 30; asf.g.lineTo(x, y); }
    asf.g.stroke();
  }
  for (let i = 0; i < 8; i++) { // manchas de óleo e de pneu
    const x = r() * N2, y = r() * N2, gr = asf.g.createRadialGradient(x, y, 1, x, y, 12 + r() * 30);
    gr.addColorStop(0, 'rgba(20,20,24,0.35)'); gr.addColorStop(1, 'rgba(20,20,24,0)');
    asf.g.fillStyle = gr; asf.g.fillRect(x - 45, y - 45, 90, 90);
  }
  // calçada de cimento como a das ruas daqui: placas de tom diferente, junta de dilatação, rachadura e areia no canto
  const fcal = fbm(n, 33);
  const cal = canvasDe(N2, (x, y) => {
    const L = N2 / 2, px = Math.floor(x / L), py = Math.floor(y / L), tom = ((px * 5 + py * 3) % 4) * 5;
    const junta = x % L < 3 || y % L < 3, k = junta ? 128 : 186 + tom + (fcal[(y % n) * n + (x % n)] - 0.5) * 46 + ((x * 31 + y * 17) % 13) - 6;
    return [k, k * 0.975, k * 0.92];
  });
  cal.g.strokeStyle = 'rgba(70,60,48,.5)'; for (let i = 0; i < 7; i++) { let x = r() * N2, y = r() * N2; cal.g.lineWidth = 1 + r(); cal.g.beginPath(); cal.g.moveTo(x, y); for (let k = 0; k < 7; k++) { x += (r() - 0.5) * 60; y += (r() - 0.3) * 40; cal.g.lineTo(x, y); } cal.g.stroke(); }
  for (let i = 0; i < 90; i++) { cal.g.fillStyle = `rgba(90,75,55,${0.05 + r() * 0.08})`; cal.g.beginPath(); cal.g.ellipse(r() * N2, r() * N2, 8 + r() * 30, 5 + r() * 18, r() * 3, 0, 7); cal.g.fill(); }
  // estrada de terra
  const ft = fbm(n, 9);
  const terra = canvasDe(n, (x, y) => {
    const k = 195 + ft[y * n + x] * 70 + (r() - 0.5) * 30;
    return [k, k * 0.96, k * 0.9];
  });
  for (let i = 0; i < 400; i++) { terra.g.fillStyle = `rgba(${90 + r() * 60},${70 + r() * 40},50,0.5)`; terra.g.fillRect(r() * n, r() * n, 1 + r() * 2, 1 + r() * 2); }
  // normais da água (ondinhas que se repetem sem emenda)
  const ondas = [];
  for (let i = 0; i < 9; i++) ondas.push([Math.floor(r() * 6) - 3 || 1, Math.floor(r() * 6) + 1, r() * 6.28, 0.4 + r() * 0.6]);
  const alt = (x, y) => ondas.reduce((s, [kx, ky, f, a]) => s + a * Math.sin(Math.PI * 2 * (kx * x + ky * y) / n + f), 0);
  const agua = canvasDe(n, (x, y) => {
    const dx = alt(x + 1, y) - alt(x - 1, y), dy = alt(x, y + 1) - alt(x, y - 1);
    const nx = -dx * 0.5, ny = -dy * 0.5, nz = 1, L = Math.hypot(nx, ny, nz);
    return [(nx / L * 0.5 + 0.5) * 255, (ny / L * 0.5 + 0.5) * 255, (nz / L * 0.5 + 0.5) * 255];
  });
  // reboco das paredes (manchas, pintura gasta e furinhos)
  const fr = fbm(n, 21, [[4, 0.45], [12, 0.3], [40, 0.25]]);
  const reboco = canvasDe(n, (x, y) => {
    const k = 205 + fr[y * n + x] * 50 + (r() - 0.5) * 18;
    return [k, k, k];
  });
  for (let i = 0; i < 140; i++) { reboco.g.fillStyle = `rgba(60,50,40,${0.08 + r() * 0.12})`; reboco.g.fillRect(r() * n, r() * n, 1 + r() * 3, 1 + r() * 3); }
  for (let i = 0; i < 6; i++) { // escorridos de chuva
    reboco.g.fillStyle = 'rgba(70,60,50,0.07)'; reboco.g.fillRect(r() * n, r() * n * 0.3, 2 + r() * 6, 40 + r() * 120);
  }
  return {
    reboco: paraTextura(reboco.c, true, false),
    chao: paraTextura(chao.c), asfalto: paraTextura(asf.c), calcada: paraTextura(cal.c),
    terra: paraTextura(terra.c), aguaNormal: paraTextura(agua.c, true, false),
  };
}

// ---------- Céu, luz e pós-processamento ----------
const Graduacao = {
  uniforms: { tDiffuse: { value: null }, saturacao: { value: 1.14 }, contraste: { value: 1.06 }, vinheta: { value: 0.28 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform float saturacao, contraste, vinheta; varying vec2 vUv;
    void main(){
      vec4 c = texture2D(tDiffuse, vUv);
      float l = dot(c.rgb, vec3(0.299,0.587,0.114));
      c.rgb = mix(vec3(l), c.rgb, saturacao);
      c.rgb = (c.rgb - 0.5) * contraste + 0.5;
      c.rgb *= vec3(1.03, 1.0, 0.96);
      float lum = dot(c.rgb, vec3(0.299, 0.587, 0.114));
      c.rgb = mix(c.rgb, c.rgb * vec3(0.93, 0.98, 1.07), smoothstep(0.45, 0.0, lum) * 0.55);  // sombras puxando pro azul
      c.rgb = mix(c.rgb, c.rgb * vec3(1.06, 1.0, 0.91), smoothstep(0.35, 0.95, lum) * 0.5);   // luz dourada
      vec2 d = vUv - 0.5; c.rgb *= 1.0 - vinheta * dot(d, d) * 2.2;
      gl_FragColor = vec4(clamp(c.rgb, 0.0, 1.0), c.a);
    }`,
};

export function criarGraficos(renderer, cena, camera) {
  // céu do sertão com ciclo de dia e noite
  const dirSol = new THREE.Vector3(-0.5, 0.55, -0.3).normalize();
  const U = {
    topo: { value: new THREE.Color('#1560c8').multiplyScalar(2.1) },
    horizonte: { value: new THREE.Color('#cfe4f2').multiplyScalar(1.7) },
    baixo: { value: new THREE.Color('#b9a27a').multiplyScalar(1.2) },
    sol: { value: new THREE.Vector3().copy(dirSol) },
    corSol: { value: new THREE.Color(1.0, 0.92, 0.75) },
    tamSol: { value: 1 },
    tempo: { value: 0 },
    noite: { value: 0 },
    dia: { value: 1 },
  };
  const criarCeu = () => new THREE.Mesh(new THREE.SphereGeometry(1000, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: U,
    vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_Position = p.xyww; }',
    fragmentShader: `
      uniform vec3 topo, horizonte, baixo, sol, corSol; uniform float tempo, noite, dia, tamSol; varying vec3 vDir;
      float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float ruido(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(h21(i), h21(i + vec2(1,0)), f.x), mix(h21(i + vec2(0,1)), h21(i + vec2(1,1)), f.x), f.y); }
      float fbm(vec2 p){ float v = 0.0, a = 0.5; for (int i = 0; i < 5; i++){ v += a * ruido(p); p *= 2.03; a *= 0.5; } return v; }
      void main(){
        vec3 d = normalize(vDir);
        float h = d.y;
        vec3 c = h > 0.0 ? mix(horizonte, topo, pow(clamp(h, 0.0, 1.0), 0.45)) : mix(horizonte, baixo, clamp(-h * 6.0, 0.0, 1.0));
        float s = max(dot(d, sol), 0.0);
        c += corSol * (pow(s, 900.0 * tamSol) * 40.0 + pow(s, 60.0) * 0.6 * dia + pow(s, 6.0) * 0.18);
        // estrelas
        if (noite > 0.01 && h > 0.0) {
          vec2 g = floor(d.xz / (h + 0.35) * 140.0);
          float e = step(0.9965, h21(g)) * (0.6 + 0.4 * sin(tempo * 3.0 + h21(g + 7.0) * 30.0));
          c += vec3(e) * noite * smoothstep(0.0, 0.25, h) * 1.6;
        }
        // nuvens de algodão (poucas: é o sertão!)
        if (h > 0.02) {
          vec2 uv = d.xz / (h + 0.12) * 1.6 + vec2(tempo * 0.012, tempo * 0.004);
          float n = fbm(uv);
          float nuvem = smoothstep(0.56, 0.78, n) * smoothstep(0.02, 0.22, h);
          float sombra = smoothstep(0.55, 0.95, fbm(uv + vec2(0.08, 0.05)));
          vec3 corNuvem = mix(vec3(1.9, 1.88, 1.85), vec3(1.15, 1.2, 1.3), sombra * 0.7) * mix(0.06, 1.0, dia);
          corNuvem = mix(corNuvem, horizonte * 1.25, (1.0 - dia) * 0.5 * (1.0 - noite));
          c = mix(c, corNuvem, nuvem * 0.92);
        }
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  const ceu = criarCeu();
  ceu.frustumCulled = false;
  cena.add(ceu);

  // reflexos do céu em tudo (vidros, carros, água)
  let pmrem = new THREE.PMREMGenerator(renderer);
  const cenaCeu = new THREE.Scene();
  cenaCeu.add(criarCeu());
  let envAtual = pmrem.fromScene(cenaCeu, 0.02);
  cena.environment = envAtual.texture;

  // névoa exponencial: perto fica limpo, longe a cidade vai sumindo aos poucos no ar quente (ilusão de distância)
  cena.fog = new THREE.FogExp2('#a8c6dc', 0.0019);

  const hemi = new THREE.HemisphereLight('#d6ecff', '#a08a60', 0.4);
  cena.add(hemi);
  const sol = new THREE.DirectionalLight('#ffe7c6', 3.7);
  sol.castShadow = true;
  sol.shadow.mapSize.set(2048, 2048);
  Object.assign(sol.shadow.camera, { left: -90, right: 90, top: 90, bottom: -90, near: 1, far: 450 });
  sol.shadow.bias = -0.0005;
  sol.shadow.normalBias = 0.35;
  cena.add(sol, sol.target);

  // ---------- hora do dia ----------
  const C = (h, k = 1) => new THREE.Color(h).multiplyScalar(k);
  const P = {
    topo: [C('#0a1738', 1.15), C('#27427e', 1.6), C('#1560c8', 2.1)],
    horiz: [C('#22365f', 1.25), C('#ff9550', 1.7), C('#cfe4f2', 1.7)],
    baixo: [C('#141a28', 1.2), C('#6b4a35', 1.2), C('#b9a27a', 1.2)],
    nevoa: [new THREE.Color('#1a2742'), new THREE.Color('#d09a74'), new THREE.Color('#a8c6dc')],
  };
  const tmp = new THREE.Color();
  const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  let ultimoEnv = -1, ultimoPor = -1;
  const estadoHora = { dia: 1, noite: 0 };
  // materiais que acendem de noite (postes e janelas)
  let acesos = null;
  const definirHora = (hora, mats) => {
    if (mats) acesos = mats;
    const ang = ((hora - 6) / 12) * Math.PI;
    const d = new THREE.Vector3(Math.cos(ang) * 0.95, Math.sin(ang), -0.28).normalize();
    const elev = d.y;
    const dia = sm(-0.1, 0.22, elev);
    const por = (1 - sm(0.06, 0.38, elev)) * sm(-0.2, 0.02, elev);
    const noite = 1 - sm(-0.25, -0.02, elev);
    estadoHora.dia = dia; estadoHora.noite = noite;
    const mistura = (arr, out) => out.copy(arr[0]).lerp(arr[2], dia).lerp(arr[1], por * 0.85);
    mistura(P.topo, U.topo.value); mistura(P.horiz, U.horizonte.value); mistura(P.baixo, U.baixo.value);
    mistura(P.nevoa, cena.fog.color);
    U.dia.value = dia; U.noite.value = noite;
    // de dia ilumina o sol; de noite a lua (do lado oposto)
    const lua = elev < -0.04;
    const dl = lua ? d.clone().negate() : d;
    dirSol.copy(dl);
    U.sol.value.copy(dl);
    U.tamSol.value = lua ? 3 : 1;
    U.corSol.value.set(lua ? '#aebfff' : '#fff0c8').lerp(new THREE.Color('#ff7a2e'), lua ? 0 : por);
    if (lua) U.corSol.value.multiplyScalar(0.35);
    // noite de jogo (como no San Andreas): a luz não apaga, ela muda de cor. A lua é forte e azulada
    sol.intensity = lua ? 1.7 * noite : 3.7 * sm(-0.02, 0.25, elev);
    sol.color.set(lua ? '#a9bfff' : '#ffe7c6').lerp(tmp.set('#ff8a45'), lua ? 0 : por * 0.8);
    hemi.intensity = 0.62 - 0.2 * dia;
    hemi.color.set('#e9eef2').lerp(tmp.set('#6f86bd'), 1 - dia);
    hemi.groundColor.set('#a08a60').lerp(tmp.set('#3b3c49'), 1 - dia);
    renderer.toneMappingExposure = 0.62 + (1 - dia) * 0.38;
    if (acesos) {
      acesos.lampada.emissiveIntensity = (1 - dia) * 5;
      acesos.vidro.emissiveIntensity = (1 - dia) * 1.3;
    }
    // luz do céu nas superfícies foscas: média do céu, só um pouco azulada (sombra de rua é cinza-azulada, não azul)
    const cinza = (c, k) => { const l = c.r * 0.2126 + c.g * 0.7152 + c.b * 0.0722; c.r += (l - c.r) * k; c.g += (l - c.g) * k; c.b += (l - c.b) * k; return c; };
    cinza(uAmb.cima.value.copy(U.horizonte.value).lerp(U.topo.value, 0.4), 0.55);
    cinza(uAmb.baixo.value.copy(U.baixo.value).lerp(U.horizonte.value, 0.25), 0.2).multiplyScalar(0.8);
    uAmb.cima.value.multiplyScalar(1 + noite * 1.6); uAmb.baixo.value.multiplyScalar(1 + noite * 1.6); // piso de luz: nenhum canto fica preto
    // atualiza os reflexos do céu quando a luz muda bastante
    if (Math.abs(dia - ultimoEnv) > 0.06 || Math.abs(por - ultimoPor) > 0.08) {
      ultimoEnv = dia; ultimoPor = por;
      const novo = pmrem.fromScene(cenaCeu, 0.02);
      cena.environment = novo.texture;
      envAtual.dispose(); envAtual = novo;
    }
  };

  // pós-processamento: brilho do sol + cores de cinema
  const alvo = new THREE.WebGLRenderTarget(innerWidth, innerHeight, { type: THREE.HalfFloatType, samples: 4 });
  const composer = new EffectComposer(renderer, alvo);
  composer.addPass(new RenderPass(cena, camera));
  // modo ULTRA: sombra de contato nos cantos (oclusão de ambiente)
  const ao = new GTAOPass(cena, camera, innerWidth, innerHeight);
  ao.output = GTAOPass.OUTPUT.Default;
  ao.blendIntensity = 0.85;
  ao.updateGtaoMaterial({ radius: 1.4, distanceExponent: 1.6, thickness: 2.5, scale: 1.2, samples: 12 });
  ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 12 });
  ao.enabled = false;
  composer.addPass(ao);
  const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth / 2, innerHeight / 2), 0.35, 0.5, 2.4);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  composer.addPass(new ShaderPass(Graduacao));

  let qualidade = 'alta';
  const celular = matchMedia('(pointer: coarse)').matches;
  qualidade = celular ? 'leve' : 'alta';
  // chave nova: celulares que tinham salvo "alto" voltam para o leve depois do visual novo
  try { qualidade = localStorage.getItem('limoeiro-qualidade2') || qualidade; } catch (e) { /* sem armazenamento */ }

  const NIVEIS = ['leve', 'alta', 'ultra'];
  sombraBarata();
  let escala = 1; // escala dinâmica da resolução (cai quando o quadro demora)
  if (!NIVEIS.includes(qualidade)) qualidade = 'alta';
  // nitidez cheia de cada qualidade; a escala dinâmica baixa sozinha se o aparelho não der conta
  const nitidez = () => Math.min(devicePixelRatio, qualidade === 'ultra' ? 2 : qualidade === 'alta' ? 1.5 : celular ? 1.35 : 1);
  const aplicar = () => {
    const alta = qualidade !== 'leve', ultra = qualidade === 'ultra';
    renderer.setPixelRatio(nitidez() * escala);
    ao.enabled = ultra; uRelevo.value = alta ? 1 : 0.8;
    const tipoSombra = alta ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap; // no leve usa a sombra de 4 leituras (ambiente.js)
    if (renderer.shadowMap.type !== tipoSombra) { renderer.shadowMap.type = tipoSombra; cena.traverse((o) => { if (o.material) for (const m of [].concat(o.material)) m.needsUpdate = true; }); }
    renderer.setSize(innerWidth, innerHeight);
    composer.setPixelRatio(renderer.getPixelRatio());
    composer.setSize(innerWidth, innerHeight);
    const tam = ultra ? 4096 : alta ? 2048 : celular ? 512 : 1024;
    sol.shadow.mapSize.set(tam, tam);
    const caixa = ultra ? 70 : celular && !alta ? 45 : 90; // no ultra a sombra fica mais nítida perto do jogador
    Object.assign(sol.shadow.camera, { left: -caixa, right: caixa, top: caixa, bottom: -caixa });
    sol.shadow.camera.updateProjectionMatrix();
    bloom.strength = ultra ? 0.45 : 0.35;
    ao.setSize(innerWidth * renderer.getPixelRatio(), innerHeight * renderer.getPixelRatio());
    if (sol.shadow.map) { sol.shadow.map.dispose(); sol.shadow.map = null; }
  };
  aplicar();

  return {
    sol, dirSol, ceu,
    get qualidade() { return qualidade; },
    trocarQualidade() {
      qualidade = NIVEIS[(NIVEIS.indexOf(qualidade) + 1) % NIVEIS.length];
      try { localStorage.setItem('limoeiro-qualidade2', qualidade); } catch (e) { /* ok */ }
      escala = 1; aplicar();
      return qualidade;
    },
    redimensionar() { aplicar(); },
    get celular() { return celular; },
    // chamado 1x por segundo com o tempo médio do quadro: baixa ou sobe a resolução aos poucos
    ajustarEscala(ms) {
      const min = qualidade !== 'leve' ? 0.75 : celular ? 0.55 : 0.6;
      let nova = escala;
      if (ms > 38) nova = Math.max(min, escala - (ms > 55 ? 0.2 : 0.1));
      else if (ms < 24 && escala < 1) nova = Math.min(1, escala + 0.05);
      if (Math.abs(nova - escala) > 0.001) {
        escala = nova;
        renderer.setPixelRatio(nitidez() * escala); renderer.setSize(innerWidth, innerHeight);
        if (qualidade !== 'leve') { composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(innerWidth, innerHeight); } // no leve ele nem é usado
      }
      return escala;
    },
    atualizar(dt) { U.tempo.value += dt; },
    definirHora,
    refazer() { pmrem = new THREE.PMREMGenerator(renderer); ultimoEnv = ultimoPor = 99; aplicar(); }, // depois que a placa de vídeo cai e volta
    get hora() { return estadoHora; },
    desenhar() {
      if (qualidade !== 'leve') composer.render();
      else renderer.render(cena, camera);
    },
  };
}
