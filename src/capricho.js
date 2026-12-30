// Parte 71: névoa com o clarão do sol, janela com cortina, vitrine com prateleira e luz de noite em cada casa por si,
// e a miudeza (grade, beira de telha) que aparece aos poucos em vez de pular na tela.
import * as THREE from 'three';
import { PONTOS } from './plantas.js';

// a névoa olhando para o lado do sol fica clara e quente, como de verdade
export function ceuNaNevoa() {
  const C = THREE.ShaderChunk;
  C.fog_pars_vertex = '#ifdef USE_FOG\n varying float vFogDepth; varying vec3 vNevoa;\n#endif';
  C.fog_vertex = '#ifdef USE_FOG\n vFogDepth = - mvPosition.z; vNevoa = mvPosition.xyz;\n#endif';
  C.fog_pars_fragment = C.fog_pars_fragment.replace('varying float vFogDepth;', 'varying float vFogDepth; varying vec3 vNevoa;');
  C.fog_fragment = C.fog_fragment.replace('gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );', `vec3 corN = fogColor;
    #if defined( STANDARD ) && NUM_DIR_LIGHTS > 0
      float ns = max(dot(normalize(vNevoa), directionalLights[0].direction), 0.0); corN = mix(corN, corN * 0.6 + min(directionalLights[0].color, vec3(3.0)) * 0.22, 0.55 * ns * ns * ns);
    #endif
    gl_FragColor.rgb = mix( gl_FragColor.rgb, corN, fogFactor );`);
}

export function janelas(mat, uTempo) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uTempo = uTempo;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; varying vec3 vWN; // janela')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz; vWN = normalize(mat3(modelMatrix) * objectNormal);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uTempo; varying vec3 vWP; varying vec3 vWN; float sorte(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }')
      .replace('#include <color_fragment>', `#include <color_fragment>
        float jS = vColor.a, jA = fract(jS * 7.13), jC = 0.0, jL = 1.0, jP = 0.0; vec3 jN = normalize(vWN);
        if (abs(jN.y) < 0.5) {
          vec3 olho = normalize(vWP - cameraPosition), lado = normalize(vec3(-jN.z, 0.0, jN.x)); float fundo = max(-dot(olho, jN), 0.12), u = dot(vWP, lado), longeJ = length(vWP - cameraPosition), nit = 1.0 - smoothstep(22.0, 60.0, longeJ);
          if (jS < 0.08) { // vitrine: prateleira com mercadoria lá dentro (anda com o olhar, parece fundo de verdade)
            vec2 q = vec2(u, vWP.y) + vec2(dot(olho, lado), olho.y) / fundo * 0.7; vec2 md = vec2(0.17, 0.44), c = floor(q / md), f = fract(q / md); float h = sorte(c), tem = step(0.22, h) * step(0.12, f.x) * step(f.x, 0.88) * step(f.y, 0.35 + 0.5 * fract(h * 9.0));
            vec3 merc = mix(vec3(0.5, 0.44, 0.37), 0.4 + 0.4 * cos(6.283 * (h * 1.7 + vec3(0.0, 0.33, 0.67))), 0.22) * (0.55 + 0.6 * fract(h * 17.0)); float tabua = step(0.93, f.y);
            diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.05, 0.055, 0.06), mix(merc * 0.34, vec3(0.3, 0.27, 0.22), tabua), max(tem, tabua)), 0.8 * nit); jC = 0.72 * nit + 0.1; jL = mix(0.6, mix(0.75, 0.2 + merc.r * 0.7, max(tem, tabua)), nit);
          } else if (jA > 0.42) { // cortina clara, com as dobras do pano
            float dobra = 0.5 + 0.5 * sin(u * 46.0 + sin(vWP.y * 3.0 + jS * 40.0) * 1.2); vec3 pano = mix(vec3(0.62, 0.58, 0.5), jA > 0.8 ? vec3(0.42, 0.5, 0.58) : jA > 0.65 ? vec3(0.6, 0.44, 0.34) : vec3(0.66, 0.64, 0.6), 0.7);
            diffuseColor.rgb = mix(diffuseColor.rgb, pano * mix(0.42, mix(0.3, 0.52, dobra), nit), 0.72); jC = 0.7; jL = 0.55;
          } else { diffuseColor.rgb *= 0.55 + 0.35 * jS; jC = 0.15; }
          jP = jS < 0.08 ? 1.0 : step(0.38, fract(jS * 31.7)); // de noite nem toda casa está acordada
          jL *= jP * mix(0.7, 1.15, fract(jS * 13.3));
        }`)
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor *= 1.0 - jC * 0.75;')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor += jC * 0.05;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n{ float jT = fract(jS * 5.7); totalEmissiveRadiance *= jL * (jT > 0.7 ? vec3(0.8, 1.05, 1.5) : vec3(1.0)); // luz amarela, luz branca ou televisão piscando\n if (jT > 0.9 && jS > 0.08) totalEmissiveRadiance *= vec3(0.5, 0.7, 1.1) * (0.5 + 0.35 * sin(uTempo * 7.0 + jS * 40.0) * sin(uTempo * 2.3 + jS * 9.0) + 0.2 * step(0.7, fract(uTempo * 0.8 + jS * 5.0))); }');
  };
}

// cópia do material para a peça miúda: some em pontinhos no fim da distância dela
export function pecaMiuda(mats) {
  const faixa = { value: new THREE.Vector2(90, 130) }, M = { faixa };
  for (const k of ['padrao', 'metal', 'telha', 'tijolo', 'azulejo']) {
    const a = mats[k], b = a.clone(), antes = a.onBeforeCompile, chave = a.customProgramCacheKey();
    b.onBeforeCompile = (sh, r) => { antes.call(b, sh, r); sh.uniforms.uMiudo = faixa; sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec2 uMiudo; ' + PONTOS).replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n{ float dM = length(vViewPosition); if (dM > uMiudo.x && pontinho() < smoothstep(uMiudo.x, uMiudo.y, dM)) discard; }'); };
    b.customProgramCacheKey = () => 'miudo|' + k + chave; M[k] = b;
  }
  return M;
}
