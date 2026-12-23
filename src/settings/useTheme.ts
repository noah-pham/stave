import { useEffect } from "react"
import { useMediaQuery } from "@/hooks/use-media-query"
import { setSetting, useSettings } from "./settings"

export function useTheme() {
  const { theme } = useSettings()
  const systemDark = useMediaQuery("(prefers-color-scheme: dark)")
  const dark = theme === "system" ? systemDark : theme === "dark"
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark)
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", dark ? "#17140f" : "#f4efe6")
  }, [dark])
  return { dark, toggle: () => setSetting("theme", dark ? "light" : "dark") }
}
