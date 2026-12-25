"use client"

import type React from "react"
import { useEffect, useState } from "react"

function formatTime(date: Date) {
  return date.toLocaleTimeString("en-GB", {
    timeZone: "Asia/Jakarta",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  })
}

function formatDuration(ms: number) {
  return `${(ms / 1000).toFixed(2)}s`
}

function PromptTime({ timestamp }: { timestamp?: number }) {
  const [now, setNow] = useState<Date | null>(null)

  useEffect(() => {
    if (timestamp !== undefined) return
    const tick = () => setNow(new Date())
    const timeoutId = setTimeout(tick, 0)
    const id = setInterval(tick, 1000)
    return () => {
      clearTimeout(timeoutId)
      clearInterval(id)
    }
  }, [timestamp])

  const date = timestamp !== undefined ? new Date(timestamp) : now
  return <>{date ? formatTime(date) : "--:--"}</>
}

type PromptProps = {
  timestamp?: number
  isError?: boolean
  durationMs?: number
  children?: React.ReactNode
}

export default function Prompt({ timestamp, isError, durationMs, children }: PromptProps) {
  const hasStatus = durationMs !== undefined

  return (
    <div className="flex min-w-0 items-baseline text-[10pt] leading-relaxed">
      <span className="inline-flex shrink-0 select-none items-baseline gap-1.5 mr-2 sm:gap-2">
        <span className="hidden text-term-muted sm:inline">guest@lundyscript</span>
        <span className="text-term-fg">~/src</span>
        <span className="text-term-accent">main</span>
        <span className="hidden text-term-muted tabular-nums md:inline">
          <PromptTime timestamp={timestamp} />
        </span>
      </span>
      <span
        className={`shrink-0 select-none font-bold mr-2 ${
          isError ? "text-term-error" : "text-term-accent"
        }`}
      >
        ❯
      </span>
      <div className="min-w-0 flex-1 whitespace-pre-wrap break-words">{children}</div>
      {hasStatus && (
        <span
          className={`ml-2 shrink-0 select-none text-[0.85em] ${
            isError ? "text-term-error" : "text-term-success"
          }`}
        >
          {isError ? "✗" : "✓"} {formatDuration(durationMs)}
        </span>
      )}
    </div>
  )
}
