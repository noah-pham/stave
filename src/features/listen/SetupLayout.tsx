import type { ReactNode } from "react"

export function SetupTitle({ children }: { children: ReactNode }) {
  return <h1 className="text-[clamp(1.3rem,3vw,2rem)] leading-[1.15] font-semibold tracking-[-0.02em]">{children}</h1>
}

export function SetupPage({ children, aside }: { children: ReactNode; aside?: ReactNode }) {
  return (
    <main className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-(--gutter) pb-4 landscape:flex-row landscape:items-center-safe landscape:gap-8 roomy:mx-auto roomy:w-full roomy:max-w-[1024px]">
      <section className="flex min-w-0 flex-1 flex-col gap-2">{children}</section>
      {aside && (
        <aside className="flex shrink-0 flex-col items-stretch gap-3 landscape:w-[clamp(220px,34vw,360px)]">
          {aside}
        </aside>
      )}
    </main>
  )
}
