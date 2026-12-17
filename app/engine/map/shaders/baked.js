import { ATMOSPHERE_GLSL } from './atmosphere.js'

export const bakedVertex = `
varying vec3 vWorld;
varying vec3 vNormal;
varying vec2 vUv;

void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorld = world.xyz;
  vNormal = normalize(mat3(modelMatrix) * normal);
  vUv = uv;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`

export const bakedFragment = `
${ATMOSPHERE_GLSL}

uniform sampler2D map;
uniform float gAlphaCut;

varying vec3 vWorld;
varying vec3 vNormal;
varying vec2 vUv;

void main() {
  vec4 albedo = texture2D(map, vUv);
  if (gAlphaCut > 0.0 && albedo.a < gAlphaCut) discard;
  vec3 n = normalize(vNormal) * (gl_FrontFacing ? 1.0 : -1.0);
  vec3 lit = atmLighting(albedo.rgb, n, 1.0, 0.25, atmShadow(vWorld, n));
  gl_FragColor = vec4(atmTonemap(atmFog(lit, vWorld)), 1.0);
  #include <colorspace_fragment>
}
`
