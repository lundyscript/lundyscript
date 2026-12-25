export type ThemeName = "dark" | "light"
export type ThemePreference = ThemeName | "system"

export type Theme = {
  name: ThemeName
  label: string
  description: string
  isDark: boolean
  colors: {
    bg: string
    fg: string
    muted: string
    accent: string
    error: string
    success: string
  }
}

export const THEME_STORAGE_KEY = "lundyscript-theme"
export const DEFAULT_THEME: ThemeName = "dark"

export const THEMES: Record<ThemeName, Theme> = {
  dark: {
    name: "dark",
    label: "Dark",
    description: "Minimal monochrome dark palette.",
    isDark: true,
    colors: {
      bg: "#111111",
      fg: "#E5E5E5",
      muted: "#A3A3A3",
      accent: "#D4D4D4",
      error: "#E5484D",
      success: "#3DD68C",
    },
  },
  light: {
    name: "light",
    label: "Light",
    description: "Minimal monochrome light palette.",
    isDark: false,
    colors: {
      bg: "#FAFAFA",
      fg: "#171717",
      muted: "#737373",
      accent: "#404040",
      error: "#C62828",
      success: "#2E9A5A",
    },
  },
}

export const THEME_NAMES = Object.keys(THEMES) as ThemeName[]
export const THEME_PREFERENCES: ThemePreference[] = [...THEME_NAMES, "system"]

export function isThemeName(name: string): name is ThemeName {
  return Object.prototype.hasOwnProperty.call(THEMES, name)
}

export function getTheme(name: string): Theme {
  return isThemeName(name) ? THEMES[name] : THEMES[DEFAULT_THEME]
}

export function getSystemTheme(): ThemeName {
  if (typeof window === "undefined" || !window.matchMedia) return DEFAULT_THEME
  return window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark"
}

export function getStoredTheme(): ThemeName | null {
  if (typeof window === "undefined") return null
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY)
    return saved && isThemeName(saved) ? saved : null
  } catch {
    return null
  }
}

export function getInitialTheme(): ThemeName {
  return getStoredTheme() ?? getSystemTheme()
}

const LEGACY_INLINE_VARS = [
  "--term-bg",
  "--term-fg",
  "--term-muted",
  "--term-accent",
  "--term-error",
  "--term-logo",
]

export function applyTheme(name: string) {
  if (typeof document === "undefined") return
  const theme = getTheme(name)
  const root = document.documentElement
  root.dataset.theme = theme.name
  root.style.colorScheme = theme.isDark ? "dark" : "light"
  for (const key of LEGACY_INLINE_VARS) {
    root.style.removeProperty(key)
  }
}
