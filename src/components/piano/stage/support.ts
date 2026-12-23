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
