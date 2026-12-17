import { ATMOSPHERE_GLSL } from './atmosphere.js'

export const tileVertex = `
attribute vec2 texA;
attribute vec2 texB;
attribute vec4 shadeA;
attribute vec4 shadeB;
attribute float materialIndex;

varying vec2 vTexA;
varying vec2 vTexB;
varying vec4 vShadeA;
varying vec4 vShadeB;
varying float vMaterial;
varying vec3 vNormal;
varying vec3 vWorld;

void main() {
  vTexA = texA;
  vTexB = texB;
  vShadeA = shadeA;
  vShadeB = shadeB;
  vMaterial = materialIndex;
  vNormal = normal;
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorld = world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`

export const tileFragment = `
${ATMOSPHERE_GLSL}

uniform sampler2D gAtlas;
uniform highp sampler2D gMaterialTable;
uniform vec2 gAtlasTexels;
uniform float gPadMip;
uniform float gHidePlantGround;

varying vec2 vTexA;
varying vec2 vTexB;
varying vec4 vShadeA;
varying vec4 vShadeB;
varying float vMaterial;
varying vec3 vNormal;
varying vec3 vWorld;

vec4 tableTexel(int row, int column) {
  return texelFetch(gMaterialTable, ivec2(column, row), 0);
}

vec4 sampleSlot(int row, int slotIndex, vec2 u, vec2 du, vec2 dv) {
  vec4 slot = tableTexel(row, slotIndex);
  if (slot.z <= 0.0) return vec4(0.5, 0.5, 0.5, 1.0);
  vec4 average = tableTexel(row, slotIndex + 7);
  vec2 size = slot.zw;
  vec2 origin = slot.xy;
  float pad = gPadMip;
  vec2 gx = du * size;
  vec2 gy = dv * size;
  vec2 tx = gx * gAtlasTexels;
  vec2 ty = gy * gAtlasTexels;
  float major = max(max(length(tx), length(ty)), 1e-6);
  float minor = abs(tx.x * ty.y - tx.y * ty.x) / major;
  float limit = min(1.0, exp2(pad) / major);
  gx *= limit;
  gy *= limit;
  float level = log2(max(major / 4.0, minor));
  if (level >= pad + 2.0) return average;
  vec2 wrapped = fract(u) * size;
  float margin = pad < 0.5 ? 1.0 : clamp(level - pad + 1.58, 0.0, 1.0);
  vec2 inset = min(0.5 * size, (1.8 * exp2(pad) / gAtlasTexels) * margin);
  wrapped = clamp(wrapped, inset, size - inset);
  vec4 result = textureGrad(gAtlas, origin + wrapped, gx, gy);
  if (level > pad) result = mix(result, average, smoothstep(pad, pad + 2.0, level));
  return result;
}

void main() {
  vec2 duA = dFdx(vTexA);
  vec2 dvA = dFdy(vTexA);
  vec2 duB = dFdx(vTexB);
  vec2 dvB = dFdy(vTexB);

  int row = int(floor(vMaterial + 0.5));
  vec4 header = tableTexel(row, 0);
  int kind = int(floor(header.x + 0.5));
  int flags = int(floor(header.z + 0.5));

  if (gHidePlantGround > 0.5 && (flags & 32) != 0 && distance(vWorld, cameraPosition) < gPlantRadius) discard;

  vec3 colour;
  float alpha = 1.0;

  if (kind == 1) {
    vec4 weights = vShadeB;
    vec4 mask = (flags & 2) != 0 ? sampleSlot(row, 7, vTexB, duB, dvB) : vShadeB;
    if (header.y > 2.5) {
      weights = mask;
    } else if (header.y > 1.5) {
      weights = mix(mask, vShadeB, vShadeA.a);
    }
    vec3 s3 = atmLinear(sampleSlot(row, 3, vTexA, duA, dvA).rgb);
    vec3 s4 = atmLinear(sampleSlot(row, 4, vTexA, duA, dvA).rgb);
    vec3 s5 = atmLinear(sampleSlot(row, 5, vTexA, duA, dvA).rgb);
    vec3 s6 = atmLinear(sampleSlot(row, 6, vTexA, duA, dvA).rgb);
    vec3 lower = mix(s3, s4, weights.b);
    vec3 upper = mix(s5, s6, weights.b);
    colour = mix(lower, upper, weights.g);
  } else if (kind == 2) {
    colour = vec3(0.02, 0.06, 0.075);
  } else {
    vec4 base = sampleSlot(row, 1, vTexA, duA, dvA);
    colour = atmLinear(base.rgb);
    alpha = base.a;
    if ((flags & 1) != 0) {
      vec4 overlay = sampleSlot(row, 2, vTexB, duB, dvB);
      colour = mix(colour, atmLinear(overlay.rgb), overlay.a);
    }
  }

  if ((flags & 4) != 0) colour *= atmLinear(vShadeB.rgb);

  float glow = header.w;
  if ((flags & 8) != 0) glow *= gNight;

#ifdef GLOW
  if (kind == 3) alpha *= vShadeA.a;
  if (alpha * glow < 0.004) discard;
  vec3 emitted = atmTonemap(colour * glow * alpha) * (1.0 - atmFogAmount(vWorld));
  gl_FragColor = vec4(emitted, 1.0);
#else
#if defined(DECAL)
  alpha *= vShadeA.a;
  if (alpha < 0.004) discard;
#elif defined(CUTOUT)
  if (alpha < 0.33) discard;
  alpha = 1.0;
#else
  alpha = 1.0;
#endif
  vec3 n = normalize(vNormal) * (gl_FrontFacing ? 1.0 : -1.0);
  float shadow = atmShadow(vWorld, n);
#ifdef CUTOUT
  vec3 lit = atmLighting(colour, n, 1.0, 0.114, shadow) + atmTranslucency(colour, n, shadow);
#else
  vec3 lit = atmLighting(colour, n, vShadeA.r, vShadeA.g, shadow);
#endif
  lit += colour * glow * gNight;
  gl_FragColor = vec4(atmTonemap(atmFog(lit, vWorld)), alpha);
#endif
  #include <colorspace_fragment>
}
`
