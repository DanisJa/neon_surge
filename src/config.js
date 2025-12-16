// Game Configuration
export const CONFIG = {
  // Display
  WIDTH: 1280,
  HEIGHT: 720,

  // Colors (80's Neon Palette)
  COLORS: {
    BACKGROUND: 0x0D0D0D,
    PLAYER: 0xFF6600,
    PLAYER_GLOW: 0xFF8800,
    ASTEROID: 0x00FFFF,
    ASTEROID_GLOW: 0x00CCCC,
    SCORE: 0x00FF00,
    UI_TEXT: 0xFFFFFF,
    DANGER: 0xFF0000,
    POWERUP_SHIELD: 0x0088FF,
    POWERUP_SPEED: 0xFF0044,
    POWERUP_DIAMOND: 0xFFAA00,
    POWERUP_COMBO: 0xFFD700,
  },

  // Gameplay
  PLAYER: {
    ROTATION_SPEED: 250,
    BULLET_SPEED: 600,
    FIRE_RATE: 150,
    LIVES: 3,
    INVULNERABLE_TIME: 2000,
  },

  // Asteroid Spawning
  ASTEROIDS: {
    INITIAL_SPEED: 100,
    MAX_SPEED: 400,
    SPAWN_RATE_INITIAL: 2000,
    SPAWN_RATE_MIN: 400,
    SIZES: {
      SMALL: { radius: 15, points: 100, speed: 1.3 },
      MEDIUM: { radius: 30, points: 50, speed: 1.0 },
      LARGE: { radius: 50, points: 10, speed: 0.7 },
    },
  },

  // Scoring
  SCORING: {
    MULTIPLIER_THRESHOLDS: [
      { hits: 1, multiplier: 1.0 },
      { hits: 3, multiplier: 1.5 },
      { hits: 5, multiplier: 2.0 },
      { hits: 8, multiplier: 3.0 },
      { hits: 12, multiplier: 5.0 },
    ],
    SURVIVAL_BONUSES: [
      { seconds: 30, bonus: 1000 },
      { seconds: 60, bonus: 2500 },
      { seconds: 120, bonus: 5000 },
      { seconds: 180, bonus: 10000 },
    ],
    COMBO_BONUS_THRESHOLD: 25,
    COMBO_BONUS_AMOUNT: 50,
  },

  // Phases (difficulty scaling)
  PHASES: [
    { name: 'EASY', startTime: 0, spawnRate: 2000, speedMultiplier: 1.0 },
    { name: 'MEDIUM', startTime: 45, spawnRate: 1200, speedMultiplier: 1.3 },
    { name: 'HARD', startTime: 120, spawnRate: 700, speedMultiplier: 1.7 },
    { name: 'EXTREME', startTime: 200, spawnRate: 400, speedMultiplier: 2.2 },
  ],

  // Power-ups
  POWERUPS: {
    SPAWN_CHANCE: 0.15,
    TYPES: {
      SHIELD: { color: 0x0088FF, points: 200, duration: 0 },
      SPEED: { color: 0xFF0044, points: 150, duration: 5000 },
      DIAMOND: { color: 0xFFAA00, points: 500, duration: 0 },
      COMBO_LOCK: { color: 0xFFD700, points: 300, duration: 10000 },
    },
  },

  // Attract Mode
  ATTRACT: {
    IDLE_TIMEOUT: 30000,
    DEMO_DURATION: 20000,
  },

  // Supabase configuration (loaded from environment variables)
  SUPABASE: {
    URL: import.meta.env?.VITE_SUPABASE_URL || '',
    ANON_KEY: import.meta.env?.VITE_SUPABASE_ANON_KEY || '',
  },
};

// Local storage keys
export const STORAGE_KEYS = {
  HIGH_SCORES: 'neon_surge_high_scores',
  CURRENT_GAME: 'neon_surge_current_game',
};
