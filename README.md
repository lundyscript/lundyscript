# lundyscript

Personal terminal-style portfolio website for Lundy.

## Tech Stack

- Next.js
- React
- TypeScript
- Tailwind CSS

## Development

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Scripts

- `npm run dev` - start development server
- `npm run build` - build for production
- `npm run start` - start production server
- `npm run lint` - run ESLint

## Environment Variables

Create a `.env.local` file for API-backed commands:

```bash
# Weather command (server-side; legacy public key also supported as fallback)
WEATHER_API_KEY=

# Performance command (Monkeytype)
MONKEYTYPE_APE_KEY=

# Performance command (WakaTime)
WAKATIME_API_KEY=
```

## Terminal Commands

Main commands available in the UI:

- `help`, `about`, `projects`, `experience`, `skills`, `contact`
- `datetime`, `weather`, `performance`
- `theme`, `logo`, `clear`, `neofetch`
- Fun/games: `coffee`, `matrix`, `snake`, `rps`, `typing`, `hack`, `tetris`
