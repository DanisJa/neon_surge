import { CONFIG, STORAGE_KEYS } from './config.js';

class LeaderboardDisplay {
  constructor() {
    this.scores = [];
    this.currentGame = null;
    this.supabase = null;
    this.isOnline = false;

    this.init();
  }

  async init() {
    // Try to connect to Supabase
    await this.initSupabase();

    // Initial load
    await this.loadScores();
    this.renderScores();

    // Poll for updates
    this.startPolling();

    // Listen for current game updates via localStorage
    this.watchCurrentGame();
  }

  async initSupabase() {
    console.log('Initializing Supabase...', {
      url: CONFIG.SUPABASE.URL,
      hasKey: !!CONFIG.SUPABASE.ANON_KEY,
    });

    if (CONFIG.SUPABASE.URL && CONFIG.SUPABASE.ANON_KEY) {
      try {
        const { createClient } = await import('@supabase/supabase-js');
        this.supabase = createClient(
          CONFIG.SUPABASE.URL,
          CONFIG.SUPABASE.ANON_KEY
        );

        // Test connection by fetching scores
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
        console.log('Supabase connection successful!');

        // Subscribe to real-time score updates
        const scoresChannel = this.supabase
          .channel('scores_channel')
          .on(
            'postgres_changes',
            { event: 'INSERT', schema: 'public', table: 'scores' },
            (payload) => {
              console.log('New score received:', payload);
              this.loadScores().then(() => this.renderScores());
            }
          )
          .subscribe((status) => {
            console.log('Scores channel status:', status);
          });

        // Subscribe to real-time current player updates
        const currentPlayerChannel = this.supabase
          .channel('current_player_channel')
          .on(
            'postgres_changes',
            { event: '*', schema: 'public', table: 'current_player' },
            (payload) => {
              console.log('Current player update received:', payload);
              this.handleCurrentPlayerUpdate(payload);
            }
          )
          .subscribe((status) => {
            console.log('Current player channel status:', status);
          });

        // Load initial current player state
        await this.loadCurrentPlayerFromSupabase();

        console.log('Supabase connected for leaderboard with realtime updates');
      } catch (error) {
        console.error('Supabase connection failed:', error);
        this.isOnline = false;
      }
    } else {
      console.warn('Supabase not configured - URL or ANON_KEY missing');
    }
  }

