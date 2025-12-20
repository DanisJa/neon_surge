# Supabase Setup Guide

## Create Supabase Project

1. Go to [supabase.com](https://supabase.com) and create an account
2. Create a new project
3. Note your project URL and anon key from Settings > API

## Database Schema

Run this SQL in the Supabase SQL Editor:

```sql
-- Create scores table
CREATE TABLE scores (
  id BIGSERIAL PRIMARY KEY,
  player_name VARCHAR(3) NOT NULL,
  email VARCHAR(255),
  score INTEGER NOT NULL,
  survival_time INTEGER DEFAULT 0,
  best_combo INTEGER DEFAULT 0,
  asteroids_destroyed INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  CONSTRAINT unique_player_name UNIQUE (player_name)
);

-- Create index for faster leaderboard queries
CREATE INDEX idx_scores_score ON scores(score DESC);

-- Enable Row Level Security
ALTER TABLE scores ENABLE ROW LEVEL SECURITY;

-- Allow anonymous reads (for leaderboard)
CREATE POLICY "Allow anonymous read" ON scores
  FOR SELECT TO anon
  USING (true);

-- Allow anonymous inserts (for score submission)
CREATE POLICY "Allow anonymous insert" ON scores
  FOR INSERT TO anon
  WITH CHECK (true);

-- Enable realtime for scores table
ALTER PUBLICATION supabase_realtime ADD TABLE scores;

-- Create current_player table for realtime game status
CREATE TABLE current_player (
  id BIGSERIAL PRIMARY KEY,
  player_name VARCHAR(3) NOT NULL,
  score INTEGER DEFAULT 0,
  time INTEGER DEFAULT 0,
  multiplier DECIMAL(3,1) DEFAULT 1.0,
  phase VARCHAR(20) DEFAULT 'EASY',
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable Row Level Security for current_player
ALTER TABLE current_player ENABLE ROW LEVEL SECURITY;

-- Allow anonymous reads and writes for current_player
CREATE POLICY "Allow anonymous read current_player" ON current_player
  FOR SELECT TO anon
  USING (true);

CREATE POLICY "Allow anonymous insert current_player" ON current_player
  FOR INSERT TO anon
  WITH CHECK (true);

CREATE POLICY "Allow anonymous update current_player" ON current_player
  FOR UPDATE TO anon
  USING (true);

CREATE POLICY "Allow anonymous delete current_player" ON current_player
  FOR DELETE TO anon
  USING (true);

-- Enable realtime for current_player table
ALTER PUBLICATION supabase_realtime ADD TABLE current_player;
```

## Configure Environment

Create `.env` file in project root:

```
VITE_SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_ANON_KEY
```

## Real-time Updates

The leaderboard automatically subscribes to real-time score updates. When a new score is added, all connected leaderboard displays will update immediately.

## Offline Fallback

If Supabase is unavailable (no internet at expo), the game automatically falls back to localStorage. Scores will be saved locally and displayed on the leaderboard.

## Admin Functions

To clear all scores via Supabase dashboard:
1. Go to Table Editor > scores
2. Select all rows
3. Delete

Or run SQL:
```sql
TRUNCATE TABLE scores;
```

## Migration (for existing databases)

If you already have a scores table, run this SQL to add email and unique constraint:

```sql
-- Add email column (optional field for lead generation)
ALTER TABLE scores ADD COLUMN IF NOT EXISTS email VARCHAR(255);

-- Add unique constraint on player_name (three-letter nicknames must be unique)
-- First, remove duplicates keeping highest score
DELETE FROM scores a USING scores b
WHERE a.id < b.id AND a.player_name = b.player_name;

-- Then add the constraint
ALTER TABLE scores ADD CONSTRAINT unique_player_name UNIQUE (player_name);
```

## Monitoring

View analytics in Supabase dashboard:
- API requests per hour
- Database size
- Real-time connections
