"use client"

import { useEffect, useRef, useState } from "react"

const BOOT_STEPS = [
  "INITIALIZING SYSTEM",
  "LOADING ASSETS",
  "CHECKING HARDWARE",
  "ESTABLISHING CONNECTION",
  "READY",
] as const

const PROGRESS_MS = 1250
const READY_HOLD_MS = 220
const EXIT_MS = 660
const BLOCK_WIDTH = 17
const BLOCK_GAP = 1

type BootScreenProps = {
  onComplete: () => void
}

export default function BootScreen({ onComplete }: BootScreenProps) {
  const [progress, setProgress] = useState(0)
  const [exiting, setExiting] = useState(false)
  const [blockCount, setBlockCount] = useState(48)
  const onCompleteRef = useRef(onComplete)
  const trackRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    onCompleteRef.current = onComplete
  }, [onComplete])

  useEffect(() => {
    const track = trackRef.current
    if (!track) return

    const updateBlockCount = () => {
      const styles = window.getComputedStyle(track)
      const borderWidth =
        parseFloat(styles.borderLeftWidth) + parseFloat(styles.borderRightWidth)
      const paddingWidth =
        parseFloat(styles.paddingLeft) + parseFloat(styles.paddingRight)
      const contentWidth =
        track.getBoundingClientRect().width - borderWidth - paddingWidth
      const count = Math.floor((contentWidth + BLOCK_GAP) / (BLOCK_WIDTH + BLOCK_GAP))
      setBlockCount(Math.max(1, count))
    }

    updateBlockCount()

    if (typeof ResizeObserver !== "undefined") {
      const observer = new ResizeObserver(updateBlockCount)
      observer.observe(track)
      return () => observer.disconnect()
    }

    window.addEventListener("resize", updateBlockCount)
    return () => window.removeEventListener("resize", updateBlockCount)
  }, [])

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      onCompleteRef.current()
      return
    }

    let frame = 0
    let finished = false
    const timeouts: number[] = []
    const startedAt = performance.now()

    const tick = (now: number) => {
      const nextProgress = Math.min(100, Math.round(((now - startedAt) / PROGRESS_MS) * 100))
      setProgress(nextProgress)

      if (nextProgress >= 100) {
        if (finished) return
        finished = true
        timeouts.push(
          window.setTimeout(() => {
            setExiting(true)
            timeouts.push(window.setTimeout(() => onCompleteRef.current(), EXIT_MS))
          }, READY_HOLD_MS),
        )
        return
      }

      frame = requestAnimationFrame(tick)
    }

    frame = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(frame)
      timeouts.forEach((timeoutId) => window.clearTimeout(timeoutId))
    }
  }, [])

  const step =
    progress >= 100
      ? BOOT_STEPS[BOOT_STEPS.length - 1]
      : BOOT_STEPS[Math.min(BOOT_STEPS.length - 2, Math.floor(progress / 25))]
  const filledBlocks = Math.ceil((progress / 100) * blockCount)

  return (
    <div
      className="boot-screen font-mono"
      data-exiting={exiting ? "true" : "false"}
      aria-hidden="true"
    >
      <div className="boot-panel boot-panel-left" />
      <div className="boot-panel boot-panel-right" />
      <div className="boot-content px-6">
        <div className="flex w-full max-w-[320px] flex-col">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-term-fg sm:text-sm">
            {step}
            <span className="ml-1 inline-block h-[1em] w-[0.55em] translate-y-[0.12em] animate-blink bg-term-accent" />
          </p>

          <div
            ref={trackRef}
            className="mt-5 h-[30px] w-full overflow-hidden rounded-none border border-term-muted p-[0.5px] bg-transparent"
          >
            <div className="flex h-full gap-px">
              {Array.from({ length: filledBlocks }, (_, index) => (
                <span
                  key={index}
                  className="h-full w-[17px] shrink-0 rounded-none bg-term-accent"
                />
              ))}
            </div>
          </div>

          <p className="mt-8 whitespace-nowrap text-[10px] text-term-muted sm:text-xs">
            <span className="text-term-accent">LS_TERMINAL v5.0.0</span>
            <span> - LUNDY 2026</span>
          </p>
        </div>
      </div>
    </div>
  )
}