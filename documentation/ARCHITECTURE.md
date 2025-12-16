# NEON SURGE - Technical Architecture

## Project Structure

```
neon-surge/
├── src/
│   ├── main.js                 # Game entry point
│   ├── config.js               # Game configuration
│   ├── leaderboard-display.js  # Second monitor display
│   ├── scenes/
│   │   ├── BootScene.js        # Asset loading
│   │   ├── MenuScene.js        # Main menu + attract mode
│   │   ├── NameEntryScene.js   # 3-letter name entry
│   │   ├── GameScene.js        # Core gameplay
│   │   └── GameOverScene.js    # Score display
│   └── utils/
│       └── ScoreManager.js     # Score persistence
├── public/
│   └── assets/                 # Static assets (if needed)
├── documentation/              # Documentation files
├── index.html                  # Game HTML
├── leaderboard.html           # Leaderboard display HTML
├── package.json
├── vite.config.js             # Game build config
└── vite.leaderboard.config.js # Leaderboard build config
```

## Technology Stack

| Component | Technology |
|-----------|------------|
| Game Engine | Phaser 3 |
| Build Tool | Vite |
| Backend | Supabase (optional) |
| Persistence | localStorage + Supabase |
| Language | JavaScript (ES Modules) |

## Scene Flow

```
BootScene
    │
    ▼
MenuScene ◄──────────────────┐
    │                        │
    ▼                        │
NameEntryScene               │
    │                        │
    ▼                        │
GameScene                    │
    │                        │
    ▼                        │
GameOverScene ───────────────┘
```

## Data Flow

### Score Management

```
Player Action
     │
     ▼
┌─────────────┐
│ GameScene   │ ─── updates score ──▶ ScoreManager
└─────────────┘                            │
                                           │
                              ┌────────────┴────────────┐
                              │                         │
                              ▼                         ▼
                        localStorage              Supabase
                              │                         │
                              └────────────┬────────────┘
                                           │
                                           ▼
                                    LeaderboardDisplay
                                    (via polling/realtime)
```

### Current Game Broadcast

The game broadcasts current player state to localStorage every score update:

```javascript
{
  name: "ABC",
  score: 12450,
  time: 134,
  multiplier: 3.0,
  phase: "HARD"
}
```

The leaderboard display polls this every 500ms.

## Key Classes

### ScoreManager
Singleton that handles:
- Game session tracking
- Score calculation
- Local storage persistence
- Supabase sync
- Real-time broadcasting

### GameScene
Core gameplay loop:
- Player input handling
- Physics (Phaser Arcade)
- Collision detection
- Score management
- Difficulty progression

## Configuration

All game parameters are in `src/config.js`:

- Display dimensions
- Color palette
- Player stats (speed, fire rate, lives)
- Asteroid properties
- Scoring thresholds
- Phase timing
- Power-up settings

## Performance Considerations

- Textures generated programmatically (no asset loading)
- Object pooling for bullets
- Particle effects use Phaser's built-in emitter
- World wrap for seamless gameplay
- 60 FPS target

## Offline Support

If Supabase is unavailable:
1. ScoreManager detects connection failure
2. Falls back to localStorage only
3. Leaderboard reads from localStorage
4. No functionality lost

## Extending the Game

### Adding New Power-ups
1. Add to `CONFIG.POWERUPS.TYPES`
2. Create texture in `BootScene.createPowerupTexture()`
3. Add effect handler in `GameScene.collectPowerup()`

### Adding New Phases
1. Add to `CONFIG.PHASES` array
2. Adjust spawn rates and speed multipliers

### Custom Themes
Modify `CONFIG.COLORS` to change the color palette
