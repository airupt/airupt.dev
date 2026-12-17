export function joaat(input: string) {
  const s = input.toLowerCase()
  let h = 0
  for (let i = 0; i < s.length; i++) {
    h = (h + s.charCodeAt(i)) >>> 0
    h = (h + (h << 10)) >>> 0
    h = (h ^ (h >>> 6)) >>> 0
  }
  h = (h + (h << 3)) >>> 0
  h = (h ^ (h >>> 11)) >>> 0
  h = (h + (h << 15)) >>> 0
  return h
}

export const hex = (h: number) => `0x${h.toString(16).toUpperCase().padStart(8, '0')}`
export const signed = (h: number) => h | 0
