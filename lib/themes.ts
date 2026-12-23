export type SegmentKey = "os" | "user" | "dir" | "git" | "time"

export type SegmentColors = {
  bg: string
  fg: string
}

export type Theme = {
  name: string
  label: string
  description: string
  isDark: boolean
  colors: {
    bg: string
    fg: string
    muted: string
    accent: string
    error: string
  }
  prompt: {
    segments: Record<SegmentKey, SegmentColors>
    promptChar: {
      fg: string
      errorFg: string
    }
    status: {
      success: { bg: string; fg: string }
      error: { bg: string; fg: string }
    }
  }
}

export const THEME_STORAGE_KEY = "lundyscript-theme"
export const DEFAULT_THEME = "gray"

export const THEMES: Record<string, Theme> = {
  lundyscript: {
    name: "lundyscript",
    label: "Lundyscript",
    description: "Classic lundyscript lime, blue and green.",
    isDark: true,
    colors: {
      bg: "#0C0D11",
      fg: "#FFFFFF",
      muted: "#D1D5DB",
      accent: "#B3FC03",
      error: "#ff3c41",
    },
    prompt: {
      segments: {
        os: { bg: "#FFFFFF", fg: "#1A1A1A" },
        user: { bg: "#92dfa5", fg: "#0C0D11" },
        dir: { bg: "#00BFFF", fg: "#0C0D11" },
        git: { bg: "#B3FC03", fg: "#0C0D11" },
        time: { bg: "#2A2F3A", fg: "#B3FC03" },
      },
      promptChar: { fg: "#B3FC03", errorFg: "#ff3c41" },
      status: {
        success: { bg: "#92dfa5", fg: "#0C0D11" },
        error: { bg: "#ff3c41", fg: "#0C0D11" },
      },
    },
  },
  dracula: {
    name: "dracula",
    label: "Dracula",
    description: "Dark purple theme with vivid pastel accents.",
    isDark: true,
    colors: {
      bg: "#282A36",
      fg: "#F8F8F2",
      muted: "#6272A4",
      accent: "#BD93F9",
      error: "#FF5555",
    },
    prompt: {
      segments: {
        os: { bg: "#FF79C6", fg: "#282A36" },
        user: { bg: "#BD93F9", fg: "#282A36" },
        dir: { bg: "#8BE9FD", fg: "#282A36" },
        git: { bg: "#50FA7B", fg: "#282A36" },
        time: { bg: "#44475A", fg: "#F8F8F2" },
      },
      promptChar: { fg: "#50FA7B", errorFg: "#FF5555" },
      status: {
        success: { bg: "#50FA7B", fg: "#282A36" },
        error: { bg: "#FF5555", fg: "#282A36" },
      },
    },
  },
  "tokyo-night": {
    name: "tokyo-night",
    label: "Tokyo Night",
    description: "Deep blue night palette with neon highlights.",
    isDark: true,
    colors: {
      bg: "#1A1B26",
      fg: "#C0CAF5",
      muted: "#565F89",
      accent: "#7AA2F7",
      error: "#F7768E",
    },
    prompt: {
      segments: {
        os: { bg: "#BB9AF7", fg: "#1A1B26" },
        user: { bg: "#7AA2F7", fg: "#1A1B26" },
        dir: { bg: "#7DCFFF", fg: "#1A1B26" },
        git: { bg: "#9ECE6A", fg: "#1A1B26" },
        time: { bg: "#414868", fg: "#C0CAF5" },
      },
      promptChar: { fg: "#9ECE6A", errorFg: "#F7768E" },
      status: {
        success: { bg: "#9ECE6A", fg: "#1A1B26" },
        error: { bg: "#F7768E", fg: "#1A1B26" },
      },
    },
  },
  gruvbox: {
    name: "gruvbox",
    label: "Gruvbox",
    description: "Warm retro groove with earthy tones.",
    isDark: true,
    colors: {
      bg: "#282828",
      fg: "#EBDBB2",
      muted: "#928374",
      accent: "#FABD2F",
      error: "#FB4934",
    },
    prompt: {
      segments: {
        os: { bg: "#FB4934", fg: "#282828" },
        user: { bg: "#FE8019", fg: "#282828" },
        dir: { bg: "#FABD2F", fg: "#282828" },
        git: { bg: "#B8BB26", fg: "#282828" },
        time: { bg: "#504945", fg: "#EBDBB2" },
      },
      promptChar: { fg: "#B8BB26", errorFg: "#FB4934" },
      status: {
        success: { bg: "#B8BB26", fg: "#282828" },
        error: { bg: "#FB4934", fg: "#282828" },
      },
    },
  },
  nord: {
    name: "nord",
    label: "Nord",
    description: "Cool arctic blues and muted tones.",
    isDark: true,
    colors: {
      bg: "#2E3440",
      fg: "#ECEFF4",
      muted: "#4C566A",
      accent: "#88C0D0",
      error: "#BF616A",
    },
    prompt: {
      segments: {
        os: { bg: "#BF616A", fg: "#2E3440" },
        user: { bg: "#81A1C1", fg: "#2E3440" },
        dir: { bg: "#88C0D0", fg: "#2E3440" },
        git: { bg: "#A3BE8C", fg: "#2E3440" },
        time: { bg: "#434C5E", fg: "#ECEFF4" },
      },
      promptChar: { fg: "#A3BE8C", errorFg: "#BF616A" },
      status: {
        success: { bg: "#A3BE8C", fg: "#2E3440" },
        error: { bg: "#BF616A", fg: "#2E3440" },
      },
    },
  },
  matrix: {
    name: "matrix",
    label: "Matrix",
    description: "Green-on-black hacker terminal.",
    isDark: true,
    colors: {
      bg: "#000000",
      fg: "#00FF41",
      muted: "#1E8E3E",
      accent: "#00FF41",
      error: "#FF3C41",
    },
    prompt: {
      segments: {
        os: { bg: "#003B00", fg: "#00FF41" },
        user: { bg: "#008F11", fg: "#000000" },
        dir: { bg: "#00FF41", fg: "#000000" },
        git: { bg: "#00C853", fg: "#000000" },
        time: { bg: "#003B00", fg: "#00FF41" },
      },
      promptChar: { fg: "#00FF41", errorFg: "#FF3C41" },
      status: {
        success: { bg: "#00FF41", fg: "#000000" },
        error: { bg: "#FF3C41", fg: "#000000" },
      },
    },
  },
  vercel: {
    name: "vercel",
    label: "Vercel",
    description: "Near-black minimal palette with Vercel blue and pink.",
    isDark: true,
    colors: {
      bg: "#101010",
      fg: "#FAFAFA",
      muted: "#A8A8A8",
      accent: "#006AFF",
      error: "#FC0036",
    },
    prompt: {
      segments: {
        os: { bg: "#006AFF", fg: "#FFFFFF" },
        user: { bg: "#F32882", fg: "#101010" },
        dir: { bg: "#00AC96", fg: "#101010" },
        git: { bg: "#29A948", fg: "#101010" },
        time: { bg: "#2A2A2A", fg: "#FAFAFA" },
      },
      promptChar: { fg: "#FAFAFA", errorFg: "#FC0036" },
      status: {
        success: { bg: "#29A948", fg: "#101010" },
        error: { bg: "#FC0036", fg: "#101010" },
      },
    },
  },
  cursor: {
    name: "cursor",
    label: "Cursor",
    description: "Cursor editor dark palette with blue accents.",
    isDark: true,
    colors: {
      bg: "#141414",
      fg: "#D4D4D4",
      muted: "#6E7681",
      accent: "#3971ED",
      error: "#E06C75",
    },
    prompt: {
      segments: {
        os: { bg: "#3971ED", fg: "#FFFFFF" },
        user: { bg: "#C678DD", fg: "#141414" },
        dir: { bg: "#56B6C2", fg: "#141414" },
        git: { bg: "#98C379", fg: "#141414" },
        time: { bg: "#2A2D2E", fg: "#D4D4D4" },
      },
      promptChar: { fg: "#98C379", errorFg: "#E06C75" },
      status: {
        success: { bg: "#98C379", fg: "#141414" },
        error: { bg: "#E06C75", fg: "#141414" },
      },
    },
  },
  lovelace: {
    name: "lovelace",
    label: "Lovelace",
    description: "Indigo night palette with pastel neon accents.",
    isDark: true,
    colors: {
      bg: "#1D1F28",
      fg: "#FDFDFD",
      muted: "#4E5165",
      accent: "#8897F4",
      error: "#F37F97",
    },
    prompt: {
      segments: {
        os: { bg: "#8897F4", fg: "#1D1F28" },
        user: { bg: "#C574DD", fg: "#1D1F28" },
        dir: { bg: "#79E6F3", fg: "#1D1F28" },
        git: { bg: "#5ADECD", fg: "#1D1F28" },
        time: { bg: "#282A36", fg: "#FDFDFD" },
      },
      promptChar: { fg: "#5ADECD", errorFg: "#F37F97" },
      status: {
        success: { bg: "#5ADECD", fg: "#1D1F28" },
        error: { bg: "#F37F97", fg: "#1D1F28" },
      },
    },
  },
  gray: {
    name: "gray",
    label: "Gray",
    description: "Minimal monochrome grayscale palette.",
    isDark: true,
    colors: {
      bg: "#111111",
      fg: "#E5E5E5",
      muted: "#D4D4D4",
      accent: "#D4D4D4",
      error: "#E5484D",
    },
    prompt: {
      segments: {
        os: { bg: "#F5F5F5", fg: "#111111" },
        user: { bg: "#D4D4D4", fg: "#111111" },
        dir: { bg: "#A3A3A3", fg: "#111111" },
        git: { bg: "#737373", fg: "#FAFAFA" },
        time: { bg: "#4A4A4A", fg: "#E5E5E5" },
      },
      promptChar: { fg: "#FAFAFA", errorFg: "#E5484D" },
      status: {
        success: { bg: "#737373", fg: "#FAFAFA" },
        error: { bg: "#737373", fg: "#FAFAFA" },
      },
    },
  },
  "solarized-light": {
    name: "solarized-light",
    label: "Solarized Light",
    description: "Bright, low-contrast light theme.",
    isDark: false,
    colors: {
      bg: "#FDF6E3",
      fg: "#586E75",
      muted: "#93A1A1",
      accent: "#268BD2",
      error: "#DC322F",
    },
    prompt: {
      segments: {
        os: { bg: "#859900", fg: "#002B36" },
        user: { bg: "#268BD2", fg: "#FDF6E3" },
        dir: { bg: "#2AA198", fg: "#FDF6E3" },
        git: { bg: "#B58900", fg: "#002B36" },
        time: { bg: "#EEE8D5", fg: "#586E75" },
      },
      promptChar: { fg: "#268BD2", errorFg: "#DC322F" },
      status: {
        success: { bg: "#859900", fg: "#FDF6E3" },
        error: { bg: "#DC322F", fg: "#FDF6E3" },
      },
    },
  },
}

