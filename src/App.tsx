import { lazy, Suspense, useCallback, useEffect, useState } from "react"
import { Home } from "@/features/home/Home"
import { LessonPage } from "@/features/library/LessonPage"
import { preloadStage, preloadStageWhenQuiet } from "@/components/piano/stage/preload"
import { useTheme } from "@/settings/useTheme"

const AdminPage = lazy(() => import("@/features/admin/AdminPage"))

function useHashRoute() {
  const read = () => window.location.hash.replace(/^#/, "") || "/"
  const [route, setRoute] = useState(read)
  useEffect(() => {
    const on = () => setRoute(read())
    window.addEventListener("hashchange", on)
    return () => window.removeEventListener("hashchange", on)
  }, [])
  const navigate = useCallback((to: string) => {
    window.location.hash = to
  }, [])
  return { route, navigate }
}

export default function App() {
  const { route, navigate } = useHashRoute()
  const { dark, toggle } = useTheme()

  const lesson = /^\/lesson\/([\w-]+)/.exec(route)?.[1]
  const atHome = !lesson && route !== "/admin"

  useEffect(() => {
    if (lesson) preloadStage()
    else if (atHome) return preloadStageWhenQuiet()
  }, [lesson, atHome])

  if (route === "/admin")
    return (
      <Suspense>
        <AdminPage />
      </Suspense>
    )
  if (lesson) return <LessonPage key={lesson} id={lesson} onExit={() => navigate("/")} />
  return <Home dark={dark} onToggleDark={toggle} />
}
