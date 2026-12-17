import { ATMOSPHERE_GLSL } from './atmosphere.js'

export const skyVertex = `
varying vec3 vDir;

void main() {
  vDir = position;
  mat4 rotationOnly = viewMatrix;
  rotationOnly[3] = vec4(0.0, 0.0, 0.0, 1.0);
  vec4 clip = projectionMatrix * rotationOnly * vec4(position, 1.0);
  gl_Position = clip.xyww;
}
`

export const skyFragment = `
${ATMOSPHERE_GLSL}

uniform vec3 gSkyTop;
uniform vec3 gSkyTopEdge;
uniform vec3 gSkyEast;
uniform vec3 gSkyWest;
uniform vec3 gSkyBand;
uniform vec3 gSkySun;
uniform float gSkyIntensity;

varying vec3 vDir;

void main() {
  vec3 d = normalize(vDir);
  float h = max(d.y, 0.0);
  vec3 horizon = mix(gSkyWest, gSkyEast, 0.5 + 0.5 * d.x);
  horizon = mix(horizon, gSkyBand, smoothstep(0.0, 0.25, h));
  vec3 sky = mix(horizon, gSkyTopEdge, smoothstep(0.1, 0.45, h));
  sky = mix(sky, gSkyTop, smoothstep(0.4, 0.95, h)) * gSkyIntensity;
  float q = max(dot(d, gSkySunDir), 0.0);
  sky += gSkySun * (30.0 * pow(q, 600.0) + 0.25 * pow(q, 12.0));
  vec3 haze = atmFogColour(d, 6000.0);
  sky = mix(sky, haze, pow(1.0 - h, 6.0));
  if (d.y < 0.0) sky = haze;
  gl_FragColor = vec4(atmTonemap(sky), 1.0);
  #include <colorspace_fragment>
}
`
