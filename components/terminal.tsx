"use client"

import type React from "react"
import { useState, useEffect, useRef, type KeyboardEvent } from "react"
import { HyperText } from "@/components/magicui/hyper-text"
import Banner from "@/components/banner"
import BootScreen from "@/components/boot-screen"
import Prompt from "@/components/prompt"
import CopyButton from "@/components/copy-button"
import MatrixRain from "@/components/matrix-rain"
import {
  applyTheme,
  DEFAULT_THEME,
  getStoredTheme,
  getSystemTheme,
  getTheme,
  isThemeName,
  THEMES,
  THEME_PREFERENCES,
  THEME_STORAGE_KEY,
  type ThemeName,
  type ThemePreference,
} from "@/lib/themes"
import Image from "next/image"

type CommandOutput = {
  id: number
  text: string | React.ReactNode
  isCommand?: boolean
  timestamp?: number
  isError?: boolean
  durationMs?: number
  kind?: "snake-start"
}

function fakeDuration() {
  return Math.floor(80 + Math.random() * 2320)
}

const COMMANDS = [
  { name: "about", description: "Basic information about lundy." },
  { name: "clear", description: "Clear the terminal screen." },
  { name: "coffee", description: "Brew a random cup of terminal coffee." },
  { name: "contact", description: "Contact information for lundy." },
  { name: "datetime", description: "The current date and time in the lundy's timezone." },
  { name: "experience", description: "Information about lundy's experience." },
  { name: "help", description: "Provides help information for lundyscript terminal commands." },
  { name: "logo", description: "Show the lundyscript logo banner." },
  { name: "matrix", description: "Trigger a short matrix rain effect." },
  { name: "neofetch", description: "Show a quick system/profile summary." },
  { name: "performance", description: "Real time stats of lundy's typing skill and coding activity time session." },
  { name: "projects", description: "List of selected projects lundy has done in the past." },
  { name: "skills", description: "Tech stack that lundy's usually uses as a remote software developer." },
  { name: "snake", description: "Play a mini snake game (Esc/q to quit)." },
  { name: "sudo", description: "Try to run a command as superuser." },
  { name: "theme", description: "Change the terminal theme (dark, light, or system)." },
  { name: "weather", description: "The current weather in the city where lundy lives." },
  { name: "whoami", description: "Show current user identity (try: whoami --real)." },
] as const

const THEME_ARGS = ["dark", "light", "system", "list", "reset", "toggle", "set", "default"] as const

function getCompletions(input: string): string[] {
  const raw = input.toLowerCase()
  if (!raw.trim()) return []

  const parts = raw.split(/\s+/).filter(Boolean)
  const endsWithSpace = /\s$/.test(raw)

  // command name completion
  if (parts.length === 1 && !endsWithSpace) {
    const query = parts[0]
    return COMMANDS.map((c) => c.name).filter((name) => name.startsWith(query) && name !== query)
  }

  const cmd = parts[0]

  if (cmd === "theme") {
    // "theme <arg>"
    if (parts.length === 1 && endsWithSpace) {
      return THEME_ARGS.map((a) => `theme ${a}`)
    }
    if (parts.length === 2 && !endsWithSpace) {
      const q = parts[1]
      return THEME_ARGS.filter((a) => a.startsWith(q) && a !== q).map((a) => `theme ${a}`)
    }
    // "theme set <arg>"
    if (parts.length === 2 && endsWithSpace && parts[1] === "set") {
      return THEME_PREFERENCES.map((a) => `theme set ${a}`)
    }
    if (parts.length === 3 && parts[1] === "set" && !endsWithSpace) {
      const q = parts[2]
      return THEME_PREFERENCES.filter((a) => a.startsWith(q) && a !== q).map((a) => `theme set ${a}`)
    }
  }

  if (cmd === "whoami") {
    if (parts.length === 1 && endsWithSpace) {
      return ["whoami --real"]
    }
    if (parts.length === 2 && !endsWithSpace) {
      const q = parts[1]
      return ["--real"].filter((a) => a.startsWith(q) && a !== q).map((a) => `whoami ${a}`)
    }
  }

  return []
}

function getGhostSuffix(input: string): string {
  const raw = input.toLowerCase()
  if (!raw.trim()) return ""
  // only suggest when there is a single best prefix match
  const parts = raw.split(/\s+/).filter(Boolean)
  const endsWithSpace = /\s$/.test(raw)

  if (parts.length === 1 && !endsWithSpace) {
    const query = parts[0]
    const match = COMMANDS.map((c) => c.name).find((name) => name.startsWith(query) && name !== query)
    return match ? match.slice(query.length) : ""
  }

  const cmd = parts[0]
  if (cmd === "theme") {
    if (parts.length === 1 && endsWithSpace) {
      const match = THEME_ARGS[0]
      return match ? match : ""
    }
    if (parts.length === 2 && !endsWithSpace) {
      const q = parts[1]
      const match = THEME_ARGS.find((a) => a.startsWith(q) && a !== q)
      return match ? match.slice(q.length) : ""
    }
    if (parts.length === 2 && endsWithSpace && parts[1] === "set") {
      const match = THEME_PREFERENCES[0]
      return match ? match : ""
    }
    if (parts.length === 3 && parts[1] === "set" && !endsWithSpace) {
      const q = parts[2]
      const match = THEME_PREFERENCES.find((a) => a.startsWith(q) && a !== q)
      return match ? match.slice(q.length) : ""
    }
  }

  if (cmd === "whoami") {
    if (parts.length === 1 && endsWithSpace) return "--real"
    if (parts.length === 2 && !endsWithSpace) {
      const q = parts[1]
      return "--real".startsWith(q) && "--real" !== q ? "--real".slice(q.length) : ""
    }
  }

  return ""
}

interface WeatherObject {
  base: string;
  clouds: {all: number};
  cod: number;
  coord: {lon: number, lat: number};
  dt: number;
  id: number;
  main: {temp: number, feels_like: number, temp_min: number, temp_max: number, pressure: number,};
  name: string;
  sys: {country: string, sunrise: number, sunset: number};
  timezone: number;
  visibility: number;
  weather: {0: {description: string, icon: string, id: number, main: string}};
  wind: {speed: number, deg: number; gust: number}
}

export const Time = () => {
  const [date, setDate] = useState(new Date());
  
  useEffect(() => {
    const intervalId = setInterval(() => {
      setDate(new Date());
    }, 1000)

    return () => clearInterval(intervalId);
  }, [])

  return (
    <p>The current date and time in <span className="text-term-accent">Jember, Indonesia</span> is: <HyperText as={"span"} animateOnHover={false} className="text-term-accent">{date.toLocaleString("ID", { timeZone: "Asia/Jakarta",  dateStyle:"full"})}</HyperText> pukul <span className="text-term-accent">{date.toLocaleString("ID", { timeZone: "Asia/Jakarta", timeStyle:"long"})}</span></p>
  );
}

const BrailleSpinner = () => {
  const frames = ["⠋", "⠙", "⠹", "⠸", "⠼", "⠴", "⠦", "⠧", "⠇", "⠏"];
  const [frame, setFrame] = useState(0);

  useEffect(() => {
    const id = setInterval(() => {
      setFrame((prev) => (prev + 1) % frames.length);
    }, 80);
    return () => clearInterval(id);
  }, []);

  return <span className="text-term-accent text-sm">{frames[frame]}</span>;
};

type Point = { x: number; y: number }
type SnakeStatus = "playing" | "gameover"

const SNAKE_W = 20
const SNAKE_H = 12

function snakeStart() {
  const midY = Math.floor(SNAKE_H / 2)
  return {
    snake: [
      { x: 8, y: midY },
      { x: 7, y: midY },
      { x: 6, y: midY },
    ] as Point[],
    dir: { x: 1, y: 0 } as Point,
    food: { x: 14, y: midY } as Point,
    score: 0,
    status: "playing" as SnakeStatus,
  }
}

function placeFood(snake: Point[]): Point {
  for (let i = 0; i < 200; i++) {
    const p = { x: Math.floor(Math.random() * SNAKE_W), y: Math.floor(Math.random() * SNAKE_H) }
    if (!snake.some((s) => s.x === p.x && s.y === p.y)) return p
  }
  return { x: 0, y: 0 }
}

