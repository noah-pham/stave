import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { cn } from "@/lib/utils"

export type SegmentedProps<T extends string> = {
  label: string
  value: T
  choices: { value: T; label: string }[]
  onChange: (value: T) => void
  className?: string
}

export function Segmented<T extends string>({ label, value, choices, onChange, className }: SegmentedProps<T>) {
  return (
    <Tabs value={value} onValueChange={(v) => onChange(v as T)} className={cn("shrink-0", className)}>
      <TabsList aria-label={label} className="h-9! w-full flex-row!">
        {choices.map((choice) => (
          <TabsTrigger
            key={choice.value}
            value={choice.value}
            className="justify-center! px-3 text-[13px] dark:data-[state=active]:border-transparent dark:data-[state=active]:bg-ink/15"
          >
            {choice.label}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  )
}
