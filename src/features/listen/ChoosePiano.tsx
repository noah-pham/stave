import type { ComponentType } from "react"
import { ArrowRightIcon, MicrophoneIcon, PianoKeysIcon, type IconProps } from "@/components/icons"
import type { Source } from "@/listen/listener"
import { SetupPage, SetupTitle } from "./SetupLayout"

export function ChoosePiano({ onChoose }: { onChoose: (source: Source) => void }) {
  return (
    <SetupPage>
      <SetupTitle>How should I follow along?</SetupTitle>
      <div className="mt-3 grid gap-3 landscape:grid-cols-2 roomy:mt-5 roomy:gap-4">
        <Way
          icon={MicrophoneIcon}
          title="Microphone"
          detail="For any piano you can hear. Takes about 30 seconds to set up."
          onClick={() => onChoose("mic")}
        />
        <Way
          icon={PianoKeysIcon}
          title="MIDI keyboard"
          detail="For a keyboard or digital piano connected to this device. Always exact."
          onClick={() => onChoose("midi")}
        />
      </div>
    </SetupPage>
  )
}

type WayProps = { icon: ComponentType<IconProps>; title: string; detail: string; onClick: () => void }

function Way({ icon: Icon, title, detail, onClick }: WayProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex items-start gap-3.5 rounded-2xl border border-line bg-surface p-4 text-left outline-none transition-[background-color,transform] duration-150 ease-(--ease-out) hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/50 active:scale-[0.98] roomy:p-5"
    >
      <Icon className="size-6 shrink-0 text-ink" />
      <span className="min-w-0 flex-1">
        <span className="block text-[17px] leading-6 font-semibold tracking-[-0.01em]">{title}</span>
        <span className="mt-0.5 block text-sm leading-snug text-ink-muted text-pretty">{detail}</span>
      </span>
      <ArrowRightIcon className="mt-1 size-4 shrink-0 text-ink-muted transition-transform duration-150 ease-(--ease-out) group-hover:translate-x-0.5" />
    </button>
  )
}
