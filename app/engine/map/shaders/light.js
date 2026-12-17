import { ATMOSPHERE_GLSL } from './atmosphere.js'

export const lightVertex = `
attribute vec4 lightPoint;

uniform float gPixelScale;
uniform float gNight;

varying vec3 vColour;
varying vec3 vWorld;

void main() {
  vec4 viewPos = viewMatrix * vec4(position, 1.0);
  float depth = -viewPos.z;
  float strength = lightPoint.a;
  gl_PointSize = clamp((900.0 + 2600.0 * strength) / max(depth, 1.0), 2.0, 48.0) * gPixelScale;
  vColour = lightPoint.rgb * (0.6 + 2.4 * strength) * gNight;
  vWorld = position;
  gl_Position = projectionMatrix * viewPos;
}
`

export const lightFragment = `
${ATMOSPHERE_GLSL}

varying vec3 vColour;
varying vec3 vWorld;

void main() {
  vec2 p = gl_PointCoord * 2.0 - 1.0;
  float r = dot(p, p);
  if (r > 1.0) discard;
  float core = exp(-9.0 * r);
  float fall = 1.0 - r;
  float halo = 0.25 * fall * fall;
  vec3 value = vColour * (3.0 * core + halo) / max(gExposure, 0.001);
  gl_FragColor = vec4(atmTonemap(value) * (1.0 - atmFogAmount(vWorld)), 1.0);
  #include <colorspace_fragment>
}
`
