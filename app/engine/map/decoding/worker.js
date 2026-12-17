import { DECODERS } from './decoders.js'
import { gunzip } from './gzip.js'
import { transferables } from './transferables.js'

self.onmessage = async ({ data: { id, kind, buffer } }) => {
  try {
    const result = DECODERS[kind](await gunzip(buffer))
    self.postMessage({ id, result }, transferables(result))
  } catch (error) {
    self.postMessage({ id, error: String(error?.message ?? error) })
  }
}
