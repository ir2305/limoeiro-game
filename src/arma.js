// Arsenal: soco, taco, pistola, revólver, escopeta, submetralhadora, fuzil e rifle de precisão
import { forcaSoco } from './corpo.js';
import * as THREE from 'three';
import { luzEvento } from './luzes.js';
import { chao } from './terreno.js';
import { bate } from './colisao.js';

export const ARMAS = [
  { id: 'soco', nome: 'Soco', tipo: 'corpo', alcance: 1.5, cad: 0.45, dano: 9, forte: 15, danoV: 5 },
  { id: 'taco', nome: 'Taco de beisebol', tipo: 'corpo', alcance: 2.3, cad: 0.6, dano: 20, forte: 30, danoV: 12 },
  { id: 'facao', nome: 'Facão', tipo: 'corpo', alcance: 2.0, cad: 0.42, dano: 34, forte: 45, danoV: 10 },
  { id: 'pistola', nome: 'Pistola', tipo: 'curta', pente: 12, cad: 0.24, recarga: 1.3, disp: 0.006, alcance: 140, dano: 22, cabeca: 2.5, danoV: 10, coice: 0.55, sobe: 0.013, som: 'pistola' },
  { id: 'revolver', nome: 'Revólver', tipo: 'curta', pente: 6, cad: 0.5, recarga: 1.9, disp: 0.003, alcance: 160, dano: 50, cabeca: 10, danoV: 25, coice: 1.0, sobe: 0.03, som: 'revolver' },
  { id: 'escopeta', nome: 'Escopeta', tipo: 'longa', pente: 6, cad: 0.85, recarga: 2.3, disp: 0.06, balas: 8, alcance: 45, dano: 14, cabeca: 3, cai: 30, danoV: 7, coice: 1.1, sobe: 0.034, bomba: 0.62, som: 'escopeta' },
  { id: 'sub', nome: 'Submetralhadora', tipo: 'longa', pente: 30, cad: 0.075, recarga: 1.7, disp: 0.03, alcance: 100, dano: 14, cabeca: 2.5, danoV: 7, coice: 0.3, sobe: 0.006, som: 'sub' },
  { id: 'fuzil', nome: 'Fuzil', tipo: 'longa', pente: 30, cad: 0.11, recarga: 2.1, disp: 0.014, alcance: 220, dano: 34, cabeca: 10, danoV: 14, coice: 0.45, sobe: 0.0105, som: 'fuzil', zoom: 'ponto' },
  { id: 'sniper', nome: 'Rifle de precisão', tipo: 'longa', pente: 5, cad: 1.25, recarga: 2.6, disp: 0, alcance: 420, dano: 120, cabeca: 10, danoV: 60, coice: 1.25, sobe: 0.045, bomba: 0.9, som: 'sniper', zoom: 'luneta' },
];

const M = {
  metal: new THREE.MeshStandardMaterial({ color: '#25272b', metalness: 0.8, roughness: 0.35 }),
  aco: new THREE.MeshStandardMaterial({ color: '#8c9096', metalness: 0.9, roughness: 0.25 }),
  madeira: new THREE.MeshStandardMaterial({ color: '#7a4a26', roughness: 0.7 }),
  aco2: new THREE.MeshStandardMaterial({ color: '#3b3e44', metalness: 0.85, roughness: 0.3 }),
  fio: new THREE.MeshStandardMaterial({ color: '#d5dadf', metalness: 0.85, roughness: 0.18 }),
  cabo: new THREE.MeshStandardMaterial({ color: '#3b2f26', roughness: 0.8 }),
  taco: new THREE.MeshStandardMaterial({ color: '#c9a56b', roughness: 0.6 }),
  lente: new THREE.MeshStandardMaterial({ color: '#0d1f33', metalness: 0.5, roughness: 0.1 }),
};

