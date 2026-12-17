import * as THREE from 'three'
import { gtaToThree } from '../core/axes.js'

const DEG = Math.PI / 180
const ss = THREE.MathUtils.smoothstep
const luma = c => 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b
const FAIR_WEATHER = /^(EXTRASUNNY|CLEAR|CLOUDS)$/

const roll = (v, a) => {
  const c = Math.cos(a), s = Math.sin(a)
  return [v[0], v[1] * c - v[2] * s, v[1] * s + v[2] * c]
}

function sampleAt(samples, hour) {
  for (let i = 0; i < samples.length; i++) {
    const last = i === samples.length - 1
    const next = last ? 0 : i + 1
    const end = last ? samples[0].hour + 24 : samples[next].hour
    if ((hour >= samples[i].hour && hour < end) || last) {
      const span = end - samples[i].hour - samples[i].duration
      const t = span > 0 ? (hour - samples[i].hour - samples[i].duration) / span : 0
      return { i, next, t: Math.min(1, Math.max(0, t)) }
    }
  }
  return { i: 0, next: 0, t: 0 }
}

function pickWeather(weathers, name) {
  if (weathers[name]) return name
  if (weathers.EXTRASUNNY) return 'EXTRASUNNY'
  return Object.keys(weathers)[0]
}

function keyframes(timecycle, weather, hour) {
  const w = timecycle.weathers[weather]
  const { i, next, t } = sampleAt(timecycle.samples, hour)
  const k = (name, fallback = 0) => (w[name] ? w[name][i] * (1 - t) + w[name][next] * t : fallback)
  const col = (name, scale = 1) => new THREE.Color(k(`${name}_r`) * scale, k(`${name}_g`) * scale, k(`${name}_b`) * scale)
  return { k, col }
}

function celestial(timecycle, hour) {
  const q = Math.PI * (0.5 + (hour - 6) / 14)
  const r = (Math.PI * (hour > 12 ? hour - 7 : hour + 17)) / 9
  const sunG = roll([Math.sin(q), -Math.cos(q), 0], timecycle.sunRoll * DEG)
  const moonG = roll([-Math.sin(r), 0, -Math.cos(r)], -timecycle.moonRoll * DEG)
  const lightG = (hour < 5 || hour > 21 ? moonG : sunG).slice()
  lightG[2] = Math.max(lightG[2], 0)
  return { sunDir: gtaToThree(...sunG).normalize(), lightDir: gtaToThree(...lightG).normalize() }
}

function nightFactor(hour, fair) {
  const step = (a, b) => Math.min(1, Math.max(0, (hour - a) / (b - a)))
  const raw = Math.max(step(19.75, 20.25), 1 - step(5.75, 6.25))
  return fair ? ss(raw, 0, 1) : raw
}

function readState({ k, col }) {
  const fogHdr = k('fog_hdr', 1)
  return {
    sunColor: col('light_dir_col', Math.max(k('light_dir_mult'), 0)),
    dirAmb: col('light_directional_amb_col', k('light_directional_amb_intensity') * k('light_directional_amb_intensity_mult', 1)),
    ambDown: col('light_natural_amb_down_col', k('light_natural_amb_down_intensity')),
    ambUp: col('light_natural_amb_up_col', k('light_natural_amb_up_intensity') * k('light_natural_amb_up_intensity_mult', 1)),
    artDown: col('light_artificial_ext_down_col', k('light_artificial_ext_down_intensity')),
    artUp: col('light_artificial_ext_up_col', k('light_artificial_ext_up_intensity')),
    sky: {
      zenith: col('sky_zenith_col'),
      zenithTransition: col('sky_zenith_transition_col'),
      east: col('sky_azimuth_east_col'),
      west: col('sky_azimuth_west_col'),
      transition: col('sky_azimuth_transition_col'),
      hdr: k('sky_hdr', 1),
      sun: col('sky_sun_col', k('sky_sun_hdr'))
    },
    fog: {
      toward: col('fog_col', fogHdr),
      away: col('fog_east_col', fogHdr),
      near: col('fog_near_col', fogHdr),
      sunPower: k('fog_sun_lighting_calc_pow', 8),
      density: k('fog_density', 5),
      falloff: k('fog_falloff', 5),
      baseHeight: k('fog_base_height')
    },
    filmic: [
      k('postfx_tonemap_filmic_a', 0.22), k('postfx_tonemap_filmic_b', 0.3), k('postfx_tonemap_filmic_c', 0.1),
      k('postfx_tonemap_filmic_d', 0.2), k('postfx_tonemap_filmic_e', 0.01), k('postfx_tonemap_filmic_f', 0.3),
      k('postfx_tonemap_filmic_w', 4)
    ]
  }
}

