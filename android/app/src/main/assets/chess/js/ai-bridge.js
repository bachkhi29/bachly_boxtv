/**
 * K-Pop Chess — Hybrid AI Bridge (Stockfish 10 WASM Single-Thread + JS Fallback)
 * Optimized for RK3528 Android TV Box (Hash=8MB, Threads=1, non-blocking Worker).
 * Automatically falls back to pure-JS Worker or async main-thread if WASM is blocked (e.g. file://).
 */
(function (root) {
  'use strict';

  const Core = root.ChessCore;
  const Book = root.OpeningBook;
  const JsEngine = root.JsEngine;

  class AIBridge {
    constructor() {
      this.sfWorker = null;
      this.sfReady = false;
      this.sfFailed = false;
      this.sfBusy = false;
      this.sfQueue = [];
      this.sfCurrentJob = null;

      this.jsWorker = null;
      this.jsCallbacks = new Map();
      this.localSearcher = new JsEngine.Searcher();
      this.reqCounter = 1;
      this.engineMode = 'init'; // 'stockfish' | 'js-worker' | 'js-main'

      this._initEngines();
    }

    _initEngines() {
      // Avoid Stockfish WASM fetch on file:// where browsers block cross-origin WASM fetch
      const isFileProto = typeof location !== 'undefined' && location.protocol === 'file:';
      if (!isFileProto && typeof Worker !== 'undefined' && typeof WebAssembly !== 'undefined') {
        try {
          const sf = new Worker('vendor/stockfish.wasm.js');
          let initTimer = setTimeout(() => {
            if (!this.sfReady) {
              this._failStockfish('timeout');
            }
          }, 4500);

          sf.onmessage = (e) => {
            const line = typeof e.data === 'string' ? e.data : String(e.data || '');
            if (!this.sfReady && line.indexOf('uciok') !== -1) {
              // Lightweight RK3528 configuration: 8MB hash, single thread
              sf.postMessage('setoption name Hash value 8');
              sf.postMessage('setoption name Threads value 1');
              sf.postMessage('setoption name Contempt value 12');
              sf.postMessage('isready');
              return;
            }
            if (!this.sfReady && line.indexOf('readyok') !== -1) {
              clearTimeout(initTimer);
              this.sfReady = true;
              this.engineMode = 'stockfish';
              this._drainSfQueue();
              return;
            }
            this._handleSfLine(line);
          };

          sf.onerror = () => {
            clearTimeout(initTimer);
            this._failStockfish('worker-error');
          };

          this.sfWorker = sf;
          sf.postMessage('uci');
        } catch (_) {
          this._failStockfish('exception');
        }
      } else {
        this._failStockfish('file-protocol');
      }

      // Also prepare lightweight JS Worker as instant fallback
      if (!isFileProto && typeof Worker !== 'undefined') {
        try {
          const jw = new Worker('js/ai-worker.js');
          jw.onmessage = (e) => {
            const data = e.data || {};
            const cb = this.jsCallbacks.get(data.reqId);
            if (cb) {
              this.jsCallbacks.delete(data.reqId);
              cb(data);
            }
          };
          jw.onerror = () => {
            this.jsWorker = null;
            if (this.sfFailed) this.engineMode = 'js-main';
          };
          this.jsWorker = jw;
        } catch (_) {
          this.jsWorker = null;
        }
      }
    }

    _failStockfish() {
      if (this.sfWorker) {
        try { this.sfWorker.terminate(); } catch (_) {}
        this.sfWorker = null;
      }
      this.sfReady = false;
      this.sfFailed = true;
      this.engineMode = this.jsWorker ? 'js-worker' : 'js-main';
      // Flush any queued Stockfish jobs to JS fallback
      if (this.sfCurrentJob) {
        const job = this.sfCurrentJob;
        this.sfCurrentJob = null;
        this.sfBusy = false;
        this._runJsJob(job);
      }
      while (this.sfQueue.length > 0) {
        this._runJsJob(this.sfQueue.shift());
      }
    }

    cancelAll() {
      if (this.sfCurrentJob) {
        this.sfCurrentJob.cancelled = true;
        if (this.sfWorker) {
          try { this.sfWorker.postMessage('stop'); } catch (_) {}
        }
      }
      for (const q of this.sfQueue) {
        q.cancelled = true;
        if (q.resolve) q.resolve(null);
      }
      this.sfQueue = [];
    }

    _enqueueSfJob(job) {
      if (this.sfFailed) {
        this._runJsJob(job);
        return;
      }
      // If a new eval/hint arrives, replace older pending eval jobs so we stay snappy
      if (job.kind === 'eval') {
        this.sfQueue = this.sfQueue.filter(q => {
          if (q.kind === 'eval') {
            if (q.resolve) q.resolve(null);
            return false;
          }
          return true;
        });
      }
      this.sfQueue.push(job);
      if (this.sfReady && !this.sfBusy) {
        this._drainSfQueue();
      }
    }

    _drainSfQueue() {
      if (!this.sfReady || this.sfBusy || this.sfQueue.length === 0) return;
      const job = this.sfQueue.shift();
      if (job.cancelled) {
        this._drainSfQueue();
        return;
      }
      this.sfBusy = true;
      this.sfCurrentJob = job;
      job.pvs = new Map();
      job.lastScoreCp = 0;

      const sf = this.sfWorker;
      const turn = (job.fen.split(' ')[1] || 'w');
      job.sideToMove = turn;

      if (job.kind === 'bestmove') {
        const cfg = JsEngine.getEloConfig(job.elo);
        if (cfg.mode === 'multipv') {
          sf.postMessage('setoption name Skill Level value 20');
          sf.postMessage('setoption name MultiPV value ' + cfg.sfMultiPv);
          sf.postMessage('position fen ' + job.fen);
          sf.postMessage(`go depth ${cfg.sfDepth} movetime ${cfg.sfTimeMs}`);
        } else {
          sf.postMessage('setoption name MultiPV value 1');
          sf.postMessage('setoption name Skill Level value ' + (cfg.sfSkill || 20));
          sf.postMessage('position fen ' + job.fen);
          sf.postMessage('go movetime ' + cfg.sfTimeMs);
        }
      } else if (job.kind === 'hint') {
        sf.postMessage('setoption name Skill Level value 20');
        sf.postMessage('setoption name MultiPV value 1');
        sf.postMessage('position fen ' + job.fen);
        sf.postMessage('go movetime 360');
      } else if (job.kind === 'eval') {
        sf.postMessage('setoption name Skill Level value 20');
        sf.postMessage('setoption name MultiPV value 1');
        sf.postMessage('position fen ' + job.fen);
        sf.postMessage('go depth 9 movetime 180');
      } else if (job.kind === 'review') {
        sf.postMessage('setoption name Skill Level value 20');
        sf.postMessage('setoption name MultiPV value 2');
        sf.postMessage('position fen ' + job.fen);
        sf.postMessage('go depth 9 movetime 115');
      }

      // Safety watchdog in case WASM stalls
      job.watchdog = setTimeout(() => {
        if (this.sfCurrentJob === job) {
          try { sf.postMessage('stop'); } catch (_) {}
        }
      }, (job.maxWaitMs || 2400));
    }

    _handleSfLine(line) {
      const job = this.sfCurrentJob;
      if (!job) return;

      if (line.startsWith('info ')) {
        // Parse multipv, score cp/mate, pv move
        const pvMatch = line.match(/\bpv\s+([a-h][1-8][a-h][1-8][qrbn]?)/);
        const scoreMatch = line.match(/\bscore\s+(cp|mate)\s+(-?\d+)/);
        if (pvMatch && scoreMatch) {
          const mpvMatch = line.match(/\bmultipv\s+(\d+)/);
          const idx = mpvMatch ? parseInt(mpvMatch[1], 10) : 1;
          const kind = scoreMatch[1];
          const raw = parseInt(scoreMatch[2], 10);
          const cp = kind === 'mate'
            ? (raw > 0 ? (JsEngine.MATE_SCORE - raw * 10) : (-JsEngine.MATE_SCORE - raw * 10))
            : raw;
          job.pvs.set(idx, { uci: pvMatch[1], score: cp });
          if (idx === 1) job.lastScoreCp = cp;
        }
      } else if (line.startsWith('bestmove')) {
        clearTimeout(job.watchdog);
        this.sfCurrentJob = null;
        this.sfBusy = false;

        if (!job.cancelled) {
          const parts = line.trim().split(/\s+/);
          const bestUci = (parts[1] && parts[1] !== '(none)') ? parts[1] : null;
          const whiteCp = job.sideToMove === 'w' ? job.lastScoreCp : -job.lastScoreCp;

          if (job.kind === 'bestmove') {
            const cfg = JsEngine.getEloConfig(job.elo);
            let chosenUci = bestUci;
            if (cfg.mode === 'multipv' && job.pvs.size > 0) {
              const list = Array.from(job.pvs.values()).sort((a, b) => b.score - a.score);
              const picked = JsEngine.pickCalibratedCandidate(list, job.elo);
              if (picked && picked.uci) chosenUci = picked.uci;
            }
            job.resolve({ uci: chosenUci, whiteCp, engine: 'stockfish' });
          } else if (job.kind === 'review') {
            const pv1 = job.pvs.get(1);
            const pv2 = job.pvs.get(2);
            const sign = job.sideToMove === 'w' ? 1 : -1;
            const secondWhiteCp = pv2 ? (pv2.score * sign) : null;
            job.resolve({
              bestUci: (pv1 && pv1.uci) || bestUci,
              whiteCp,
              secondUci: pv2 ? pv2.uci : null,
              secondWhiteCp,
              engine: 'stockfish'
            });
          } else {
            job.resolve({ bestUci, whiteCp, engine: 'stockfish' });
          }
        }
        this._drainSfQueue();
      }
    }

    _runJsJob(job) {
      if (job.cancelled) return;
      const reqId = this.reqCounter++;

      if (this.jsWorker) {
        this.jsCallbacks.set(reqId, (res) => {
          if (job.cancelled) return;
          if (job.kind === 'bestmove') {
            job.resolve({ uci: res.uci, whiteCp: res.whiteCp, fromBook: res.fromBook, engine: 'js-worker' });
          } else {
            job.resolve({ bestUci: res.bestUci, whiteCp: res.whiteCp, engine: 'js-worker' });
          }
        });
        if (job.kind === 'bestmove') {
          this.jsWorker.postMessage({
            type: 'bestmove', reqId, fen: job.fen, uciHistory: job.uciHistory, elo: job.elo
          });
        } else {
          this.jsWorker.postMessage({
            type: 'eval', reqId, fen: job.fen, depth: job.kind === 'hint' ? 4 : 3,
            timeMs: job.kind === 'hint' ? 350 : 180
          });
        }
      } else {
        // Async main-thread fallback (for file:// without Worker support)
        setTimeout(() => {
          if (job.cancelled) return;
          if (job.kind === 'bestmove') {
            const res = this.localSearcher.searchBest(job.fen, job.uciHistory, job.elo);
            job.resolve({ uci: res.uci, whiteCp: res.scoreCp, fromBook: res.fromBook, engine: 'js-main' });
          } else {
            const res = this.localSearcher.quickEval(job.fen, job.kind === 'hint' ? 4 : 3, 240);
            job.resolve({ bestUci: res.bestUci, whiteCp: res.whiteCp, engine: 'js-main' });
          }
        }, 30);
      }
    }

    /**
     * Request Idol move for the given position & Elo.
     * Applies Opening Book first for natural human-like opening repertoire.
     */
    getBestMove(fen, uciHistory, elo) {
      // Check Opening Book first
      if (Book && Array.isArray(uciHistory)) {
        const bookUci = Book.pickBookMove(uciHistory, elo);
        if (bookUci) {
          const g = new Core.ChessGame(fen);
          if (g.findLegalMoveByUCI(bookUci)) {
            const delay = 280 + Math.floor(Math.random() * 260);
            return new Promise((resolve) => {
              setTimeout(() => {
                resolve({ uci: bookUci, whiteCp: JsEngine.evaluate(g), fromBook: true, engine: 'book' });
              }, delay);
            });
          }
        }
      }

      return new Promise((resolve) => {
        this._enqueueSfJob({
          kind: 'bestmove',
          fen,
          uciHistory: uciHistory || [],
          elo,
          maxWaitMs: 2200,
          resolve
        });
      });
    }

    getHint(fen) {
      return new Promise((resolve) => {
        this._enqueueSfJob({
          kind: 'hint',
          fen,
          maxWaitMs: 1200,
          resolve
        });
      });
    }

    getEval(fen) {
      return new Promise((resolve) => {
        this._enqueueSfJob({
          kind: 'eval',
          fen,
          maxWaitMs: 800,
          resolve
        });
      });
    }

    analyzeForReview(fen) {
      return new Promise((resolve) => {
        this._enqueueSfJob({
          kind: 'review',
          fen,
          maxWaitMs: 650,
          resolve
        });
      });
    }
  }

  root.AIBridge = AIBridge;
})(typeof self !== 'undefined' ? self : this);
