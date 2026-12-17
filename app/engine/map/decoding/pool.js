const defaultSize = () => Math.min(4, Math.max(1, (navigator.hardwareConcurrency || 4) - 1))

export class DecodePool {
  constructor(size = defaultSize()) {
    this.workers = []
    this.pending = new Map()
    this.next = 0
    this.seq = 0
    for (let i = 0; i < size; i++) this.workers.push(this.spawn())
  }

  spawn() {
    const worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' })
    worker.onmessage = ({ data }) => this.settle(data)
    return worker
  }

  settle({ id, result, error }) {
    const job = this.pending.get(id)
    if (!job) return
    this.pending.delete(id)
    if (error) job.reject(new Error(error))
    else job.resolve(result)
  }

  dispose() {
    for (const w of this.workers) w.terminate()
    this.workers = []
    this.pending.clear()
  }

  decode(buffer, kind) {
    const id = ++this.seq
    const worker = this.workers[this.next++ % this.workers.length]
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject })
      worker.postMessage({ id, kind, buffer }, [buffer])
    })
  }
}