export const THEME_NAMES = Object.keys(THEMES)

export function isThemeName(name: string): name is keyof typeof THEMES {
  return Object.prototype.hasOwnProperty.call(THEMES, name)
}

export function getTheme(name: string): Theme {
  return isThemeName(name) ? THEMES[name] : THEMES[DEFAULT_THEME]
}

export function themeToCssVars(theme: Theme): Record<string, string> {
  const { colors, prompt } = theme
  return {
    "--term-bg": colors.bg,
    "--term-fg": colors.fg,
    "--term-muted": colors.muted,
    "--term-accent": colors.accent,
    "--term-error": colors.error,
    "--term-logo": theme.name === "lundyscript" ? "#FFFFFF" : colors.accent,
    "--term-prompt-fg": prompt.promptChar.fg,
    "--term-prompt-error": prompt.promptChar.errorFg,
    "--term-status-success-bg": prompt.status.success.bg,
    "--term-status-success-fg": prompt.status.success.fg,
    "--term-status-error-bg": prompt.status.error.bg,
    "--term-status-error-fg": prompt.status.error.fg,
    "--term-seg-os-bg": prompt.segments.os.bg,
    "--term-seg-os-fg": prompt.segments.os.fg,
    "--term-seg-user-bg": prompt.segments.user.bg,
    "--term-seg-user-fg": prompt.segments.user.fg,
    "--term-seg-dir-bg": prompt.segments.dir.bg,
    "--term-seg-dir-fg": prompt.segments.dir.fg,
    "--term-seg-git-bg": prompt.segments.git.bg,
    "--term-seg-git-fg": prompt.segments.git.fg,
    "--term-seg-time-bg": prompt.segments.time.bg,
    "--term-seg-time-fg": prompt.segments.time.fg,
  }
}

export const THEME_VARS: Record<string, Record<string, string>> = Object.fromEntries(
  Object.values(THEMES).map((theme) => [theme.name, themeToCssVars(theme)]),
)

export function applyTheme(name: string) {
  if (typeof document === "undefined") return
  const theme = getTheme(name)
  const root = document.documentElement
  root.dataset.theme = theme.name
  const vars = themeToCssVars(theme)
  for (const [key, value] of Object.entries(vars)) {
    root.style.setProperty(key, value)
  }
}
