export const CULLED_POSITION = 'vec4(2.0, 2.0, 2.0, 1.0)'

export const ATMOSPHERE_GLSL = `
uniform vec3 gLightDir;
uniform vec3 gSkySunDir;
uniform vec3 gSunColour;
uniform vec3 gAmbientDirect;
uniform vec3 gNaturalUp;
uniform vec3 gNaturalDown;
uniform vec3 gArtificialUp;
uniform vec3 gArtificialDown;
uniform float gExposure;
uniform vec4 gCurveA;
uniform vec3 gCurveB;
uniform float gNight;
uniform vec4 gFogParams;
uniform vec3 gFogSunSide;
uniform vec3 gFogFarSide;
uniform vec3 gFogClose;
uniform float gFogSunPower;
uniform highp sampler2DShadow gShadowDepth;
uniform mat4 gShadowProjection;
uniform float gShadowEnabled;
uniform float gShadowStep;
uniform float gPlantRadius;

float atmLinear(float c) {
  return c < 0.04045 ? c / 12.92 : pow((c + 0.055) / 1.055, 2.4);
}

vec3 atmLinear(vec3 c) {
  return vec3(atmLinear(c.r), atmLinear(c.g), atmLinear(c.b));
}

float atmShadow(vec3 worldPos, vec3 n) {
  if (gShadowEnabled < 0.5) return 1.0;
  float facing = max(dot(n, gLightDir), 0.0);
  vec3 biased = worldPos + n * ((0.15 + 0.6 * (1.0 - facing)) * gShadowEnabled);
  vec4 clip = gShadowProjection * vec4(biased, 1.0);
  vec3 q = clip.xyz / clip.w;
  if (q.x < 0.0 || q.x > 1.0 || q.y < 0.0 || q.y > 1.0 || q.z > 1.0) return 1.0;
  float ref = q.z - 0.0004;
  float total = 0.0;
  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 at = q.xy + vec2(float(i), float(j)) * gShadowStep;
      total += textureLod(gShadowDepth, vec3(at, ref), 0.0);
    }
  }
  float lit = total / 9.0;
  float edge = min(min(q.x, q.y), min(1.0 - q.x, 1.0 - q.y));
  return mix(1.0, lit, smoothstep(0.0, 0.08, edge));
}

vec3 atmLighting(vec3 albedo, vec3 n, float naturalOcc, float artificialOcc, float shadow) {
  float u = 0.5 * n.y + 0.5;
  vec3 direct = gAmbientDirect + gSunColour * max(dot(n, gLightDir), 0.0) * shadow;
  vec3 natural = mix(gNaturalUp, gNaturalDown, u) * naturalOcc;
  vec3 artificial = mix(gArtificialUp, gArtificialDown, u) * artificialOcc;
  return albedo * direct + albedo * natural + albedo * artificial;
}

vec3 atmTranslucency(vec3 albedo, vec3 n, float shadow) {
  return albedo * gSunColour * 0.25 * max(-dot(n, gLightDir), 0.0) * shadow;
}

float atmFogAmount(vec3 worldPos) {
  vec3 delta = worldPos - cameraPosition;
  float dist = length(delta);
  float k = max(gFogParams.y, 1e-6);
  float h0 = max(cameraPosition.y - gFogParams.z, 0.0);
  float h1 = max(worldPos.y - gFogParams.z, 0.0);
  float dh = h1 - h0;
  float heightTerm = abs(dh) > 1.0 ? (exp(-k * h0) - exp(-k * h1)) / (k * dh) : exp(-k * h0);
  float flat2 = length(delta.xz);
  return 1.0 - exp(-gFogParams.x * gFogParams.w * (dist * heightTerm + 0.9 * flat2));
}

vec3 atmFogColour(vec3 dir, float range) {
  vec2 viewFlat = dir.xz / max(length(dir.xz), 0.001);
  vec2 sunFlat = gSkySunDir.xz / max(length(gSkySunDir.xz), 0.001);
  float towardSun = pow(clamp(0.5 * dot(viewFlat, sunFlat) + 0.5, 0.0, 1.0), gFogSunPower);
  float blend = clamp(range / 3000.0, 0.0, 1.0);
  return mix(gFogClose, mix(gFogFarSide, gFogSunSide, towardSun), blend);
}

vec3 atmFog(vec3 colour, vec3 worldPos) {
  vec3 delta = worldPos - cameraPosition;
  float dist = length(delta);
  vec3 fogCol = atmFogColour(delta / max(dist, 1e-6), dist);
  return mix(colour, fogCol, atmFogAmount(worldPos));
}

vec3 atmTonemap(vec3 colour) {
  vec3 x = max(colour, 0.0) * gExposure;
  float A = gCurveA.x;
  float B = gCurveA.y;
  float C = gCurveA.z;
  float D = gCurveA.w;
  float E = gCurveB.x;
  float F = gCurveB.y;
  vec3 curve = (x * (A * x + C * B) + D * E) / (x * (A * x + B) + D * F) - E / F;
  return curve * gCurveB.z;
}
`