  async loadScores() {
    if (this.isOnline && this.supabase) {
      try {
        const { data, error } = await this.supabase
          .from('scores')
          .select('*')
          .order('score', { ascending: false })
          .limit(10);

        if (!error && data) {
          this.scores = data.map((row) => ({
            name: row.player_name,
            score: row.score,
            time: row.survival_time,
            timestamp: row.created_at,
          }));
          return;
        }
      } catch (error) {
        console.warn('Failed to fetch online scores:', error);
      }
    }

    // Fall back to local storage
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.HIGH_SCORES);
      this.scores = stored ? JSON.parse(stored).slice(0, 10) : [];
    } catch {
      this.scores = [];
    }
  }

  renderScores() {
    const container = document.getElementById('leaderboard');
    if (!container) return;

    container.innerHTML = '';

    if (this.scores.length === 0) {
      container.innerHTML = `
        <div class="attract-mode">
          <div class="attract-text">NEON SURGE</div>
          <div class="insert-coin">INSERT COIN TO PLAY</div>
        </div>
      `;
      return;
    }

    this.scores.forEach((score, index) => {
      const row = document.createElement('div');
      row.className = `score-row ${this.getRankClass(index)}`;

      const stars = this.getStars(score.score);

      row.innerHTML = `
        <span class="rank ${this.getRankClass(index)}">#${index + 1}</span>
        <span class="name">${score.name || '???'}</span>
        <span class="score">${score.score.toLocaleString()}</span>
        <span class="stars">${stars}</span>
      `;

      container.appendChild(row);
    });

    // Fill empty slots
    for (let i = this.scores.length; i < 10; i++) {
      const row = document.createElement('div');
      row.className = 'score-row empty-slot';
      row.innerHTML = `
        <span class="rank">#${i + 1}</span>
        <span class="name">---</span>
        <span class="score">---</span>
        <span class="stars"></span>
      `;
      container.appendChild(row);
    }
  }

  getRankClass(index) {
    if (index === 0) return 'gold';
    if (index === 1) return 'silver';
    if (index === 2) return 'bronze';
    return '';
  }

  getStars(score) {
    if (score >= 20000) return '⭐⭐⭐⭐⭐';
    if (score >= 15000) return '⭐⭐⭐⭐';
    if (score >= 10000) return '⭐⭐⭐';
    if (score >= 5000) return '⭐⭐';
    if (score >= 2000) return '⭐';
    return '';
  }

  async loadCurrentPlayerFromSupabase() {
    if (!this.isOnline || !this.supabase) return;

    try {
      const { data, error } = await this.supabase
        .from('current_player')
        .select('*')
        .order('updated_at', { ascending: false })
        .limit(1)
        .single();

      if (!error && data) {
        this.currentGame = {
          name: data.player_name,
          score: data.score,
          time: data.time,
          multiplier: data.multiplier,
          phase: data.phase,
        };
        this.renderCurrentPlayer();
      }
    } catch (error) {
      // No current player or error - that's fine
      this.currentGame = null;
      this.renderCurrentPlayer();
    }
  }

  handleCurrentPlayerUpdate(payload) {
    if (payload.eventType === 'DELETE') {
      this.currentGame = null;
    } else if (payload.new) {
      this.currentGame = {
        name: payload.new.player_name,
        score: payload.new.score,
        time: payload.new.time,
        multiplier: payload.new.multiplier,
        phase: payload.new.phase,
      };
    }
    this.renderCurrentPlayer();
  }

  watchCurrentGame() {
    // Always poll localStorage for current game updates
    // This works as primary source when offline and backup when online
    setInterval(() => {
      try {
        const stored = localStorage.getItem(STORAGE_KEYS.CURRENT_GAME);
        const currentGame = stored ? JSON.parse(stored) : null;

        if (JSON.stringify(currentGame) !== JSON.stringify(this.currentGame)) {
          console.log('Current game update from localStorage:', currentGame);
          this.currentGame = currentGame;
          this.renderCurrentPlayer();
        }
      } catch (e) {
        console.error('Error reading localStorage:', e);
      }
    }, 500);
  }

  renderCurrentPlayer() {
    const container = document.getElementById('current-player');
    const nameEl = document.getElementById('current-name');
    const scoreEl = document.getElementById('current-score');
    const rankEl = document.getElementById('current-rank');

    if (!container) return;

    if (!this.currentGame) {
      container.style.display = 'none';
      return;
    }

    container.style.display = 'block';

    // Show "{NAME} IS PLAYING CURRENTLY..."
    nameEl.textContent = `${this.currentGame.name} IS PLAYING CURRENTLY...`;
    scoreEl.textContent = this.currentGame.score.toLocaleString();

    // Calculate current rank
    const currentRank = this.calculateRank(this.currentGame.score);
    let rankMessage = `RANK: #${currentRank}`;

    if (currentRank <= 10) {
      rankMessage += ' - TOP 10! 🔥';
      rankEl.style.color = '#FFD700';
    } else {
      const needed = this.scores[9]?.score - this.currentGame.score;
      if (needed > 0) {
        rankMessage += ` (${needed.toLocaleString()} to top 10)`;
      }
      rankEl.style.color = '#00FFFF';
    }

    // Add phase and multiplier info
    if (this.currentGame.phase) {
      rankMessage += ` | ${this.currentGame.phase} MODE`;
    }

    if (this.currentGame.multiplier && this.currentGame.multiplier > 1) {
      rankMessage += ` | x${this.currentGame.multiplier} MULTIPLIER`;
    }

    // Add time survived
    if (this.currentGame.time) {
      const minutes = Math.floor(this.currentGame.time / 60);
      const seconds = this.currentGame.time % 60;
      rankMessage += ` | TIME: ${minutes}:${seconds.toString().padStart(2, '0')}`;
    }

    rankEl.textContent = rankMessage;
  }

  calculateRank(score) {
    let rank = 1;
    for (const s of this.scores) {
      if (score <= s.score) {
        rank++;
      }
    }
    return rank;
  }

  startPolling() {
    // Refresh scores every 5 seconds
    setInterval(async () => {
      await this.loadScores();
      this.renderScores();
    }, 5000);
  }
}

// Singleton instance to prevent double initialization
let leaderboardInstance = null;

function initLeaderboard() {
  if (!leaderboardInstance) {
    leaderboardInstance = new LeaderboardDisplay();
  }
}

// Initialize when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initLeaderboard);
} else {
  initLeaderboard();
}
