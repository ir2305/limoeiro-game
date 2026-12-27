// Relevo e desgaste (Parte 57). Cada material calcula uma altura ("alt", em metros) junto com a cor; aqui ela vira relevo na luz
// (mapa de normais calculado na hora, sem baixar imagem nem ler textura de novo) e "gasto" muda o brilho de cada pedacinho (aspereza do PBR).
// Longe da câmera o relevo some sozinho, para não chiar nem pesar.
export const uRelevo = { value: 1 }; // 1 no gráfico alto; menor no leve

export function comRelevo(sh) {
  sh.uniforms.uRelevo = uRelevo;
  sh.fragmentShader = sh.fragmentShader
    .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nfloat alt = 0.0, gasto = 0.0;')
    .replace('#include <common>', '#include <common>\nuniform float uRelevo;')
    .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor + gasto, 0.05, 1.0);')
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { float perto = uRelevo * (1.0 - smoothstep(14.0, 60.0, vViewPosition.z));
        if (perto > 0.01) {
          vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx);
          float dt = dot(sx, r1) * faceDirection; vec3 gr = sign(dt) * (dFdx(alt) * r1 + dFdy(alt) * r2);
          float lim = length(gr) / max(abs(dt), 1e-9); gr *= min(1.0, 1.1 / max(lim, 1e-4)); // trava a inclinação: borda dura não vira pontinho
          normal = normalize(abs(dt) * normal - perto * gr);
        } }`);
}
