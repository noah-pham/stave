let cached: boolean | undefined

export function canUse3D(): boolean {
  if (cached !== undefined) return cached
  if (typeof document === "undefined") return false
  try {
    const gl = document.createElement("canvas").getContext("webgl2")
    cached = !!gl
    gl?.getExtension("WEBGL_lose_context")?.loseContext()
  } catch {
    cached = false
  }
  return cached
}

const smallScreen = () => Math.min(window.screen.width, window.screen.height) <= 900

export const plateWidth = () => (smallScreen() ? 2560 : 3840)
