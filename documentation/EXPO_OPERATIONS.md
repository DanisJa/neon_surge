# NEON SURGE - Expo Operations Guide

## Pre-Event Setup

### Day Before
1. Test all equipment (laptop, monitors, cables)
2. Install dependencies: `npm install`
3. Configure Supabase (or test offline mode)
4. Do a full test run of the game

### Event Day Setup
1. Position laptop at comfortable gaming height
2. Connect secondary monitor for leaderboard
3. Start both servers:
   ```bash
   npm run dev        # Game on port 3000
   npm run leaderboard  # Leaderboard on port 3001
   ```
4. Set both browsers to fullscreen (F11)
5. Test a quick game to verify everything works

## Hardware Layout

```
┌─────────────────────────────────────────────┐
│                 YOUR STAND                   │
│                                              │
│  ┌─────────────┐      ┌─────────────────┐   │
│  │   LAPTOP    │      │  LEADERBOARD    │   │
│  │   (GAME)    │      │    MONITOR      │   │
│  └─────────────┘      └─────────────────┘   │
│        │                                     │
│   Player stands here                         │
│        ▼                                     │
│  ┌───────────────┐                          │
│  │ QUEUE AREA    │                          │
│  │ People watch  │                          │
│  │ leaderboard   │                          │
│  └───────────────┘                          │
└─────────────────────────────────────────────┘
```

## Running the Event

### Player Flow
1. Player approaches stand
2. They see the attract mode / high scores
3. Staff invites them to play
4. Player enters 3-letter name
5. Game runs 3-5 minutes
6. Score displayed - photo opportunity
7. Next player

### Queue Management
- Average game: 3-4 minutes
- Throughput: ~15-20 players/hour
- Keep queue moving by timing games
- Encourage photos at game over screen

### Common Issues

| Issue | Solution |
|-------|----------|
| Game frozen | Refresh browser (F5) |
| No sound | Check browser audio permissions |
| Leaderboard not updating | Check localStorage sync |
| Internet down | Game continues offline |
| Display too bright | Dim screen in system settings |

## Admin Functions

### Clear Scores (Fresh Start)
Press `Ctrl+Shift+A` on menu screen

### Reset to Menu
Press `ESC` from any screen

### Force Fullscreen
Press `F11`

## End of Day

1. Screenshot final leaderboard
2. Export scores from Supabase (if used)
3. Close all browsers
4. Stop servers (Ctrl+C in terminal)

## Engagement Tips

1. Announce high scores: "We have a new #3!"
2. Create competition: "Can anyone beat 15,000?"
3. Offer small prizes for top 3
4. Let people watch others play
5. Take photos of winners with their score

## Emergency Contacts

Keep these ready:
- Expo IT support number
- Your tech support contact
- Backup laptop if available
