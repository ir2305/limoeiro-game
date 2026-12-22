// Luz do céu nas superfícies foscas (parede, chão, telha, folha).
// O reflexo "de verdade" do céu é caro e só faz diferença em vidro, metal e água; numa parede fosca ele é
// praticamente um degradê: cor do céu por cima, cor do chão por baixo. É isso que se calcula aqui, bem barato.
import * as THREE from 'three';

export const uAmb = { cima: { value: new THREE.Color() }, baixo: { value: new THREE.Color() } };

export function luzDoCeu(mat) {
  const antes = mat.onBeforeCompile, chave = antes.toString();
  mat.onBeforeCompile = (sh, r) => {
    antes.call(mat, sh, r);
    sh.uniforms.uAmbCima = uAmb.cima; sh.uniforms.uAmbBaixo = uAmb.baixo;
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uAmbCima, uAmbBaixo;')
      .replace('#include <lights_fragment_maps>', `
        #if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
          float ambY = inverseTransformDirection( geometryNormal, viewMatrix ).y * 0.5 + 0.5;
          vec3 ambC = mix( uAmbBaixo, uAmbCima, ambY ) * envMapIntensity;
          iblIrradiance += PI * ambC; radiance += ambC;
        #endif`);
  };
  mat.customProgramCacheKey = () => 'ceu|' + chave;
  return mat;
}

// Sombra em modo leve: 4 leituras com transição suave (o padrão do three.js faz mais de 17 por ponto da tela)
export function sombraBarata() {
  const k = 'shadowmap_pars_fragment', src = THREE.ShaderChunk[k];
  const i = src.indexOf('#if defined( SHADOWMAP_TYPE_PCF )'), j = src.indexOf('#elif defined( SHADOWMAP_TYPE_PCF_SOFT )');
  if (i < 0 || j < 0) return;
  THREE.ShaderChunk[k] = src.slice(0, i) + `#if defined( SHADOWMAP_TYPE_PCF )
			vec2 tx = 1.0 / shadowMapSize, p = shadowCoord.xy * shadowMapSize - 0.5, f = fract( p ), q = ( floor( p ) + 0.5 ) * tx;
			f = f * f * ( 3.0 - 2.0 * f );
			shadow = mix(
				mix( texture2DCompare( shadowMap, q, shadowCoord.z ), texture2DCompare( shadowMap, q + vec2( tx.x, 0.0 ), shadowCoord.z ), f.x ),
				mix( texture2DCompare( shadowMap, q + vec2( 0.0, tx.y ), shadowCoord.z ), texture2DCompare( shadowMap, q + tx, shadowCoord.z ), f.x ), f.y );
		` + src.slice(j);
}
