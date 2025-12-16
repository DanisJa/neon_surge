# NEON SURGE - Setup Guide

## Prerequisites

- Node.js 18+ installed
- npm or yarn package manager

## Quick Start

```bash
# Install dependencies
npm install

# Start development server
npm run dev
```

The game will open at `http://localhost:3000`

## Dual Monitor Setup (Leaderboard Display)

For expo/event setups, run both the game and leaderboard on separate monitors:

```bash
# Terminal 1 - Game (primary display)
npm run dev

# Terminal 2 - Leaderboard (secondary display)
npm run leaderboard
```

- Game runs on: `http://localhost:3000`
- Leaderboard runs on: `http://localhost:3001/leaderboard.html`

## Production Build

```bash
npm run build
npm run preview
```

## Environment Variables

Copy `.env.example` to `.env` and configure for realtime features:

```
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

**For full realtime leaderboard setup**, see [REALTIME_SETUP.md](../REALTIME_SETUP.md) in the project root.

## Kiosk Mode (Recommended for Expo)

1. Open Chrome/Edge in kiosk mode:
   ```bash
   # macOS
   /Applications/Google\ Chrome.app/Contents/MacOS/Google\ Chrome --kiosk http://localhost:3000

   # Windows
   chrome.exe --kiosk http://localhost:3000
   ```

2. Or press F11 in the browser for fullscreen

## Keyboard Shortcuts

| Key | Action |
|-----|--------|
| F11 | Toggle fullscreen |
| Ctrl+Shift+A | Admin panel (clear scores) |
| ESC | Return to menu (from game over) |

## Hardware Recommendations

- **Laptop**: Any modern laptop with decent GPU
- **Primary Monitor**: 1280x720 minimum (game)
- **Secondary Monitor**: Any size (leaderboard)
- **Optional**: USB gamepad for authentic arcade feel
