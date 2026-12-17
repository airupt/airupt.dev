import { ATMOSPHERE_GLSL } from './atmosphere.js'

export const waterVertex = `
varying vec3 vWorld;

void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorld = world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`

export const waterFragment = `
${ATMOSPHERE_GLSL}

varying vec3 vWorld;

void main() {
  vec3 n = vec3(0.0, 1.0, 0.0);
  vec3 v = normalize(cameraPosition - vWorld);
  vec3 body = atmLighting(vec3(0.018, 0.06, 0.075), n, 1.0, 0.1, atmShadow(vWorld, n));
  float fresnel = 0.02 + 0.98 * pow(1.0 - max(dot(n, v), 0.0), 5.0);
  vec3 reflection = atmFogColour(reflect(-v, n), 3000.0);
  vec3 halfway = normalize(v + gLightDir);
  vec3 glint = gSunColour * pow(max(dot(n, halfway), 0.0), 380.0) * 2.5;
  vec3 colour = mix(body, reflection, 0.85 * fresnel) + glint;
  gl_FragColor = vec4(atmTonemap(atmFog(colour, vWorld)), 1.0);
  #include <colorspace_fragment>
}
`
