"use client"

import { useEffect, useState } from "react"

const LOGO_LINES = [
  "██╗      ██╗   ██╗ ███╗   ██╗ ██████╗  ██╗   ██╗",
  "██║      ██║   ██║ ████╗  ██║ ██╔══██╗ ╚██╗ ██╔╝",
  "██║      ██║   ██║ ██╔██╗ ██║ ██║  ██║  ╚████╔╝ ",
  "██║      ██║   ██║ ██║╚██╗██║ ██║  ██║   ╚██╔╝  ",
  "███████╗ ╚██████╔╝ ██║ ╚████║ ██████╔╝    ██║   ",
  "╚══════╝  ╚═════╝  ╚═╝  ╚═══╝ ╚═════╝     ╚═╝   ",
]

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
        className="font-mono text-term-logo text-[6px] leading-[7px] sm:text-[9px] sm:leading-[10px] lg:text-[12px] lg:leading-[13px] whitespace-pre select-none overflow-hidden"
      >
        {LOGO_LINES.join("\n")}
      </pre>
      <div className="mt-2 text-term-muted">
        <p>
          <span className="text-term-accent">guest</span>
          <span className="mx-2">|</span>
          <span>
            <span aria-hidden="true" className="mr-1">
              {"\uf015"}
            </span>
            ~/src
          </span>
          <span className="mx-2">|</span>
          <span>main</span>
        </p>
        <p>
          <span>Jember, Indonesia — </span>
          <span className="text-term-accent">
            <BannerClock />
          </span>
        </p>
      </div>
    </div>
  )
}
