/**
 * K-Pop Chess — Synthesized Web Audio Sound Engine
 * Warm acoustic wood piece placement, capture, castling, check, undo, and game-over cues.
 * Zero external MP3 files required; lightweight and safe on Android TV WebView.
 */
(function (root) {
  'use strict';

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.muted = false;
    }

    setMuted(m) {
      this.muted = !!m;
    }

    _ensureCtx() {
      if (this.muted) return null;
      if (!this.ctx) {
        const AudioCtx = root.AudioContext || root.webkitAudioContext;
        if (!AudioCtx) return null;
        try {
          this.ctx = new AudioCtx();
        } catch (_) {
          return null;
        }
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    _woodTap(freq, dur, gainPeak, delaySec) {
      const ctx = this._ensureCtx();
      if (!ctx) return;
      const now = ctx.currentTime + (delaySec || 0);

      // Filtered short noise burst + warm resonant sine thud
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(45, freq * 0.42), now + dur);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(gainPeak, now + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.01);
    }

    _tone(freq, dur, type, gainPeak, delaySec) {
      const ctx = this._ensureCtx();
      if (!ctx) return;
      const now = ctx.currentTime + (delaySec || 0);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(gainPeak, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.01);
    }

    playMove() {
      this._woodTap(210, 0.065, 0.28, 0);
      this._woodTap(480, 0.025, 0.08, 0);
    }

    playCapture() {
      this._woodTap(165, 0.095, 0.36, 0);
      this._woodTap(390, 0.045, 0.16, 0.015);
    }

    playCastle() {
      this._woodTap(205, 0.06, 0.25, 0);
      this._woodTap(245, 0.065, 0.26, 0.085);
    }

    playCheck() {
      this._woodTap(195, 0.08, 0.28, 0);
      this._tone(660, 0.11, 'triangle', 0.14, 0.02);
      this._tone(880, 0.14, 'triangle', 0.12, 0.1);
    }

    playPromote() {
      this._tone(523.25, 0.09, 'triangle', 0.14, 0);
      this._tone(659.25, 0.09, 'triangle', 0.14, 0.07);
      this._tone(783.99, 0.16, 'triangle', 0.16, 0.14);
    }

    playUndo() {
      this._tone(440, 0.07, 'sine', 0.12, 0);
      this._tone(330, 0.1, 'sine', 0.12, 0.06);
    }

    playSelect() {
      this._woodTap(320, 0.032, 0.09, 0);
    }

    playGameOver(playerWon) {
      if (playerWon) {
        this._tone(523.25, 0.14, 'triangle', 0.14, 0);
        this._tone(659.25, 0.14, 'triangle', 0.14, 0.11);
        this._tone(783.99, 0.26, 'triangle', 0.16, 0.22);
      } else {
        this._tone(440, 0.16, 'triangle', 0.13, 0);
        this._tone(392, 0.16, 'triangle', 0.13, 0.13);
        this._tone(329.6, 0.28, 'triangle', 0.14, 0.26);
      }
    }
  }

  root.ChessAudio = new SoundEngine();
})(typeof self !== 'undefined' ? self : this);
