"use client"

import { useEffect, useRef } from "react"

type MatrixRainProps = {
  active: boolean
  onDone?: () => void
}

const CHARS = "01ABCDEFGHIJKLMNOPQRSTUVWXYZ#$%&*+<>"

export default function MatrixRain({ active, onDone }: MatrixRainProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const onDoneRef = useRef(onDone)

  useEffect(() => {
    onDoneRef.current = onDone
  }, [onDone])

  useEffect(() => {
    if (!active) return
    const canvas = canvasRef.current
    if (!canvas) return
    const parent = canvas.parentElement
    if (!parent) return

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    const resize = () => {
      const rect = parent.getBoundingClientRect()
      const dpr = window.devicePixelRatio || 1
      canvas.width = Math.floor(rect.width * dpr)
      canvas.height = Math.floor(rect.height * dpr)
      canvas.style.width = `${rect.width}px`
      canvas.style.height = `${rect.height}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      return rect
    }

    let rect = resize()
    const fontSize = 14
    let columns = Math.max(1, Math.floor(rect.width / fontSize))
    let drops = Array.from({ length: columns }, () => Math.random() * -20)
    let reached = Array.from({ length: columns }, () => false)

    const styles = getComputedStyle(document.documentElement)
    const fg = styles.getPropertyValue("--term-accent").trim() || "#D4D4D4"
    const bg = styles.getPropertyValue("--term-bg").trim() || "#111111"

    let raf = 0
    let last = 0
    let finished = false

    const finish = () => {
      if (finished) return
      finished = true
      cancelAnimationFrame(raf)
      onDoneRef.current?.()
    }

    const draw = (now: number) => {
      if (finished) return
      if (!reduce && now - last < 45) {
        raf = requestAnimationFrame(draw)
        return
      }
      last = now

      ctx.globalAlpha = 0.12
      ctx.fillStyle = bg
      ctx.fillRect(0, 0, rect.width, rect.height)
      ctx.globalAlpha = 1

      ctx.fillStyle = fg
      ctx.font = `${fontSize}px monospace`

      for (let i = 0; i < drops.length; i++) {
        const char = CHARS[Math.floor(Math.random() * CHARS.length)]
        const x = i * fontSize
        const y = drops[i] * fontSize
        ctx.fillText(char, x, y)

        if (y > rect.height) {
          reached[i] = true
        } else {
          drops[i] += 1
        }
      }

      if (reached.length > 0 && reached.every(Boolean)) {
        finish()
        return
      }

      if (reduce) {
        finish()
        return
      }
      raf = requestAnimationFrame(draw)
    }

    ctx.globalAlpha = 1
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, rect.width, rect.height)
    raf = requestAnimationFrame(draw)

    const onResize = () => {
      rect = resize()
      columns = Math.max(1, Math.floor(rect.width / fontSize))
      drops = Array.from({ length: columns }, () => Math.random() * -20)
      reached = Array.from({ length: columns }, () => false)
      ctx.fillStyle = bg
      ctx.fillRect(0, 0, rect.width, rect.height)
    }
    window.addEventListener("resize", onResize)

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener("resize", onResize)
    }
  }, [active])

  if (!active) return null

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none absolute inset-0 z-20 opacity-70"
      aria-hidden="true"
    />
  )
}
