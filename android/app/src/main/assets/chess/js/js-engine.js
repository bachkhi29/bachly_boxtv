/**
 * K-Pop Chess — Pure-JS Tactical Chess Engine (PeSTO + Zobrist TT + Quiescence + Multi-PV Blunder Model)
 * Used both as a calibrated fast engine and as an automatic offline fallback if WASM is unavailable.
 * Memory-bounded TypedArray TT (~1.5 MB) to stay 60fps & OOM-free on 2GB RAM RK3528 TV Boxes.
 */
(function (root) {
  'use strict';

  const Core = root.ChessCore || (typeof require !== 'undefined' ? require('./chess-core.js') : null);
  const Book = root.OpeningBook || (typeof require !== 'undefined' ? require('./opening-book.js') : null);

  const INF = 900000;
  const MATE_SCORE = 500000;

  // PeSTO Material Values (Middlegame / Endgame)
  const MG_VAL = [0, 82, 337, 365, 477, 1025, 0];
  const EG_VAL = [0, 94, 281, 297, 512, 936, 0];
  const PHASE_WEIGHT = [0, 0, 1, 1, 2, 4, 0];

  // PeSTO Piece-Square Tables (White perspective, index 0 = a8 .. 63 = h1)
  const MG_PST = [
    null,
    // Pawn MG
    [
       0,   0,   0,   0,   0,   0,   0,   0,
      98, 134,  61,  95,  68, 126,  34, -11,
      -6,   7,  26,  31,  65,  56,  25, -20,
     -14,  13,   6,  21,  23,  12,  17, -23,
     -27,  -2,  -5,  12,  17,   6,  10, -25,
     -26,  -4,  -4, -10,   3,   3,  33, -12,
     -35,  -1, -20, -23, -15,  24,  38, -22,
       0,   0,   0,   0,   0,   0,   0,   0
    ],
    // Knight MG
    [
    -167, -89, -34, -49,  61, -97, -15,-107,
     -73, -41,  72,  36,  23,  62,   7, -17,
     -47,  60,  37,  65,  84, 129,  73,  44,
      -9,  17,  19,  53,  37,  69,  18,  22,
     -13,   4,  16,  13,  28,  19,  21,  -8,
     -23,  -9,  12,  10,  19,  17,  25, -16,
     -29, -53, -12,  -3,  -1,  18, -14, -19,
    -105, -21, -58, -33, -17, -28, -19, -23
    ],
    // Bishop MG
    [
     -29,   4, -82, -37, -25, -42,   7,  -8,
     -26,  16, -18, -13,  30,  59,  18, -47,
     -16,  37,  43,  40,  35,  50,  37,  -2,
      -4,   5,  19,  50,  37,  37,   7,  -2,
      -6,  13,  13,  26,  34,  12,  10,   4,
       0,  15,  15,  15,  14,  27,  18,  10,
       4,  15,  16,   0,   7,  21,  33,   1,
     -33,  -3, -14, -21, -13, -12, -39, -21
    ],
    // Rook MG
    [
      32,  42,  32,  51,  63,   9,  31,  43,
      27,  32,  58,  62,  80,  67,  26,  44,
      -5,  19,  26,  36,  17,  45,  61,  16,
     -24, -11,   7,  26,  24,  35,  -8, -20,
     -36, -26, -12,  -1,   9,  -7,   6, -23,
     -45, -25, -16, -17,   3,   0,  -5, -33,
     -44, -16, -20,  -9,  -1,  11,  -6, -71,
     -19, -13,   1,  17,  16,   7, -37, -26
    ],
    // Queen MG
    [
     -28,   0,  29,  12,  59,  44,  43,  45,
     -24, -39,  -5,   1, -16,  57,  28,  54,
     -13, -17,   7,   8,  29,  56,  47,  57,
     -27, -27, -16, -16,  -1,  17,  -2,   1,
      -9, -26,  -9, -10,  -2,  -4,   3,  -3,
     -14,   2, -11,  -2,  -5,   2,  14,   5,
     -35,  -8,  11,   2,   8,  15,  -3,   1,
      -1, -18,  -9,  10, -15, -25, -31, -50
    ],
    // King MG
    [
     -65,  23,  16, -15, -56, -34,   2,  13,
      29,  -1, -20,  -7,  -8,  -4, -38, -29,
      -9,  24,   2, -16, -20,   6,  22, -22,
     -17, -20, -12, -27, -30, -25, -14, -36,
     -49,  -1, -27, -39, -46, -44, -33, -51,
     -14, -14, -22, -46, -44, -30, -15, -27,
       1,   7,  -8, -64, -43, -16,   9,   8,
     -15,  36,  12, -54,   8, -28,  24,  14
    ]
  ];

  const EG_PST = [
    null,
    // Pawn EG
    [
       0,   0,   0,   0,   0,   0,   0,   0,
     178, 173, 158, 134, 147, 132, 165, 187,
      94, 100,  85,  67,  56,  53,  82,  84,
      32,  24,  13,   5,  -2,   4,  17,  17,
      13,   9,  -3,  -7,  -7,  -8,   3,  -1,
       4,   7,  -6,   1,   0,  -5,  -1,  -8,
      13,   8,   8,  10,  13,   0,   2,  -7,
       0,   0,   0,   0,   0,   0,   0,   0
    ],
    // Knight EG
    [
     -58, -38, -13, -28, -31, -27, -63, -99,
     -25,  -8, -25,  -2,  -9, -25, -24, -52,
     -24, -20,  10,   9,  -1,  -9, -19, -41,
     -17,   3,  22,  22,  22,  11,   8, -18,
     -18,  -6,  16,  25,  16,  17,   4, -18,
     -23,  -3,  -1,  15,  10,  -3, -20, -22,
     -42, -20, -10,  -5,  -2, -20, -23, -44,
     -29, -51, -23, -15, -22, -18, -50, -64
    ],
    // Bishop EG
    [
     -14, -21, -11,  -8,  -7,  -9, -17, -24,
      -8,  -4,   7, -12,  -3, -13,  -4, -14,
       2,  -8,   0,  -1,  -2,   6,   0,   4,
      -3,   9,  12,   9,  14,  10,   3,   2,
      -6,   3,  13,  19,   7,  10,  -3,  -9,
     -12,  -3,   8,  10,  13,   3,  -7, -15,
     -14, -18,  -7,  -1,   4,  -9, -15, -27,
     -23,  -9, -23,  -5,  -9, -16,  -5, -17
    ],
    // Rook EG
    [
      13,  10,  18,  15,  12,  12,   8,   5,
      11,  13,  13,  11,  -3,   3,   8,   3,
       7,   7,   7,   5,   4,  -3,  -5,  -3,
       4,   3,  13,   1,   2,   1,  -1,   2,
       3,   5,   8,   4,  -5,  -6,  -8, -11,
      -4,   0,  -5,  -1,  -7, -12,  -8, -16,
      -6,  -6,   0,   2,  -9,  -9, -11,  -3,
      -9,   2,   3,  -1,  -5, -13,   4, -20
    ],
    // Queen EG
    [
      -9,  22,  22,  27,  27,  19,  10,  20,
     -17,  20,  32,  41,  58,  25,  30,   0,
     -20,   6,   9,  49,  47,  35,  19,   9,
       3,  22,  24,  45,  57,  40,  57,  36,
     -18,  28,  19,  47,  31,  34,  39,  23,
     -16, -27,  15,   6,   9,  17,  10,   5,
     -22, -23, -30, -16, -16, -23, -36, -32,
     -33, -28, -22, -43,  -5, -32, -20, -41
    ],
    // King EG
    [
     -74, -35, -18, -18, -11,  15,   4, -17,
     -12,  17,  14,  17,  17,  38,  23,  11,
      10,  17,  23,  15,  20,  45,  44,  13,
      -8,  22,  24,  27,  26,  33,  26,   3,
     -18,  -4,  21,  24,  27,  23,   9, -11,
     -19,  -3,  11,  21,  23,  16,   7,  -9,
     -27, -11,   4,  13,  14,   4,  -5, -17,
     -53, -34, -21, -11, -28, -14, -24, -43
    ]
  ];

  // Compact Fixed-Size Transposition Table (65536 slots -> ~1.1 MB total, zero GC)
  const TT_SIZE = 1 << 16;
  const TT_MASK = TT_SIZE - 1;
  const TT_EXACT = 1, TT_ALPHA = 2, TT_BETA = 3;
  const ttHi = new Uint32Array(TT_SIZE);
  const ttLo = new Uint32Array(TT_SIZE);
  const ttScore = new Int32Array(TT_SIZE);
  const ttDepth = new Int8Array(TT_SIZE);
  const ttFlag = new Uint8Array(TT_SIZE);
  const ttMove = new Uint16Array(TT_SIZE); // (from << 6) | to

  const MVV_VAL = [0, 100, 320, 330, 500, 900, 10000];

  function encodeMove16(m) {
    return ((m.from & 63) << 6) | (m.to & 63);
  }

  function evaluate(game) {
    let mgW = 0, egW = 0, mgB = 0, egB = 0;
    let phase = 0;
    let wBishops = 0, bBishops = 0;
    const wPawnFiles = new Uint8Array(8);
    const bPawnFiles = new Uint8Array(8);
    const board = game.board;

    for (let sq = 0; sq < 64; sq++) {
      const p = board[sq];
      if (p === 0) continue;
      if (p <= 6) {
        mgW += MG_VAL[p] + MG_PST[p][sq];
        egW += EG_VAL[p] + EG_PST[p][sq];
        phase += PHASE_WEIGHT[p];
        if (p === 3) wBishops++;
        else if (p === 1) wPawnFiles[sq & 7]++;
      } else {
        const t = p - 6;
        const mirrorSq = sq ^ 56;
        mgB += MG_VAL[t] + MG_PST[t][mirrorSq];
        egB += EG_VAL[t] + EG_PST[t][mirrorSq];
        phase += PHASE_WEIGHT[t];
        if (t === 3) bBishops++;
        else if (t === 1) bPawnFiles[sq & 7]++;
      }
    }

    // Bishop pair bonus
    if (wBishops >= 2) { mgW += 28; egW += 42; }
    if (bBishops >= 2) { mgB += 28; egB += 42; }

    // Basic pawn structure (doubled & isolated pawns)
    for (let f = 0; f < 8; f++) {
      if (wPawnFiles[f] > 1) { mgW -= 12 * (wPawnFiles[f] - 1); egW -= 18 * (wPawnFiles[f] - 1); }
      if (bPawnFiles[f] > 1) { mgB -= 12 * (bPawnFiles[f] - 1); egB -= 18 * (bPawnFiles[f] - 1); }
      if (wPawnFiles[f] > 0) {
        const left = f > 0 ? wPawnFiles[f - 1] : 0;
        const right = f < 7 ? wPawnFiles[f + 1] : 0;
        if (left === 0 && right === 0) { mgW -= 10; egW -= 12; }
      }
      if (bPawnFiles[f] > 0) {
        const left = f > 0 ? bPawnFiles[f - 1] : 0;
        const right = f < 7 ? bPawnFiles[f + 1] : 0;
        if (left === 0 && right === 0) { mgB -= 10; egB -= 12; }
      }
    }

    if (phase > 24) phase = 24;
    const mg = mgW - mgB;
    const eg = egW - egB;
    const scoreWhite = ((mg * phase) + (eg * (24 - phase))) / 24 | 0;
    return game.turn === Core.WHITE ? scoreWhite : -scoreWhite;
  }

  class Searcher {
    constructor() {
      this.nodes = 0;
      this.deadline = 0;
      this.aborted = false;
      this.killers = Array.from({ length: 64 }, () => [0, 0]);
      this.history = new Int32Array(64 * 64);
    }

    _scoreMoves(moves, ttBest16, ply) {
      const k0 = this.killers[ply] ? this.killers[ply][0] : 0;
      const k1 = this.killers[ply] ? this.killers[ply][1] : 0;
      for (let i = 0; i < moves.length; i++) {
        const m = moves[i];
        const code16 = encodeMove16(m);
        if (code16 === ttBest16) {
          m._ord = 2000000;
        } else if (m.captured !== 0) {
          const victim = Core.pieceType(m.captured);
          const attacker = Core.pieceType(m.piece);
          m._ord = 1000000 + MVV_VAL[victim] * 10 - MVV_VAL[attacker];
        } else if (m.promo) {
          m._ord = 950000 + Core.pieceType(m.promo) * 100;
        } else if (code16 === k0) {
          m._ord = 900000;
        } else if (code16 === k1) {
          m._ord = 850000;
        } else {
          m._ord = this.history[(m.from << 6) | m.to];
        }
      }
      moves.sort((a, b) => b._ord - a._ord);
    }

    _quiesce(game, alpha, beta, qDepth) {
      this.nodes++;
      if ((this.nodes & 2047) === 0 && Date.now() >= this.deadline) {
        this.aborted = true;
        return 0;
      }

      const standPat = evaluate(game);
      if (standPat >= beta) return beta;
      if (standPat > alpha) alpha = standPat;
      if (qDepth <= 0) return alpha;

      const captures = game.getLegalMoves(true);
      this._scoreMoves(captures, 0, 63);

      for (let i = 0; i < captures.length; i++) {
        const m = captures[i];
        const u = game._makeMoveFast(m);
        const score = -this._quiesce(game, -beta, -alpha, qDepth - 1);
        game._unmakeMoveFast(u);
        if (this.aborted) return 0;
        if (score >= beta) return beta;
        if (score > alpha) alpha = score;
      }
      return alpha;
    }

    _negamax(game, depth, alpha, beta, ply, qMax) {
      this.nodes++;
      if ((this.nodes & 2047) === 0 && Date.now() >= this.deadline) {
        this.aborted = true;
        return 0;
      }

      if (game.halfmoveClock >= 100) return 0;

      const alphaOrig = alpha;
      const idx = game.hashLo & TT_MASK;
      let ttBest16 = 0;
      if (ttFlag[idx] !== 0 && ttHi[idx] === game.hashHi && ttLo[idx] === game.hashLo) {
        ttBest16 = ttMove[idx];
        if (ttDepth[idx] >= depth && ply > 0) {
          const val = ttScore[idx];
          if (ttFlag[idx] === TT_EXACT) return val;
          if (ttFlag[idx] === TT_ALPHA && val <= alpha) return alpha;
          if (ttFlag[idx] === TT_BETA && val >= beta) return beta;
        }
      }

      if (depth <= 0) {
        return qMax > 0 ? this._quiesce(game, alpha, beta, qMax) : evaluate(game);
      }

      const moves = game.getLegalMoves(false);
      if (moves.length === 0) {
        if (game.inCheck(game.turn)) return -MATE_SCORE + ply;
        return 0; // Stalemate
      }

      this._scoreMoves(moves, ttBest16, ply);

      let bestScore = -INF;
      let bestMove16 = encodeMove16(moves[0]);

      for (let i = 0; i < moves.length; i++) {
        const m = moves[i];
        const u = game._makeMoveFast(m);
        let score;
        if (i === 0) {
          score = -this._negamax(game, depth - 1, -beta, -alpha, ply + 1, qMax);
        } else {
          // Principal Variation Search (PVS) with mild LMR
          let nextDepth = depth - 1;
          if (depth >= 3 && i >= 4 && m.captured === 0 && !m.promo && !game.inCheck(game.turn)) {
            nextDepth = depth - 2;
          }
          score = -this._negamax(game, nextDepth, -alpha - 1, -alpha, ply + 1, qMax);
          if (!this.aborted && score > alpha) {
            score = -this._negamax(game, depth - 1, -beta, -alpha, ply + 1, qMax);
          }
        }
        game._unmakeMoveFast(u);
        if (this.aborted) return 0;

        if (score > bestScore) {
          bestScore = score;
          bestMove16 = encodeMove16(m);
          if (score > alpha) {
            alpha = score;
            if (alpha >= beta) {
              if (m.captured === 0 && !m.promo) {
                if (this.killers[ply]) {
                  this.killers[ply][1] = this.killers[ply][0];
                  this.killers[ply][0] = bestMove16;
                }
                this.history[(m.from << 6) | m.to] += depth * depth;
              }
              break;
            }
          }
        }
      }

      ttHi[idx] = game.hashHi;
      ttLo[idx] = game.hashLo;
      ttScore[idx] = bestScore;
      ttDepth[idx] = depth;
      ttMove[idx] = bestMove16;
      ttFlag[idx] = bestScore <= alphaOrig ? TT_ALPHA : (bestScore >= beta ? TT_BETA : TT_EXACT);

      return bestScore;
    }

    /**
     * Evaluates all root legal moves (Multi-PV) and picks a move calibrated to Elo.
     */
    searchBest(fen, uciHistory, elo, timeBudgetMs) {
      const game = new Core.ChessGame(fen);
      const legal = game.getLegalMoves(false);
      if (legal.length === 0) return { uci: null, scoreCp: 0, depth: 0 };
      if (legal.length === 1) {
        return { uci: game.moveToUCI(legal[0]), scoreCp: evaluate(game), depth: 1 };
      }

      // Opening book check
      if (Book && Array.isArray(uciHistory)) {
        const bookUci = Book.pickBookMove(uciHistory, elo);
        if (bookUci && game.findLegalMoveByUCI(bookUci)) {
          return { uci: bookUci, scoreCp: evaluate(game), depth: 0, fromBook: true };
        }
      }

      const cfg = getEloConfig(elo);
      const maxDepth = cfg.jsDepth;
      const qMax = cfg.qMax;
      const budget = timeBudgetMs || cfg.jsTimeMs;

      this.nodes = 0;
      this.aborted = false;
      this.deadline = Date.now() + budget;
      this.history.fill(0);

      let scored = legal.map(m => ({ move: m, uci: game.moveToUCI(m), score: -INF }));
      let completedDepth = 0;

      for (let d = 1; d <= maxDepth; d++) {
        const iterScored = [];
        let iterAborted = false;

        // Order root moves by previous iteration score
        if (d > 1) scored.sort((a, b) => b.score - a.score);

        for (let i = 0; i < scored.length; i++) {
          const item = scored[i];
          const u = game._makeMoveFast(item.move);
          const sc = -this._negamax(game, d - 1, -INF, INF, 1, qMax);
          game._unmakeMoveFast(u);
          if (this.aborted && d > 1) {
            iterAborted = true;
            break;
          }
          iterScored.push({ move: item.move, uci: item.uci, score: sc });
        }

        if (!iterAborted) {
          scored = iterScored;
          scored.sort((a, b) => b.score - a.score);
          completedDepth = d;
          if (scored[0].score > MATE_SCORE - 100) break;
        } else {
          break;
        }
      }

      const chosen = pickCalibratedCandidate(scored, elo);
      // Convert score to White perspective for Eval Bar
      const whiteCp = game.turn === Core.WHITE ? scored[0].score : -scored[0].score;
      return {
        uci: chosen.uci,
        scoreCp: whiteCp,
        depth: completedDepth,
        nodes: this.nodes
      };
    }

    quickEval(fen, depth, budgetMs) {
      const game = new Core.ChessGame(fen);
      const legal = game.getLegalMoves(false);
      if (legal.length === 0) {
        if (game.inCheck(game.turn)) {
          return { bestUci: null, whiteCp: game.turn === Core.WHITE ? -MATE_SCORE : MATE_SCORE };
        }
        return { bestUci: null, whiteCp: 0 };
      }
      this.nodes = 0;
      this.aborted = false;
      this.deadline = Date.now() + (budgetMs || 280);
      let bestMove = legal[0];
      let bestScore = -INF;

      for (let d = 1; d <= (depth || 3); d++) {
        let curBest = bestMove;
        let curScore = -INF;
        let alpha = -INF;
        for (let i = 0; i < legal.length; i++) {
          const m = legal[i];
          const u = game._makeMoveFast(m);
          const sc = -this._negamax(game, d - 1, -INF, -alpha, 1, 3);
          game._unmakeMoveFast(u);
          if (this.aborted && d > 1) break;
          if (sc > curScore) {
            curScore = sc;
            curBest = m;
            if (sc > alpha) alpha = sc;
          }
        }
        if (!this.aborted || d === 1) {
          bestMove = curBest;
          bestScore = curScore;
        } else break;
      }

      const whiteCp = game.turn === Core.WHITE ? bestScore : -bestScore;
      return { bestUci: game.moveToUCI(bestMove), whiteCp };
    }
  }

  /**
   * Calibrated Elo Profiles (400 -> 2500)
   * Used by both Stockfish MultiPV selector & JS fallback engine.
   */
  function getEloConfig(elo) {
    if (elo <= 450) {
      return {
        mode: 'multipv', sfMultiPv: 10, sfDepth: 2, sfTimeMs: 120,
        jsDepth: 1, qMax: 0, jsTimeMs: 120,
        tempCp: 240, maxDropCp: 520, blunderChance: 0.38
      };
    }
    if (elo <= 800) {
      return {
        mode: 'multipv', sfMultiPv: 8, sfDepth: 3, sfTimeMs: 160,
        jsDepth: 2, qMax: 0, jsTimeMs: 180,
        tempCp: 145, maxDropCp: 320, blunderChance: 0.24
      };
    }
    if (elo <= 1100) {
      return {
        mode: 'multipv', sfMultiPv: 6, sfDepth: 4, sfTimeMs: 220,
        jsDepth: 2, qMax: 2, jsTimeMs: 260,
        tempCp: 95, maxDropCp: 210, blunderChance: 0.14
      };
    }
    if (elo <= 1400) {
      return {
        mode: 'multipv', sfMultiPv: 5, sfDepth: 6, sfTimeMs: 300,
        jsDepth: 3, qMax: 2, jsTimeMs: 360,
        tempCp: 60, maxDropCp: 135, blunderChance: 0.06
      };
    }
    if (elo <= 1700) {
      return {
        mode: 'multipv', sfMultiPv: 4, sfDepth: 8, sfTimeMs: 440,
        jsDepth: 4, qMax: 3, jsTimeMs: 520,
        tempCp: 35, maxDropCp: 85, blunderChance: 0.02
      };
    }
    if (elo <= 2000) {
      return {
        mode: 'multipv', sfMultiPv: 3, sfDepth: 10, sfTimeMs: 650,
        jsDepth: 4, qMax: 4, jsTimeMs: 750,
        tempCp: 16, maxDropCp: 40, blunderChance: 0.0
      };
    }
    if (elo <= 2250) {
      return {
        mode: 'uci', sfSkill: 16, sfTimeMs: 900,
        jsDepth: 5, qMax: 5, jsTimeMs: 950,
        tempCp: 5, maxDropCp: 15, blunderChance: 0.0
      };
    }
    // 2500 Elo (Yoona — Grandmaster / Final Boss)
    return {
      mode: 'uci', sfSkill: 20, sfTimeMs: 1150,
      jsDepth: 6, qMax: 6, jsTimeMs: 1200,
      tempCp: 0, maxDropCp: 0, blunderChance: 0.0
    };
  }

  /**
   * Human-like Centipawn Temperature + Realistic Blunder Selector.
   * Never chooses completely nonsensical random moves when a normal move exists;
   * weighs top candidates via Boltzmann/Softmax over centipawn loss.
   */
  function pickCalibratedCandidate(sortedCandidates, elo) {
    if (!sortedCandidates || sortedCandidates.length === 0) return null;
    if (sortedCandidates.length === 1) return sortedCandidates[0];

    const cfg = getEloConfig(elo);
    if (cfg.tempCp <= 0) return sortedCandidates[0];

    const bestScore = sortedCandidates[0].score;
    // Always deliver mate-in-1 if clearly available at Elo >= 750
    if (bestScore > MATE_SCORE - 10 && elo >= 750) {
      return sortedCandidates[0];
    }

    // Controlled human-like blunder roll for beginner/casual tiers (400-1350)
    let allowedDrop = cfg.maxDropCp;
    if (cfg.blunderChance > 0 && Math.random() < cfg.blunderChance) {
      allowedDrop = Math.round(cfg.maxDropCp * 1.45);
    }

    const pool = sortedCandidates.filter(c => (bestScore - c.score) <= allowedDrop);
    const list = pool.length > 0 ? pool : sortedCandidates.slice(0, 3);

    // Softmax weighting over centipawn distance from best move
    const weights = [];
    let sum = 0;
    for (let i = 0; i < list.length; i++) {
      const diff = Math.max(0, bestScore - list[i].score);
      // Slight extra weight for non-best candidate when blunder triggers
      const w = Math.exp(-diff / Math.max(10, cfg.tempCp));
      weights.push(w);
      sum += w;
    }

    let r = Math.random() * sum;
    for (let i = 0; i < list.length; i++) {
      r -= weights[i];
      if (r <= 0) return list[i];
    }
    return list[0];
  }

  const JsEngine = {
    Searcher,
    evaluate,
    getEloConfig,
    pickCalibratedCandidate,
    MATE_SCORE
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = JsEngine;
  } else {
    root.JsEngine = JsEngine;
  }
})(typeof self !== 'undefined' ? self : this);
