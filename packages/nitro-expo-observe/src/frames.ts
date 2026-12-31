const targetFrameTime = 1000 / 60
const slowFrameTime = 17
const frozenFrameTime = 700
const maxRecordingTime = 60_000

const frames = { slowFrames: 0, frozenFrames: 0, totalDelay: 0 }
let frameRequest: number | undefined

export function startFrameRecording(): void {
  const startedAt = performance.now()
  let previous = startedAt
  const recordFrame = () => {
    const now = performance.now()
    const duration = now - previous
    previous = now
    if (duration >= slowFrameTime) frames.slowFrames += 1
    if (duration >= frozenFrameTime) frames.frozenFrames += 1
    frames.totalDelay += Math.max(0, duration - targetFrameTime) / 1000
    frameRequest = now - startedAt < maxRecordingTime ? requestAnimationFrame(recordFrame) : undefined
  }
  frameRequest = requestAnimationFrame(recordFrame)
}

export function stopFrameRecording(): Record<string, number> {
  cancelAnimationFrame(frameRequest)
  return Object.fromEntries(Object.entries(frames).map(([name, value]) => [`expo.frameRate.${name}`, value]))
}
