import { ATMOSPHERE_GLSL, CULLED_POSITION } from './atmosphere.js'

export const treeVertex = `
attribute vec3 cardCenter;
attribute vec2 cardSize;
attribute vec4 cardRect;

uniform float gNearCut;

varying vec2 vUv;
varying vec3 vCentre;
varying vec3 vWorld;

void main() {
  vec4 centre = modelMatrix * vec4(cardCenter, 1.0);
  vCentre = centre.xyz;
  vec2 t = 0.5 - position.xy;
  vec2 st = mix(cardRect.xy, cardRect.zw, t);
  vUv = vec2(st.x, 1.0 - st.y);
  vec2 offset = position.xy * cardSize;
  vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
  vec3 up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
  vWorld = centre.xyz + right * offset.x + up * offset.y;
  if (cardSize.x == 0.0 || distance(cameraPosition, centre.xyz) < gNearCut) {
    gl_Position = ${CULLED_POSITION};
    return;
  }
  vec4 viewPos = viewMatrix * centre;
  viewPos.xy += offset;
  gl_Position = projectionMatrix * viewPos;
}
`

export const treeFragment = `
${ATMOSPHERE_GLSL}

uniform sampler2D map;

varying vec2 vUv;
varying vec3 vCentre;
varying vec3 vWorld;

void main() {
  vec4 albedo = texture2D(map, vUv);
  if (albedo.a <= 0.25) discard;
  float shadow = atmShadow(vCentre + 2.0 * gLightDir, vec3(0.0, 1.0, 0.0));
  vec3 light = gAmbientDirect + gSunColour * max(gLightDir.y, 0.0) * shadow + gNaturalDown + gArtificialDown * 0.114;
  vec3 lit = albedo.rgb * light * 0.85;
  gl_FragColor = vec4(atmTonemap(atmFog(lit, vWorld)), 1.0);
  #include <colorspace_fragment>
}
`