// Cada arma é desenhada de perfil (f = para a frente, u = para cima) e ganha espessura com as quinas quebradas.
// No espaço da arma o cano aponta para -y e o "em cima" é +z; a palma da mão fica em f = 0,27.
const FORMAS = {};
function formaPerfil(chave, pts, esp, q) {
  if (FORMAS[chave]) return FORMAS[chave];
  const s = new THREE.Shape(); pts.forEach(([f, u], i) => (i ? s.lineTo(f, u) : s.moveTo(f, u))); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.002, esp - q * 2), bevelEnabled: q > 0, bevelThickness: q, bevelSize: q * 0.8, bevelSegments: 1, curveSegments: 4 });
  g.translate(0, 0, -Math.max(0.002, esp - q * 2) / 2);
  g.applyMatrix4(new THREE.Matrix4().set(0, 0, 1, 0, -1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1)); // (f,u,espessura) -> (x,y,z) da arma
  g.computeVertexNormals();
  return (FORMAS[chave] = g);
}
function modelo(id) {
  const g = new THREE.Group();
  let n = 0;
  const por = (k, m, x, y, z, pai = g) => { k.position.set(x, y, z); k.castShadow = true; pai.add(k); return k; };
  const perfil = (pts, esp, m, q = 0.003, x = 0, pai = g) => por(new THREE.Mesh(formaPerfil(id + n++, pts, esp, q), m), m, x, 0, 0, pai);
  const box = (w, h, d, x, y, z, m, pai = g) => por(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m), m, x, y, z, pai);
  const cil = (r1, r2, h, x, y, z, m, pai = g) => por(new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, 10), m), m, x, y, z, pai);
  const guarda = (f, u, r = 0.024) => { const t = new THREE.Mesh(new THREE.TorusGeometry(r, 0.0035, 5, 12), M.metal); t.rotation.y = Math.PI / 2; por(t, M.metal, 0, -f, u); box(0.006, 0.006, 0.022, 0, -f + 0.004, u + 0.006, M.aco); };
  const luneta = (f, u, L) => { cil(0.017, 0.017, L, 0, -f, u, M.metal); cil(0.026, 0.019, L * 0.3, 0, -f - L * 0.4, u, M.metal).rotation.x = Math.PI; cil(0.022, 0.018, L * 0.2, 0, -f + L * 0.42, u, M.metal); cil(0.023, 0.023, 0.004, 0, -f - L * 0.552, u, M.lente); cil(0.011, 0.011, 0.03, 0, -f, u + 0.02, M.metal).rotation.x = Math.PI / 2; for (const k of [-0.22, 0.22]) box(0.016, 0.018, 0.034, 0, -f + L * k, u - 0.024, M.metal); };
  let ponta = -0.47, pz = 0.06;
  if (id === 'pistola') {
    const f = new THREE.Group(); g.add(f); g.userData.ferrolho = f; // o ferrolho recua a cada tiro
    perfil([[0.235, 0.048], [0.455, 0.048], [0.46, 0.058], [0.455, 0.083], [0.235, 0.083], [0.228, 0.07]], 0.03, M.aco2, 0.004, 0, f);
    for (let k = 0; k < 5; k++) box(0.032, 0.004, 0.026, 0, -0.246 - k * 0.009, 0.066, M.metal, f);
    box(0.004, 0.012, 0.008, 0, -0.445, 0.09, M.metal, f); box(0.018, 0.01, 0.008, 0, -0.243, 0.09, M.metal, f);
    cil(0.008, 0.008, 0.02, 0, -0.465, 0.066, M.metal);
    perfil([[0.235, 0.02], [0.33, 0.02], [0.345, 0.03], [0.445, 0.03], [0.445, 0.047], [0.225, 0.047]], 0.026, M.metal);
    perfil([[0.232, 0.03], [0.292, 0.026], [0.268, -0.075], [0.262, -0.088], [0.208, -0.08], [0.226, 0.0]], 0.032, M.cabo, 0.006);
    g.userData.pente = box(0.024, 0.052, 0.012, 0, -0.236, -0.09, M.metal); guarda(0.315, 0.012); pz = 0.066;
  }
  if (id === 'revolver') {
    cil(0.012, 0.012, 0.2, 0, -0.46, 0.068, M.aco); perfil([[0.36, 0.04], [0.55, 0.05], [0.55, 0.06], [0.36, 0.06]], 0.018, M.aco);
    perfil([[0.56, 0.08], [0.54, 0.095], [0.5, 0.082]], 0.005, M.aco, 0);
    const t = cil(0.026, 0.026, 0.055, 0, -0.33, 0.056, M.aco); g.userData.tambor = t;
    for (let k = 0; k < 6; k++) box(0.008, 0.056, 0.008, Math.cos(k * 1.047) * 0.025, 0, Math.sin(k * 1.047) * 0.025, M.metal, t);
    perfil([[0.255, 0.02], [0.37, 0.02], [0.37, 0.032], [0.302, 0.03], [0.302, 0.086], [0.36, 0.086], [0.36, 0.094], [0.27, 0.09], [0.245, 0.06]], 0.024, M.aco);
    perfil([[0.24, 0.05], [0.285, 0.03], [0.268, -0.02], [0.262, -0.07], [0.24, -0.092], [0.205, -0.078], [0.222, -0.02]], 0.03, M.madeira, 0.007);
    perfil([[0.25, 0.08], [0.262, 0.082], [0.24, 0.108], [0.23, 0.104]], 0.008, M.metal, 0); guarda(0.325, 0.0); ponta = -0.565; pz = 0.068;
  }
  if (id === 'escopeta') {
    cil(0.012, 0.012, 0.62, 0, -0.72, 0.075, M.metal); cil(0.013, 0.013, 0.5, 0, -0.66, 0.047, M.metal); box(0.012, 0.02, 0.05, 0, -0.9, 0.06, M.metal); box(0.006, 0.006, 0.01, 0, -1.02, 0.092, M.aco);
    perfil([[0.24, 0.032], [0.44, 0.03], [0.45, 0.088], [0.29, 0.092], [0.24, 0.07]], 0.036, M.metal, 0.005);
    const b = new THREE.Group(); g.add(b); g.userData.bomba = b; // telha que corre para trás a cada tiro
    perfil([[0.5, 0.022], [0.7, 0.026], [0.71, 0.062], [0.5, 0.066]], 0.044, M.madeira, 0.008, 0, b); for (let k = 0; k < 6; k++) box(0.046, 0.005, 0.03, 0, -0.53 - k * 0.028, 0.044, M.cabo, b);
    perfil([[0.27, 0.078], [0.24, 0.03], [0.2, -0.005], [0.1, -0.03], [-0.13, -0.055], [-0.135, 0.065], [0.06, 0.055], [0.18, 0.055]], 0.036, M.madeira, 0.008); box(0.04, 0.014, 0.12, 0, 0.142, 0.005, M.cabo); guarda(0.32, 0.012, 0.026); ponta = -1.04; pz = 0.075;
  }
  if (id === 'sub') {
    perfil([[0.2, 0.034], [0.48, 0.034], [0.49, 0.045], [0.49, 0.086], [0.2, 0.09], [0.19, 0.06]], 0.036, M.metal, 0.005); cil(0.016, 0.016, 0.1, 0, -0.53, 0.062, M.metal); for (let k = 0; k < 4; k++) box(0.034, 0.006, 0.034, 0, -0.495 - k * 0.02, 0.062, M.aco2);
    cil(0.009, 0.009, 0.06, 0, -0.6, 0.062, M.metal); perfil([[0.245, 0.036], [0.295, 0.036], [0.272, -0.07], [0.222, -0.064]], 0.03, M.cabo, 0.006); guarda(0.322, 0.014);
    g.userData.pente = perfil([[0.39, 0.036], [0.43, 0.036], [0.442, -0.05], [0.448, -0.13], [0.408, -0.135], [0.4, -0.05]], 0.022, M.metal);
    cil(0.005, 0.005, 0.2, 0.012, -0.09, 0.075, M.metal); cil(0.005, 0.005, 0.2, -0.012, -0.09, 0.075, M.metal); perfil([[-0.02, 0.09], [0.0, 0.09], [0.0, -0.03], [-0.02, -0.03]], 0.034, M.metal);
    box(0.02, 0.02, 0.018, 0, -0.24, 0.098, M.metal); box(0.012, 0.012, 0.022, 0, -0.47, 0.098, M.metal); ponta = -0.635; pz = 0.062;
  }
  if (id === 'fuzil') {
    perfil([[0.2, 0.034], [0.48, 0.034], [0.49, 0.07], [0.46, 0.088], [0.24, 0.094], [0.2, 0.08]], 0.036, M.metal, 0.005);
    perfil([[0.49, 0.034], [0.66, 0.04], [0.665, 0.07], [0.49, 0.074]], 0.042, M.madeira, 0.008); perfil([[0.5, 0.078], [0.65, 0.078], [0.645, 0.098], [0.505, 0.1]], 0.03, M.madeira, 0.006);
    cil(0.009, 0.009, 0.34, 0, -0.81, 0.062, M.metal); cil(0.008, 0.008, 0.14, 0, -0.72, 0.09, M.metal); cil(0.013, 0.012, 0.05, 0, -0.985, 0.062, M.metal); perfil([[0.87, 0.06], [0.9, 0.06], [0.892, 0.115], [0.878, 0.115]], 0.008, M.metal, 0);
    g.userData.pente = perfil([[0.385, 0.036], [0.445, 0.036], [0.462, -0.03], [0.5, -0.1], [0.53, -0.145], [0.478, -0.165], [0.436, -0.11], [0.405, -0.045]], 0.024, M.metal, 0.004);
    perfil([[0.25, 0.036], [0.295, 0.036], [0.268, -0.062], [0.225, -0.05]], 0.03, M.madeira, 0.006); guarda(0.33, 0.014, 0.025); box(0.014, 0.012, 0.012, 0, -0.46, 0.1, M.metal); box(0.02, 0.05, 0.012, 0.022, -0.36, 0.076, M.aco2);
    perfil([[0.21, 0.08], [0.2, 0.034], [0.08, 0.0], [-0.12, -0.055], [-0.125, 0.06], [0.06, 0.066]], 0.034, M.madeira, 0.008); box(0.036, 0.01, 0.115, 0, 0.13, 0.002, M.metal); ponta = -1.01; pz = 0.062;
  }
  if (id === 'sniper') {
    cil(0.011, 0.014, 0.62, 0, -0.93, 0.07, M.metal); cil(0.017, 0.017, 0.07, 0, -1.25, 0.07, M.metal); cil(0.017, 0.017, 0.26, 0, -0.45, 0.07, M.metal);
    perfil([[0.24, 0.028], [0.75, 0.04], [0.76, 0.06], [0.24, 0.07], [0.2, 0.062], [0.14, 0.04], [0.02, 0.07], [-0.14, 0.062], [-0.145, -0.06], [0.0, -0.045], [0.14, 0.0], [0.2, -0.05], [0.245, -0.055], [0.262, 0.0]], 0.042, M.cabo, 0.009);
    box(0.044, 0.014, 0.125, 0, 0.152, 0.0, M.metal); g.userData.pente = box(0.024, 0.07, 0.04, 0, -0.42, 0.018, M.metal); guarda(0.315, 0.008, 0.025); luneta(0.42, 0.125, 0.34);
    const b = new THREE.Group(); g.add(b); g.userData.trinco = b; cil(0.005, 0.005, 0.05, -0.035, -0.3, 0.066, M.aco, b).rotation.z = Math.PI / 2; const e = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 6), M.aco); por(e, M.aco, -0.062, -0.3, 0.06, b); ponta = -1.29; pz = 0.07;
  }
  if (id === 'taco') { // torneado: cabo fino, punho na ponta e barriga grossa
    const pts = [[0, 0], [0.026, 0.002], [0.026, 0.016], [0.0145, 0.03], [0.0145, 0.26], [0.02, 0.4], [0.032, 0.58], [0.036, 0.72], [0.034, 0.82], [0.02, 0.85], [0, 0.853]].map(([r, y]) => new THREE.Vector2(r, y));
    const t = new THREE.Mesh(new THREE.LatheGeometry(pts, 12), M.taco); t.rotation.x = Math.PI; por(t, M.taco, 0, -0.18, 0.02); cil(0.0165, 0.0165, 0.22, 0, -0.32, 0.02, M.cabo); ponta = -1.0; pz = 0.02;
  }
  if (id === 'facao') { // cabo com três rebites e lâmina comprida, barriga na ponta e fio claro
    perfil([[-0.005, -0.014], [0.0, 0.016], [0.06, 0.013], [0.125, 0.017], [0.13, -0.014], [0.07, -0.011], [0.02, -0.022]], 0.024, M.cabo, 0.005);
    for (const f of [0.025, 0.065, 0.105]) cil(0.004, 0.004, 0.027, 0, -f, 0.001, M.aco).rotation.z = Math.PI / 2;
    perfil([[0.125, -0.016], [0.125, 0.018], [0.5, 0.028], [0.6, 0.03], [0.66, 0.008], [0.64, -0.018], [0.58, -0.034], [0.45, -0.03]], 0.004, M.aco, 0);
    perfil([[0.14, -0.018], [0.14, -0.012], [0.45, -0.024], [0.575, -0.028], [0.635, -0.013], [0.64, -0.02], [0.58, -0.037], [0.45, -0.033]], 0.0055, M.fio, 0); ponta = -0.66; pz = 0;
  }
  const p = new THREE.Object3D(); p.position.set(0, ponta, pz); g.add(p);
  g.userData.ponta = p;
  g.visible = false;
  return g;
}

