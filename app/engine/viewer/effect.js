const VERT = `#version 300 es
in vec2 p;
out vec2 uv;
void main() {
  uv = p * 0.5 + 0.5;
  uv.y = 1.0 - uv.y;
  gl_Position = vec4(p, 0.0, 1.0);
}`

const FRAG = `#version 300 es
precision highp float;
in vec2 uv;
out vec4 color;
uniform sampler2D scene;
uniform float split, time, aspect;
uniform float exposure, saturation, noise, bloom, threshold, blur, blurVig, blurVigRadius;
uniform float vigIntensity, vigRadius, vigContrast, chrom, lens;
uniform vec3 vigColor, shift, correct;
uniform float shiftCutoff, correctCutoff;

float luma(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }

vec3 sampleScene(vec2 t, float lod) {
  vec2 d = t - 0.5;
  float r2 = dot(d * vec2(aspect, 1.0), d * vec2(aspect, 1.0));
  vec2 base = 0.5 + d * (1.0 + lens * r2 * 0.12);
  vec2 off = d * chrom * 0.15;
  vec2 px = exp2(lod) / vec2(textureSize(scene, 0));
  vec3 sum = vec3(0.0);
  for (int i = 0; i < 8; i++) {
    float a = float(i) * 0.7854 + 0.39;
    vec2 o = lod > 0.5 ? vec2(cos(a), sin(a)) * px * 1.2 : vec2(0.0);
    sum += vec3(
      textureLod(scene, base + off + o, lod).r,
      textureLod(scene, base + o, lod).g,
      textureLod(scene, base - off + o, lod).b
    );
  }
  return sum / 8.0;
}

void main() {
  vec3 src = textureLod(scene, uv, 0.0).rgb;
  if (uv.x < split) {
    color = vec4(src, 1.0);
    return;
  }
  vec2 d = (uv - 0.5) * 2.0;
  float r = clamp(length(d) / 1.4142, 0.0, 1.0);
  float edgeBlur = blurVig * pow(r, max(blurVigRadius * 0.15, 0.5));
  vec3 c = sampleScene(uv, clamp(blur * 4.0 + edgeBlur * 4.0, 0.0, 6.0));
  vec3 glow = textureLod(scene, uv, 5.0).rgb;
  c += max(glow - vec3(clamp(threshold, 0.2, 1.0)), 0.0) * min(bloom, 4.0) * 0.25;
  c *= exp2(exposure);
  float l = luma(c);
  c = mix(vec3(l), c, saturation);
  float dark = shiftCutoff > 0.0 ? 1.0 - smoothstep(0.0, min(shiftCutoff, 1.0), l) : 0.0;
  c = mix(c, c * shift, dark * 0.7);
  float bright = smoothstep(min(correctCutoff, 1.0) * 0.5, min(correctCutoff, 1.0) * 0.5 + 0.5, l);
  c = mix(c, c * correct, bright);
  float v = vigIntensity * pow(r, max(vigRadius * 0.5, 0.5));
  v = clamp(v * (1.0 + vigContrast), 0.0, 1.0);
  c = mix(c, vigColor * l * 1.5, v);
  c += (hash(floor(uv * vec2(1600.0, 925.0)) + fract(time * 13.0)) - 0.5) * noise * 0.15;
  color = vec4(clamp(c, 0.0, 1.0), 1.0);
}`

const NEUTRAL = {
  exposure: 0, saturation: 1, noise: 0, bloom: 0, threshold: 1, blur: 0, blurVig: 0, blurVigRadius: 0,
  vigIntensity: 0, vigRadius: 0, vigContrast: 0, chrom: 0, lens: 0,
  vigColor: [0, 0, 0], shift: [1, 1, 1], correct: [1, 1, 1], shiftCutoff: 4, correctCutoff: 0
}

export function paramsFrom(vars) {
  const get = k => vars[k]?.[0]
  const col = (k, d) => ['r', 'g', 'b'].some(c => vars[`${k}_${c}`]) ? ['r', 'g', 'b'].map((c, i) => get(`${k}_${c}`) ?? d[i]) : undefined
  const out = {
    exposure: get('postfx_exposure'),
    saturation: get('postfx_desaturation'),
    noise: get('postfx_noise'),
    bloom: get('postfx_intensity_bloom'),
    threshold: get('postfx_bright_pass_thresh'),
    blur: get('screen_blur_intensity'),
    blurVig: get('blur_vignetting_intensity'),
    blurVigRadius: get('blur_vignetting_radius'),
    vigIntensity: get('postfx_vignetting_intensity'),
    vigRadius: get('postfx_vignetting_radius'),
    vigContrast: get('postfx_vignetting_contrast'),
    vigColor: col('postfx_vignetting_col', [0, 0, 0]),
    chrom: get('chrom_aberration_coeff'),
    lens: get('lens_dist_coeff'),
    shift: col('postfx_shift_col', [1, 1, 1]),
    shiftCutoff: get('postfx_shift_cutoff'),
    correct: col('postfx_correct_col', [1, 1, 1]),
    correctCutoff: get('postfx_correct_cutoff')
  }
  return Object.fromEntries(Object.entries(out).filter(([, v]) => v !== undefined))
}

