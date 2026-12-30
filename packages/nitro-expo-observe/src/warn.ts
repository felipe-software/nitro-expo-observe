export function warn(message: string, error?: unknown): void {
  if (!__DEV__) return
  if (error === undefined) {
    console.warn(`[nitro-expo-observe] ${message}`)
  } else {
    console.warn(`[nitro-expo-observe] ${message}`, error)
  }
}

export function attempt(name: string, action: () => void): void {
  try {
    action()
  } catch (error) {
    warn(`\`${name}\` failed, so nothing was recorded.`, error)
  }
}
