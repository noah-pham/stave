import { useEffect, useRef } from "react"
import { cn } from "@/lib/utils"
import type { Scene } from "./paint"
import { ready, requestPicture, type Picture } from "./painter"

type Props = {
  seed: number
  scene: Scene
  width: number
  height: number
  grain?: number
  duration?: number
  active?: boolean
  className?: string
}

const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches

function brushOn(canvas: HTMLCanvasElement, { image, order }: Picture, duration: number) {
  const ctx = canvas.getContext("2d")
  if (!ctx) return () => {}
  if (duration === 0) {
    ctx.putImageData(image, 0, 0)
    return () => {}
  }
  const layer = document.createElement("canvas")
  layer.width = canvas.width
  layer.height = canvas.height
  const layerCtx = layer.getContext("2d")!
  const wet = new ImageData(new Uint8ClampedArray(image.data), image.width, image.height)
  let start = 0
  let raf = requestAnimationFrame(function frame(now) {
    start ||= now
    const t = Math.min(1, (now - start) / duration)
    if (t === 1) {
      ctx.putImageData(image, 0, 0)
      return
    }
    const reached = (1 - (1 - t) ** 2) * 255
    for (let i = 0, a = 3; i < order.length; i++, a += 4) wet.data[a] = order[i] < reached ? 255 : 0
    layerCtx.putImageData(wet, 0, 0)
    ctx.drawImage(layer, 0, 0)
    raf = requestAnimationFrame(frame)
  })
  return () => cancelAnimationFrame(raf)
}

export function Painting({ seed, scene, width, height, grain = 1.3, duration = 700, active = true, className }: Props) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas || !active) return
    const spec = { seed, scene, w: width, h: height, grain }
    let stop = () => {}
    let gone = false

    const done = ready(spec)
    if (done) {
      stop = brushOn(canvas, done, 0)
      return
    }
    const seen = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        seen.disconnect()
        void requestPicture(spec).then((picture) => {
          if (!gone) stop = brushOn(canvas, picture, calm() ? 0 : duration)
        })
      },
      { rootMargin: "80px" },
    )
    seen.observe(canvas)
    return () => {
      gone = true
      seen.disconnect()
      stop()
    }
  }, [seed, scene, width, height, grain, duration, active])

  return <canvas ref={ref} width={width} height={height} aria-hidden className={cn("block object-cover", className)} />
}
