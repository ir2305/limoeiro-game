// Funções pequenas usadas no jogo todo
import * as THREE from 'three';

// Gerador de números aleatórios com semente (o mapa sai sempre igual)
export function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ângulo pelo caminho mais curto (-180° a 180°); número estragado vira zero em vez de girar para sempre
export const curto = (d) => (d > Math.PI || d < -Math.PI ? (Number.isFinite(d) ? Math.atan2(Math.sin(d), Math.cos(d)) : 0) : d);
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const lerp = (a, b, t) => a + (b - a) * t;

// Ruído simples (para variar a cor do chão)
export function hash2(x, z) {
  const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453;
  return s - Math.floor(s);
}

// Cria uma textura de placa com texto
export function texturaTexto(linhas, o = {}) {
  const w = o.w || 512, h = o.h || 128;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  g.fillStyle = o.fundo || '#17663a';
  g.fillRect(0, 0, w, h);
  if (o.borda !== false) {
    g.strokeStyle = o.corBorda || '#ffffff';
    g.lineWidth = Math.max(4, h * 0.05);
    g.strokeRect(g.lineWidth, g.lineWidth, w - g.lineWidth * 2, h - g.lineWidth * 2);
  }
  g.fillStyle = o.cor || '#ffffff';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const n = linhas.length;
  linhas.forEach((t, i) => {
    let tam = o.tamanho || Math.floor(h / (n + 0.6));
    if (i > 0 && o.tamanho2) tam = o.tamanho2;
    g.font = `bold ${tam}px "Trebuchet MS", Arial, sans-serif`;
    while (g.measureText(t).width > w * 0.9 && tam > 10) { tam -= 2; g.font = `bold ${tam}px "Trebuchet MS", Arial, sans-serif`; }
    g.fillText(t, w / 2, h * (i + 0.5 + (n === 1 ? 0.02 : 0)) / n);
  });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// respiro no meio de um trabalho comprido: se já passou `ms` sem dar vez à tela, chama passo(k) (a barrinha anda e a tela não congela)
export const respiro = (passo, ms = 90) => { let t = performance.now(); return async (k) => { if (performance.now() - t < ms) return; await passo(k); t = performance.now(); }; };
