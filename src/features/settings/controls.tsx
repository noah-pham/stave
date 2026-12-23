import type { ReactNode } from "react"
import { Segmented, type SegmentedProps } from "@/components/Segmented"
import { Switch } from "@/components/ui/switch"
import { cn } from "@/lib/utils"

const ROW = "flex min-h-14 items-center gap-4 px-4 py-2.5"

function RowText({ title, detail }: { title: string; detail: string }) {
  return (
    <span className="min-w-0 flex-1">
      <span className="block text-[15px] leading-snug font-medium">{title}</span>
      <span className="block text-[13px] leading-snug text-ink-muted text-pretty">{detail}</span>
    </span>
  )
}

export function SettingsGroup({ children }: { children: ReactNode }) {
  return <div className="divide-y divide-line rounded-[14px] border border-line bg-surface">{children}</div>
}

export function SettingRow({ title, detail, children }: { title: string; detail: string; children: ReactNode }) {
  return (
    <div className={ROW}>
      <RowText title={title} detail={detail} />
      {children}
    </div>
  )
}

type SwitchRowProps = {
  title: string
  detail: string
  checked: boolean
  disabled?: boolean
  onChange: (on: boolean) => void
}

export function SwitchRow({ title, detail, checked, disabled, onChange }: SwitchRowProps) {
  return (
    <label className={cn(ROW, disabled ? "opacity-50" : "cursor-pointer")}>
      <RowText title={title} detail={detail} />
      <Switch
        checked={checked}
        disabled={disabled}
        onCheckedChange={onChange}
        aria-label={title}
        className="data-[size=default]:h-6 data-[size=default]:w-10 data-[state=checked]:bg-olive **:data-[slot=switch-thumb]:size-5! **:data-[slot=switch-thumb]:bg-white!"
      />
    </label>
  )
}

type ChoiceRowProps<T extends string> = Omit<SegmentedProps<T>, "label" | "className"> & {
  title: string
  detail: string
}

export function ChoiceRow<T extends string>({ title, detail, value, choices, onChange }: ChoiceRowProps<T>) {
  return (
    <SettingRow title={title} detail={detail}>
      <Segmented label={title} value={value} choices={choices} onChange={onChange} />
    </SettingRow>
  )
}
