// Fabric materials for the toy-figure clothes.
// cloth(color, kind) -> THREE.Material. kind: 'cotton' (t-shirts, shirts), 'denim' (jeans), 'wool' (suits, jumpers),
// 'twill' (chinos, uniforms), 'leather', 'rubber' (shoes), 'satin' (dresses). Must be deterministic (no Math.random).
//
// How it works: every kind gets a small procedural, tileable "detail" texture (weave / twill / grain), generated once
// with a seeded hash, plus one shared "macro" texture of soft lumps (gentle folds + colour mottling). Both are mapped
// TRIPLANAR in the mesh's own (object) space, so the texture sticks to the part when it moves, has the same scale on
// every part whatever its UVs, and has no capsule/box UV seams. Texture channels (linear, not sRGB):
//   R,G = tangent-space normal x,y   B = albedo factor (0.5 = 1x)   A = roughness factor (0.5 = 1x)
// The passed colour still sets the hue; the maps only modulate it. Mipmapped so the fine weave fades smoothly to flat
// in wide shots (no shimmer); the soft macro folds keep the depth at any distance.
import * as THREE from 'three';
import { FABRIC_SPECS, makeDetail, makeMacro } from './toy_cloth_tex.js';

const cache = new Map();
export const FABRICS = ['cotton', 'denim', 'wool', 'twill', 'leather', 'rubber', 'satin'];

const texCache = new Map();
function dataTex(kind, build) {
  if (!texCache.has(kind)) {
    const { data, size } = build();
    const t = new THREE.DataTexture(data, size, size, THREE.RGBAFormat, THREE.UnsignedByteType);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true;
    t.anisotropy = 4; t.colorSpace = THREE.NoColorSpace; t.needsUpdate = true;
    texCache.set(kind, t);
  }
  return texCache.get(kind);
}

const VERT_PARS = /* glsl */`
varying vec3 vClothPos;
varying vec3 vClothN;
`;
const FRAG_PARS = /* glsl */`
uniform sampler2D clothDetail;
uniform sampler2D clothMacro;
uniform vec4 clothP; // x detail freq (tiles / unit), y macro freq, z detail normal strength, w macro normal strength
uniform vec4 clothQ; // x detail albedo amp, y macro albedo amp, z roughness amp, w macro roughness amp
uniform mat3 normalMatrix;
varying vec3 vClothPos;
varying vec3 vClothN;
`;
// samples are kept in main() scope and reused by the albedo / roughness / normal stages
const FRAG_SAMPLE = /* glsl */`
  vec3 clN = normalize( vClothN );
  vec3 clW = pow( abs( clN ), vec3( 4.0 ) ); clW /= ( clW.x + clW.y + clW.z );
  vec3 clPd = vClothPos * clothP.x, clPm = vClothPos * clothP.y;
  vec4 clDx = texture2D( clothDetail, clPd.zy + vec2( 0.37, 0.11 ) );
  vec4 clDy = texture2D( clothDetail, clPd.xz + vec2( 0.71, 0.53 ) );
  vec4 clDz = texture2D( clothDetail, clPd.xy );
  vec4 clMx = texture2D( clothMacro, clPm.zy + vec2( 0.29, 0.61 ) );
  vec4 clMy = texture2D( clothMacro, clPm.xz + vec2( 0.13, 0.83 ) );
  vec4 clMz = texture2D( clothMacro, clPm.xy );
  vec4 clD = clDx * clW.x + clDy * clW.y + clDz * clW.z;
  vec4 clM = clMx * clW.x + clMy * clW.y + clMz * clW.z;
  diffuseColor.rgb *= ( 1.0 + ( clD.b - 0.5 ) * 2.0 * clothQ.x ) * ( 1.0 + ( clM.b - 0.5 ) * 2.0 * clothQ.y );
`;
const FRAG_ROUGH = /* glsl */`
  roughnessFactor = clamp( roughnessFactor * ( 1.0 + ( clD.a - 0.5 ) * 2.0 * clothQ.z ) * ( 1.0 + ( clM.b - 0.5 ) * 2.0 * clothQ.w ), 0.04, 1.0 );
`;
const FRAG_NORMAL = /* glsl */`
  {
    vec2 tx = ( clDx.rg * 2.0 - 1.0 ) * clothP.z + ( clMx.rg * 2.0 - 1.0 ) * clothP.w;
    vec2 ty = ( clDy.rg * 2.0 - 1.0 ) * clothP.z + ( clMy.rg * 2.0 - 1.0 ) * clothP.w;
    vec2 tz = ( clDz.rg * 2.0 - 1.0 ) * clothP.z + ( clMz.rg * 2.0 - 1.0 ) * clothP.w;
    vec3 clDelta = clW.x * vec3( 0.0, tx.y, tx.x ) + clW.y * vec3( ty.x, 0.0, ty.y ) + clW.z * vec3( tz.x, tz.y, 0.0 );
    vec3 clNv = normalize( normalMatrix * normalize( clN + clDelta ) );
    normal = dot( clNv, normal ) < 0.0 ? - clNv : clNv;
  }
`;

function build(color, kind) {
  const S = FABRIC_SPECS[kind] || FABRIC_SPECS.cotton;
  const detail = dataTex(kind, () => makeDetail(kind));
  const macro = dataTex('__macro', () => makeMacro());
  const base = { color, roughness: S.roughness, metalness: 0 };
  const m = S.sheen ? new THREE.MeshPhysicalMaterial({ ...base, sheen: S.sheen, sheenRoughness: S.sheenRoughness,
    sheenColor: new THREE.Color(color).lerp(new THREE.Color('#ffffff'), S.sheenWhite ?? 0.5) })
    : new THREE.MeshStandardMaterial(base);
  m.onBeforeCompile = (sh) => {
    sh.uniforms.clothDetail = { value: detail };
    sh.uniforms.clothMacro = { value: macro };
    sh.uniforms.clothP = { value: new THREE.Vector4(1 / S.tile, 1 / S.macroTile, S.normal, S.macroNormal) };
    sh.uniforms.clothQ = { value: new THREE.Vector4(S.albedo, S.macroAlbedo, S.roughAmp, S.macroRough ?? 0) };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\n' + VERT_PARS)
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n vClothN = objectNormal;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n vClothPos = transformed;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\n' + FRAG_PARS)
      .replace('#include <map_fragment>', '#include <map_fragment>\n' + FRAG_SAMPLE)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + FRAG_ROUGH)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + FRAG_NORMAL);
  };
  m.customProgramCacheKey = () => 'toycloth1';
  m.userData.fabric = kind;
  return m;
}

export function cloth(color, kind = 'cotton') {
  const k = color + '|' + kind;
  if (!cache.has(k)) cache.set(k, build(color, kind));
  return cache.get(k);
}
