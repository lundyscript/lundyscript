"use client"

import type React from "react"
import { useState, useEffect, useRef, type KeyboardEvent } from "react"
import { HyperText } from "@/components/magicui/hyper-text"
import Banner from "@/components/banner"
import BootScreen from "@/components/boot-screen"
import Prompt from "@/components/prompt"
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
}

function fakeDuration() {
  return Math.floor(80 + Math.random() * 2320)
}

const COMMANDS = [
  { name: "about", description: "Basic information about lundy." },
  { name: "clear", description: "Clear the terminal screen." },
  { name: "contact", description: "Contact information for lundy." },
  { name: "datetime", description: "The current date and time in the lundy's timezone." },
  { name: "experience", description: "Information about lundy's experience." },
  { name: "help", description: "Provides help information for lundyscript terminal commands." },
  { name: "logo", description: "Show the lundyscript logo banner." },
  { name: "performance", description: "Real time stats of lundy's typing skill and coding activity time session." },
  { name: "projects", description: "List of selected projects lundy has done in the past." },
  { name: "skills", description: "Tech stack that lundy's usually uses as a remote software developer." },
  { name: "theme", description: "Change the terminal theme (dark, light, or system)." },
  { name: "weather", description: "The current weather in the city where lundy lives." },
] as const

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
    <p>The current date and time in Jember, Indonesia is: <HyperText as={"span"} animateOnHover={false} className="text-term-accent">{date.toLocaleString("ID", { timeZone: "Asia/Jakarta",  dateStyle:"full"})}</HyperText> pukul <span className="text-term-accent">{date.toLocaleString("ID", { timeZone: "Asia/Jakarta", timeStyle:"long"})}</span></p>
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

export default function Terminal() {
  const [input, setInput] = useState("")
  const [commandHistory, setCommandHistory] = useState<string[]>([])
  const [historyIndex, setHistoryIndex] = useState(-1)
  const [isLoading, setIsLoading] = useState(false)
  const [booted, setBooted] = useState(false)
  const [showBootScreen, setShowBootScreen] = useState(true)
  const [themePreference, setThemePreference] = useState<ThemePreference>("system")
  const [themeName, setThemeName] = useState<ThemeName>(DEFAULT_THEME)
  const [themeReady, setThemeReady] = useState(false)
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

  // Resolve the initial theme after hydration so the server markup stays stable.
  // The inline script in layout.tsx has already painted the right colors.
  useEffect(() => {
    const stored = getStoredTheme()
    setThemePreference(stored ?? "system")
    setThemeName(stored ?? getSystemTheme())
    setThemeReady(true)
  }, [])

  // Apply theme colors without overriding the stored preference
  useEffect(() => {
    if (!themeReady) return
    applyTheme(themeName)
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

    setIsLoading(true)

    // Compute response synchronously
    let response: React.ReactNode
    let isError = false

    switch (mainCommand) {
      case "help":
        response = (
          <div className="mt-1">
            <table>
              <tbody>
                <tr>
                  <td colSpan={2}>Available commands:</td>
                </tr>
                {COMMANDS.map((command) => (
                  <tr key={command.name}>
                    <td className="pr-4 whitespace-nowrap align-top">
                      <span className="text-term-accent">
                        <HyperText as={"span"} animateOnHover={false}>{command.name}</HyperText>
                      </span>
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
                    <td><a href="https://wa.me/6282245057092" target="_blank" rel="noopener noreferrer" className="text-term-accent hover:underline hover:underline-offset-4">+6282245057092</a></td>
                  </tr>
                  <tr>
                    <td className="pr-4 text-term-muted">Email</td>
                    <td><a href="mailto:lundyscript@gmail.com" className="text-term-accent hover:underline hover:underline-offset-4">lundyscript@gmail.com</a></td>
                  </tr>
                  <tr>
                    <td className="pr-4 text-term-muted">GitHub</td>
                    <td><a href="https://github.com/lundyscript" target="_blank" rel="noopener noreferrer" className="text-term-accent hover:underline hover:underline-offset-4">@lundyscript</a></td>
                  </tr>
                  <tr>
                    <td className="pr-4 text-term-muted">X</td>
                    <td><a href="https://x.com/lundyscript" target="_blank" rel="noopener noreferrer" className="text-term-accent hover:underline hover:underline-offset-4">@lundyscript</a></td>
                  </tr>
                  <tr>
                    <td className="pr-4 text-term-muted">Instagram</td>
                    <td><a href="https://instagram.com/lundy.al" target="_blank" rel="noopener noreferrer" className="text-term-accent hover:underline hover:underline-offset-4">@lundy.al</a></td>
                  </tr>
                </tbody>
              </table>
              <br/>
            </div>
          )
          break
      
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
                <a href="https://github.com/lundyscript/lundyscript.git" target="_blank" rel="noopener noreferrer" className="text-term-accent"><HyperText as={"span"} animateOnHover={false}>LUNDYSCRIPT v5.0</HyperText><span className="text-term-muted"> | </span><span className="text-term-muted hover:text-term-accent hover:underline hover:underline-offset-4">lundyscript.site<svg className="inline ml-1" aria-hidden="true" focusable="false" height="16" strokeLinejoin="round" viewBox="0 0 16 16" width="16"><path d="M11.5 9.75V11.25C11.5 11.3881 11.3881 11.5 11.25 11.5H4.75C4.61193 11.5 4.5 11.3881 4.5 11.25L4.5 4.75C4.5 4.61193 4.61193 4.5 4.75 4.5H6.25H7V3H6.25H4.75C3.7835 3 3 3.7835 3 4.75V11.25C3 12.2165 3.7835 13 4.75 13H11.25C12.2165 13 13 12.2165 13 11.25V9.75V9H11.5V9.75ZM8.5 3H9.25H12.2495C12.6637 3 12.9995 3.33579 12.9995 3.75V6.75V7.5H11.4995V6.75V5.56066L8.53033 8.52978L8 9.06011L6.93934 7.99945L7.46967 7.46912L10.4388 4.5H9.25H8.5V3Z" fill="currentColor"></path></svg></span></a>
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
        return [...next, { id: next.length + 1, text: response }]
      })
      setIsLoading(false)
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
      const query = input.trim().toLowerCase()
      if (query.includes(" ")) return
      const matches = COMMANDS.map((command) => command.name).filter((name) => name.startsWith(query))
      if (matches.length === 0) return
      completionRef.current = { matches, index: 0 }
      setInput(matches[0])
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
    }
  }

  const handleBootComplete = () => {
    setShowBootScreen(false)
    setBooted(true)
  }

  const currentTheme = getTheme(themeName)
  const themeLabel = themePreference === "system" ? "System" : currentTheme.label

  return (
    <>
      {showBootScreen && <BootScreen onComplete={handleBootComplete} />}
      <div
        className={`relative bg-term-bg text-term-fg font-mono p-4 min-h-dvh flex flex-col text-[10pt] tracking-tighter ${booted ? "is-booted" : ""}`}
        ref={terminalRef}
        onPointerDown={handleTerminalPointer}
        onClick={handleTerminalPointer}
      >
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
          {isLoading && (
            <div className="flex items-center mt-1">
              <BrailleSpinner />
              <span className="ml-2 text-term-accent">Thinking</span>
            </div>
          )}
          {!isLoading && (
            <Prompt>
              <span>{input}</span>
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
