const indexes = new Map<string, Promise<Record<string, string>>>()
const cache = new Map<string, Promise<unknown>>()

export function useCdn() {
  const base = useRuntimeConfig().public.cdn as string
  const index = (section: string) => {
    if (!indexes.has(section)) indexes.set(section, $fetch<Record<string, string>>(`${base}${section}/index.json`))
    return indexes.get(section)!
  }
  const file = async (section: string, key: string) => {
    const name = (await index(section))[key]
    return name ? `${base}${section}/${name}` : null
  }
  const json = <T>(section: string, key: string) => {
    const id = `${section}:${key}`
    if (!cache.has(id)) cache.set(id, file(section, key).then(url => url ? $fetch<T>(url) : Promise.reject(new Error(`missing ${id}`))))
    return cache.get(id) as Promise<T>
  }
  return { base, index, file, json }
}