export default function Terminal() {
  const [input, setInput] = useState("")
  const [commandHistory, setCommandHistory] = useState<string[]>([])
  const [historyIndex, setHistoryIndex] = useState(-1)
  const [loadingLabel, setLoadingLabel] = useState<string | null>(null)
  const [booted, setBooted] = useState(false)
  const [showBootScreen, setShowBootScreen] = useState(true)
  const [themePreference, setThemePreference] = useState<ThemePreference>("system")
  const [themeName, setThemeName] = useState<ThemeName>(DEFAULT_THEME)
  const [themeReady, setThemeReady] = useState(false)
  const [themeGlitch, setThemeGlitch] = useState(false)
  const [matrixActive, setMatrixActive] = useState(false)
  const [snakeMode, setSnakeMode] = useState(false)
  const [snakeState, setSnakeState] = useState(() => snakeStart())
  const snakeRef = useRef(snakeState)
  const snakeDirRef = useRef<Point>({ x: 1, y: 0 })
  const snakeQueuedDirRef = useRef<Point>({ x: 1, y: 0 })
  const snakeModeRef = useRef(false)
  const snakeStartOutputIdRef = useRef<number | null>(null)
  const [output, setOutput] = useState<CommandOutput[]>([
    {
      id: 0,
      text: <Banner />,
      isCommand: false,
    },
  ])
  const inputRef = useRef<HTMLInputElement>(null)
  const cursorRef = useRef<HTMLSpanElement>(null)
  const terminalRef = useRef<HTMLDivElement>(null)
  const outputEndRef = useRef<HTMLDivElement>(null)
  const completionRef = useRef<{ matches: string[]; index: number } | null>(null)

  // Focus input when terminal is tapped/clicked (ignore interactive elements)
  const handleTerminalPointer = (e: React.PointerEvent<HTMLDivElement>) => {
    if (snakeModeRef.current) return
    const target = e.target as HTMLElement
    if (target.closest("a, button, input, textarea, select")) return
    inputRef.current?.focus()
  }

  // Auto-scroll to bottom when output changes
  useEffect(() => { 
    outputEndRef.current?.scrollIntoView(); 
  }, [output]);


  // Focus input once the boot screen has finished
  useEffect(() => {
    if (!booted) return
    inputRef.current?.focus()
  }, [booted])

  useEffect(() => {
    snakeRef.current = snakeState
  }, [snakeState])

  useEffect(() => {
    snakeModeRef.current = snakeMode
  }, [snakeMode])

  useEffect(() => {
    if (!snakeMode || snakeState.status !== "playing") return
    const id = window.setInterval(() => {
      const cur = snakeRef.current
      if (cur.status !== "playing") return
      const dir = snakeQueuedDirRef.current
      snakeDirRef.current = dir
      const head = cur.snake[0]
      const next = { x: head.x + dir.x, y: head.y + dir.y }
      const hitWall = next.x < 0 || next.y < 0 || next.x >= SNAKE_W || next.y >= SNAKE_H
      const hitSelf = cur.snake.some((s) => s.x === next.x && s.y === next.y)
      if (hitWall || hitSelf) {
        const over = { ...cur, status: "gameover" as SnakeStatus }
        snakeRef.current = over
        setSnakeState(over)
        return
      }
      const ate = next.x === cur.food.x && next.y === cur.food.y
      const snake = [next, ...cur.snake]
      if (!ate) snake.pop()
      const nextState = {
        ...cur,
        snake,
        dir,
        food: ate ? placeFood(snake) : cur.food,
        score: ate ? cur.score + 1 : cur.score,
      }
      snakeRef.current = nextState
      setSnakeState(nextState)
    }, 130)
    return () => window.clearInterval(id)
  }, [snakeMode, snakeState.status])

  useEffect(() => {
    if (!snakeMode) return
    if (snakeState.status !== "gameover") return
    setSnakeMode(false)
    snakeModeRef.current = false
    setOutput((prev) => {
      const next = [...prev]
      const startId = snakeStartOutputIdRef.current
      const resultNode = (
        <div>
          <p className="text-term-error">Game over - score: {snakeState.score}</p>
          <br />
        </div>
      )
      let idx = startId != null ? next.findIndex((l) => l.id === startId) : -1
      if (idx === -1) {
        for (let i = next.length - 1; i >= 0; i--) {
          if (next[i].kind === "snake-start") { idx = i; break }
        }
      }
      if (idx !== -1) {
        next[idx] = { ...next[idx], text: resultNode, kind: undefined }
        return next
      }
      return [...next, { id: next.length + 1, text: resultNode, isCommand: false }]
    })
    snakeStartOutputIdRef.current = null
    inputRef.current?.focus()
  }, [snakeMode, snakeState.status, snakeState.score])

  useEffect(() => {
    if (!snakeMode) return
    const onKeyDown = (e: globalThis.KeyboardEvent) => {
      const key = e.key.toLowerCase()
      if (key === "escape" || key === "q") {
        e.preventDefault()
        const score = snakeRef.current.score
        setSnakeMode(false)
        snakeModeRef.current = false
        setOutput((prev) => {
          const next = [...prev]
          const startId = snakeStartOutputIdRef.current
          const resultNode = (
            <div>
              <p className="text-term-muted">Snake ended - score: {score}</p>
              <br />
            </div>
          )
          let idx = startId != null ? next.findIndex((l) => l.id === startId) : -1
          if (idx === -1) {
            for (let i = next.length - 1; i >= 0; i--) {
              if (next[i].kind === "snake-start") { idx = i; break }
            }
          }
          if (idx !== -1) {
            next[idx] = { ...next[idx], text: resultNode, kind: undefined }
            return next
          }
          return [...next, { id: next.length + 1, text: resultNode, isCommand: false }]
        })
        snakeStartOutputIdRef.current = null
        inputRef.current?.focus()
        return
      }
      if (key === "r") {
        e.preventDefault()
        const fresh = snakeStart()
        snakeRef.current = fresh
        snakeDirRef.current = fresh.dir
        snakeQueuedDirRef.current = fresh.dir
        setSnakeState(fresh)
        return
      }
      const map: Record<string, Point> = {
        arrowup: { x: 0, y: -1 },
        arrowdown: { x: 0, y: 1 },
        arrowleft: { x: -1, y: 0 },
        arrowright: { x: 1, y: 0 },
        w: { x: 0, y: -1 },
        s: { x: 0, y: 1 },
        a: { x: -1, y: 0 },
        d: { x: 1, y: 0 },
      }
      const next = map[key]
      if (!next) return
      e.preventDefault()
      const cur = snakeDirRef.current
      // prevent reversing
      if (cur.x + next.x === 0 && cur.y + next.y === 0) return
      snakeQueuedDirRef.current = next
    }
    window.addEventListener("keydown", onKeyDown, { capture: true })
    return () => window.removeEventListener("keydown", onKeyDown, { capture: true } as any)
  }, [snakeMode])

  // Global shortcuts: "/" focuses prompt, Ctrl/Cmd+L clears.
  useEffect(() => {
    const onKeyDown = (e: globalThis.KeyboardEvent) => {
      if (snakeModeRef.current) return
      const target = e.target as HTMLElement | null
      const tag = target?.tagName?.toLowerCase()
      const typing =
        tag === "input" ||
        tag === "textarea" ||
        tag === "select" ||
        !!target?.isContentEditable

      if (e.key === "/" && !e.ctrlKey && !e.metaKey && !e.altKey) {
        if (!typing) {
          e.preventDefault()
          inputRef.current?.focus()
        }
        return
      }

      if (e.key.toLowerCase() === "l" && (e.ctrlKey || e.metaKey)) {
        // avoid hijacking when user is typing in some other field
        if (typing && target !== inputRef.current) return
        e.preventDefault()
        completionRef.current = null
        setInput("")
        setHistoryIndex(-1)
        setOutput((prev) => prev.slice(0, 1))
        inputRef.current?.focus()
      }
    }

    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [])

  // Resolve the initial theme after hydration so the server markup stays stable.
  // The inline script in layout.tsx has already painted the right colors.
  useEffect(() => {
    const stored = getStoredTheme()
    setThemePreference(stored ?? "system")
    setThemeName(stored ?? getSystemTheme())
    setThemeReady(true)
  }, [])

  const prevThemeRef = useRef<ThemeName | null>(null)

  // Apply theme colors without overriding the stored preference
  useEffect(() => {
    if (!themeReady) return
    applyTheme(themeName)
    if (prevThemeRef.current && prevThemeRef.current !== themeName) {
      setThemeGlitch(false)
      requestAnimationFrame(() => {
        requestAnimationFrame(() => setThemeGlitch(true))
      })
    }
    prevThemeRef.current = themeName
  }, [themeReady, themeName])

  // Follow the system preference until the user picks a theme manually
  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: light)")
    const onChange = (event: MediaQueryListEvent) => {
      if (getStoredTheme()) return
      setThemePreference("system")
      setThemeName(event.matches ? "light" : "dark")
    }
    if (media.addEventListener) {
      media.addEventListener("change", onChange)
      return () => media.removeEventListener("change", onChange)
    }
    media.addListener(onChange)
    return () => media.removeListener(onChange)
  }, [])

  const setManualTheme = (name: ThemeName) => {
    setThemePreference(name)
    setThemeName(name)
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, name)
    } catch {
      // Ignore storage errors
    }
  }

  const resetTheme = (): ThemeName => {
    try {
      window.localStorage.removeItem(THEME_STORAGE_KEY)
    } catch {
      // Ignore storage errors
    }
    const systemTheme = getSystemTheme()
    setThemePreference("system")
    setThemeName(systemTheme)
    return systemTheme
  }


  // Weather API
  const [weatherData, setWeatherData] = useState<any>(null);
  useEffect(() => {
    async function getWeatherData() {
      try {
        const response = await fetch('/api/weather');
        const result = await response.json();
        setWeatherData(result.data);
      } catch (error) {
        console.error("Error fetching Weather data:", error);
      }
    }
    getWeatherData();
  }, []);

  // monkeytype API
  const [monkeyTypeData, setMonkeyTypeData] = useState<any>(null);
  useEffect(() => {
    async function getMonkeyTypeData() {
      try {
        const response = await fetch('/api/monkeytype');
        const result = await response.json();
        if (!response.ok || result?.error) {
          setMonkeyTypeData({ error: result?.error || `HTTP ${response.status}`, details: result?.details });
          return;
        }
        setMonkeyTypeData(result);
      } catch (error) {
        console.error("Error fetching Monkeytype data:", error);
        setMonkeyTypeData({ error: "Failed to fetch Monkeytype data" });
      }
    }
    getMonkeyTypeData();
  }, []);

  // wakatime API
  const [wakaTimeData, setWakaTimeData] = useState<any>(null);
  useEffect(() => {
    async function getWakaTimeData() {
      try {
        const response = await fetch('/api/wakatime');
        const result = await response.json();
        if (!response.ok || result?.error) {
          console.error("Error fetching WakaTime data:", result?.error || response.status);
          setWakaTimeData({ error: result?.error || `HTTP ${response.status}`, details: result?.details });
          return;
        }
        setWakaTimeData(result);
      } catch (error) {
        console.error("Error fetching WakaTime data:", error);
        setWakaTimeData({ error: "Failed to fetch WakaTime data" });
      }
    }
    getWakaTimeData();
  }, []);
  const handleCommand = (cmd: string) => {
    completionRef.current = null
    setCommandHistory((prev) => [...prev, cmd])
    setHistoryIndex(-1)

    const command = cmd.trim().toLowerCase()
    const commandParts = command.split(/\s+/)
    const mainCommand = commandParts[0]

    if (mainCommand === "clear") {
      setOutput((prev) => prev.slice(0, 1))
      return
    }

    const durationMs = fakeDuration()

    // Show blank line + command immediately
    setOutput((prev) => [
      ...prev,
      { id: prev.length + 1, text: ``, isCommand: false },
      {
        id: prev.length + 2,
        text: `${cmd}`,
        isCommand: true,
        timestamp: Date.now(),
      },
    ])

    setLoadingLabel(mainCommand === "coffee" ? "Brewing" : mainCommand === "snake" ? "Loading" : "Thinking")

    // Compute response synchronously
    let response: React.ReactNode
    let isError = false

    switch (mainCommand) {
      case "help":
        response = (
          <div className="mt-1 text-term-accent">
            <table>
              <tbody>
                <tr>
                  <td colSpan={2}>Available commands:</td>
                </tr>
                {COMMANDS.map((command) => (
                  <tr key={command.name}>
                    <td className="pr-4 whitespace-nowrap align-top">
                      <HyperText as={"span"} animateOnHover={false}>{command.name}</HyperText>
                    </td>
                    <td className="align-top">{command.description}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <br />
          </div>
        )
        break

      case "about":
        response = (
          <div className="text-term-fg">
            <p><HyperText as="span" animateOnHover={true}>Hello W0rld!</HyperText></p>
            <p>I&apos;m Lundy. A remote software developer doing web dev things based in Jember, Indonesia.</p>
            <p>Quite fond of puzzles and can say that problem solving is a passion of mine. I have a strong eye for details and design and am always keen on learning new things. Here you will find a selection of my latest works and collaborations, ask for freelance work, or just send me an invitation to grab a coffee together, virtually or not.</p>
            <p>
              <a
                href="https://drive.google.com/file/d/1W7z7RQzBcjGjb_ILeTldkGZN87432tkx/view?usp=sharing"
                target="_blank"
                rel="noopener noreferrer"
                className="text-term-muted hover:text-term-accent hover:underline hover:underline-offset-4"
              >
                DOWNLOAD MY RESUME
                <svg className="inline ml-1" aria-hidden="true" focusable="false" height="16" strokeLinejoin="round" viewBox="0 0 16 16" width="16"><path d="M11.5 9.75V11.25C11.5 11.3881 11.3881 11.5 11.25 11.5H4.75C4.61193 11.5 4.5 11.3881 4.5 11.25L4.5 4.75C4.5 4.61193 4.61193 4.5 4.75 4.5H6.25H7V3H6.25H4.75C3.7835 3 3 3.7835 3 4.75V11.25C3 12.2165 3.7835 13 4.75 13H11.25C12.2165 13 13 12.2165 13 11.25V9.75V9H11.5V9.75ZM8.5 3H9.25H12.2495C12.6637 3 12.9995 3.33579 12.9995 3.75V6.75V7.5H11.4995V6.75V5.56066L8.53033 8.52978L8 9.06011L6.93934 7.99945L7.46967 7.46912L10.4388 4.5H9.25H8.5V3Z" fill="currentColor"></path></svg>
              </a>
            </p>
            <br/>
          </div>
        )
        break

      case "contact":
          response = (
            <div>
              <p className="text-term-fg">Have a project in mind? If you want to chat about a project, contact me on:</p>
              <table>
                <tbody>
                  <tr>
                    <td className="pr-4 text-term-muted">WhatsApp</td>
                    <td>
                      <a href="https://wa.me/6282245057092" target="_blank" rel="noopener noreferrer" className="text-term-accent hover:underline hover:underline-offset-4">+6282245057092</a>
                      <CopyButton value="+6282245057092" label="Copy WhatsApp number" />
                    </td>
                  </tr>
                  <tr>
                    <td className="pr-4 text-term-muted">Email</td>
                    <td>
                      <a href="mailto:lundyscript@gmail.com" className="text-term-accent hover:underline hover:underline-offset-4">lundyscript@gmail.com</a>
                      <CopyButton value="lundyscript@gmail.com" label="Copy email" />
                    </td>
                  </tr>
                  <tr>
                    <td className="pr-4 text-term-muted">GitHub</td>
                    <td>
                      <a href="https://github.com/lundyscript" target="_blank" rel="noopener noreferrer" className="text-term-accent hover:underline hover:underline-offset-4">@lundyscript</a>
                      <CopyButton value="https://github.com/lundyscript" label="Copy GitHub URL" />
                    </td>
                  </tr>
                  <tr>
                    <td className="pr-4 text-term-muted">X</td>
                    <td>
                      <a href="https://x.com/lundyscript" target="_blank" rel="noopener noreferrer" className="text-term-accent hover:underline hover:underline-offset-4">@lundyscript</a>
                      <CopyButton value="https://x.com/lundyscript" label="Copy X URL" />
                    </td>
                  </tr>
                  <tr>
                    <td className="pr-4 text-term-muted">Instagram</td>
                    <td>
                      <a href="https://instagram.com/lundy.al" target="_blank" rel="noopener noreferrer" className="text-term-accent hover:underline hover:underline-offset-4">@lundy.al</a>
                      <CopyButton value="https://instagram.com/lundy.al" label="Copy Instagram URL" />
                    </td>
                  </tr>
                </tbody>
              </table>
              <br/>
            </div>
          )
          break
      
      case "coffee": {
        const cups = [
          "brewing ideas...",
          "fuel level: 87%",
          "debug juice ready.",
          "one more sip, one more bug fixed.",
          "hot, dark, and production-ready.",
        ]
        const msg = cups[Math.floor(Math.random() * cups.length)]
        response = (
          <div>
            <pre className="text-term-muted text-4xl">{`☕︎`}</pre>
            <p className="text-term-accent">{msg}</p>
            <br />
          </div>
        )
        break
      }

      case "datetime":
        response = (
          <div>
            <Time/>
            <br/>
          </div>
        )
        break

      case "experience":
        response = (
          <div>
            <span className="text-term-accent"><HyperText as={"span"} animateOnHover={false}>EDUCATION</HyperText></span> :<br />
            <ul>
              <li>
                <span className="text-term-fg">Digital Talent Scholarship | Data Analytics</span>
                <dl>Microsoft Indonesia dan Kementerian Komunikasi dan Informatika Republik Indonesia | 2019</dl>
                <br />
              </li>
              <li>
                <span className="text-term-fg">Sertifikasi Kompetensi Bidang Informatika | Junior Programmer</span>
                <dl>Lembaga Sertifikasi Profesi Teknologi Informasi dan Telekomunikasi Indonesia | 2017 - 2018</dl>
                <br />
              </li>
              <li>
                <span className="text-term-fg">Sarjana Ilmu Komputer | Teknik Informatika</span>
                <dl>Universitas Muhammadiyah Jember | 2012 - 2017</dl>
              </li>
            </ul>
            <br />
            <span className="text-term-accent"><HyperText as={"span"} animateOnHover={false}>WORK</HyperText></span> :<br />
            <ul>
              <li>
                <span className="text-term-fg">Pengelola Pangkalan Data Pendidikan Tinggi (PDDikti)</span>
                <dl>Universitas Muhammadiyah Jember | 2020 - Now</dl>
                <br />
              </li>
              <li>
                <span className="text-term-fg">Remote Software Developer</span>
                <dl>Jember | 2017 - Now</dl>
              </li>
            </ul>
            <br />
          </div>
        )
        break
      
      case "performance": {
        const monkeyOk =
          monkeyTypeData &&
          !monkeyTypeData.error &&
          Array.isArray(monkeyTypeData.result) &&
          monkeyTypeData.result.length > 0;
        const wakaOk =
          wakaTimeData &&
          !wakaTimeData.error &&
          wakaTimeData.profile &&
          wakaTimeData.result;

        if (!monkeyOk && !wakaOk) {
          response = (
            <div>
              <p className="text-term-muted">Performance data is temporarily unavailable.</p>
              <br />
            </div>
          );
        } else {
          let monkeySection: React.ReactNode = null;
          if (monkeyOk) {
            const highestwpm = Math.max(...monkeyTypeData.result.map((o: { wpm: number }) => o.wpm));
            const averagewpm = (
              monkeyTypeData.result.reduce((acc: number, curr: { wpm: number }) => acc + curr.wpm, 0) /
              monkeyTypeData.result.length
            ).toFixed(2);
            const highestaccuracy = Math.max(...monkeyTypeData.result.map((o: { acc: number }) => o.acc));
            const averageaccuracy = (
              monkeyTypeData.result.reduce((acc: number, curr: { acc: number }) => acc + curr.acc, 0) /
              monkeyTypeData.result.length
            ).toFixed(2);
            const highestconsistency = Math.max(
              ...monkeyTypeData.result.map((o: { consistency: number }) => o.consistency),
            );
            const averageconsistency = (
              monkeyTypeData.result.reduce((acc: number, curr: { consistency: number }) => acc + curr.consistency, 0) /
              monkeyTypeData.result.length
            ).toFixed(2);

            monkeySection = (
              <>
                <tr>
                  <td colSpan={2}>
                    Typing skill with{" "}
                    <a href="https://monkeytype.com/" target="_blank" rel="noopener noreferrer" className="text-term-fg underline italic hover:text-term-accent">
                      monkeytype»
                    </a>{" "}
                    typing test.
                  </td>
                </tr>
                <tr>
                  <td>WPM (Words Per Minutes)</td>
                  <td>
                    :{" "}
                    <HyperText as={"span"} animateOnHover={false} className="text-term-accent lowercase">
                      {highestwpm.toString()}
                    </HyperText>{" "}
                    (highest) -{" "}
                    <HyperText as={"span"} animateOnHover={false} className="text-term-accent lowercase">
                      {averagewpm.toString()}
                    </HyperText>{" "}
                    (average)
                  </td>
                </tr>
                <tr>
                  <td>Accuracy</td>
                  <td>
                    :{" "}
                    <HyperText as={"span"} animateOnHover={false} className="text-term-accent lowercase">
                      {highestaccuracy + ` %`}
                    </HyperText>{" "}
                    (highest) -{" "}
                    <HyperText as={"span"} animateOnHover={false} className="text-term-accent lowercase">
                      {averageaccuracy + ` %`}
                    </HyperText>{" "}
                    (average)
                  </td>
                </tr>
                <tr>
                  <td>Consistency</td>
                  <td>
                    :{" "}
                    <HyperText as={"span"} animateOnHover={false} className="text-term-accent lowercase">
                      {highestconsistency + ` %`}
                    </HyperText>{" "}
                    (highest) -{" "}
                    <HyperText as={"span"} animateOnHover={false} className="text-term-accent lowercase">
                      {averageconsistency + ` %`}
                    </HyperText>{" "}
                    (average)
                  </td>
                </tr>
                <tr>
                  <td colSpan={2}>
                    <br />
                  </td>
                </tr>
              </>
            );
          } else {
            monkeySection = (
              <tr>
                <td colSpan={2} className="text-term-muted">
                  Monkeytype stats are temporarily unavailable.
                </td>
              </tr>
            );
          }

          let wakaSection: React.ReactNode = null;
          if (wakaOk) {
            const startRaw = wakaTimeData.result.range?.start ?? wakaTimeData.profile.range?.start;
            const endRaw = wakaTimeData.result.range?.end ?? wakaTimeData.profile.range?.end;
            const start = startRaw ? new Date(startRaw) : null;
            const end = endRaw ? new Date(endRaw) : null;
            const categories = (wakaTimeData.result.categories ?? []).map((cat: any) => ({
              name: cat.name,
              text: cat.text,
              percent: cat.percent,
            }));
            const editor = (wakaTimeData.result.editors ?? []).map((ed: any) => ({
              name: ed.name,
              text: ed.text,
              percent: ed.percent,
            }));
            const language = (wakaTimeData.result.languages ?? []).map((lang: any) => ({
              name: lang.name,
              text: lang.text,
              percent: lang.percent,
            }));
            const hiddenByPrivacy =
              wakaTimeData.result.is_coding_activity_visible === false ||
              wakaTimeData.result.is_category_usage_visible === false ||
              wakaTimeData.result.is_editor_usage_visible === false ||
              wakaTimeData.result.is_language_usage_visible === false;
            const totalText = wakaTimeData.result.human_readable_total ?? "hidden by WakaTime privacy settings";
            const dailyText =
              wakaTimeData.result.human_readable_daily_average ?? "hidden by WakaTime privacy settings";

            wakaSection = (
              <>
                <tr>
                  <td colSpan={2}>
                    The total time i spent on coding activity session time with{" "}
                    <a href="https://wakatime.com/" target="_blank" rel="noopener noreferrer" className="text-term-fg underline italic hover:text-term-accent">
                      wakatime»
                    </a>{" "}
                    metrics since i joined on{" "}
                    <HyperText as={"span"} animateOnHover={false} className="text-term-accent lowercase">
                      {start ? start.toLocaleDateString("ID") : "n/a"}
                    </HyperText>{" "}
                    until now{" "}
                    <HyperText as={"span"} animateOnHover={false} className="text-term-accent lowercase">
                      {end ? end.toLocaleDateString("ID") : "n/a"}
                    </HyperText>{" "}
                    is{" "}
                    <HyperText as={"span"} animateOnHover={false} className="text-term-accent lowercase">
                      {wakaTimeData.profile.text ?? "n/a"}
                    </HyperText>
                  </td>
                </tr>
                <tr>
                  <td>Over the Last 7 Days</td>
                  <td>
                    :{" "}
                    <HyperText as={"span"} animateOnHover={false} className="text-term-accent lowercase">
                      {totalText}
                    </HyperText>
                  </td>
                </tr>
                <tr>
                  <td>Daily Average</td>
                  <td>
                    :{" "}
                    <HyperText as={"span"} animateOnHover={false} className="text-term-accent lowercase">
                      {dailyText}
                    </HyperText>
                  </td>
                </tr>
                {hiddenByPrivacy && (
                  <tr>
                    <td colSpan={2} className="italic text-term-muted">
                      Some WakaTime stats are hidden by your WakaTime privacy/display settings.
                    </td>
                  </tr>
                )}
                <tr>
                  <td colSpan={2} className="italic text-term-muted">
                    Development breakdown:
                  </td>
                </tr>
                {categories.length > 0 ? (
                  categories.map((cat: any, i: any) => (
                    <tr key={`cat-${i}`}>
                      <td>{cat.name}</td>
                      <td>
                        :{" "}
                        <HyperText as={"span"} animateOnHover={false} className="text-term-accent lowercase">
                          {cat.text + " (" + cat.percent + "%)"}
                        </HyperText>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={2}>: <span className="text-term-muted">unavailable</span></td>
                  </tr>
                )}
                <tr>
                  <td colSpan={2} className="italic text-term-muted">
                    Tools usage over the last 7 days:
                  </td>
                </tr>
                {editor.length > 0 ? (
                  editor.map((ed: any, j: any) => (
                    <tr key={`ed-${j}`}>
                      <td>{ed.name}</td>
                      <td>
                        :{" "}
                        <HyperText as={"span"} animateOnHover={false} className="text-term-accent lowercase">
                          {ed.text + " (" + ed.percent + "%)"}
                        </HyperText>{" "}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={2}>: <span className="text-term-muted">unavailable</span></td>
                  </tr>
                )}
                <tr>
                  <td colSpan={2} className="italic text-term-muted">
                    Languages usage over the last 7 days:
                  </td>
                </tr>
                {language.length > 0 ? (
                  language.map((lang: any, k: any) => (
                    <tr key={`lang-${k}`}>
                      <td>{lang.name}</td>
                      <td>
                        :{" "}
                        <HyperText as={"span"} animateOnHover={false} className="text-term-accent lowercase">
                          {lang.text + " (" + lang.percent + "%)"}
                        </HyperText>{" "}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={2}>: <span className="text-term-muted">unavailable</span></td>
                  </tr>
                )}
              </>
            );
          } else {
            wakaSection = (
              <tr>
                <td colSpan={2} className="text-term-muted">
                  WakaTime stats are temporarily unavailable.
                </td>
              </tr>
            );
          }

          response = (
            <div>
              <table>
                <tbody>
                  {monkeySection}
                  {wakaSection}
                </tbody>
              </table>
              <br />
            </div>
          );
        }
        break;
      }

      case "projects":
        response = (
          <div>
            <ul>
              <li>
                <a href="https://camilan.vercel.app/" target="_blank" rel="noopener noreferrer" className="text-term-accent"><HyperText as={"span"} animateOnHover={false}>CAMILAN v1.40</HyperText><span className="text-term-muted"> | </span><span className="text-term-muted hover:text-term-accent hover:underline hover:underline-offset-4">camilan.vercel.app<svg className="inline ml-1" aria-hidden="true" focusable="false" height="16" strokeLinejoin="round" viewBox="0 0 16 16" width="16"><path d="M11.5 9.75V11.25C11.5 11.3881 11.3881 11.5 11.25 11.5H4.75C4.61193 11.5 4.5 11.3881 4.5 11.25L4.5 4.75C4.5 4.61193 4.61193 4.5 4.75 4.5H6.25H7V3H6.25H4.75C3.7835 3 3 3.7835 3 4.75V11.25C3 12.2165 3.7835 13 4.75 13H11.25C12.2165 13 13 12.2165 13 11.25V9.75V9H11.5V9.75ZM8.5 3H9.25H12.2495C12.6637 3 12.9995 3.33579 12.9995 3.75V6.75V7.5H11.4995V6.75V5.56066L8.53033 8.52978L8 9.06011L6.93934 7.99945L7.46967 7.46912L10.4388 4.5H9.25H8.5V3Z" fill="currentColor"></path></svg></span></a>
                <p className="text-term-fg">Aplikasi kasir (POS) mobile-first untuk jualan camilan made-to-order.</p>
                <dl>2026 | Build with NextJS, TypeScript, TailwindCSS, shadcn/ui, Supabase, and Zustand</dl>
                <br />
              </li>
              <li>
                <a href="https://www.langitbirubanyuwangi.com/" target="_blank" rel="noopener noreferrer" className="text-term-accent"><HyperText as={"span"} animateOnHover={false}>Langit Biru Banyuwangi v1.0</HyperText><span className="text-term-muted"> | </span><span className="text-term-muted hover:text-term-accent hover:underline hover:underline-offset-4">langitbirubanyuwangi.com<svg className="inline ml-1" aria-hidden="true" focusable="false" height="16" strokeLinejoin="round" viewBox="0 0 16 16" width="16"><path d="M11.5 9.75V11.25C11.5 11.3881 11.3881 11.5 11.25 11.5H4.75C4.61193 11.5 4.5 11.3881 4.5 11.25L4.5 4.75C4.5 4.61193 4.61193 4.5 4.75 4.5H6.25H7V3H6.25H4.75C3.7835 3 3 3.7835 3 4.75V11.25C3 12.2165 3.7835 13 4.75 13H11.25C12.2165 13 13 12.2165 13 11.25V9.75V9H11.5V9.75ZM8.5 3H9.25H12.2495C12.6637 3 12.9995 3.33579 12.9995 3.75V6.75V7.5H11.4995V6.75V5.56066L8.53033 8.52978L8 9.06011L6.93934 7.99945L7.46967 7.46912L10.4388 4.5H9.25H8.5V3Z" fill="currentColor"></path></svg></span></a>
                <p className="text-term-fg">Content Management System (CMS) Platform Travel Agent</p>
                <dl>2026 | Build with NextJS, TailwindCSS and PostgreSQL</dl>
                <br />
              </li>
              <li>
                <a href="https://github.com/lundyscript/lundyscript.git" target="_blank" rel="noopener noreferrer" className="text-term-accent"><HyperText as={"span"} animateOnHover={false}>LUNDYSCRIPT v5.33</HyperText><span className="text-term-muted"> | </span><span className="text-term-muted hover:text-term-accent hover:underline hover:underline-offset-4">lundyscript.site<svg className="inline ml-1" aria-hidden="true" focusable="false" height="16" strokeLinejoin="round" viewBox="0 0 16 16" width="16"><path d="M11.5 9.75V11.25C11.5 11.3881 11.3881 11.5 11.25 11.5H4.75C4.61193 11.5 4.5 11.3881 4.5 11.25L4.5 4.75C4.5 4.61193 4.61193 4.5 4.75 4.5H6.25H7V3H6.25H4.75C3.7835 3 3 3.7835 3 4.75V11.25C3 12.2165 3.7835 13 4.75 13H11.25C12.2165 13 13 12.2165 13 11.25V9.75V9H11.5V9.75ZM8.5 3H9.25H12.2495C12.6637 3 12.9995 3.33579 12.9995 3.75V6.75V7.5H11.4995V6.75V5.56066L8.53033 8.52978L8 9.06011L6.93934 7.99945L7.46967 7.46912L10.4388 4.5H9.25H8.5V3Z" fill="currentColor"></path></svg></span></a>
                <p className="text-term-fg">My personal portfolio.</p>
                <dl>2026 | Build with NextJS and TailwindCSS</dl>
                <br />
              </li>
              <li>
                <a href="https://simrpl.unmuhjember.ac.id/" target="_blank" rel="noopener noreferrer" className="text-term-accent"><HyperText as={"span"} animateOnHover={false}>SIMRPL v2.0</HyperText><span className="text-term-muted"> | </span><span className="text-term-muted hover:text-term-accent hover:underline hover:underline-offset-4">simrpl.unmuhjember.ac.id<svg className="inline ml-1" aria-hidden="true" focusable="false" height="16" strokeLinejoin="round" viewBox="0 0 16 16" width="16"><path d="M11.5 9.75V11.25C11.5 11.3881 11.3881 11.5 11.25 11.5H4.75C4.61193 11.5 4.5 11.3881 4.5 11.25L4.5 4.75C4.5 4.61193 4.61193 4.5 4.75 4.5H6.25H7V3H6.25H4.75C3.7835 3 3 3.7835 3 4.75V11.25C3 12.2165 3.7835 13 4.75 13H11.25C12.2165 13 13 12.2165 13 11.25V9.75V9H11.5V9.75ZM8.5 3H9.25H12.2495C12.6637 3 12.9995 3.33579 12.9995 3.75V6.75V7.5H11.4995V6.75V5.56066L8.53033 8.52978L8 9.06011L6.93934 7.99945L7.46967 7.46912L10.4388 4.5H9.25H8.5V3Z" fill="currentColor"></path></svg></span></a>
                <p className="text-term-fg">Sistem Informasi Manajemen Rekognisi Pembelajaran Lampau Universitas Muhammadiyah Jember</p>
                <dl>2024 | Build with Laravel, TailwindCSS, and MySQL</dl>
                <br />
              </li>
              <li>
                <a href="https://www.sdhamkajember.sch.id/" target="_blank" rel="noopener noreferrer" className="text-term-accent"><HyperText as={"span"} animateOnHover={false}>SDHAMKA v1.0</HyperText><span className="text-term-muted"> | </span><span className="text-term-muted hover:text-term-accent hover:underline hover:underline-offset-4">sdhamkajember.sch.id<svg className="inline ml-1" aria-hidden="true" focusable="false" height="16" strokeLinejoin="round" viewBox="0 0 16 16" width="16"><path d="M11.5 9.75V11.25C11.5 11.3881 11.3881 11.5 11.25 11.5H4.75C4.61193 11.5 4.5 11.3881 4.5 11.25L4.5 4.75C4.5 4.61193 4.61193 4.5 4.75 4.5H6.25H7V3H6.25H4.75C3.7835 3 3 3.7835 3 4.75V11.25C3 12.2165 3.7835 13 4.75 13H11.25C12.2165 13 13 12.2165 13 11.25V9.75V9H11.5V9.75ZM8.5 3H9.25H12.2495C12.6637 3 12.9995 3.33579 12.9995 3.75V6.75V7.5H11.4995V6.75V5.56066L8.53033 8.52978L8 9.06011L6.93934 7.99945L7.46967 7.46912L10.4388 4.5H9.25H8.5V3Z" fill="currentColor"></path></svg></span></a>
                <p className="text-term-fg">Landing Page, Ensiklopedia dan PPBD Online SD Muhammadiyah Kaliwates Jember</p>
                <dl>2024 | Build with NextJS, TailwindCSS, shadcn/ui and PostgreSQL</dl>
                <br />
              </li>
              <li>
                <a href="https://moyamu-v2.vercel.app/" target="_blank" rel="noopener noreferrer" className="text-term-accent"><HyperText as={"span"} animateOnHover={false}>MOYAMU v2.0</HyperText><span className="text-term-muted"> | </span><span className="text-term-muted hover:text-term-accent hover:underline hover:underline-offset-4">moyamu-v2.vercel.app<svg className="inline ml-1" aria-hidden="true" focusable="false" height="16" strokeLinejoin="round" viewBox="0 0 16 16" width="16"><path d="M11.5 9.75V11.25C11.5 11.3881 11.3881 11.5 11.25 11.5H4.75C4.61193 11.5 4.5 11.3881 4.5 11.25L4.5 4.75C4.5 4.61193 4.61193 4.5 4.75 4.5H6.25H7V3H6.25H4.75C3.7835 3 3 3.7835 3 4.75V11.25C3 12.2165 3.7835 13 4.75 13H11.25C12.2165 13 13 12.2165 13 11.25V9.75V9H11.5V9.75ZM8.5 3H9.25H12.2495C12.6637 3 12.9995 3.33579 12.9995 3.75V6.75V7.5H11.4995V6.75V5.56066L8.53033 8.52978L8 9.06011L6.93934 7.99945L7.46967 7.46912L10.4388 4.5H9.25H8.5V3Z" fill="currentColor"></path></svg></span></a>
                <p className="text-term-fg">Aplikasi Point of Sales Moyamu Jember</p>
                <dl>2024 | Build with NextJS, TailwindCSS, shadcn/ui and PostgreSQL</dl>
                <br />
              </li>
              <li>
                <a href="https://sahabatmbk.com/" target="_blank" rel="noopener noreferrer" className="text-term-accent"><HyperText as={"span"} animateOnHover={false}>SAHABAT MBK v2.0</HyperText><span className="text-term-muted"> | </span><span className="text-term-muted hover:text-term-accent hover:underline hover:underline-offset-4">sahabatmbk.com<svg className="inline ml-1" aria-hidden="true" focusable="false" height="16" strokeLinejoin="round" viewBox="0 0 16 16" width="16"><path d="M11.5 9.75V11.25C11.5 11.3881 11.3881 11.5 11.25 11.5H4.75C4.61193 11.5 4.5 11.3881 4.5 11.25L4.5 4.75C4.5 4.61193 4.61193 4.5 4.75 4.5H6.25H7V3H6.25H4.75C3.7835 3 3 3.7835 3 4.75V11.25C3 12.2165 3.7835 13 4.75 13H11.25C12.2165 13 13 12.2165 13 11.25V9.75V9H11.5V9.75ZM8.5 3H9.25H12.2495C12.6637 3 12.9995 3.33579 12.9995 3.75V6.75V7.5H11.4995V6.75V5.56066L8.53033 8.52978L8 9.06011L6.93934 7.99945L7.46967 7.46912L10.4388 4.5H9.25H8.5V3Z" fill="currentColor"></path></svg></span></a>
                <p className="text-term-fg">Media belajar untuk Mahasiswa Berkebutuhan Khusus (MBK).</p>
                <dl>2023 | Build with CodeIgniter and MySQL</dl>
                <br />
              </li>
              <li>
                <a href="https://syaharrasa.com/" target="_blank" rel="noopener noreferrer" className="text-term-accent"><HyperText as={"span"} animateOnHover={false}>SYAHARRASA v1.0</HyperText><span className="text-term-muted"> | </span><span className="text-term-muted hover:text-term-accent hover:underline hover:underline-offset-4">syaharrasa.com<svg className="inline ml-1" aria-hidden="true" focusable="false" height="16" strokeLinejoin="round" viewBox="0 0 16 16" width="16"><path d="M11.5 9.75V11.25C11.5 11.3881 11.3881 11.5 11.25 11.5H4.75C4.61193 11.5 4.5 11.3881 4.5 11.25L4.5 4.75C4.5 4.61193 4.61193 4.5 4.75 4.5H6.25H7V3H6.25H4.75C3.7835 3 3 3.7835 3 4.75V11.25C3 12.2165 3.7835 13 4.75 13H11.25C12.2165 13 13 12.2165 13 11.25V9.75V9H11.5V9.75ZM8.5 3H9.25H12.2495C12.6637 3 12.9995 3.33579 12.9995 3.75V6.75V7.5H11.4995V6.75V5.56066L8.53033 8.52978L8 9.06011L6.93934 7.99945L7.46967 7.46912L10.4388 4.5H9.25H8.5V3Z" fill="currentColor"></path></svg></span></a>
                <p className="text-term-fg">Homemade Cookies Landing Page and Admin Dashboard</p>
                <dl>2023 | Build with Laravel, TailwindCSS, daisyUI and MySQL</dl>
                <br />
              </li>
              <li>
                <a href="https://kbtkmambaululum.sch.id/" target="_blank" rel="noopener noreferrer" className="text-term-accent"><HyperText as={"span"} animateOnHover={false}>SIMU v1.0</HyperText><span className="text-term-muted"> | </span><span className="text-term-muted hover:text-term-accent hover:underline hover:underline-offset-4">kbtkmambaululum.sch.id<svg className="inline ml-1" aria-hidden="true" focusable="false" height="16" strokeLinejoin="round" viewBox="0 0 16 16" width="16"><path d="M11.5 9.75V11.25C11.5 11.3881 11.3881 11.5 11.25 11.5H4.75C4.61193 11.5 4.5 11.3881 4.5 11.25L4.5 4.75C4.5 4.61193 4.61193 4.5 4.75 4.5H6.25H7V3H6.25H4.75C3.7835 3 3 3.7835 3 4.75V11.25C3 12.2165 3.7835 13 4.75 13H11.25C12.2165 13 13 12.2165 13 11.25V9.75V9H11.5V9.75ZM8.5 3H9.25H12.2495C12.6637 3 12.9995 3.33579 12.9995 3.75V6.75V7.5H11.4995V6.75V5.56066L8.53033 8.52978L8 9.06011L6.93934 7.99945L7.46967 7.46912L10.4388 4.5H9.25H8.5V3Z" fill="currentColor"></path></svg></span></a>
                <p className="text-term-fg">Sistem Informasi dan Website Sekolah TK Mambaul Ulum Jember</p>
                <dl>2023 | Build with Laravel, TailwindCSS and MySQL</dl>
                <br />
              </li>
              <li>
                <a href="http://repository.unmuhjember.ac.id/517/1/ARTIKEL.pdf" target="_blank" rel="noopener noreferrer" className="text-term-accent"><HyperText as={"span"} animateOnHover={false}>JSTLVQ v1.0</HyperText><span className="text-term-muted"> | </span><span className="text-term-muted hover:text-term-accent hover:underline hover:underline-offset-4">repository<svg className="inline ml-1" aria-hidden="true" focusable="false" height="16" strokeLinejoin="round" viewBox="0 0 16 16" width="16"><path d="M11.5 9.75V11.25C11.5 11.3881 11.3881 11.5 11.25 11.5H4.75C4.61193 11.5 4.5 11.3881 4.5 11.25L4.5 4.75C4.5 4.61193 4.61193 4.5 4.75 4.5H6.25H7V3H6.25H4.75C3.7835 3 3 3.7835 3 4.75V11.25C3 12.2165 3.7835 13 4.75 13H11.25C12.2165 13 13 12.2165 13 11.25V9.75V9H11.5V9.75ZM8.5 3H9.25H12.2495C12.6637 3 12.9995 3.33579 12.9995 3.75V6.75V7.5H11.4995V6.75V5.56066L8.53033 8.52978L8 9.06011L6.93934 7.99945L7.46967 7.46912L10.4388 4.5H9.25H8.5V3Z" fill="currentColor"></path></svg></span></a>
                <p className="text-term-fg">Aplikasi Identifikasi Nomor Polisi Kendaraan Roda Dua Menggunakan Jaringan Syaraf Tiruan Learning Vector Quantization</p>
                <dl>2017 | Build with Matlab</dl>
              </li>
            </ul>
            <br />
          </div>
        )
        break
      
      case "skills":
        response = (
          <div>
            <p className="text-term-accent"><HyperText as={"span"} animateOnHover={false}>Libraries/Frameworks</HyperText>:</p>
            <p>Laravel, CodeIgniter, NextJS, NodeJS, TailwindCSS, Bootstrap, React, Vite</p>
            <br />
            <p className="text-term-accent"><HyperText as={"span"} animateOnHover={false}>Other</HyperText>:</p>
            <p>PostgreSQL, MySql, Git, Github, Postman</p>
            <br />
          </div>
        )
        break

      case "snake": {
        response = (
          <div>
            <p className="text-term-accent">Snake started.</p>
          </div>
        )
        break
      }

      case "weather":
        if (!weatherData) {
          response = (
            <div>
              <p>Error loading data.</p>
              <br/>
            </div>
          )
        } else {
          const temp = weatherData.main.temp+"°C."
          const feels_like = weatherData.main.feels_like+"°C."
          const description = weatherData.weather[0].description+"."
          const icon = "https://openweathermap.org/img/wn/"+weatherData.weather[0].icon+".png"
          response = (
            <div>
              <p>The current temperature in Jember, Indonesia is: <HyperText as={"span"} animateOnHover={false} className="text-term-accent">{temp}</HyperText></p>
              <p>Feels like <HyperText as={"span"} animateOnHover={false} className="text-term-accent">{feels_like}</HyperText> <span className="capitalize">{description}</span></p>
              <Image src={icon} width={50} height={50} alt="Weather Icon"/>
              <br/>
            </div>
          )
        }
        break

      case "logo":
        response = (
          <div>
            <Banner />
            <br />
          </div>
        )
        break

      case "matrix":
        setMatrixActive(true)
        response = (
          <div>
            <p className="text-term-accent">Entering the matrix...</p>
            <br />
          </div>
        )
        break

      case "theme": {
        const args = commandParts.slice(1)
        const sub = args[0]
        const current = getTheme(themeName)
        const themeTable = (heading: string) => (
          <div className="mt-1">
            <table>
              <tbody>
                <tr>
                  <td colSpan={2}>{heading}</td>
                </tr>
                {THEME_PREFERENCES.map((name) => {
                  const t = isThemeName(name) ? THEMES[name] : null
                  return (
                    <tr key={name}>
                      <td>
                        <span style={t ? { color: t.colors.accent } : undefined}>{name}</span>
                        {name === themePreference ? " (current)" : ""}
                      </td>
                      <td>
                        {name === "system"
                          ? `Follow the system color scheme (currently ${current.label}).`
                          : t?.description}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
            <p className="mt-2 text-term-muted">
              Usage: theme &lt;name&gt; | theme set &lt;name&gt; | theme toggle | theme list | theme reset
            </p>
            <br />
          </div>
        )

        if (!sub || sub === "list") {
          response = themeTable(
            !sub
              ? themePreference === "system"
                ? `Current theme: system (${current.label}). Available themes:`
                : `Current theme: ${current.name} (${current.label}). Available themes:`
              : "Available themes:",
          )
        } else if (sub === "reset" || sub === "system" || sub === "default") {
          const next = resetTheme()
          response = (
            <div>
              <p>
                {sub === "reset" ? "Theme reset to system" : "Theme set to system"}:{" "}
                <span className="text-term-accent">{getTheme(next).label}</span>.
              </p>
              <br />
            </div>
          )
        } else if (sub === "toggle") {
          const next: ThemeName = current.name === "dark" ? "light" : "dark"
          setManualTheme(next)
          const t = THEMES[next]
          response = (
            <div>
              <p>
                Theme changed to{" "}
                <span className="font-bold" style={{ color: t.colors.accent }}>
                  {t.label}
                </span>
                . {t.description}
              </p>
              <br />
            </div>
          )
        } else {
          const rawTarget = sub === "set" ? args[1] : sub
          if (sub === "set" && !rawTarget) {
            isError = true
            response = (
              <div>
                <p className="text-term-error">Usage: theme set &lt;name&gt;</p>
                <p className="text-term-muted">
                  Available themes: {THEME_PREFERENCES.join(", ")}
                </p>
                <br />
              </div>
            )
          } else if (rawTarget === "default" || rawTarget === "system") {
            const next = resetTheme()
            response = (
              <div>
                <p>
                  Theme set to system:{" "}
                  <span className="text-term-accent">{getTheme(next).label}</span>.
                </p>
                <br />
              </div>
            )
          } else if (rawTarget && isThemeName(rawTarget)) {
            setManualTheme(rawTarget)
            const t = THEMES[rawTarget]
            response = (
              <div>
                <p>
                  Theme changed to{" "}
                  <span className="font-bold" style={{ color: t.colors.accent }}>
                    {t.label}
                  </span>
                  . {t.description}
                </p>
                <br />
              </div>
            )
          } else {
            isError = true
            response = (
              <div>
                <p className="text-term-error">Unknown theme &quot;{rawTarget ?? sub}&quot;.</p>
                <p className="text-term-muted">
                  Available themes: {THEME_PREFERENCES.join(", ")}
                </p>
                <p className="text-term-muted">Type &quot;theme list&quot; for details.</p>
                <br />
              </div>
            )
          }
        }
        break
      }

      case "sudo":
        isError = true
        response = (
          <div>
            <p className="text-term-error">guest is not in the sudoers file. this incident will be reported.</p>
            <br />
          </div>
        )
        break

      case "whoami": {
        const arg = commandParts[1]
        if (arg === "--real") {
          response = (
            <div>
              <p><span className="text-term-accent">lundy</span> — remote software developer based in Jember, Indonesia.</p>
              <br />
            </div>
          )
        } else {
          response = (
            <div>
              <p>guest</p>
              <br />
            </div>
          )
        }
        break
      }

      case "neofetch":
        response = (
          <div className="mt-1">
            <table>
              <tbody>
                <tr><td className="pr-4 text-term-accent">guest@lundyscript</td><td className="text-term-muted">-------------------</td></tr>
                <tr><td className="pr-4 text-term-muted">OS</td><td className="text-term-accent">LS_TERMINAL v5.33</td></tr>
                <tr><td className="pr-4 text-term-muted">Host</td><td className="text-term-accent">lundyscript.site</td></tr>
                <tr><td className="pr-4 text-term-muted">Shell</td><td className="text-term-accent">lundyscript terminal</td></tr>
                <tr><td className="pr-4 text-term-muted">Theme</td><td className="text-term-accent">{themePreference === "system" ? `system (${getTheme(themeName).label.toLowerCase()})` : themeName}</td></tr>
                <tr><td className="pr-4 text-term-muted">Location</td><td className="text-term-accent">Jember, Indonesia</td></tr>
                <tr><td className="pr-4 text-term-muted">Stack</td><td className="text-term-accent">Next.js, TypeScript, Tailwind CSS</td></tr>
                <tr><td className="pr-4 text-term-muted">Uptime</td><td className="text-term-accent">{new Date().getFullYear() - 2017}+ years building</td></tr>
              </tbody>
            </table>
            <br />
          </div>
        )
        break

      default:
        isError = true
        response = (
          <div>
            <p className="text-term-error">"{command}" is not recognized as an internal or external command. Type &quot;help&quot; to see available commands.</p>
            <br/>
          </div>
        )
    }

    setTimeout(() => {
      setOutput((prev) => {
        const next = [...prev]
        for (let i = next.length - 1; i >= 0; i--) {
          if (next[i].isCommand) {
            next[i] = { ...next[i], isError, durationMs }
            break
          }
        }
        const id = next.length + 1
        if (mainCommand === "snake" && !isError) {
          snakeStartOutputIdRef.current = id
        }
        return [...next, { id, text: response, kind: mainCommand === "snake" && !isError ? "snake-start" : undefined }]
      })
      setLoadingLabel(null)
      if (mainCommand === "snake" && !isError) {
        const fresh = snakeStart()
        snakeRef.current = fresh
        snakeDirRef.current = fresh.dir
        snakeQueuedDirRef.current = fresh.dir
        setSnakeState(fresh)
        setSnakeMode(true)
        inputRef.current?.blur()
      }
    }, 1200)
  }

  const runCommand = (cmd: string) => {
    setInput("")
    handleCommand(cmd)
    inputRef.current?.focus()
  }

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      if (input.trim()) {
        handleCommand(input)
        setInput("")
      }
    } else if (e.key === "Tab") {
      e.preventDefault()
      const existing = completionRef.current
      if (existing && input === existing.matches[existing.index]) {
        const nextIndex = (existing.index + 1) % existing.matches.length
        existing.index = nextIndex
        setInput(existing.matches[nextIndex])
        return
      }
      const matches = getCompletions(input)
      if (matches.length === 0) return
      completionRef.current = { matches, index: 0 }
      setInput(matches[0])
    } else if (e.key === "ArrowRight") {
      const ghost = getGhostSuffix(input)
      if (ghost) {
        const el = e.currentTarget
        const atEnd = el.selectionStart === input.length && el.selectionEnd === input.length
        if (atEnd) {
          e.preventDefault()
          setInput(input + ghost)
        }
      }
    } else if (e.key === "ArrowUp") {
      e.preventDefault()
      completionRef.current = null
      if (commandHistory.length > 0) {
        const newIndex = historyIndex < commandHistory.length - 1 ? historyIndex + 1 : historyIndex
        setHistoryIndex(newIndex)
        setInput(commandHistory[commandHistory.length - 1 - newIndex])
      }
    } else if (e.key === "ArrowDown") {
      e.preventDefault()
      completionRef.current = null
      if (historyIndex > 0) {
        const newIndex = historyIndex - 1
        setHistoryIndex(newIndex)
        setInput(commandHistory[commandHistory.length - 1 - newIndex])
      } else if (historyIndex === 0) {
        setHistoryIndex(-1)
        setInput("")
      }
    } else if (e.key === "Escape") {
      e.preventDefault()
      inputRef.current?.blur()
    } else if (e.key === "l" && (e.ctrlKey || e.metaKey)) {
      e.preventDefault()
      completionRef.current = null
      setInput("")
      setHistoryIndex(-1)
      setOutput((prev) => prev.slice(0, 1))
    }
  }

  const handleBootComplete = () => {
    setShowBootScreen(false)
    setBooted(true)
  }

  const currentTheme = getTheme(themeName)
  const themeLabel = themePreference === "system" ? "System" : currentTheme.label
  const ghostSuffix = getGhostSuffix(input)

  return (
    <>
      {showBootScreen && <BootScreen onComplete={handleBootComplete} />}
      <div
        className={`relative bg-term-bg text-term-fg font-mono p-4 min-h-dvh flex flex-col text-[10pt] tracking-tighter ${booted ? "is-booted" : ""} ${themeGlitch ? "theme-glitch" : ""}`}
        ref={terminalRef}
        onPointerDown={handleTerminalPointer}
        onClick={handleTerminalPointer}
        onAnimationEnd={(e) => {
          if (e.animationName === "theme-flicker") setThemeGlitch(false)
        }}
      >
        <MatrixRain active={matrixActive} onDone={() => setMatrixActive(false)} />
        <div className="flex-1 overflow-auto whitespace-pre-wrap w-full sm:max-w-2xl md:max-w-2xl lg:max-w-2xl xl:max-w-2xl">
          {output.map((line, i) => (
            <div key={i} className={line.isCommand ? "text-term-fg" : "text-term-muted"}>
              {line.isCommand ? (
                <Prompt
                  timestamp={line.timestamp}
                  isError={line.isError}
                  durationMs={line.durationMs}
                >
                  <span className={line.isError ? "text-term-error" : undefined}>{line.text}</span>
                </Prompt>
              ) : (
                line.text
              )}
            </div>
          ))}
          {snakeMode && (
            <div className="mt-1">
              <p className="text-term-muted">
                SNAKE <span className="text-term-accent">score: {snakeState.score}</span>{" "}
                {snakeState.status === "gameover" ? (
                  <span className="text-term-error">· game over (R restart, Esc quit)</span>
                ) : (
                  <span>· arrows/WASD move · Esc quit</span>
                )}
              </p>
              <pre className="mt-1 leading-[1.1] text-term-fg">
                {Array.from({ length: SNAKE_H }, (_, y) => {
                  let row = ""
                  for (let x = 0; x < SNAKE_W; x++) {
                    const isHead = snakeState.snake[0].x === x && snakeState.snake[0].y === y
                    const isBody = snakeState.snake.slice(1).some((s) => s.x === x && s.y === y)
                    const isFood = snakeState.food.x === x && snakeState.food.y === y
                    row += isHead ? "@" : isBody ? "o" : isFood ? "*" : "·"
                  }
                  return row
                }).join("\n")}
              </pre>
            </div>
          )}
          {loadingLabel && (
            <div className="flex items-center mt-1">
              <BrailleSpinner />
              <span className="ml-2 text-term-accent">{loadingLabel}</span>
            </div>
          )}
          {!loadingLabel && !snakeMode && (
            <Prompt>
              <span>{input}</span>
              {ghostSuffix && <span className="text-term-muted/40">{ghostSuffix}</span>}
              <span
                ref={cursorRef}
                aria-hidden="true"
                className="ml-0.5 inline-block h-[1.1em] w-2 align-[-0.16em] bg-term-fg animate-blink"
              />
            </Prompt>
          )}
        </div>
        <input
          ref={inputRef}
          type="text"
          value={input}
          onChange={(e) => {
            completionRef.current = null
            setInput(e.target.value)
          }}
          onKeyDown={handleKeyDown}
          className="absolute bottom-4 left-4 h-px w-px opacity-0 text-base"
          aria-label="Terminal input"
          autoCapitalize="none"
          autoCorrect="off"
          autoComplete="off"
          spellCheck={false}
        />
        <div ref={outputEndRef} />
        <footer className="mt-3 w-full sm:max-w-2xl border-t border-term-muted/30 pt-2 text-[10px] sm:text-xs text-term-muted select-none shrink-0">
          <div className="grid grid-cols-2 sm:grid-cols-[auto_1fr_auto] items-center gap-x-3 gap-y-2">
            <button
              type="button"
              onClick={() => runCommand("help")}
              className="justify-self-start rounded-none border border-term-muted/50 px-2 py-1 leading-none uppercase transition-colors hover:border-term-accent hover:text-term-accent focus-visible:border-term-accent cursor-pointer"
            >
              HELP
            </button>
            <div className="hidden sm:block text-center uppercase tracking-wide text-term-muted/70">
              ↑↓ history · TAB complete · ENTER run
            </div>
            <button
              type="button"
              onClick={() => runCommand("theme list")}
              className="justify-self-end rounded-none border border-term-muted/50 px-2 py-1 leading-none uppercase transition-colors hover:border-term-accent hover:text-term-accent focus-visible:border-term-accent cursor-pointer"
            >
              THEME: {themeLabel.toUpperCase()}
            </button>
            <div className="col-span-2 sm:hidden text-center uppercase tracking-wide text-term-muted/70">
              ↑↓ history · TAB complete · ENTER run
            </div>
          </div>
        </footer>
      </div>
    </>
  )
}
