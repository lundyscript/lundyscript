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

const SEGMENT_BASE = "items-center gap-1.5 py-1 leading-none whitespace-nowrap shrink-0"
const SEGMENT_FIRST = `${SEGMENT_BASE} inline-flex pl-2.5 pr-3 sm:pl-3 sm:pr-4`
const SEGMENT_NOTCH = `${SEGMENT_BASE} inline-flex pl-3 pr-3 -ml-2 sm:pl-4 sm:pr-4`

// Angled classic p10k-style segment shapes drawn with CSS instead of
// powerline font glyphs, so separators can never overlap text.
const CLIP_FIRST = "polygon(0 0, calc(100% - 8px) 0, 100% 50%, calc(100% - 8px) 100%, 0 100%)"
const CLIP_NOTCH =
  "polygon(0 0, calc(100% - 8px) 0, 100% 50%, calc(100% - 8px) 100%, 0 100%, 8px 50%)"
const CLIP_LAST = "polygon(0 0, 100% 0, 100% 100%, 0 100%, 8px 50%)"

export default function Prompt({ timestamp, isError, durationMs, children }: PromptProps) {
  const promptCharClass = isError ? "text-term-prompt-error" : "text-term-prompt-fg"
  const statusBadgeClass = isError
    ? "bg-term-status-error-bg text-term-status-error-fg"
    : "bg-term-status-success-bg text-term-status-success-fg"
  const hasStatus = durationMs !== undefined

  const statusBlock = hasStatus ? (
    <div className="inline-flex items-center gap-0 leading-none shrink-0">
      <span
        aria-hidden="true"
        className={`inline-flex items-center justify-center px-2 py-1 leading-none rounded-none ${statusBadgeClass}`}
      >
        {isError ? "✘" : "✔"}
      </span>
      <span className="inline-flex items-center gap-1 px-2 py-1 leading-none rounded-none bg-term-seg-time-bg text-term-seg-time-fg">
        <span>took {formatDuration(durationMs)}</span>
        <span aria-hidden="true">{"\uf252"}</span>
      </span>
    </div>
  ) : null

  return (
    <div className="w-full tracking-normal">
      <div className="flex items-center justify-between gap-2 w-full text-[10pt] leading-none select-none">
        <div className="inline-flex items-center min-w-0">
          <span className="text-term-prompt-fg leading-none whitespace-nowrap shrink-0 py-1 mr-1">
            {"╭─"}
          </span>
          <span
            className={`${SEGMENT_FIRST} bg-term-seg-os-bg text-term-seg-os-fg`}
            style={{ clipPath: CLIP_FIRST }}
          >
            <span aria-hidden="true">{"\uf179"}</span>
          </span>
          <span
            className={`${SEGMENT_NOTCH} bg-term-seg-user-bg text-term-seg-user-fg`}
            style={{ clipPath: CLIP_NOTCH }}
          >
            <span aria-hidden="true">{"\uf007"}</span>
            <span>guest</span>
          </span>
          <span
            className={`${SEGMENT_NOTCH} bg-term-seg-dir-bg text-term-seg-dir-fg`}
            style={{ clipPath: CLIP_NOTCH }}
          >
            <span aria-hidden="true">{"\uf015"}</span>
            <span>~/src</span>
          </span>
          <span
            className={`${SEGMENT_NOTCH} bg-term-seg-git-bg text-term-seg-git-fg`}
            style={{ clipPath: CLIP_NOTCH }}
          >
            <span aria-hidden="true">{"\uf09b"}</span>
            <span aria-hidden="true">{"\uf126"}</span>
            <span>main</span>
          </span>
          <span
            className={`${SEGMENT_BASE} inline-flex pl-3 pr-2 -ml-2 sm:pl-4 sm:pr-3 bg-term-seg-time-bg text-term-seg-time-fg`}
            style={{ clipPath: CLIP_LAST }}
          >
            <span aria-hidden="true">{"\uf017"}</span>
            <PromptTime timestamp={timestamp} />
          </span>
        </div>

        {statusBlock && <div className="hidden sm:block">{statusBlock}</div>}
      </div>

      <div className="flex items-center">
        <span className="text-term-prompt-fg leading-none whitespace-nowrap shrink-0 select-none mr-1">
          {"╰─"}
        </span>
        <span className={`${promptCharClass} font-bold select-none`}>❯</span>
        <div className="ml-2 flex-1 min-w-0">{children}</div>
        {statusBlock && <div className="sm:hidden ml-2">{statusBlock}</div>}
      </div>
    </div>
  )
}
