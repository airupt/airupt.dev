export const places = [
  { label: 'Los Santos', view: [-1400, 1900, 2600, -150, 0, 300] },
  { label: 'Downtown', view: [-700, 450, 1300, -150, 40, 800] },
  { label: 'Vinewood Hills', view: [-200, 700, -300, 300, 150, -1000] },
  { label: 'Airport', view: [-500, 700, 3600, -1200, 10, 2800] },
  { label: 'Alamo Sea', view: [2400, 1400, -2300, 1300, 50, -4000] },
  { label: 'Mount Chiliad', view: [1200, 2100, -3000, 500, 500, -5500] },
  { label: 'Paleto Bay', view: [-900, 900, -5600, -200, 20, -6300] },
  { label: 'Whole map', view: [0, 15000, -600, 0, 0, -1600] }
]

export function flyTo(map: { getView: () => number[], setView: (v: number[]) => void, onFrame: (fn: () => void) => () => void }, to: number[], duration = 1800) {
  const from = map.getView()
  const start = performance.now()
  const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
  const stop = map.onFrame(() => {
    const t = Math.min(1, (performance.now() - start) / duration)
    const k = ease(t)
    map.setView(from.map((v: number, i: number) => v + (to[i]! - v) * k))
    if (t >= 1) stop()
  })
}