function baseExposure(s, lightDir) {
  const light = luma(s.dirAmb) + luma(s.ambDown) + luma(s.sunColor) * Math.max(lightDir.y, 0) + 0.5 * luma(s.artDown)
  return Math.min(1.8 / Math.max(light, 1e-4), 6)
}

function balanceDaylight(s, { sunDir, night, fair }) {
  const day = 1 - night
  const high = ss(sunDir.y, 0.16, 0.64)
  s.exposure *= THREE.MathUtils.lerp(1, 0.24 + 1.64 * high, day)
  const inv = 1 / s.exposure
  const skyBlue = new THREE.Color(0.55, 0.73, 1)
  const toward = (c, amount) => c.lerp(skyBlue.clone().multiplyScalar(1.39 * luma(c)), amount)
  toward(s.dirAmb, 0.85 * day)
  toward(s.ambUp, 0.66 * day)
  toward(s.ambDown, 0.35 * day)
  s.sunColor.b *= 1 + 0.1 * day
  s.dirAmb.multiplyScalar(1 + day * (0.32 * high - 0.21))
  s.ambDown.multiplyScalar(1 + 0.12 * day)
  s.ambUp.multiplyScalar(1 + 0.29 * day)
  const clear = fair ? 1 : day
  s.fog.near.lerp(new THREE.Color(0.14, 0.25, 0.47).multiplyScalar(inv), clear)
  s.fog.away.lerp(new THREE.Color(0.39, 0.66, 1.12).multiplyScalar(inv), clear)
  s.fog.toward.lerp(new THREE.Color(0.72, 0.87, 1.24).multiplyScalar(inv), clear)
  s.sky.hdr *= 1 + day * high * 0.55
}

function applyNight(s, { sunDir, night, fair, hour }) {
  const inv = 1 / s.exposure
  s.artDown.multiplyScalar(1 - 0.89 * night)
  s.artUp.multiplyScalar(1 - 0.89 * night)
  s.dirAmb.lerp(new THREE.Color(0.009, 0.012, 0.017), night)
  s.sunColor.multiplyScalar(1 - 0.94 * night)
  if (hour >= 5 && hour <= 21) s.sunColor.multiplyScalar(ss(sunDir.y, -0.045, 0.061))
  s.sky.hdr *= 1 - 0.34 * night
  s.fog.near.lerp(new THREE.Color(0.002, 0.004, 0.009), night)
  if (fair && night > 0) {
    const dark = new THREE.Color(0.008, 0.012, 0.021).multiplyScalar(inv)
    s.fog.toward.lerp(dark, night)
    s.fog.away.lerp(dark, night)
    s.sky.sun.multiplyScalar(1 - night)
  }
  s.dirAmb.add(s.ambDown.clone().multiplyScalar(0.65 * (1 - night)))
}

export function evaluate(timecycle, weatherName, hourIn) {
  const weather = pickWeather(timecycle.weathers, weatherName)
  const hour = ((hourIn % 24) + 24) % 24
  const { sunDir, lightDir } = celestial(timecycle, hour)
  const fair = FAIR_WEATHER.test(weather)
  const night = nightFactor(hour, fair)
  const state = readState(keyframes(timecycle, weather, hour))
  state.exposure = baseExposure(state, lightDir)
  const context = { sunDir, night, fair, hour }
  balanceDaylight(state, context)
  applyNight(state, context)
  return { weather, hour, sunDir, lightDir, night, ...state }
}