export const modeloArma = modelo;

function texturaClarao() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,230,1)'); gr.addColorStop(0.3, 'rgba(255,200,80,0.9)'); gr.addColorStop(1, 'rgba(255,120,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

export function criarArma(cena, jogador) {
  const modelos = {};
  for (const a of ARMAS) if (a.id !== 'soco') { modelos[a.id] = modelo(a.id); (jogador.suporteArma || jogador.boneco.cotovelos[0]).add(modelos[a.id]); }

  const clarao = new THREE.Sprite(new THREE.SpriteMaterial({ map: texturaClarao(), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  clarao.visible = false; cena.add(clarao);
  const luz = luzEvento('#ffcf70', 14, 2);
  const MAXR = 8;
  const rastroGeo = new THREE.BufferGeometry();
  rastroGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(MAXR * 6), 3));
  const rastro = new THREE.LineSegments(rastroGeo, new THREE.LineBasicMaterial({ color: '#fff2b0', transparent: true, opacity: 0.8 }));
  rastro.frustumCulled = false; rastro.visible = false; cena.add(rastro);

  const balas = ARMAS.map((a) => a.pente || 0);
  const estado = { armado: false, atual: 3, balas: balas[3], recarga: 0, espera: 0, efeito: 0, golpe: 0, zoom: false };
  const arma = () => ARMAS[estado.atual];
  const O = new THREE.Vector3(), D = new THREE.Vector3(), P = new THREE.Vector3(), boca = new THREE.Vector3(), Dd = new THREE.Vector3();

  const trocarVis = (id) => { estado.vis = id; for (const [k, m] of Object.entries(modelos)) m.visible = k === id; };
  const mostrar = () => {
    // saque: a mão vai na cintura (arma curta) ou nas costas (longa, taco, facão) e só ali a arma troca
    const quer = estado.armado && arma().id !== 'soco' ? arma().id : null, tem = estado.vis || null;
    if (quer !== tem) {
      const g = ARMAS.find((q) => q.id === (quer || tem)), curta = g.tipo === 'curta';
      if (jogador.boneco3d?.rb && !jogador.montado) estado.saque = { t: estado.saque && estado.saque.t < 0.5 ? estado.saque.t : 0, T: curta ? 0.42 : 0.6, costas: !curta, id: quer };
      else { estado.saque = null; trocarVis(quer); }
    } else if (estado.saque) estado.saque.id = quer;
    const a = arma();
    jogador.tipoArma = estado.armado ? a.tipo : null; jogador.armaId = estado.armado ? a.id : null;
    estado.zoom = estado.armado && !!a.zoom;
    document.body.classList.toggle('armado', estado.armado && a.tipo !== 'corpo');
    document.body.classList.toggle('com-arma', estado.armado);
    const bt = document.getElementById('bt-tiro'); // no celular o botão vira GOLPE com soco/taco/facão
    if (bt && bt.lastChild?.nodeType === 3) bt.lastChild.textContent = estado.armado && a.tipo === 'corpo' ? 'GOLPE' : 'TIRO';
    document.querySelectorAll('#armas span').forEach((el, i) => el.classList.toggle('sel', estado.armado && i === estado.atual));
  };

  const raioEsfera = (cx, cy, cz, r, tmax) => {
    const lx = O.x - cx, ly = O.y - cy, lz = O.z - cz;
    const b = lx * Dd.x + ly * Dd.y + lz * Dd.z, c = lx * lx + ly * ly + lz * lz - r * r;
    const h = b * b - c;
    if (h < 0) return null;
    const t = -b - Math.sqrt(h);
    return t > 0 && t < tmax ? t : null;
  };

  // um tiro (ou um chumbinho da escopeta): acha o primeiro alvo no caminho
  const disparo = (ctx, a, inicio, iRastro) => {
    Dd.copy(D);
    // mirando de perto (botão direito) o tiro sai bem mais certeiro; da cintura espalha mais
    const disp = ((a.disp || 0) + (estado.calor || 0) * (a.tipo === 'longa' ? 0.022 : 0.016)) * (estado.ads ? 0.35 : 1.15) * (jogador.velAtual > 2 ? 1.6 : 1) + (a.zoom === 'luneta' && !estado.ads ? 0.035 : 0);
    if (disp) { Dd.x += (Math.random() - 0.5) * disp * 2; Dd.y += (Math.random() - 0.5) * disp * 2; Dd.z += (Math.random() - 0.5) * disp * 2; Dd.normalize(); }
    let tm = a.alcance, alvo = null;
    const p = ctx.pedestres.acertar(O.x, O.y, O.z, Dd.x, Dd.y, Dd.z, tm);
    if (p && p.t > inicio) { tm = p.t; alvo = { tipo: 'pessoa', q: p.q, alt: p.alt }; }
    const c = ctx.ciclistas.acertar(O.x, O.y, O.z, Dd.x, Dd.y, Dd.z, tm);
    if (c && c.t > inicio) { tm = c.t; alvo = { tipo: 'ciclista', c: c.c }; }
    for (const v of ctx.veiculos) {
      if (v.motorista || Math.abs(v.pos.x - O.x) > tm + 5 || Math.abs(v.pos.z - O.z) > tm + 5) continue;
      for (const [cx, cz, cr] of v.circulos()) {
        const t = raioEsfera(cx, v.pos.y + 0.8, cz, cr + 0.15, tm);
        if (t && t > inicio) { tm = t; alvo = { tipo: 'veiculo', v }; }
      }
    }
    for (const o of ctx.objetos.lista) {
      const t = raioEsfera(o.pos.x, o.pos.y + 0.4, o.pos.z, o.r + 0.1, tm);
      if (t && t > inicio) { tm = t; alvo = { tipo: 'objeto', o }; }
    }
    for (let t = inicio; t < tm; t += 0.5) {
      P.copy(O).addScaledVector(Dd, t);
      const h = chao(P.x, P.z).h;
      if (P.y < h) { tm = t; alvo = { tipo: 'chao' }; break; }
      if (P.y - h < 6.5 && bate(P.x, P.z, 0)) { tm = t; alvo = { tipo: 'parede' }; break; }
    }
    P.copy(O).addScaledVector(Dd, tm);
    const pos = rastroGeo.attributes.position;
    pos.setXYZ(iRastro * 2, boca.x, boca.y, boca.z); pos.setXYZ(iRastro * 2 + 1, P.x, P.y, P.z);
    const L = Math.hypot(Dd.x, Dd.z) || 1, dx = Dd.x / L, dz = Dd.z / L;
    if (alvo?.tipo === 'pessoa') {
      // regra de dano: cabeça multiplica (fuzil, revólver e rifle matam na hora), perna e braço tiram menos,
      // colete do policial segura parte no peito, escopeta perde força com a distância
      const q = alvo.q, alt = alvo.alt ?? 1.2;
      const cabeca = alt >= 1.5, perna = alt < 0.85;
      let dano = a.dano * (cabeca ? (a.cabeca || 2) : perna ? 0.6 : 1);
      if (q.colete && !cabeca && !perna) dano *= 0.7;
      if (a.cai) dano *= Math.max(0.25, 1 - tm / a.cai);
      const empurra = a.dano >= 30 ? 2 : 1;
      ctx.pedestres.atingir(q, dx * empurra, dz * empurra, dano, dano >= 45 || cabeca && q.vida - dano <= 0, cabeca ? 'cabeca' : perna ? 'perna' : 'peito', a.coice || 0.5);
      { const f = Math.min(1.8, 0.5 + dano / 60) * (a.balas ? 0.45 : 1); ctx.particulas.ferida(P.x, P.y, P.z, dx, dz, f * (cabeca ? 1.4 : 1)); if (!a.balas || iRastro === 0) ctx.sangue.respingo(q.pos.x, q.pos.z, dx, dz, f * (a.balas ? 1.6 : 1)); }
      ctx.aoAcertar?.(q.morto);
    }
    else if (alvo?.tipo === 'ciclista') ctx.ciclistas.derrubar(alvo.c, dx * 4, dz * 4);
    else if (alvo?.tipo === 'veiculo') {
      ctx.particulas.faiscas(P.x, P.y, P.z, 2);
      ctx.danificar(alvo.v, a.danoV ?? a.dano, P);
      if (alvo.v.ia) { alvo.v.ia.fuga = 6; alvo.v.ia.pausa = 0; }
    } else if (alvo?.tipo === 'objeto') {
      const o = alvo.o;
      o.vel.set(dx * 5, 3, dz * 5); o.giro.set(Math.random() * 8, Math.random() * 8, Math.random() * 8); o.ativo = true; o.caido = true;
    } else if (alvo) ctx.particulas.poeira(P.x, P.y - 0.2, P.z, 0.5);
  };

  // soco, taco ou facão: acerta quem está bem na frente (ou o alvo travado, se estiver no alcance).
  // n = golpe do combo (0, 1, 2): os dois primeiros fazem cambalear, o terceiro derruba
  const golpe = (ctx, a, n) => {
    const fx = Math.sin(jogador.giro), fz = Math.cos(jogador.giro);
    const cx = jogador.pos.x + fx * a.alcance * 0.6, cz = jogador.pos.z + fz * a.alcance * 0.6;
    const forte = n === (a.id === 'soco' ? 3 : 2), dano = (forte ? a.forte : a.dano) * (a.id === 'soco' ? forcaSoco() : 1 + (forcaSoco() - 1) * 0.4);
    const emp = (a.id === 'taco' ? 1.6 : a.id === 'facao' ? 1.2 : 0.8) * (forte ? 1.4 : 1);
    let acertou = false;
    const trava = ctx.alvoTrava;
    for (const q of ctx.pedestres.lista) {
      if (q.removido || q.estado === 'caido') continue;
      const perto = Math.hypot(q.pos.x - cx, q.pos.z - cz) < a.alcance * 0.7;
      const travado = q === trava && Math.hypot(q.pos.x - jogador.pos.x, q.pos.z - jogador.pos.z) < a.alcance + 0.8;
      if (perto || travado) {
        ctx.pedestres.atingir(q, fx * emp, fz * emp, dano, forte, 'corpo', forte ? 0.6 : 0.05);
        if (a.id === 'facao') { ctx.particulas.ferida(q.pos.x, q.pos.y + 1.2, q.pos.z, fx * 0.5 + (n === 1 ? fz : -fz) * 0.6, fz * 0.5 - (n === 1 ? fx : -fx) * 0.6, forte ? 1.3 : 0.8); ctx.sangue.respingo(q.pos.x, q.pos.z, fx, fz, forte ? 1.2 : 0.7); }
        else if (forte || a.id === 'taco') { ctx.particulas.ferida(q.pos.x, q.pos.y + 1.55, q.pos.z, fx, fz, a.id === 'taco' ? 0.6 : 0.3); if (a.id === 'taco' && forte) ctx.sangue.respingo(q.pos.x, q.pos.z, fx, fz, 0.5); }
        ctx.aoAcertar?.(q.morto); acertou = true;
      }
    }
    for (const c of ctx.ciclistas.lista) {
      if (!c.m.visible || c.caiu) continue;
      if (Math.hypot(c.m.position.x - cx, c.m.position.z - cz) < a.alcance * 0.8) { ctx.ciclistas.derrubar(c, fx * 3, fz * 3); acertou = true; }
    }
    for (const v of ctx.veiculos) {
      if (v.motorista || Math.hypot(v.pos.x - cx, v.pos.z - cz) > 3) continue;
      for (const [vx, vz, vr] of v.circulos()) if (Math.hypot(vx - cx, vz - cz) < vr + 0.4) { ctx.danificar(v, (a.danoV ?? a.dano) * 0.4, new THREE.Vector3(cx, v.pos.y + 0.8, cz)); acertou = true; break; }
    }
    ctx.objetos.empurrar(cx, cz, fx * 6, fz * 6, a.alcance * 0.6, 1.2);
    if (acertou) ctx.som.batida(a.id === 'taco' ? 10 : forte ? 8 : 6);
    ctx.pedestres.assustar(jogador.pos.x, jogador.pos.z, acertou ? 15 : 0);
  };

  // peças que se mexem: ferrolho, telha da escopeta, trinco do rifle, tambor, pente saindo na recarga, cartucho voando
  const _lado = new THREE.Vector3(), _cq = new THREE.Quaternion();
  const animarPecas = (dt) => {
    const a = arma(), m = modelos[a.id]; if (!m || !estado.armado) { jogador.recargaK = null; jogador.bombaK = null; return; }
    estado.tiroT = (estado.tiroT ?? 9) + dt;
    const u = m.userData, t = estado.tiroT;
    if (u.ferrolho) u.ferrolho.position.y = t < 0.09 ? Math.sin(t / 0.09 * Math.PI) * 0.035 : 0;
    const kb = a.bomba && t > 0.16 && t < 0.16 + a.bomba * 0.75 ? (t - 0.16) / (a.bomba * 0.75) : null;
    jogador.bombaK = estado.recarga > 0 ? null : kb;
    if (u.bomba) u.bomba.position.y = kb !== null ? Math.sin(kb * Math.PI) * 0.1 : 0;
    if (u.trinco) { u.trinco.position.y = kb !== null ? Math.sin(kb * Math.PI) * 0.09 : 0; u.trinco.rotation.y = kb !== null ? Math.min(1, Math.sin(kb * Math.PI) * 3) * 0.9 : 0; }
    if (u.tambor) u.tambor.rotation.y += ((estado.balas || 0) * 1.047 - u.tambor.rotation.y) * Math.min(1, dt * 25);
    const rk = estado.recarga > 0 ? 1 - estado.recarga / (a.recarga || 1) : null;
    jogador.recargaK = rk;
    if (u.pente) u.pente.visible = !(rk !== null && rk > 0.26 && rk < 0.6);
    if (estado.cartucho > 0 && (estado.cartucho -= dt) <= 0 && ctxA) {
      m.getWorldQuaternion(_cq); _lado.set(-1, 0, 0).applyQuaternion(_cq); m.getWorldPosition(P); P.lerp(boca, 0.35);
      if (kb !== null) ctxA.som.trinco?.(0.8);
      ctxA.particulas.capsula?.(P.x, P.y + 0.03, P.z, _lado.x, _lado.z, a.id === 'escopeta' ? '#c0281c' : '#ffc85a');
    }
  };
  let ctxA = null;

  mostrar();
  return {
    estado,
    get arma() { return arma(); },
    alternar(forcar) {
      estado.armado = forcar ?? !estado.armado;
      mostrar();
      return estado.armado;
    },
    // próxima arma (no fim da lista, guarda tudo)
    proxima() {
      if (!estado.armado) { estado.armado = true; estado.atual = 0; }
      else if (estado.atual === ARMAS.length - 1) estado.armado = false;
      else estado.atual++;
      estado.balas = balas[estado.atual]; estado.recarga = 0;
      mostrar();
      return estado.armado ? arma().nome : 'Mãos livres';
    },
    escolher(i) {
      balas[estado.atual] = estado.balas;
      estado.atual = i; estado.armado = true; estado.balas = balas[i]; estado.recarga = 0; estado.combo = -1; estado.desdeGolpe = 9; estado.golpe = 0; estado.impacto = 0;
      mostrar();
      return arma().nome;
    },
    // ctx = { camera, pedestres, ciclistas, veiculos, objetos, particulas, som, distJogador, danificar }
    atualizar(dt, atirar, ctx) {
      ctxA = ctx;
      if (estado.saque) {
        const s = estado.saque, k0 = s.t; s.t += dt / s.T; if (jogador.montado) s.t = 1;
        if (k0 < 0.5 && s.t >= 0.5) { trocarVis(s.id); if (s.id) ctx.som.trinco?.(0.5); }
        if (s.t >= 1) { trocarVis(s.id); estado.saque = null; jogador.saqueK = null; } else { jogador.saqueK = s.t; jogador.saqueCostas = s.costas; }
      }
      estado.espera -= dt;
      estado.calor = Math.max(0, (estado.calor || 0) - dt * 2.2); // o cano "esquenta": rajada comprida abre o tiro
      animarPecas(dt);
      if (estado.golpe > 0) estado.golpe -= dt;
      estado.desdeGolpe = (estado.desdeGolpe ?? 9) + dt;
      // o acerto acontece no meio do movimento (depois de "armar" o braço), não no aperto do botão
      if (estado.impacto > 0) { estado.impacto -= dt; if (estado.impacto <= 0) golpe(ctx, arma(), estado.combo); }
      jogador.golpe = estado.golpe; jogador.golpeN = estado.combo; jogador.golpeDur = estado.golpeDur || 0.4;
      if (estado.efeito > 0) {
        estado.efeito -= dt;
        if (estado.efeito <= 0) { clarao.visible = false; rastro.visible = false; luz.intensity = 0; }
        else rastro.material.opacity = estado.efeito / 0.07;
      }
      if (estado.recarga > 0) {
        const T = arma().recarga || 1, k0 = 1 - estado.recarga / T; estado.recarga -= dt; const k1 = 1 - Math.max(0, estado.recarga) / T;
        for (const m of [0.28, 0.62, 0.88]) if (k0 < m && k1 >= m) ctx.som.trinco?.(m === 0.88 ? 1 : 0.6); // tira o pente, põe o outro, engatilha
        if (estado.recarga <= 0) { estado.balas = arma().pente; balas[estado.atual] = estado.balas; }
        return;
      }
      if (!estado.armado || !atirar || estado.espera > 0 || estado.saque) return;
      const a = arma();
      estado.espera = a.cad;
      if (a.tipo === 'corpo') {
        // combo de 3: apertando de novo logo depois, emenda o próximo golpe; o 3º é mais forte e demorado
        estado.combo = estado.desdeGolpe < (estado.golpeDur || 0.4) + 0.55 ? ((estado.combo ?? -1) + 1) % (a.id === 'soco' ? 4 : 3) : 0; const ult = a.id === 'soco' ? 3 : 2;
        const base = a.id === 'soco' ? 0.36 : a.id === 'facao' ? 0.44 : 0.56;
        estado.golpeDur = base * (estado.combo === ult ? 1.45 : 1);
        estado.golpe = estado.golpeDur; estado.impacto = estado.golpeDur * 0.42; estado.desdeGolpe = 0;
        estado.espera = estado.golpeDur * 0.72;
        jogador.guarda = 3.5; // depois de bater, fica em guarda uns segundos
        ctx.som.vento?.();
        return;
      }
      estado.balas--; balas[estado.atual] = estado.balas;
      jogador.coice?.(a.coice); estado.tiroT = 0; estado.cartucho = a.bomba ? a.bomba * 0.35 : 0.001; if (a.id === 'revolver') estado.cartucho = 0; // coice (mola no jogador.js)
      if (estado.balas <= 0) estado.recarga = a.recarga;

      ctx.camera.getWorldPosition(O);
      ctx.camera.getWorldDirection(D);
      if (ctx.mira) D.copy(ctx.mira);
      modelos[a.id].userData.ponta.getWorldPosition(boca);
      const inicio = ctx.distJogador + 0.5;
      estado.calor = Math.min(1.4, (estado.calor || 0) + (a.cad < 0.15 ? 0.17 : 0.3));
      const n = a.balas || 1;
      for (let i = 0; i < n; i++) disparo(ctx, a, inicio, i);
      for (let i = n; i < MAXR; i++) { rastroGeo.attributes.position.setXYZ(i * 2, 0, -999, 0); rastroGeo.attributes.position.setXYZ(i * 2 + 1, 0, -999, 0); }
      rastroGeo.attributes.position.needsUpdate = true;
      clarao.position.copy(boca); clarao.visible = true; clarao.material.rotation = Math.random() * 6;
      clarao.scale.setScalar(a.tipo === 'longa' ? 0.8 : 0.5);
      luz.position.copy(boca); luz.intensity = a.tipo === 'longa' ? 9 : 6;
      rastro.visible = true; estado.efeito = 0.07;
      ctx.som.tiro?.(a.som);
      ctx.aoAtirar?.(a);
      ctx.pedestres.assustar(jogador.pos.x, jogador.pos.z, a.id === 'sniper' ? 60 : 38);
      ctx.ciclistas.assustar?.(jogador.pos.x, jogador.pos.z, 38);
    },
  };
}
