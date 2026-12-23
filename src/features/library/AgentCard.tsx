import { useState } from "react"
import { CheckCircleIcon, CopyIcon } from "@/components/icons"
import { Button } from "@/components/ui/button"

const ADDRESS = "https://stave.noahpham.me/mcp"

export function AgentCard() {
  const [copied, setCopied] = useState(false)
  const copy = () =>
    navigator.clipboard.writeText(ADDRESS).then(
      () => {
        setCopied(true)
        window.setTimeout(() => setCopied(false), 2000)
      },
      () => window.prompt("Copy this address", ADDRESS),
    )

  return (
    <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-5 border-t border-line pt-6 lg:pt-10">
      <div className="min-w-0">
        <h2 className="font-serif text-2xl font-medium lg:text-[2rem]">Share what you’re learning</h2>
        <p className="mt-1.5 max-w-[52ch] leading-normal text-pretty text-ink-muted">
          Connect your AI agent to <span className="font-serif text-[1.15em] leading-none">Stave</span> and ask it for a
          lesson on any song. When you like it, ask it to publish. Once it’s approved, it appears here for everyone.
        </p>
      </div>
      <div className="flex w-full items-center gap-3 rounded-2xl border border-line bg-surface p-1.5 pl-4 sm:w-auto">
        <span className="min-w-0 flex-1 truncate select-all">{ADDRESS.replace("https://", "")}</span>
        <Button
          className="h-11 w-24 rounded-[1rem] transition-transform active:scale-[0.97]"
          aria-label="Copy agent address"
          onClick={copy}
        >
          {copied ? <CheckCircleIcon /> : <CopyIcon />}
          {copied ? "Copied" : "Copy"}
        </Button>
        <span role="status" className="sr-only">
          {copied ? "Address copied" : ""}
        </span>
      </div>
    </div>
  )
}