export function layerWeight(layer, ms) {
  const total = layer.delay + layer.in + Math.min(layer.hold, 4000) + layer.out
  if (layer.loop === 'hold_only' || layer.hold >= 100000) return ms < layer.delay ? 0 : Math.min(1, layer.in ? (ms - layer.delay) / layer.in : 1)
  const t = ms % (total + 600)
  if (t < layer.delay) return 0
  if (t < layer.delay + layer.in) return (t - layer.delay) / layer.in
  if (t < layer.delay + layer.in + Math.min(layer.hold, 4000)) return 1
  const o = t - layer.delay - layer.in - Math.min(layer.hold, 4000)
  return o < layer.out ? 1 - o / layer.out : 0
}

export function postfxParams(postfx, modifiers, seconds) {
  let p = neutralParams()
  const ms = seconds * 1000
  const blend = postfx.blend && !postfx.blend.disabled ? postfx.blend : null
  const s = blend ? Math.min(1, Math.max(0, blend.bias + 0.5 * Math.sin(seconds * blend.frequency * Math.PI * 2))) : 0
  for (const layer of postfx.layers) {
    if (layer.disabled) continue
    const mod = modifiers.get(layer.modifier)
    if (!mod) continue
    let w = layerWeight(layer, ms)
    if (blend && layer.modifier === blend.a) w *= 1 - s
    if (blend && layer.modifier === blend.b) w *= s
    if (w <= 0) continue
    p = mixParams(p, { ...p, ...paramsFrom(mod.vars) }, w)
  }
  return p
}

export function mixParams(a, b, t) {
  const out = {}
  for (const k of Object.keys(NEUTRAL)) {
    const x = a[k] ?? NEUTRAL[k]
    const y = b[k] ?? NEUTRAL[k]
    out[k] = Array.isArray(x) ? x.map((v, i) => v + (y[i] - v) * t) : x + (y - x) * t
  }
  return out
}

export const neutralParams = () => ({ ...NEUTRAL })

export function createEffectView(canvas, imageUrl) {
  const gl = canvas.getContext('webgl2', { antialias: false, preserveDrawingBuffer: false })
  if (!gl) throw new Error('WebGL2 unavailable')
  const shader = (type, src) => {
    const s = gl.createShader(type)
    gl.shaderSource(s, src)
    gl.compileShader(s)
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s))
    return s
  }
  const program = gl.createProgram()
  gl.attachShader(program, shader(gl.VERTEX_SHADER, VERT))
  gl.attachShader(program, shader(gl.FRAGMENT_SHADER, FRAG))
  gl.linkProgram(program)
  gl.useProgram(program)
  const buffer = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
  const loc = gl.getAttribLocation(program, 'p')
  gl.enableVertexAttribArray(loc)
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)
  const uniforms = new Map()
  const u = name => uniforms.get(name) ?? uniforms.set(name, gl.getUniformLocation(program, name)).get(name)
  const texture = gl.createTexture()
  let ready = false
  let aspect = 16 / 9
  const image = new Image()
  image.onload = () => {
    gl.bindTexture(gl.TEXTURE_2D, texture)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image)
    gl.generateMipmap(gl.TEXTURE_2D)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    aspect = image.width / image.height
    ready = true
  }
  image.src = imageUrl

  return {
    get aspect() {
      return aspect
    },
    render(params, split, time) {
      if (!ready) return
      const w = canvas.clientWidth * Math.min(devicePixelRatio, 2)
      const h = canvas.clientHeight * Math.min(devicePixelRatio, 2)
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w
        canvas.height = h
      }
      gl.viewport(0, 0, w, h)
      gl.uniform1i(u('scene'), 0)
      gl.uniform1f(u('split'), split)
      gl.uniform1f(u('time'), time)
      gl.uniform1f(u('aspect'), aspect)
      for (const [k, v] of Object.entries(params)) {
        if (Array.isArray(v)) gl.uniform3fv(u(k), v)
        else gl.uniform1f(u(k), v)
      }
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    },
    dispose() {
      gl.deleteTexture(texture)
      gl.deleteBuffer(buffer)
      gl.deleteProgram(program)
    }
  }
}
