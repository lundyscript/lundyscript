"use client"

import { useEffect, useState } from "react"

const LOGO_LINES = [
  "000      000  000  000   000  000000   000     000 ",
  "000      000  000  0000  000  000 000   000   000  ",
  "000      000  000  00000 000  000  000   000 000   ",
  "000      000  000  000 00000  000  000    00000    ",
  "000      000  000  000  0000  000  000     000     ",
  "0000000  00000000  000   000  000 000      000     ",
  "0000000  00000000  000   000  000000       000     ",
]

const LOGO_PAINT_STEP_MS = 5
const LOGO_PAINT_ROW_MS = 10
const LOGO_PAINT_JITTER_MS = 2

function BannerClock() {
  const [date, setDate] = useState<Date | null>(null)

  useEffect(() => {
    const tick = () => setDate(new Date())
    const timeoutId = setTimeout(tick, 0)
    const id = setInterval(tick, 1000)
    return () => {
      clearTimeout(timeoutId)
      clearInterval(id)
    }
  }, [])

  if (!date) return <>...</>

  return (
    <>
      {date.toLocaleString("ID", {
        timeZone: "Asia/Jakarta",
        dateStyle: "full",
      })}{" "}
      {date.toLocaleString("ID", {
        timeZone: "Asia/Jakarta",
        timeStyle: "medium",
      })}
    </>
  )
}

export default function Banner() {
  return (
    <div className="mb-1">
      <pre
        aria-label="LUNDY"
        style={{ transform: "skewX(-10deg)" }}
        className="font-mono text-term-logo text-[10px] leading-[11px] sm:text-[12px] sm:leading-[13px] lg:text-[14px] lg:leading-[15px] whitespace-pre select-none inline-block origin-bottom-left ml-0.5 max-w-full"
      >
        {LOGO_LINES.map((line, row) => (
          <span key={row} aria-hidden="true" className="block">
            {line.split("").map((char, col) => {
              const diagonal = col + row * 2
              const jitter = (row * 17 + col * 13) % 48
              return (
                <span
                  key={col}
                  className="logo-char"
                  style={{
                    animationDelay: `${diagonal * LOGO_PAINT_STEP_MS + jitter * LOGO_PAINT_JITTER_MS + row * LOGO_PAINT_ROW_MS}ms`,
                  }}
                >
                  {char}
                </span>
              )
            })}
          </span>
        ))}
      </pre>
      <div className="mt-2 text-term-muted">
        <p>
          <span className="text-term-accent">LS_TERMINAL v5.0.0</span>
          <span> - LUNDY 2026</span>
        </p>
        <p>
          <span>GUEST SESSION // </span>
          <span className="text-term-accent">JEMBER, ID</span>
          <span> - </span>
          <span className="text-term-accent">
            <BannerClock />
          </span>
        </p>
      </div>
    </div>
  )
}
