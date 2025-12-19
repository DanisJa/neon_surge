import { CONFIG, STORAGE_KEYS } from '../config.js';

class ScoreManagerClass {
  constructor() {
    this.supabase = null;
    this.isOnline = false;
    this.currentGame = null;
    this.currentPlayerId = null;
  }

  // Initialize Supabase connection
  async init(supabaseUrl, supabaseKey) {
    console.log('ScoreManager init called:', {
      url: supabaseUrl,
      hasKey: !!supabaseKey,
      keyLength: supabaseKey?.length
    });

    if (supabaseUrl && supabaseKey) {
      try {
        const { createClient } = await import('@supabase/supabase-js');
        this.supabase = createClient(supabaseUrl, supabaseKey);

        // Test connection
        const { data, error } = await this.supabase
          .from('scores')
          .select('count')
          .limit(1);

        if (error) {
          console.error('Supabase connection test failed:', error);
          this.isOnline = false;
          return;
        }

        this.isOnline = true;
        console.log('ScoreManager: Supabase connected successfully!');
      } catch (error) {
        console.error('Supabase connection failed:', error);
        this.isOnline = false;
      }
    } else {
      console.warn('ScoreManager: Supabase URL or key not provided');
    }
  }

  // Start a new game session
  async startGame(playerName, playerEmail = null) {
    console.log('Starting game for player:', playerName, 'email:', playerEmail);

    this.currentGame = {
      playerName: playerName.toUpperCase(),
      playerEmail: playerEmail,
      score: 0,
      startTime: Date.now(),
      phase: 'EASY',
      multiplier: 1.0,
      comboCount: 0,
      bestCombo: 0,
      asteroidsDestroyed: 0,
      powerupsCollected: 0,
    };

    // Create current player entry in Supabase
    if (this.isOnline && this.supabase) {
      console.log('Creating Supabase current_player record...');
      await this.createCurrentPlayerRecord();
    } else {
      console.log('Supabase offline, using localStorage only');
    }

    await this.broadcastCurrentGame();
    console.log('Game started, broadcasting complete');
    return this.currentGame;
  }

  // Update current score
  updateScore(points, comboCount = null) {
    if (!this.currentGame) return;

    this.currentGame.score += points;
    if (comboCount !== null) {
      this.currentGame.comboCount = comboCount;
      if (comboCount > this.currentGame.bestCombo) {
        this.currentGame.bestCombo = comboCount;
      }
    }
    this.broadcastCurrentGame();
  }

  // Update multiplier
  updateMultiplier(multiplier) {
    if (!this.currentGame) return;
    this.currentGame.multiplier = multiplier;
    this.broadcastCurrentGame();
  }

  // Update phase
  updatePhase(phase) {
    if (!this.currentGame) return;
    this.currentGame.phase = phase;
    this.broadcastCurrentGame();
  }

  // Increment stats
  addAsteroidDestroyed() {
    if (!this.currentGame) return;
    this.currentGame.asteroidsDestroyed++;
  }

  addPowerupCollected() {
    if (!this.currentGame) return;
    this.currentGame.powerupsCollected++;
  }

  // End game and save score
  async endGame() {
    if (!this.currentGame) return null;

    const finalScore = {
      name: this.currentGame.playerName,
      email: this.currentGame.playerEmail,
      score: this.currentGame.score,
      time: Math.floor((Date.now() - this.currentGame.startTime) / 1000),
      bestCombo: this.currentGame.bestCombo,
      asteroidsDestroyed: this.currentGame.asteroidsDestroyed,
      timestamp: new Date().toISOString(),
    };

    // Save to local storage
    this.saveLocalScore(finalScore);

    // Save to Supabase if connected
    if (this.isOnline && this.supabase) {
      await this.saveOnlineScore(finalScore);
    }

    // Clear current game and broadcast
    const result = { ...this.currentGame };
    this.currentGame = null;
    this.broadcastCurrentGame();

    return result;
  }

  // Save score to local storage
  saveLocalScore(score) {
    const scores = this.getLocalScores();
    scores.push(score);
    scores.sort((a, b) => b.score - a.score);
    const topScores = scores.slice(0, 100);
    localStorage.setItem(STORAGE_KEYS.HIGH_SCORES, JSON.stringify(topScores));
  }

