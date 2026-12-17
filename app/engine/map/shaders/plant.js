import { ATMOSPHERE_GLSL, CULLED_POSITION } from './atmosphere.js'

const placement = `
attribute vec4 plantPosition;
attribute vec4 plantRotation;
attribute vec2 plantScale;
attribute vec2 plantLayer;

uniform vec3 gObserver;
uniform float gPlantRadius;

vec3 rotateByQuat(vec4 q, vec3 v) {
  return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v);
}

bool outsidePlantRadius() {
  return distance(plantPosition.xyz, gObserver) >= gPlantRadius;
}

vec3 plantWorld() {
  vec3 local = (modelMatrix * vec4(position, 1.0)).xyz * vec3(plantScale.x, plantScale.y, plantScale.x);
  return rotateByQuat(plantRotation, local) + plantPosition.xyz;
}
`

const layerSampler = `
#ifdef LAYERS
uniform highp sampler2DArray gLayerTexture;
#else
uniform sampler2D gLayerTexture;
#endif

vec4 sampleLayer(vec2 st, float layer) {
#ifdef LAYERS
  return texture(gLayerTexture, vec3(st, floor(layer + 0.5)));
#else
  return texture2D(gLayerTexture, st);
#endif
}
`

export const plantVertex = `
${placement}
attribute vec4 plantShade;
#ifdef TINT
attribute vec4 plantTint;
#endif

varying vec3 vNormal;
varying vec2 vUv;
varying vec2 vLayer;
varying vec4 vShade;
varying vec4 vTint;
varying vec3 vWorld;

void main() {
  vNormal = rotateByQuat(plantRotation, normal);
  vUv = uv;
  vLayer = plantLayer;
  vShade = plantShade;
#ifdef TINT
  vTint = plantTint;
#else
  vTint = vec4(1.0);
#endif
  vec3 world = plantWorld();
  vWorld = world;
  if (outsidePlantRadius()) {
    gl_Position = ${CULLED_POSITION};
    return;
  }
  gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.0);
}
`

export const plantFragment = `
${ATMOSPHERE_GLSL}
${layerSampler}

varying vec3 vNormal;
varying vec2 vUv;
varying vec2 vLayer;
varying vec4 vShade;
varying vec4 vTint;
varying vec3 vWorld;

void main() {
  bool untextured = vLayer.x >= 254.5;
  bool leaf = vLayer.y > 0.5;
  vec4 sampled = sampleLayer(vUv, vLayer.x);
  vec4 texel = untextured ? vec4(0.5, 0.5, 0.5, 1.0) : sampled;
  if (leaf && texel.a < 0.33) discard;
  vec3 colour = atmLinear(texel.rgb) * atmLinear(vTint.rgb);
  vec3 n = normalize(vNormal) * (gl_FrontFacing ? 1.0 : -1.0);
  float shadow = atmShadow(vWorld, n);
  vec3 lit = atmLighting(colour, n, vShade.r, 0.114, shadow);
  if (leaf) lit += atmTranslucency(colour, n, shadow);
  gl_FragColor = vec4(atmTonemap(atmFog(lit, vWorld)), 1.0);
  #include <colorspace_fragment>
}
`

export const plantDepthVertex = `
${placement}

varying vec2 vUv;
varying vec2 vLayer;

void main() {
  vUv = uv;
  vLayer = plantLayer;
  if (outsidePlantRadius()) {
    gl_Position = ${CULLED_POSITION};
    return;
  }
  gl_Position = projectionMatrix * viewMatrix * vec4(plantWorld(), 1.0);
}
`

export const plantDepthFragment = `
${layerSampler}

varying vec2 vUv;
varying vec2 vLayer;

void main() {
  vec4 sampled = sampleLayer(vUv, vLayer.x);
  if (vLayer.y > 0.5 && vLayer.x < 254.5 && sampled.a < 0.43) discard;
  gl_FragColor = vec4(1.0);
}
`
