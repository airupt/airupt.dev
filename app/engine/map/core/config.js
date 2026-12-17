export const DEFAULT_DATA_URL = 'https://cdn.airupt.dev/gtav/map/v5/'
export const DEFAULT_HOUR = 13.5
export const DEFAULT_WEATHER = 'EXTRASUNNY'

export function parseHour(value) {
  if (value === undefined || value === null || value === '') return DEFAULT_HOUR
  if (typeof value === 'number') return value
  const [h, m = '0'] = String(value).split(':')
  const hour = Number(h) + Number(m) / 60
  return Number.isFinite(hour) ? hour : DEFAULT_HOUR
}

export function mapConfig(options = {}) {
  return {
    dataUrl: options.dataUrl || DEFAULT_DATA_URL,
    hour: parseHour(options.time),
    weather: (options.weather || DEFAULT_WEATHER).toUpperCase(),
    shadows: options.shadows !== false,
    capture: !!options.capture,
    view: options.view
  }
}
