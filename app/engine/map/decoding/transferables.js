export function transferables(value, list = []) {
  if (ArrayBuffer.isView(value)) list.push(value.buffer)
  else if (value instanceof ArrayBuffer) list.push(value)
  else if (Array.isArray(value)) value.forEach(v => transferables(v, list))
  else if (value && typeof value === 'object') Object.values(value).forEach(v => transferables(v, list))
  return [...new Set(list)]
}
