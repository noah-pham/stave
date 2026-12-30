import { preloadStageFiles } from "@openpiano/stage/files"
import { readSettings } from "@/settings/settings"
import { VIEW } from "./geometry"
import { canUse3D, plateWidth } from "./support"

const SETTLE_MS = 600

export const loadEngine = () => import("@openpiano/stage")

export function preloadStage(priority?: RequestPriority) {
  if (readSettings().keys !== "3d" || !canUse3D()) return
  loadEngine().catch(() => {})
  preloadStageFiles(VIEW, plateWidth(), priority)
}

const savesData = () => {
  const { connection } = navigator as { connection?: { saveData?: boolean; effectiveType?: string } }
  return !!connection?.saveData || !!connection?.effectiveType?.includes("2g")
}

export function preloadStageWhenQuiet(): () => void {
  if (savesData()) return () => {}
  let timer = 0
  const wait = () => {
    timer = window.setTimeout(() => preloadStage("low"), SETTLE_MS)
  }
  if (document.readyState === "complete") wait()
  else window.addEventListener("load", wait, { once: true })
  return () => {
    window.removeEventListener("load", wait)
    window.clearTimeout(timer)
  }
}
