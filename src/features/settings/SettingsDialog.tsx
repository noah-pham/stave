import { useRef, type ReactNode } from "react"
import { CircleHalfIcon, MicrophoneIcon, PianoKeysIcon, SpeakerHighIcon, XCircleIcon } from "@/components/icons"
import { Dialog } from "radix-ui"
import { canUse3D } from "@/components/piano/stage/support"
import { ScrollPane } from "@/components/ScrollPane"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import type { ListenState, SetupStart } from "@/features/listen/useListening"
import { useMediaQuery } from "@/hooks/use-media-query"
import { isIOS } from "@/lib/platform"
import { cn } from "@/lib/utils"
import { midiSupported, useMidi } from "@/listen/midi"
import { keyboardSounds, setKeyboardSounds } from "@/settings/keyboardSound"
import { setSetting, useSettings } from "@/settings/settings"
import { ChoiceRow, SettingRow, SettingsGroup, SwitchRow } from "./controls"

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  listenState: ListenState
  onToggleSound: () => void
  onToggleListening: () => void
  onOpenSetup: (start: SetupStart) => void
}

type Section = { id: string; title: string; icon: typeof PianoKeysIcon; rows: ReactNode }

export function SettingsDialog({ open, onOpenChange, ...listening }: Props) {
  const keyboardOpener = useRef<HTMLElement | null>(null)
  const sideBySide = useMediaQuery("(min-width: 600px)")
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/35 backdrop-blur-[3px] data-[state=closed]:animate-out data-[state=closed]:duration-150 data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:duration-200 data-[state=open]:fade-in-0 dark:bg-black/55" />
        <Dialog.Content
          aria-describedby={undefined}
          onOpenAutoFocus={(e) => {
            e.preventDefault()
            keyboardOpener.current = document.querySelector<HTMLElement>("button:focus-visible")
            ;(e.currentTarget as HTMLElement).focus()
          }}
          onCloseAutoFocus={(e) => {
            e.preventDefault()
            keyboardOpener.current?.focus()
          }}
          className={cn(
            "fixed z-50 flex overflow-hidden border border-line bg-paper outline-none",
            "shadow-[0_24px_64px_-24px_rgba(30,26,22,0.45)] dark:shadow-[0_24px_64px_-16px_rgba(0,0,0,0.7)]",
            "data-[state=closed]:animate-out data-[state=closed]:duration-150 data-[state=closed]:fade-out-0",
            "data-[state=open]:animate-in data-[state=open]:duration-250 data-[state=open]:fade-in-0",
            sideBySide
              ? "inset-0 m-auto h-[min(440px,calc(100dvh-16px))] w-[min(720px,calc(100vw-24px-env(safe-area-inset-left)-env(safe-area-inset-right)))] rounded-3xl ease-(--ease-out) data-[state=closed]:zoom-out-[0.98] data-[state=open]:zoom-in-[0.97]"
              : "inset-x-0 bottom-0 max-h-[88dvh] flex-col rounded-t-3xl border-x-0 border-b-0 ease-(--ease-drawer) data-[state=closed]:slide-out-to-bottom-8 data-[state=open]:slide-in-from-bottom-16",
          )}
        >
          <SettingsBody sideBySide={sideBySide} {...listening} />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

type BodyProps = Omit<Props, "open" | "onOpenChange"> & { sideBySide: boolean }

function SettingsBody({ sideBySide, ...listening }: BodyProps) {
  const sections: Section[] = [
    { id: "keys", title: "Keys", icon: PianoKeysIcon, rows: <KeysRows /> },
    { id: "sound", title: "Sound", icon: SpeakerHighIcon, rows: <SoundRows onToggleSound={listening.onToggleSound} /> },
    { id: "piano", title: "Your piano", icon: MicrophoneIcon, rows: <PianoRows {...listening} /> },
    { id: "look", title: "Look", icon: CircleHalfIcon, rows: <LookRows /> },
  ]

  if (!sideBySide)
    return (
      <>
        <div className="flex shrink-0 items-center justify-between pt-3 pr-3 pb-1 pl-5">
          <Dialog.Title className="text-lg font-semibold tracking-tight">Settings</Dialog.Title>
          <CloseButton />
        </div>
        <ScrollPane
          className="flex min-h-0 flex-1 flex-col"
          contentClassName="flex flex-col gap-5 px-4 pt-2 pb-[max(20px,env(safe-area-inset-bottom))]"
        >
          {sections.map(({ id, title, rows }) => (
            <section key={id} aria-labelledby={`settings-${id}`}>
              <h3 id={`settings-${id}`} className="px-1 pb-2 text-[13px] font-semibold text-ink-muted">
                {title}
              </h3>
              <SettingsGroup>{rows}</SettingsGroup>
            </section>
          ))}
        </ScrollPane>
      </>
    )

  return (
    <Tabs defaultValue={sections[0].id} orientation="vertical" className="min-h-0 w-full gap-0">
      <div className="flex w-[clamp(136px,24vw,184px)] shrink-0 flex-col gap-3 border-r border-line p-3 pt-4 short:pt-3">
        <div className="flex items-center justify-between">
          <Dialog.Title className="px-2.5 text-lg leading-8 font-semibold tracking-tight">Settings</Dialog.Title>
          <CloseButton className="-my-1 hidden short:inline-flex" />
        </div>
        <TabsList className="w-full gap-0.5 bg-transparent p-0">
          {sections.map(({ id, title, icon: Icon }) => (
            <TabsTrigger
              key={id}
              value={id}
              className="h-10 flex-none gap-2.5 rounded-xl px-2.5 text-[15px] group-data-[variant=default]/tabs-list:data-[state=active]:shadow-none data-[state=active]:bg-ink/[0.07] dark:data-[state=active]:border-transparent dark:data-[state=active]:bg-ink/[0.07]"
            >
              <Icon className="size-[18px]" />
              {title}
            </TabsTrigger>
          ))}
        </TabsList>
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex shrink-0 justify-end pt-3 pr-3 short:hidden">
          <CloseButton />
        </div>
        {sections.map(({ id, rows }) => (
          <TabsContent key={id} value={id} className="min-h-0 flex-1 outline-none data-[state=active]:flex">
            <ScrollPane className="flex-1" contentClassName="px-5 pt-1 pb-5 short:p-3">
              <SettingsGroup>{rows}</SettingsGroup>
            </ScrollPane>
          </TabsContent>
        ))}
      </div>
    </Tabs>
  )
}

function CloseButton({ className }: { className?: string }) {
  return (
    <Dialog.Close asChild>
      <Button
        variant="ghost"
        size="icon"
        aria-label="Close settings"
        className={cn("rounded-full text-ink-muted", className)}
      >
        <XCircleIcon />
      </Button>
    </Dialog.Close>
  )
}

function KeysRows() {
  const { upcoming, keys, hands } = useSettings()
  return (
    <>
      <SwitchRow
        title="Upcoming keys"
        detail="See the whole phrase, so you can play ahead."
        checked={upcoming === "on"}
        onChange={(on) => setSetting("upcoming", on ? "on" : "off")}
      />
      {canUse3D() && (
        <ChoiceRow
          title="Piano"
          detail="A real one, or simple flat keys."
          value={keys}
          choices={[
            { value: "3d", label: "Real" },
            { value: "flat", label: "Flat" },
          ]}
          onChange={(value) => setSetting("keys", value)}
        />
      )}
      <SwitchRow
        title="Hands"
        detail="Show where your fingers go."
        checked={hands === "on"}
        onChange={(on) => setSetting("hands", on ? "on" : "off")}
      />
    </>
  )
}

function SoundRows({ onToggleSound }: Pick<BodyProps, "onToggleSound">) {
  const { sound, speed } = useSettings()
  return (
    <>
      <SwitchRow title="Sound" detail="Hear the piano in the app." checked={sound === "on"} onChange={onToggleSound} />
      <ChoiceRow
        title="Speed"
        detail="How fast the app plays for you."
        value={speed}
        choices={[
          { value: "slow", label: "Slow" },
          { value: "normal", label: "Normal" },
        ]}
        onChange={(value) => setSetting("speed", value)}
      />
    </>
  )
}

function keyboardDetail(keyboard?: string) {
  if (keyboard) return `${keyboard} is connected.`
  if (midiSupported) return "Connect a keyboard or digital piano."
  return isIOS ? "iPhone and iPad can’t connect one here." : "Needs Chrome, Edge or Firefox."
}

function PianoRows({ listenState, onToggleListening, onOpenSetup }: Omit<BodyProps, "sideBySide" | "onToggleSound">) {
  const settings = useSettings()
  const { keyboards } = useMidi()
  return (
    <>
      <SwitchRow
        title="Listen to my piano"
        detail="Check your notes as you play."
        checked={listenState !== "off"}
        onChange={onToggleListening}
      />
      <SwitchRow
        title="Move on by itself"
        detail="Start the next step when you finish one."
        checked={settings.advance === "on"}
        onChange={(on) => setSetting("advance", on ? "on" : "off")}
      />
      <SettingRow title="MIDI keyboard" detail={keyboardDetail(keyboards[0])}>
        {midiSupported && (
          <Button
            variant="outline"
            className="h-9 rounded-lg px-3 text-[13px]"
            onClick={() => onOpenSetup("midi")}
            aria-label={keyboards.length ? "Set up MIDI keyboard" : "Connect MIDI keyboard"}
          >
            {keyboards.length ? "Set up" : "Connect"}
          </Button>
        )}
      </SettingRow>
      {midiSupported && settings.keyboard !== "unset" && (
        <SwitchRow
          title="Keyboard sound"
          detail="Turn off if you hear every note twice."
          checked={keyboardSounds(settings)}
          onChange={setKeyboardSounds}
        />
      )}
      <SettingRow title="Microphone" detail="Tune listening to your piano and room.">
        <Button
          variant="outline"
          className="h-9 rounded-lg px-3 text-[13px]"
          onClick={() => onOpenSetup("mic")}
          aria-label="Set up microphone"
        >
          Set up
        </Button>
      </SettingRow>
    </>
  )
}

function LookRows() {
  const { theme } = useSettings()
  return (
    <ChoiceRow
      title="Theme"
      detail="Auto follows your device."
      value={theme}
      choices={[
        { value: "system", label: "Auto" },
        { value: "light", label: "Light" },
        { value: "dark", label: "Dark" },
      ]}
      onChange={(value) => setSetting("theme", value)}
    />
  )
}
