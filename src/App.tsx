import { lazy, Suspense, useCallback, useEffect, useState } from "react"
import { Home } from "@/features/home/Home"
import { LessonPage } from "@/features/library/LessonPage"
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

  if (route === "/admin")
    return (
      <Suspense>
        <AdminPage />
      </Suspense>
    )
  const match = /^\/lesson\/([\w-]+)/.exec(route)
  if (match) return <LessonPage key={match[1]} id={match[1]} onExit={() => navigate("/")} />
  return <Home dark={dark} onToggleDark={toggle} />
}