  // Get scores from local storage
  getLocalScores() {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.HIGH_SCORES);
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  }

  // Save score to Supabase (upsert to handle unique player_name constraint)
  async saveOnlineScore(score) {
    if (!this.supabase) return;

    try {
      const { error } = await this.supabase.from('scores').upsert(
        [
          {
            player_name: score.name,
            email: score.email,
            score: score.score,
            survival_time: score.time,
            best_combo: score.bestCombo,
            asteroids_destroyed: score.asteroidsDestroyed,
          },
        ],
        {
          onConflict: 'player_name',
          ignoreDuplicates: false,
        }
      );
      if (error) throw error;
    } catch (error) {
      console.error('Failed to save score online:', error);
    }
  }

  // Get top scores (tries online first, falls back to local)
  async getTopScores(limit = 10) {
    if (this.isOnline && this.supabase) {
      try {
        const { data, error } = await this.supabase
          .from('scores')
          .select('*')
          .order('score', { ascending: false })
          .limit(limit);

        if (!error && data) {
          return data.map((row) => ({
            name: row.player_name,
            score: row.score,
            time: row.survival_time,
            bestCombo: row.best_combo,
            timestamp: row.created_at,
          }));
        }
      } catch (error) {
        console.warn('Failed to fetch online scores:', error);
      }
    }

    // Fall back to local scores
    return this.getLocalScores().slice(0, limit);
  }

  // Get player's rank
  async getRank(score) {
    const scores = await this.getTopScores(100);
    const rank = scores.findIndex((s) => score > s.score);
    return rank === -1 ? scores.length + 1 : rank + 1;
  }

  // Broadcast current game state to leaderboard display via Supabase
  async broadcastCurrentGame() {
    const data = this.currentGame
      ? {
          name: this.currentGame.playerName,
          score: this.currentGame.score,
          time: Math.floor((Date.now() - this.currentGame.startTime) / 1000),
          multiplier: this.currentGame.multiplier,
          phase: this.currentGame.phase,
        }
      : null;

    // Update Supabase realtime (primary method for cross-device leaderboard)
    if (this.isOnline && this.supabase) {
      if (data && this.currentPlayerId) {
        await this.updateCurrentPlayerRecord(data);
      } else if (!data && this.currentPlayerId) {
        await this.deleteCurrentPlayerRecord();
      }
    }

    // Dispatch custom event for same-window updates
    window.dispatchEvent(
      new CustomEvent('gameUpdate', { detail: data })
    );
  }

  // Create current player record in Supabase
  async createCurrentPlayerRecord() {
    if (!this.supabase || !this.currentGame) return;

    try {
      // First, clear any existing records (only one player at a time)
      await this.supabase.from('current_player').delete().neq('id', 0);

      const { data, error } = await this.supabase
        .from('current_player')
        .insert([
          {
            player_name: this.currentGame.playerName,
            score: this.currentGame.score,
            time: 0,
            multiplier: this.currentGame.multiplier,
            phase: this.currentGame.phase,
          },
        ])
        .select()
        .single();

      if (error) throw error;
      this.currentPlayerId = data.id;
    } catch (error) {
      console.error('Failed to create current player record:', error);
    }
  }

  // Update current player record in Supabase
  async updateCurrentPlayerRecord(data) {
    if (!this.supabase || !this.currentPlayerId) return;

    try {
      const { error } = await this.supabase
        .from('current_player')
        .update({
          score: data.score,
          time: data.time,
          multiplier: data.multiplier,
          phase: data.phase,
          updated_at: new Date().toISOString(),
        })
        .eq('id', this.currentPlayerId);

      if (error) throw error;
    } catch (error) {
      console.error('Failed to update current player record:', error);
    }
  }

  // Delete current player record from Supabase
  async deleteCurrentPlayerRecord() {
    if (!this.supabase || !this.currentPlayerId) return;

    try {
      const { error } = await this.supabase
        .from('current_player')
        .delete()
        .eq('id', this.currentPlayerId);

      if (error) throw error;
      this.currentPlayerId = null;
    } catch (error) {
      console.error('Failed to delete current player record:', error);
    }
  }

  // Subscribe to real-time score updates (for leaderboard display)
  subscribeToScores(callback) {
    if (this.isOnline && this.supabase) {
      return this.supabase
        .channel('scores')
        .on(
          'postgres_changes',
          { event: 'INSERT', schema: 'public', table: 'scores' },
          (payload) => {
            callback(payload.new);
          }
        )
        .subscribe();
    }
    return null;
  }

  // Subscribe to current player updates (for leaderboard display)
  subscribeToCurrentPlayer(callback) {
    if (this.isOnline && this.supabase) {
      return this.supabase
        .channel('current_player_channel')
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'current_player' },
          (payload) => {
            callback(payload);
          }
        )
        .subscribe();
    }
    return null;
  }

  // Check if a player name is already taken
  async isNameTaken(playerName) {
    if (!this.isOnline || !this.supabase) {
      // Check local storage
      const localScores = this.getLocalScores();
      return localScores.some(
        (s) => s.name.toUpperCase() === playerName.toUpperCase()
      );
    }

    try {
      const { data, error } = await this.supabase
        .from('scores')
        .select('player_name')
        .eq('player_name', playerName.toUpperCase())
        .limit(1);

      if (error) throw error;
      return data && data.length > 0;
    } catch (error) {
      console.error('Failed to check name:', error);
      return false;
    }
  }

  // Clear all scores (admin function)
  async clearAllScores() {
    localStorage.removeItem(STORAGE_KEYS.HIGH_SCORES);

    if (this.isOnline && this.supabase) {
      try {
        await this.supabase.from('scores').delete().neq('id', 0);
      } catch (error) {
        console.error('Failed to clear online scores:', error);
      }
    }
  }
}

// Singleton instance
export const ScoreManager = new ScoreManagerClass();
