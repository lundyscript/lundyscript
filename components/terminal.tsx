"use client"

import type React from "react"
import { ArrowDown, ArrowUp } from "lucide-react"
import { useState, useEffect, useRef, type KeyboardEvent } from "react"
import { HyperText } from "@/components/magicui/hyper-text"
import Banner from "@/components/banner"
import Prompt from "@/components/prompt"
import {
  applyTheme,
  DEFAULT_THEME,
  getTheme,
  isThemeName,
  THEMES,
  THEME_NAMES,
  THEME_STORAGE_KEY,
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
  const [themeName, setThemeName] = useState<string>(() => {
    if (typeof window === "undefined") return DEFAULT_THEME
    try {
      const saved = window.localStorage.getItem(THEME_STORAGE_KEY)
      return saved && isThemeName(saved) ? saved : DEFAULT_THEME
    } catch {
      return DEFAULT_THEME
    }
  })
  const [output, setOutput] = useState<CommandOutput[]>([
    {
      id: 0,
      text: <Banner />,
      isCommand: false,
    },
    {
      id: 1,
      text: "Welcome to lundyscript.site !",
      isCommand: false,
    },
    {
      id: 2,
      text: 'Type "help" to see available commands.',
      isCommand: false,
    },
  ])
  const inputRef = useRef<HTMLInputElement>(null)
  const cursorRef = useRef<HTMLSpanElement>(null)
  const terminalRef = useRef<HTMLDivElement>(null)
  const outputEndRef = useRef<HTMLDivElement>(null)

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


  // Focus input on initial render
  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.focus()
    }
  }, [])

  // Apply and persist theme
  useEffect(() => {
    applyTheme(themeName)
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, themeName)
    } catch {
      // Ignore storage errors
    }
  }, [themeName])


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
        setMonkeyTypeData(result);
      } catch (error) {
        console.error("Error fetching Monkeytype data:", error);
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
    setCommandHistory((prev) => [...prev, cmd])
    setHistoryIndex(-1)

    const command = cmd.trim().toLowerCase()
    const commandParts = command.split(/\s+/)
    const mainCommand = commandParts[0]

    if (mainCommand === "clear") {
      setOutput((prev) => prev.slice(0, 3))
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
              <tr>
                <td><span className="text-term-accent"><HyperText as={"span"} animateOnHover={false}>about</HyperText></span></td>
                <td>Basic information about lundy.</td>
              </tr>
              <tr>
                <td><span className="text-term-accent"><HyperText as={"span"} animateOnHover={false}>clear</HyperText></span></td>
                <td>Clear the terminal screen.</td>
              </tr>
              <tr>
                <td><span className="text-term-accent"><HyperText as={"span"} animateOnHover={false}>contact</HyperText></span></td>
                <td>Contact information for lundy.</td>
              </tr>
              <tr>
                <td><span className="text-term-accent"><HyperText as={"span"} animateOnHover={false}>datetime</HyperText></span></td>
                <td>The current date and time in the lundy&apos;s timezone.</td>
              </tr>
              <tr>
                <td><span className="text-term-accent"><HyperText as={"span"} animateOnHover={false}>experience</HyperText></span>&nbsp;&nbsp;&nbsp;</td>
                <td>Information about lundy&apos;s experience.</td>
              </tr>
              <tr>
                <td><span className="text-term-accent"><HyperText as={"span"} animateOnHover={false}>help</HyperText></span></td>
                <td>Provides help information for lundyscript terminal commands.</td>
              </tr>
              <tr>
                <td><span className="text-term-accent"><HyperText as={"span"} animateOnHover={false}>logo</HyperText></span></td>
                <td>Show the lundyscript logo banner.</td>
              </tr>
              <tr>
                <td><span className="text-term-accent"><HyperText as={"span"} animateOnHover={false}>performance</HyperText></span></td>
                <td>Real time stats of lundy's typing skill and coding activity time session.</td>  
              </tr>
              <tr>
                <td><span className="text-term-accent"><HyperText as={"span"} animateOnHover={false}>projects</HyperText></span></td>
                <td>List of selected projects lundy has done in the past.</td>
              </tr>
              <tr>
                <td><span className="text-term-accent"><HyperText as={"span"} animateOnHover={false}>skills</HyperText></span></td>
                <td>Tech stack that lundy&apos;s usually uses as a remote software developer.</td>
              </tr>
              <tr>
                <td><span className="text-term-accent"><HyperText as={"span"} animateOnHover={false}>theme</HyperText></span></td>
                <td>Change the terminal theme (colors and prompt).</td>
              </tr>
              <tr>
                <td><span className="text-term-accent"><HyperText as={"span"} animateOnHover={false}>weather</HyperText></span></td>
                <td>The current weather in the city where lundy lives.</td>
              </tr>
            </tbody>
          </table>
          <br />
          </div>
        )
        break

      case "about":
        response = (
          <div>
            <p>Hello World!</p>
            <p>I&apos;m Lundy. A remote software developer doing web dev things based in Jember, Indonesia.</p>
            <p>Quite fond of puzzles and can say that problem solving is a passion of mine. I have a strong eye for details and design and am always keen on learning new things. Here you will find a selection of my latest works and collaborations, ask for freelance work, or just send me an invitation to grab a coffee together, virtually or not.</p>
            <p><a href="https://drive.google.com/file/d/1iLV0r6rV-920GaBvW1_uqBjyG9OPVBmp/view?usp=sharing" target="_blank" rel="noopener noreferrer" className="text-term-accent hover:underline hover:underline-offset-4"><HyperText as={"span"} animateOnHover={true} className="lowercase">DOWNLOAD MY RESUME</HyperText></a><svg className="text-term-accent inline ml-1" data-testid="geist-icon" height="16" strokeLinejoin="round" viewBox="0 0 16 16" width="16"><path d="M11.5 9.75V11.25C11.5 11.3881 11.3881 11.5 11.25 11.5H4.75C4.61193 11.5 4.5 11.3881 4.5 11.25L4.5 4.75C4.5 4.61193 4.61193 4.5 4.75 4.5H6.25H7V3H6.25H4.75C3.7835 3 3 3.7835 3 4.75V11.25C3 12.2165 3.7835 13 4.75 13H11.25C12.2165 13 13 12.2165 13 11.25V9.75V9H11.5V9.75ZM8.5 3H9.25H12.2495C12.6637 3 12.9995 3.33579 12.9995 3.75V6.75V7.5H11.4995V6.75V5.56066L8.53033 8.52978L8 9.06011L6.93934 7.99945L7.46967 7.46912L10.4388 4.5H9.25H8.5V3Z" fill="currentColor"></path></svg></p>
            <br/>
          </div>
        )
        break

      case "contact":
          response = (
            <div>
              <p>Have a project in mind? if you want to chat about a project, contact me on :</p>
              <table>
                <tbody>
                  <tr>
                    <td><HyperText as={"span"} className="text-green-500" animateOnHover={false}>Whatsapp</HyperText></td>
                    <td><a href="https://wa.me/6282245057092" target="_blank" rel="noopener noreferrer">+6282245057092</a></td>
                  </tr>
                  <tr>
                    <td><HyperText as={"span"} className="text-red-500" animateOnHover={false}>Email</HyperText></td>
                    <td><a href="mailto:lundyscript@gmail.com" target="_blank" rel="noopener noreferrer">lundyscript@gmail.com.</a></td>
                  </tr>
                  <tr>
                    <td><HyperText as={"span"} className="text-gray-400" animateOnHover={false}>Github</HyperText></td>
                    <td><a href="https://github.com/lundyscript" target="_blank" rel="noopener noreferrer">@lundyscript</a></td>
                  </tr>
                  <tr>
                    <td><HyperText as={"span"} className="text-blue-500" animateOnHover={false}>X&nbsp;&nbsp;&nbsp;&nbsp;</HyperText></td>
                    <td><a href="https://x.com/lundyscript" target="_blank" rel="noopener noreferrer">@lundyscript</a></td>
                  </tr>
                  <tr>
                    <td><HyperText as={"span"} className="text-purple-300" animateOnHover={false}>Instagram&nbsp;&nbsp;&nbsp;&nbsp;</HyperText></td>
                    <td><a href="https://instagram.com/lundy.al" target="_blank" rel="noopener noreferrer">@lundy.al</a></td>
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
                Digital Talent Scholarship | Data Analytics
                <dl>Microsoft Indonesia dan Kementerian Komunikasi dan Informatika Republik Indonesia | 2019</dl>
                <br />
              </li>
              <li>
                Sertifikasi Kompetensi Bidang Informatika | Junior Programmer
                <dl>Lembaga Sertifikasi Profesi Teknologi Informasi dan Telekomunikasi Indonesia | 2017 - 2018</dl>
                <br />
              </li>
              <li>
                Sarjana Ilmu Komputer | Teknik Informatika
                <dl>Universitas Muhammadiyah Jember | 2012 - 2017</dl>
              </li>
            </ul>
            <br />
            <span className="text-term-accent"><HyperText as={"span"} animateOnHover={false}>WORK</HyperText></span> :<br />
            <ul>
              <li>
                Pengelola Pangkalan Data Pendidikan Tinggi (PDDikti)
                <dl>Universitas Muhammadiyah Jember | 2020 - Now</dl>
                <br />
              </li>
              <li>
                Remote Software Developer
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
              <p className="text-term-error">Error loading performance data.</p>
              {wakaTimeData?.error && (
                <p className="text-term-error">
                  WakaTime: {String(wakaTimeData.error)}
                  {wakaTimeData.details ? ` (${JSON.stringify(wakaTimeData.details)})` : ""}
                </p>
              )}
              {monkeyTypeData?.error && (
                <p className="text-term-error">Monkeytype: {String(monkeyTypeData.error)}</p>
              )}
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
                    <a href="https://monkeytype.com/" target="_blank" className="underline italic hover:text-term-accent">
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
                <td colSpan={2} className="text-term-error">
                  Monkeytype data unavailable.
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
              <>perfor
                <tr>
                  <td colSpan={2}>
                    The total time i spent on coding activity session time with{" "}
                    <a href="https://wakatime.com/" target="_blank" className="underline italic hover:text-term-accent">
                      wakatime<span className="text-md">»</span>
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
                <td colSpan={2} className="text-term-error">
                  WakaTime data unavailable
                  {wakaTimeData?.error ? `: ${String(wakaTimeData.error)}` : "."}
                  {wakaTimeData?.details ? ` (${JSON.stringify(wakaTimeData.details)})` : ""}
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
                <a href="https://camilan.vercel.app/" target="_blank" rel="noopener noreferrer" className="text-term-accent"><HyperText as={"span"} animateOnHover={false}>CAMILAN v1.40</HyperText><span className="text-term-muted"> | </span><span className="text-term-muted hover:text-term-accent hover:underline hover:underline-offset-4">camilan.vercel.app<svg className="inline ml-1" data-testid="geist-icon" height="16" strokeLinejoin="round" viewBox="0 0 16 16" width="16"><path d="M11.5 9.75V11.25C11.5 11.3881 11.3881 11.5 11.25 11.5H4.75C4.61193 11.5 4.5 11.3881 4.5 11.25L4.5 4.75C4.5 4.61193 4.61193 4.5 4.75 4.5H6.25H7V3H6.25H4.75C3.7835 3 3 3.7835 3 4.75V11.25C3 12.2165 3.7835 13 4.75 13H11.25C12.2165 13 13 12.2165 13 11.25V9.75V9H11.5V9.75ZM8.5 3H9.25H12.2495C12.6637 3 12.9995 3.33579 12.9995 3.75V6.75V7.5H11.4995V6.75V5.56066L8.53033 8.52978L8 9.06011L6.93934 7.99945L7.46967 7.46912L10.4388 4.5H9.25H8.5V3Z" fill="currentColor"></path></svg></span></a>
                <p>Aplikasi kasir (POS) mobile-first untuk jualan camilan made-to-order.</p>
                <dl>2026 | Build with NextJS, TypeScript, TailwindCSS, shadcn/ui, Supabase, and Zustand</dl>
                <br />
              </li>
              <li>
                <a href="https://www.langitbirubanyuwangi.com/" target="_blank" rel="noopener noreferrer" className="text-term-accent"><HyperText as={"span"} animateOnHover={false}>Langit Biru Banyuwangi v1.0</HyperText><span className="text-term-muted"> | </span><span className="text-term-muted hover:text-term-accent hover:underline hover:underline-offset-4">langitbirubanyuwangi.com<svg className="inline ml-1" data-testid="geist-icon" height="16" strokeLinejoin="round" viewBox="0 0 16 16" width="16"><path d="M11.5 9.75V11.25C11.5 11.3881 11.3881 11.5 11.25 11.5H4.75C4.61193 11.5 4.5 11.3881 4.5 11.25L4.5 4.75C4.5 4.61193 4.61193 4.5 4.75 4.5H6.25H7V3H6.25H4.75C3.7835 3 3 3.7835 3 4.75V11.25C3 12.2165 3.7835 13 4.75 13H11.25C12.2165 13 13 12.2165 13 11.25V9.75V9H11.5V9.75ZM8.5 3H9.25H12.2495C12.6637 3 12.9995 3.33579 12.9995 3.75V6.75V7.5H11.4995V6.75V5.56066L8.53033 8.52978L8 9.06011L6.93934 7.99945L7.46967 7.46912L10.4388 4.5H9.25H8.5V3Z" fill="currentColor"></path></svg></span></a>
                <p>Content Management System (CMS) Platform Travel Agent</p>
                <dl>2026 | Build with NextJSand, TailwindCSS and PostgreSQL</dl>
                <br />
              </li>
              <li>
                <a href="https://github.com/lundyscript/lundyscript.git" target="_blank" rel="noopener noreferrer" className="text-term-accent"><HyperText as={"span"} animateOnHover={false}>LUNDYSCRIPT v4.0</HyperText><span className="text-term-muted"> | </span><span className="text-term-muted hover:text-term-accent hover:underline hover:underline-offset-4">lundyscript.site<svg className="inline ml-1" data-testid="geist-icon" height="16" strokeLinejoin="round" viewBox="0 0 16 16" width="16"><path d="M11.5 9.75V11.25C11.5 11.3881 11.3881 11.5 11.25 11.5H4.75C4.61193 11.5 4.5 11.3881 4.5 11.25L4.5 4.75C4.5 4.61193 4.61193 4.5 4.75 4.5H6.25H7V3H6.25H4.75C3.7835 3 3 3.7835 3 4.75V11.25C3 12.2165 3.7835 13 4.75 13H11.25C12.2165 13 13 12.2165 13 11.25V9.75V9H11.5V9.75ZM8.5 3H9.25H12.2495C12.6637 3 12.9995 3.33579 12.9995 3.75V6.75V7.5H11.4995V6.75V5.56066L8.53033 8.52978L8 9.06011L6.93934 7.99945L7.46967 7.46912L10.4388 4.5H9.25H8.5V3Z" fill="currentColor"></path></svg></span></a>
                <p>My personal portfolio.</p>
                <dl>2025 | Build with NextJS and TailwindCSS</dl>
                <br />
              </li>
              <li>
                <a href="https://simrpl.unmuhjember.ac.id/" target="_blank" rel="noopener noreferrer" className="text-term-accent"><HyperText as={"span"} animateOnHover={false}>SIMRPL v2.0</HyperText><span className="text-term-muted"> | </span><span className="text-term-muted hover:text-term-accent hover:underline hover:underline-offset-4">simrpl.unmuhjember.ac.id<svg className="inline ml-1" data-testid="geist-icon" height="16" strokeLinejoin="round" viewBox="0 0 16 16" width="16"><path d="M11.5 9.75V11.25C11.5 11.3881 11.3881 11.5 11.25 11.5H4.75C4.61193 11.5 4.5 11.3881 4.5 11.25L4.5 4.75C4.5 4.61193 4.61193 4.5 4.75 4.5H6.25H7V3H6.25H4.75C3.7835 3 3 3.7835 3 4.75V11.25C3 12.2165 3.7835 13 4.75 13H11.25C12.2165 13 13 12.2165 13 11.25V9.75V9H11.5V9.75ZM8.5 3H9.25H12.2495C12.6637 3 12.9995 3.33579 12.9995 3.75V6.75V7.5H11.4995V6.75V5.56066L8.53033 8.52978L8 9.06011L6.93934 7.99945L7.46967 7.46912L10.4388 4.5H9.25H8.5V3Z" fill="currentColor"></path></svg></span></a>
                <p>Sistem Informasi Manajemen Rekognisi Pembelajaran Lampau Universitas Muhammadiyah Jember</p>
                <dl>2024 | Build with Laravel, TailwindCSS, and MySQL</dl>
                <br />
              </li>
              <li>
                <a href="https://www.sdhamkajember.sch.id/" target="_blank" rel="noopener noreferrer" className="text-term-accent"><HyperText as={"span"} animateOnHover={false}>SDHAMKA v1.0</HyperText><span className="text-term-muted"> | </span><span className="text-term-muted hover:text-term-accent hover:underline hover:underline-offset-4">sdhamkajember.sch.id<svg className="inline ml-1" data-testid="geist-icon" height="16" strokeLinejoin="round" viewBox="0 0 16 16" width="16"><path d="M11.5 9.75V11.25C11.5 11.3881 11.3881 11.5 11.25 11.5H4.75C4.61193 11.5 4.5 11.3881 4.5 11.25L4.5 4.75C4.5 4.61193 4.61193 4.5 4.75 4.5H6.25H7V3H6.25H4.75C3.7835 3 3 3.7835 3 4.75V11.25C3 12.2165 3.7835 13 4.75 13H11.25C12.2165 13 13 12.2165 13 11.25V9.75V9H11.5V9.75ZM8.5 3H9.25H12.2495C12.6637 3 12.9995 3.33579 12.9995 3.75V6.75V7.5H11.4995V6.75V5.56066L8.53033 8.52978L8 9.06011L6.93934 7.99945L7.46967 7.46912L10.4388 4.5H9.25H8.5V3Z" fill="currentColor"></path></svg></span></a>
                <p>Landing Page, Ensiklopedia dan PPBD Online SD Muhammadiyah Kaliwates Jember</p>
                <dl>2024 | Build with NextJS, TailwindCSS, shadcn/ui and PostgreSQL</dl>
                <br />
              </li>
              <li>
                <a href="https://moyamu-v2.vercel.app/" target="_blank" rel="noopener noreferrer" className="text-term-accent"><HyperText as={"span"} animateOnHover={false}>MOYAMU v2.0</HyperText><span className="text-term-muted"> | </span><span className="text-term-muted hover:text-term-accent hover:underline hover:underline-offset-4">moyamu-v2.vercel.app<svg className="inline ml-1" data-testid="geist-icon" height="16" strokeLinejoin="round" viewBox="0 0 16 16" width="16"><path d="M11.5 9.75V11.25C11.5 11.3881 11.3881 11.5 11.25 11.5H4.75C4.61193 11.5 4.5 11.3881 4.5 11.25L4.5 4.75C4.5 4.61193 4.61193 4.5 4.75 4.5H6.25H7V3H6.25H4.75C3.7835 3 3 3.7835 3 4.75V11.25C3 12.2165 3.7835 13 4.75 13H11.25C12.2165 13 13 12.2165 13 11.25V9.75V9H11.5V9.75ZM8.5 3H9.25H12.2495C12.6637 3 12.9995 3.33579 12.9995 3.75V6.75V7.5H11.4995V6.75V5.56066L8.53033 8.52978L8 9.06011L6.93934 7.99945L7.46967 7.46912L10.4388 4.5H9.25H8.5V3Z" fill="currentColor"></path></svg></span></a>
                <p>Aplikasi Point of Sales Moyamu Jember</p>
                <dl>2024 | Build with NextJS, TailwindCSS, shadcn/ui and PostgreSQL</dl>
                <br />
              </li>
              <li>
                <a href="https://sahabatmbk.com/" target="_blank" rel="noopener noreferrer" className="text-term-accent"><HyperText as={"span"} animateOnHover={false}>SAHABATAMK v2.0</HyperText><span className="text-term-muted"> | </span><span className="text-term-muted hover:text-term-accent hover:underline hover:underline-offset-4">sahabatmbk.com<svg className="inline ml-1" data-testid="geist-icon" height="16" strokeLinejoin="round" viewBox="0 0 16 16" width="16"><path d="M11.5 9.75V11.25C11.5 11.3881 11.3881 11.5 11.25 11.5H4.75C4.61193 11.5 4.5 11.3881 4.5 11.25L4.5 4.75C4.5 4.61193 4.61193 4.5 4.75 4.5H6.25H7V3H6.25H4.75C3.7835 3 3 3.7835 3 4.75V11.25C3 12.2165 3.7835 13 4.75 13H11.25C12.2165 13 13 12.2165 13 11.25V9.75V9H11.5V9.75ZM8.5 3H9.25H12.2495C12.6637 3 12.9995 3.33579 12.9995 3.75V6.75V7.5H11.4995V6.75V5.56066L8.53033 8.52978L8 9.06011L6.93934 7.99945L7.46967 7.46912L10.4388 4.5H9.25H8.5V3Z" fill="currentColor"></path></svg></span></a>
                <p>Media belajar untuk Mahasiswa Berkebutuhan Khusus (MBK).</p>
                <dl>2023 | Build with CodeIgniter and MySQL</dl>
                <br />
              </li>
              <li>
                <a href="https://syaharrasa.com/" target="_blank" rel="noopener noreferrer" className="text-term-accent"><HyperText as={"span"} animateOnHover={false}>SYAHARRASA v1.0</HyperText><span className="text-term-muted"> | </span><span className="text-term-muted hover:text-term-accent hover:underline hover:underline-offset-4">syaharrasa.com<svg className="inline ml-1" data-testid="geist-icon" height="16" strokeLinejoin="round" viewBox="0 0 16 16" width="16"><path d="M11.5 9.75V11.25C11.5 11.3881 11.3881 11.5 11.25 11.5H4.75C4.61193 11.5 4.5 11.3881 4.5 11.25L4.5 4.75C4.5 4.61193 4.61193 4.5 4.75 4.5H6.25H7V3H6.25H4.75C3.7835 3 3 3.7835 3 4.75V11.25C3 12.2165 3.7835 13 4.75 13H11.25C12.2165 13 13 12.2165 13 11.25V9.75V9H11.5V9.75ZM8.5 3H9.25H12.2495C12.6637 3 12.9995 3.33579 12.9995 3.75V6.75V7.5H11.4995V6.75V5.56066L8.53033 8.52978L8 9.06011L6.93934 7.99945L7.46967 7.46912L10.4388 4.5H9.25H8.5V3Z" fill="currentColor"></path></svg></span></a>
                <p>Homemade Cookies Landing Page and Admin Dashboard</p>
                <dl>2023 | Build with Laravel, TailwindCSS, daisyUI and MySQL</dl>
                <br />
              </li>
              <li>
                <a href="https://kbtkmambaululum.sch.id/" target="_blank" rel="noopener noreferrer" className="text-term-accent"><HyperText as={"span"} animateOnHover={false}>SIMU v1.0</HyperText><span className="text-term-muted"> | </span><span className="text-term-muted hover:text-term-accent hover:underline hover:underline-offset-4">kbtkmambaululum.sch.id<svg className="inline ml-1" data-testid="geist-icon" height="16" strokeLinejoin="round" viewBox="0 0 16 16" width="16"><path d="M11.5 9.75V11.25C11.5 11.3881 11.3881 11.5 11.25 11.5H4.75C4.61193 11.5 4.5 11.3881 4.5 11.25L4.5 4.75C4.5 4.61193 4.61193 4.5 4.75 4.5H6.25H7V3H6.25H4.75C3.7835 3 3 3.7835 3 4.75V11.25C3 12.2165 3.7835 13 4.75 13H11.25C12.2165 13 13 12.2165 13 11.25V9.75V9H11.5V9.75ZM8.5 3H9.25H12.2495C12.6637 3 12.9995 3.33579 12.9995 3.75V6.75V7.5H11.4995V6.75V5.56066L8.53033 8.52978L8 9.06011L6.93934 7.99945L7.46967 7.46912L10.4388 4.5H9.25H8.5V3Z" fill="currentColor"></path></svg></span></a>
                <p>Sistem Informasi dan Website Sekolah TK Mambaul Ulum Jember</p>
                <dl>2023 | Build with Laravel, TailwindCSS and MySQL</dl>
                <br />
              </li>
              <li>
                <a href="http://repository.unmuhjember.ac.id/517/1/ARTIKEL.pdf" target="_blank" rel="noopener noreferrer" className="text-term-accent"><HyperText as={"span"} animateOnHover={false}>JSTLVQ v1.0</HyperText><span className="text-term-muted"> | </span><span className="text-term-muted hover:text-term-accent hover:underline hover:underline-offset-4">repository<svg className="inline ml-1" data-testid="geist-icon" height="16" strokeLinejoin="round" viewBox="0 0 16 16" width="16"><path d="M11.5 9.75V11.25C11.5 11.3881 11.3881 11.5 11.25 11.5H4.75C4.61193 11.5 4.5 11.3881 4.5 11.25L4.5 4.75C4.5 4.61193 4.61193 4.5 4.75 4.5H6.25H7V3H6.25H4.75C3.7835 3 3 3.7835 3 4.75V11.25C3 12.2165 3.7835 13 4.75 13H11.25C12.2165 13 13 12.2165 13 11.25V9.75V9H11.5V9.75ZM8.5 3H9.25H12.2495C12.6637 3 12.9995 3.33579 12.9995 3.75V6.75V7.5H11.4995V6.75V5.56066L8.53033 8.52978L8 9.06011L6.93934 7.99945L7.46967 7.46912L10.4388 4.5H9.25H8.5V3Z" fill="currentColor"></path></svg></span></a>
                <p>Aplikasi Identifikasi Nomor Polisi Kendaraan Roda Dua Menggunakan Jaringan Syaraf Tiruan Learning Vector Quantization</p>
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
                {THEME_NAMES.map((name) => {
                  const t = THEMES[name]
                  return (
                    <tr key={name}>
                      <td>
                        <span style={{ color: t.colors.accent }}>{t.name}</span>
                        {name === current.name ? " (current)" : ""}
                      </td>
                      <td>{t.description}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
            <p className="mt-2 text-term-muted">
              Usage: theme &lt;name&gt; | theme set &lt;name&gt; | theme list | theme reset
            </p>
            <br />
          </div>
        )

        if (!sub) {
          response = themeTable(`Current theme: ${current.name} (${current.label}). Available themes:`)
        } else if (sub === "list") {
          response = themeTable("Available themes:")
        } else if (sub === "reset") {
          setThemeName(DEFAULT_THEME)
          response = (
            <div>
              <p>
                Theme reset to <span className="text-term-accent">{DEFAULT_THEME}</span>.
              </p>
              <br />
            </div>
          )
        } else {
          const rawTarget = sub === "set" ? args[1] : sub
          const target = rawTarget === "default" ? DEFAULT_THEME : rawTarget
          if (sub === "set" && !target) {
            isError = true
            response = (
              <div>
                <p className="text-term-error">Usage: theme set &lt;name&gt;</p>
                <p className="text-term-muted">Available themes: {THEME_NAMES.join(", ")}</p>
                <br />
              </div>
            )
          } else if (target && isThemeName(target)) {
            setThemeName(target)
            const t = THEMES[target]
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
                <p className="text-term-error">Unknown theme &quot;{target ?? sub}&quot;.</p>
                <p className="text-term-muted">Available themes: {THEME_NAMES.join(", ")}</p>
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

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      if (input.trim()) {
        handleCommand(input)
        setInput("")
      }
    } else if (e.key === "ArrowUp") {
      e.preventDefault()
      if (commandHistory.length > 0) {
        const newIndex = historyIndex < commandHistory.length - 1 ? historyIndex + 1 : historyIndex
        setHistoryIndex(newIndex)
        setInput(commandHistory[commandHistory.length - 1 - newIndex])
      }
    } else if (e.key === "ArrowDown") {
      e.preventDefault()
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

  return (
    <div
      className="relative bg-term-bg text-term-fg font-mono p-4 min-h-screen flex flex-col text-[10pt] tracking-tighter"
      ref={terminalRef}
      onPointerDown={handleTerminalPointer}
      onClick={handleTerminalPointer}
    >
      <div className="flex-1 overflow-auto whitespace-pre-wrap w-full sm:max-w-2xl md:max-w-2xl lg:max-w-2xl xl: max-w-2xl">
        {output.map((line, i) => (
          <div key={i} className={line.isCommand ? "text-term-fg" : "text-term-muted"}>
            {line.isCommand ? (
              <Prompt
                timestamp={line.timestamp}
                isError={line.isError}
                durationMs={line.durationMs}
              >
                <span>{line.text}</span>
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
            <div className="flex items-center">
              <span>{input}</span>
              <span ref={cursorRef} className="h-4 w-2 bg-term-fg animate-blink"></span>
            </div>
          </Prompt>
        )}
      </div>
      <input
        ref={inputRef}
        type="text"
        value={input}
        onChange={(e) => setInput(e.target.value)}
        onKeyDown={handleKeyDown}
        className="absolute bottom-4 left-4 h-px w-px opacity-0 text-base"
        aria-label="Terminal input"
        autoFocus
        autoCapitalize="none"
        autoCorrect="off"
        autoComplete="off"
        spellCheck={false}
      />
      <div ref={outputEndRef} />
      <div className="flex justify-end mt-2 text-xs text-term-muted/70">
        <div className="flex items-center mr-4">
          <ArrowUp className="w-3 h-3 mr-1" /> Previous command
        </div>
        <div className="flex items-center">
          <ArrowDown className="w-3 h-3 mr-1" /> Next command
        </div>
      </div>

    </div>
  )
}
