import { fetchBuffer } from '../core/fetch.js'

export class FileCache {
  constructor(url, users) {
    this.url = url
    this.users = users
    this.files = new Map()
  }

  get(path) {
    const shared = (this.users.get(path) ?? 0) > 1
    if (shared && this.files.has(path)) return this.files.get(path)
    const p = fetchBuffer(this.url + path)
    if (shared) {
      this.files.set(path, p)
      p.catch(() => this.files.delete(path))
    }
    return p
  }
}

export function sliceTilePart(buffer, info, name) {
  const range = info.parts?.[name]
  return range ? buffer.slice(range[0], range[0] + range[1]) : null
}
