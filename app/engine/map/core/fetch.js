export async function fetchOk(url, init) {
  const res = await fetch(url, init)
  if (!res.ok) throw new Error(`${url}: ${res.status}`)
  return res
}

export const fetchJson = async (url, init) => (await fetchOk(url, init)).json()
export const fetchBuffer = async (url, init) => (await fetchOk(url, init)).arrayBuffer()

export const joinUrl = (base, path) => new URL(path, base).href
