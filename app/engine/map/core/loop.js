export function createLoop({ update, render }) {
  let dirty = true
  let handle = 0
  const frame = () => {
    update()
    if (dirty) {
      dirty = false
      if (render() === false) dirty = true
    }
    handle = requestAnimationFrame(frame)
  }
  handle = requestAnimationFrame(frame)
  return {
    invalidate: () => {
      dirty = true
    },
    stop: () => cancelAnimationFrame(handle)
  }
}
