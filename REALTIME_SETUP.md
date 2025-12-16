# Realtime Leaderboard Setup Guide

## Overview

The game now supports **realtime leaderboard updates** using Supabase. When a player is actively playing, their current status will appear on the leaderboard display in real-time with the message:

**"[NAME] IS PLAYING CURRENTLY..."**

The display shows:
- Current score (updating in real-time)
- Current rank
- Game phase (EASY, MEDIUM, HARD, EXTREME)
- Score multiplier
- Time survived

## Setup Steps

### 1. Create Supabase Account

1. Go to [supabase.com](https://supabase.com)
2. Sign up for a free account
3. Create a new project
4. Wait for the project to be provisioned (~2 minutes)

### 2. Run Database Schema

1. Open your Supabase project dashboard
2. Go to **SQL Editor** (left sidebar)
3. Click **New Query**
4. Copy and paste the entire SQL from `documentation/SUPABASE_SETUP.md`
5. Click **Run** to execute

This will create:
- `scores` table - Stores all game scores
- `current_player` table - Tracks the active player in real-time
- Indexes for fast queries
- Row Level Security policies for anonymous access
- Realtime publication for both tables

### 3. Get Your API Credentials

1. In Supabase dashboard, go to **Settings** → **API**
2. Find these two values:
   - **Project URL** (e.g., `https://abcdefgh.supabase.co`)
   - **anon public** key (long string starting with `eyJ...`)

### 4. Configure Environment Variables

Create a `.env` file in your project root:

```bash
VITE_SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_ANON_KEY_HERE
```

Replace the values with your actual credentials from step 3.

### 5. Test the Setup

```bash
# Start the game
npm run dev

# In another terminal, start the leaderboard
npm run leaderboard
```

Open both URLs:
- Game: http://localhost:3000
- Leaderboard: http://localhost:3001/leaderboard.html

Start playing the game and watch the leaderboard update in real-time!

## How It Works

### Game Side (src/utils/ScoreManager.js)

When a player starts a game:
1. Creates a record in `current_player` table
2. Updates the record every time score changes
3. Deletes the record when game ends

### Leaderboard Side (src/leaderboard-display.js)

The leaderboard subscribes to Supabase realtime:
1. Listens for changes to `current_player` table
2. Updates display immediately when player status changes
3. Shows "XXX IS PLAYING CURRENTLY..." with live stats
4. Removes display when game ends

### Offline Fallback

If Supabase is unavailable:
- Game continues to work normally
- Scores saved to localStorage
- Leaderboard reads from localStorage
- No functionality lost!

## Real-time Features

### Current Player Display

Shows on leaderboard when someone is playing:

```
NOW PLAYING
ABC IS PLAYING CURRENTLY...
12,450
RANK: #5 - TOP 10! 🔥 | HARD MODE | x3.0 MULTIPLIER | TIME: 2:15
```

### Score Updates

Every score change broadcasts:
- New score value
- Current multiplier
- Game phase
- Time survived

Updates appear on leaderboard within ~100ms.

### High Score Submissions

When game ends:
- Final score saved to `scores` table
- All connected leaderboards update immediately
- New high scores trigger re-ranking

## Monitoring

### Supabase Dashboard

Monitor your game activity:
1. **Table Editor** → View all scores and current players
2. **Database** → See real-time queries
3. **API** → Monitor request volume
4. **Logs** → Debug any issues

### Clear Data

To reset for testing:

```sql
-- Clear all scores
TRUNCATE TABLE scores;

-- Clear current player
TRUNCATE TABLE current_player;
```

Or use the admin hotkey in-game: `Ctrl+Shift+A`

## Troubleshooting

### Leaderboard Not Updating

1. Check console for Supabase connection errors
2. Verify `.env` credentials are correct
3. Ensure realtime is enabled in Supabase (check SQL above)
4. Check browser network tab for WebSocket connection

### "Connection Failed" Message

- Verify your Supabase project is active
- Check API URL and key in `.env`
- Test connection manually: Visit your Supabase URL in browser

### Current Player Not Showing

1. Start a game and check Supabase **Table Editor** → `current_player`
2. If empty, check browser console for errors
3. Verify RLS policies are correct (run SQL again if needed)

## Production Deployment

### Build for Production

```bash
npm run build
```

This creates optimized builds in:
- `dist/` - Main game
- `dist-leaderboard/` - Leaderboard display

### Environment Variables

For production, set these in your hosting platform:
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

### Supabase Free Tier Limits

Perfect for expo/event use:
- 500 MB database (thousands of scores)
- 2 GB bandwidth/month
- Unlimited API requests
- Unlimited realtime connections

## Security Notes

The `anon` key is safe to expose publicly because:
- Row Level Security (RLS) controls access
- Anonymous users can only:
  - Read scores
  - Insert their own score
  - Update/delete current_player (for active games)
- Cannot delete or modify existing scores
- Cannot access other tables

## Need Help?

1. Check Supabase docs: https://supabase.com/docs
2. Test locally first before expo
3. Use browser DevTools console to debug
4. Supabase dashboard logs show all errors

---

**Your game is now fully realtime! 🎮⚡**
