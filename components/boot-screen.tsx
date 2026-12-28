"use client"

import { useEffect, useRef, useState } from "react"

const BOOT_VARIANTS = [
  [
    "INITIALIZING SYSTEM",
    "LOADING ASSETS",
    "CHECKING HARDWARE",
    "ESTABLISHING CONNECTION",
    "READY",
  ],
  [
    "BOOTING LUNDYSCRIPT",
    "MOUNTING MODULES",
    "SYNCING PROFILE",
    "WARMING TERMINAL",
    "READY",
  ],
  [
    "STARTING SESSION",
    "LOADING INTERFACE",
    "VERIFYING ENVIRONMENT",
    "LINKING WORKSPACE",
    "READY",
  ],
] as const

const PROGRESS_MS = 2400
const READY_HOLD_MS = 220
const EXIT_MS = 660
const BLOCK_COUNT = 16

function makeSessionId() {
  const chars = "ABCDEF0123456789"
  let out = ""
  for (let i = 0; i < 4; i++) out += chars[Math.floor(Math.random() * chars.length)]
  out += "-"
  for (let i = 0; i < 2; i++) out += chars[Math.floor(Math.random() * chars.length)]
  return out
}

type BootScreenProps = {
  onComplete: () => void
}

export default function BootScreen({ onComplete }: BootScreenProps) {
  const [progress, setProgress] = useState(0)
  const [exiting, setExiting] = useState(false)
  const [variantIndex, setVariantIndex] = useState(0)
  const [sessionId, setSessionId] = useState("0000-00")
  const onCompleteRef = useRef(onComplete)

  useEffect(() => {
    onCompleteRef.current = onComplete
  }, [onComplete])

  useEffect(() => {
    setVariantIndex(Math.floor(Math.random() * BOOT_VARIANTS.length))
    setSessionId(makeSessionId())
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

  const steps = BOOT_VARIANTS[variantIndex] ?? BOOT_VARIANTS[0]
  const step =
    progress >= 100
      ? steps[steps.length - 1]
      : steps[Math.min(steps.length - 2, Math.floor(progress / 25))]
  const filledBlocks = Math.ceil((progress / 100) * BLOCK_COUNT)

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

          <div className="mt-5 h-[38px] w-fit overflow-hidden rounded-none border border-term-muted p-[3px] bg-transparent">
            <div className="flex h-full gap-[3px]">
              {Array.from({ length: BLOCK_COUNT }, (_, index) => (
                <span
                  key={index}
                  className={`h-full w-[17px] shrink-0 rounded-none ${
                    index < filledBlocks ? "bg-term-accent" : "bg-transparent"
                  }`}
                />
              ))}
            </div>
          </div>

          <p className="mt-4 text-[10px] uppercase tracking-[0.14em] text-term-muted/70 sm:text-xs">
            SID: <span className="text-term-muted">{sessionId}</span>
          </p>

          <p className="mt-6 whitespace-nowrap text-[10px] text-term-muted sm:text-xs">
            <span className="text-term-accent">LS_TERMINAL v5.0.0</span>
            <span> - LUNDY {new Date().getFullYear()}</span>
          </p>
        </div>
      </div>
    </div>
  )
}
