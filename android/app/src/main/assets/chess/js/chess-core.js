/**
 * K-Pop Chess — FIDE-Compliant Chess Rules Engine
 * Zero external dependencies. Runs identically in Main Thread and Web Workers.
 * Supports: Castling, En Passant, Promotion, Check/Checkmate, Stalemate,
 * 3-fold Repetition (Zobrist), 50-move Rule, Insufficient Material, SAN, FEN, UCI.
 */
(function (root) {
  'use strict';

  const WHITE = 'w';
  const BLACK = 'b';

  // Piece indices: 0 = empty, 1..6 = wP,wN,wB,wR,wQ,wK, 7..12 = bP,bN,bB,bR,bQ,bK
  const EMPTY = 0;
  const WP = 1, WN = 2, WB = 3, WR = 4, WQ = 5, WK = 6;
  const BP = 7, BN = 8, BB = 9, BR = 10, BQ = 11, BK = 12;

  const TYPE_P = 1, TYPE_N = 2, TYPE_B = 3, TYPE_R = 4, TYPE_Q = 5, TYPE_K = 6;

  const PIECE_CHAR = ['', 'P', 'N', 'B', 'R', 'Q', 'K', 'p', 'n', 'b', 'r', 'q', 'k'];
  const CHAR_TO_PIECE = {
    P: WP, N: WN, B: WB, R: WR, Q: WQ, K: WK,
    p: BP, n: BN, b: BB, r: BR, q: BQ, k: BK
  };
  const PIECE_CODE = ['', 'wP', 'wN', 'wB', 'wR', 'wQ', 'wK', 'bP', 'bN', 'bB', 'bR', 'bQ', 'bK'];
  const PROMO_MAP = { q: TYPE_Q, r: TYPE_R, b: TYPE_B, n: TYPE_N };
  const TYPE_TO_CHAR = ['', 'p', 'n', 'b', 'r', 'q', 'k'];

  const CASTLE_WK = 1;
  const CASTLE_WQ = 2;
  const CASTLE_BK = 4;
  const CASTLE_BQ = 8;

  const FILES = 'abcdefgh';
  const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

  // Deterministic PRNG (xorshift32) for Zobrist keys (split into hi/lo 32-bit ints)
  let _seed = 0x9e3779b9;
  function rand32() {
    let x = _seed;
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    _seed = x >>> 0;
    return _seed;
  }

  const ZOBRIST_PIECE_HI = new Uint32Array(13 * 64);
  const ZOBRIST_PIECE_LO = new Uint32Array(13 * 64);
  for (let i = 0; i < 13 * 64; i++) {
    ZOBRIST_PIECE_HI[i] = rand32();
    ZOBRIST_PIECE_LO[i] = rand32();
  }
  const ZOBRIST_SIDE_HI = rand32();
  const ZOBRIST_SIDE_LO = rand32();
  const ZOBRIST_CASTLE_HI = new Uint32Array(16);
  const ZOBRIST_CASTLE_LO = new Uint32Array(16);
  for (let i = 0; i < 16; i++) {
    ZOBRIST_CASTLE_HI[i] = rand32();
    ZOBRIST_CASTLE_LO[i] = rand32();
  }
  const ZOBRIST_EP_HI = new Uint32Array(9);
  const ZOBRIST_EP_LO = new Uint32Array(9);
  for (let i = 0; i < 9; i++) {
    ZOBRIST_EP_HI[i] = rand32();
    ZOBRIST_EP_LO[i] = rand32();
  }

  function pieceColor(p) {
    if (p === 0) return null;
    return p <= 6 ? WHITE : BLACK;
  }

  function pieceType(p) {
    if (p === 0) return 0;
    return p <= 6 ? p : p - 6;
  }

  function makePiece(color, type) {
    return color === WHITE ? type : type + 6;
  }

  function sqToAlgebraic(sq) {
    const f = sq & 7;
    const r = 8 - (sq >> 3);
    return FILES[f] + r;
  }

  function algebraicToSq(str) {
    if (!str || str.length < 2) return -1;
    const f = FILES.indexOf(str[0]);
    const r = 8 - parseInt(str[1], 10);
    if (f < 0 || f > 7 || r < 0 || r > 7) return -1;
    return (r << 3) | f;
  }

  const KNIGHT_OFFSETS = [
    [-2, -1], [-2, 1], [-1, -2], [-1, 2],
    [1, -2], [1, 2], [2, -1], [2, 1]
  ];
  const KING_OFFSETS = [
    [-1, -1], [-1, 0], [-1, 1],
    [0, -1],           [0, 1],
    [1, -1],  [1, 0],  [1, 1]
  ];
  const BISHOP_DIRS = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
  const ROOK_DIRS = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  const QUEEN_DIRS = BISHOP_DIRS.concat(ROOK_DIRS);

  class ChessGame {
    constructor(fen) {
      this.board = new Uint8Array(64);
      this.turn = WHITE;
      this.castling = 0;
      this.epSquare = -1;
      this.halfmoveClock = 0;
      this.fullmoveNumber = 1;
      this.kingSq = { w: 60, b: 4 };
      this.hashHi = 0;
      this.hashLo = 0;
      this.history = [];
      this.positionCounts = new Map();
      this.loadFEN(fen || START_FEN);
    }

    loadFEN(fen) {
      this.board.fill(EMPTY);
      this.history = [];
      this.positionCounts.clear();

      const parts = fen.trim().split(/\s+/);
      const rows = parts[0].split('/');
      for (let r = 0; r < 8; r++) {
        let f = 0;
        const row = rows[r];
        for (let i = 0; i < row.length; i++) {
          const ch = row[i];
          if (ch >= '1' && ch <= '8') {
            f += parseInt(ch, 10);
          } else {
            const p = CHAR_TO_PIECE[ch] || EMPTY;
            const sq = (r << 3) | f;
            this.board[sq] = p;
            if (p === WK) this.kingSq.w = sq;
            if (p === BK) this.kingSq.b = sq;
            f++;
          }
        }
      }

      this.turn = (parts[1] === BLACK) ? BLACK : WHITE;
      this.castling = 0;
      const cStr = parts[2] || '-';
      if (cStr.indexOf('K') !== -1) this.castling |= CASTLE_WK;
      if (cStr.indexOf('Q') !== -1) this.castling |= CASTLE_WQ;
      if (cStr.indexOf('k') !== -1) this.castling |= CASTLE_BK;
      if (cStr.indexOf('q') !== -1) this.castling |= CASTLE_BQ;

      this.epSquare = (parts[3] && parts[3] !== '-') ? algebraicToSq(parts[3]) : -1;
      this.halfmoveClock = parts[4] ? parseInt(parts[4], 10) || 0 : 0;
      this.fullmoveNumber = parts[5] ? parseInt(parts[5], 10) || 1 : 1;

      this._computeHash();
      this._recordPosition();
    }

    toFEN() {
      let rows = [];
      for (let r = 0; r < 8; r++) {
        let row = '';
        let empty = 0;
        for (let f = 0; f < 8; f++) {
          const p = this.board[(r << 3) | f];
          if (p === EMPTY) {
            empty++;
          } else {
            if (empty > 0) { row += empty; empty = 0; }
            row += PIECE_CHAR[p];
          }
        }
        if (empty > 0) row += empty;
        rows.push(row);
      }
      let cStr = '';
      if (this.castling & CASTLE_WK) cStr += 'K';
      if (this.castling & CASTLE_WQ) cStr += 'Q';
      if (this.castling & CASTLE_BK) cStr += 'k';
      if (this.castling & CASTLE_BQ) cStr += 'q';
      if (!cStr) cStr = '-';
      const epStr = this.epSquare >= 0 ? sqToAlgebraic(this.epSquare) : '-';
      return `${rows.join('/')} ${this.turn} ${cStr} ${epStr} ${this.halfmoveClock} ${this.fullmoveNumber}`;
    }

    clone() {
      const g = new ChessGame(this.toFEN());
      g.positionCounts = new Map(this.positionCounts);
      return g;
    }

    _computeHash() {
      let hi = 0, lo = 0;
      for (let sq = 0; sq < 64; sq++) {
        const p = this.board[sq];
        if (p !== EMPTY) {
          const idx = p * 64 + sq;
          hi ^= ZOBRIST_PIECE_HI[idx];
          lo ^= ZOBRIST_PIECE_LO[idx];
        }
      }
      if (this.turn === BLACK) {
        hi ^= ZOBRIST_SIDE_HI;
        lo ^= ZOBRIST_SIDE_LO;
      }
      hi ^= ZOBRIST_CASTLE_HI[this.castling];
      lo ^= ZOBRIST_CASTLE_LO[this.castling];
      const epIdx = this.epSquare >= 0 ? (this.epSquare & 7) : 8;
      hi ^= ZOBRIST_EP_HI[epIdx];
      lo ^= ZOBRIST_EP_LO[epIdx];
      this.hashHi = hi >>> 0;
      this.hashLo = lo >>> 0;
    }

    positionKey() {
      return `${this.hashHi.toString(16)}_${this.hashLo.toString(16)}`;
    }

    _recordPosition() {
      const key = this.positionKey();
      this.positionCounts.set(key, (this.positionCounts.get(key) || 0) + 1);
    }

    _unrecordPosition() {
      const key = this.positionKey();
      const cnt = (this.positionCounts.get(key) || 1) - 1;
      if (cnt <= 0) this.positionCounts.delete(key);
      else this.positionCounts.set(key, cnt);
    }

    isSquareAttacked(sq, byColor) {
      const r = sq >> 3;
      const f = sq & 7;
      const isW = byColor === WHITE;

      // Pawns
      const pawn = isW ? WP : BP;
      const pr = isW ? r + 1 : r - 1;
      if (pr >= 0 && pr <= 7) {
        if (f > 0 && this.board[(pr << 3) | (f - 1)] === pawn) return true;
        if (f < 7 && this.board[(pr << 3) | (f + 1)] === pawn) return true;
      }

      // Knights
      const knight = isW ? WN : BN;
      for (let i = 0; i < 8; i++) {
        const nr = r + KNIGHT_OFFSETS[i][0];
        const nf = f + KNIGHT_OFFSETS[i][1];
        if (nr >= 0 && nr <= 7 && nf >= 0 && nf <= 7) {
          if (this.board[(nr << 3) | nf] === knight) return true;
        }
      }

      // King
      const king = isW ? WK : BK;
      for (let i = 0; i < 8; i++) {
        const kr = r + KING_OFFSETS[i][0];
        const kf = f + KING_OFFSETS[i][1];
        if (kr >= 0 && kr <= 7 && kf >= 0 && kf <= 7) {
          if (this.board[(kr << 3) | kf] === king) return true;
        }
      }

      // Bishops & Queens (diagonals)
      const bishop = isW ? WB : BB;
      const queen = isW ? WQ : BQ;
      for (let d = 0; d < 4; d++) {
        const dr = BISHOP_DIRS[d][0], df = BISHOP_DIRS[d][1];
        let cr = r + dr, cf = f + df;
        while (cr >= 0 && cr <= 7 && cf >= 0 && cf <= 7) {
          const p = this.board[(cr << 3) | cf];
          if (p !== EMPTY) {
            if (p === bishop || p === queen) return true;
            break;
          }
          cr += dr; cf += df;
        }
      }

      // Rooks & Queens (orthogonals)
      const rook = isW ? WR : BR;
      for (let d = 0; d < 4; d++) {
        const dr = ROOK_DIRS[d][0], df = ROOK_DIRS[d][1];
        let cr = r + dr, cf = f + df;
        while (cr >= 0 && cr <= 7 && cf >= 0 && cf <= 7) {
          const p = this.board[(cr << 3) | cf];
          if (p !== EMPTY) {
            if (p === rook || p === queen) return true;
            break;
          }
          cr += dr; cf += df;
        }
      }

      return false;
    }

    inCheck(color) {
      const c = color || this.turn;
      const opp = c === WHITE ? BLACK : WHITE;
      return this.isSquareAttacked(this.kingSq[c], opp);
    }

    _generatePseudoMoves(onlyCaptures) {
      const moves = [];
      const side = this.turn;
      const isW = side === WHITE;
      const opp = isW ? BLACK : WHITE;

      for (let sq = 0; sq < 64; sq++) {
        const p = this.board[sq];
        if (p === EMPTY) continue;
        if ((p <= 6) !== isW) continue;

        const type = isW ? p : p - 6;
        const r = sq >> 3;
        const f = sq & 7;

        if (type === TYPE_P) {
          const dir = isW ? -1 : 1;
          const startRow = isW ? 6 : 1;
          const promoRow = isW ? 0 : 7;
          const nr = r + dir;

          // Single push
          if (!onlyCaptures && nr >= 0 && nr <= 7) {
            const fwd = (nr << 3) | f;
            if (this.board[fwd] === EMPTY) {
              if (nr === promoRow) {
                moves.push({ from: sq, to: fwd, piece: p, captured: EMPTY, promo: makePiece(side, TYPE_Q) });
                moves.push({ from: sq, to: fwd, piece: p, captured: EMPTY, promo: makePiece(side, TYPE_R) });
                moves.push({ from: sq, to: fwd, piece: p, captured: EMPTY, promo: makePiece(side, TYPE_B) });
                moves.push({ from: sq, to: fwd, piece: p, captured: EMPTY, promo: makePiece(side, TYPE_N) });
              } else {
                moves.push({ from: sq, to: fwd, piece: p, captured: EMPTY, promo: 0 });
                if (r === startRow) {
                  const dbl = ((r + 2 * dir) << 3) | f;
                  if (this.board[dbl] === EMPTY) {
                    moves.push({ from: sq, to: dbl, piece: p, captured: EMPTY, promo: 0, doublePush: true });
                  }
                }
              }
            }
          } else if (onlyCaptures && nr === promoRow) {
            // Queen promotion push is tactical in quiescence
            const fwd = (nr << 3) | f;
            if (this.board[fwd] === EMPTY) {
              moves.push({ from: sq, to: fwd, piece: p, captured: EMPTY, promo: makePiece(side, TYPE_Q) });
            }
          }

          // Diagonal captures & en passant
          if (nr >= 0 && nr <= 7) {
            for (let df = -1; df <= 1; df += 2) {
              const nf = f + df;
              if (nf < 0 || nf > 7) continue;
              const targetSq = (nr << 3) | nf;
              const target = this.board[targetSq];
              if (target !== EMPTY && (target <= 6) !== isW) {
                if (nr === promoRow) {
                  moves.push({ from: sq, to: targetSq, piece: p, captured: target, promo: makePiece(side, TYPE_Q) });
                  moves.push({ from: sq, to: targetSq, piece: p, captured: target, promo: makePiece(side, TYPE_R) });
                  moves.push({ from: sq, to: targetSq, piece: p, captured: target, promo: makePiece(side, TYPE_B) });
                  moves.push({ from: sq, to: targetSq, piece: p, captured: target, promo: makePiece(side, TYPE_N) });
                } else {
                  moves.push({ from: sq, to: targetSq, piece: p, captured: target, promo: 0 });
                }
              } else if (targetSq === this.epSquare) {
                const capSq = (r << 3) | nf;
                moves.push({ from: sq, to: targetSq, piece: p, captured: this.board[capSq], promo: 0, ep: true, epCapSq: capSq });
              }
            }
          }
        } else if (type === TYPE_N) {
          for (let i = 0; i < 8; i++) {
            const nr = r + KNIGHT_OFFSETS[i][0];
            const nf = f + KNIGHT_OFFSETS[i][1];
            if (nr < 0 || nr > 7 || nf < 0 || nf > 7) continue;
            const to = (nr << 3) | nf;
            const target = this.board[to];
            if (target === EMPTY) {
              if (!onlyCaptures) moves.push({ from: sq, to, piece: p, captured: EMPTY, promo: 0 });
            } else if ((target <= 6) !== isW) {
              moves.push({ from: sq, to, piece: p, captured: target, promo: 0 });
            }
          }
        } else if (type === TYPE_B || type === TYPE_R || type === TYPE_Q) {
          const dirs = type === TYPE_B ? BISHOP_DIRS : (type === TYPE_R ? ROOK_DIRS : QUEEN_DIRS);
          for (let d = 0; d < dirs.length; d++) {
            const dr = dirs[d][0], df = dirs[d][1];
            let cr = r + dr, cf = f + df;
            while (cr >= 0 && cr <= 7 && cf >= 0 && cf <= 7) {
              const to = (cr << 3) | cf;
              const target = this.board[to];
              if (target === EMPTY) {
                if (!onlyCaptures) moves.push({ from: sq, to, piece: p, captured: EMPTY, promo: 0 });
              } else {
                if ((target <= 6) !== isW) {
                  moves.push({ from: sq, to, piece: p, captured: target, promo: 0 });
                }
                break;
              }
              cr += dr; cf += df;
            }
          }
        } else if (type === TYPE_K) {
          for (let i = 0; i < 8; i++) {
            const nr = r + KING_OFFSETS[i][0];
            const nf = f + KING_OFFSETS[i][1];
            if (nr < 0 || nr > 7 || nf < 0 || nf > 7) continue;
            const to = (nr << 3) | nf;
            const target = this.board[to];
            if (target === EMPTY) {
              if (!onlyCaptures) moves.push({ from: sq, to, piece: p, captured: EMPTY, promo: 0 });
            } else if ((target <= 6) !== isW) {
              moves.push({ from: sq, to, piece: p, captured: target, promo: 0 });
            }
          }

          // Castling
          if (!onlyCaptures && !this.isSquareAttacked(sq, opp)) {
            if (isW && sq === 60) {
              if ((this.castling & CASTLE_WK) &&
                  this.board[61] === EMPTY && this.board[62] === EMPTY &&
                  this.board[63] === WR &&
                  !this.isSquareAttacked(61, opp) && !this.isSquareAttacked(62, opp)) {
                moves.push({ from: 60, to: 62, piece: WK, captured: EMPTY, promo: 0, castle: 'K' });
              }
              if ((this.castling & CASTLE_WQ) &&
                  this.board[59] === EMPTY && this.board[58] === EMPTY && this.board[57] === EMPTY &&
                  this.board[56] === WR &&
                  !this.isSquareAttacked(59, opp) && !this.isSquareAttacked(58, opp)) {
                moves.push({ from: 60, to: 58, piece: WK, captured: EMPTY, promo: 0, castle: 'Q' });
              }
            } else if (!isW && sq === 4) {
              if ((this.castling & CASTLE_BK) &&
                  this.board[5] === EMPTY && this.board[6] === EMPTY &&
                  this.board[7] === BR &&
                  !this.isSquareAttacked(5, opp) && !this.isSquareAttacked(6, opp)) {
                moves.push({ from: 4, to: 6, piece: BK, captured: EMPTY, promo: 0, castle: 'k' });
              }
              if ((this.castling & CASTLE_BQ) &&
                  this.board[3] === EMPTY && this.board[2] === EMPTY && this.board[1] === EMPTY &&
                  this.board[0] === BR &&
                  !this.isSquareAttacked(3, opp) && !this.isSquareAttacked(2, opp)) {
                moves.push({ from: 4, to: 2, piece: BK, captured: EMPTY, promo: 0, castle: 'q' });
              }
            }
          }
        }
      }
      return moves;
    }

    _makeMoveFast(move) {
      const undo = {
        move,
        castling: this.castling,
        epSquare: this.epSquare,
        halfmoveClock: this.halfmoveClock,
        fullmoveNumber: this.fullmoveNumber,
        kingW: this.kingSq.w,
        kingB: this.kingSq.b,
        hashHi: this.hashHi,
        hashLo: this.hashLo
      };

      const { from, to, piece, captured, promo, ep, epCapSq, castle, doublePush } = move;
      const isW = this.turn === WHITE;

      // Incremental Zobrist update
      let hi = this.hashHi;
      let lo = this.hashLo;

      // Remove old castling & ep
      hi ^= ZOBRIST_CASTLE_HI[this.castling];
      lo ^= ZOBRIST_CASTLE_LO[this.castling];
      const oldEpIdx = this.epSquare >= 0 ? (this.epSquare & 7) : 8;
      hi ^= ZOBRIST_EP_HI[oldEpIdx];
      lo ^= ZOBRIST_EP_LO[oldEpIdx];

      // Remove piece from 'from'
      hi ^= ZOBRIST_PIECE_HI[piece * 64 + from];
      lo ^= ZOBRIST_PIECE_LO[piece * 64 + from];
      this.board[from] = EMPTY;

      // Remove captured piece
      if (ep) {
        hi ^= ZOBRIST_PIECE_HI[captured * 64 + epCapSq];
        lo ^= ZOBRIST_PIECE_LO[captured * 64 + epCapSq];
        this.board[epCapSq] = EMPTY;
      } else if (captured !== EMPTY) {
        hi ^= ZOBRIST_PIECE_HI[captured * 64 + to];
        lo ^= ZOBRIST_PIECE_LO[captured * 64 + to];
      }

      // Place moved/promoted piece on 'to'
      const placed = promo || piece;
      this.board[to] = placed;
      hi ^= ZOBRIST_PIECE_HI[placed * 64 + to];
      lo ^= ZOBRIST_PIECE_LO[placed * 64 + to];

      if (piece === WK) this.kingSq.w = to;
      else if (piece === BK) this.kingSq.b = to;

      // Castling rook move
      if (castle === 'K') {
        this.board[63] = EMPTY; this.board[61] = WR;
        hi ^= ZOBRIST_PIECE_HI[WR * 64 + 63] ^ ZOBRIST_PIECE_HI[WR * 64 + 61];
        lo ^= ZOBRIST_PIECE_LO[WR * 64 + 63] ^ ZOBRIST_PIECE_LO[WR * 64 + 61];
      } else if (castle === 'Q') {
        this.board[56] = EMPTY; this.board[59] = WR;
        hi ^= ZOBRIST_PIECE_HI[WR * 64 + 56] ^ ZOBRIST_PIECE_HI[WR * 64 + 59];
        lo ^= ZOBRIST_PIECE_LO[WR * 64 + 56] ^ ZOBRIST_PIECE_LO[WR * 64 + 59];
      } else if (castle === 'k') {
        this.board[7] = EMPTY; this.board[5] = BR;
        hi ^= ZOBRIST_PIECE_HI[BR * 64 + 7] ^ ZOBRIST_PIECE_HI[BR * 64 + 5];
        lo ^= ZOBRIST_PIECE_LO[BR * 64 + 7] ^ ZOBRIST_PIECE_LO[BR * 64 + 5];
      } else if (castle === 'q') {
        this.board[0] = EMPTY; this.board[3] = BR;
        hi ^= ZOBRIST_PIECE_HI[BR * 64 + 0] ^ ZOBRIST_PIECE_HI[BR * 64 + 3];
        lo ^= ZOBRIST_PIECE_LO[BR * 64 + 0] ^ ZOBRIST_PIECE_LO[BR * 64 + 3];
      }

      // Update castling rights
      if (from === 60 || to === 60) this.castling &= ~(CASTLE_WK | CASTLE_WQ);
      if (from === 4 || to === 4) this.castling &= ~(CASTLE_BK | CASTLE_BQ);
      if (from === 63 || to === 63) this.castling &= ~CASTLE_WK;
      if (from === 56 || to === 56) this.castling &= ~CASTLE_WQ;
      if (from === 7 || to === 7) this.castling &= ~CASTLE_BK;
      if (from === 0 || to === 0) this.castling &= ~CASTLE_BQ;

      // Update en passant square
      if (doublePush) {
        this.epSquare = isW ? (to + 8) : (to - 8);
      } else {
        this.epSquare = -1;
      }

      // Halfmove & fullmove clocks
      if (piece === WP || piece === BP || captured !== EMPTY) {
        this.halfmoveClock = 0;
      } else {
        this.halfmoveClock++;
      }
      if (!isW) this.fullmoveNumber++;

      // Flip turn
      this.turn = isW ? BLACK : WHITE;
      hi ^= ZOBRIST_SIDE_HI;
      lo ^= ZOBRIST_SIDE_LO;

      hi ^= ZOBRIST_CASTLE_HI[this.castling];
      lo ^= ZOBRIST_CASTLE_LO[this.castling];
      const newEpIdx = this.epSquare >= 0 ? (this.epSquare & 7) : 8;
      hi ^= ZOBRIST_EP_HI[newEpIdx];
      lo ^= ZOBRIST_EP_LO[newEpIdx];

      this.hashHi = hi >>> 0;
      this.hashLo = lo >>> 0;

      return undo;
    }

    _unmakeMoveFast(undo) {
      const { from, to, piece, captured, ep, epCapSq, castle } = undo.move;

      this.turn = this.turn === WHITE ? BLACK : WHITE;
      this.castling = undo.castling;
      this.epSquare = undo.epSquare;
      this.halfmoveClock = undo.halfmoveClock;
      this.fullmoveNumber = undo.fullmoveNumber;
      this.kingSq.w = undo.kingW;
      this.kingSq.b = undo.kingB;
      this.hashHi = undo.hashHi;
      this.hashLo = undo.hashLo;

      this.board[from] = piece;
      if (ep) {
        this.board[to] = EMPTY;
        this.board[epCapSq] = captured;
      } else {
        this.board[to] = captured;
      }

      if (castle === 'K') { this.board[63] = WR; this.board[61] = EMPTY; }
      else if (castle === 'Q') { this.board[56] = WR; this.board[59] = EMPTY; }
      else if (castle === 'k') { this.board[7] = BR; this.board[5] = EMPTY; }
      else if (castle === 'q') { this.board[0] = BR; this.board[3] = EMPTY; }
    }

    getLegalMoves(onlyCaptures) {
      const pseudo = this._generatePseudoMoves(!!onlyCaptures);
      const legal = [];
      const side = this.turn;
      const opp = side === WHITE ? BLACK : WHITE;
      for (let i = 0; i < pseudo.length; i++) {
        const m = pseudo[i];
        const u = this._makeMoveFast(m);
        if (!this.isSquareAttacked(this.kingSq[side], opp)) {
          legal.push(m);
        }
        this._unmakeMoveFast(u);
      }
      return legal;
    }

    getLegalMovesFrom(fromSq) {
      return this.getLegalMoves(false).filter(m => m.from === fromSq);
    }

    moveToUCI(move) {
      let s = sqToAlgebraic(move.from) + sqToAlgebraic(move.to);
      if (move.promo) s += TYPE_TO_CHAR[pieceType(move.promo)];
      return s;
    }

    findLegalMoveByUCI(uci) {
      if (!uci || uci.length < 4) return null;
      const from = algebraicToSq(uci.slice(0, 2));
      const to = algebraicToSq(uci.slice(2, 4));
      const promoChar = uci.length >= 5 ? uci[4].toLowerCase() : '';
      const legal = this.getLegalMoves(false);
      for (let i = 0; i < legal.length; i++) {
        const m = legal[i];
        if (m.from === from && m.to === to) {
          if (!m.promo && !promoChar) return m;
          if (m.promo && (!promoChar && pieceType(m.promo) === TYPE_Q)) return m;
          if (m.promo && TYPE_TO_CHAR[pieceType(m.promo)] === promoChar) return m;
        }
      }
      return null;
    }

    _formatSAN(move, allLegalBefore) {
      if (move.castle === 'K' || move.castle === 'k') return 'O-O';
      if (move.castle === 'Q' || move.castle === 'q') return 'O-O-O';

      const type = pieceType(move.piece);
      let san = '';
      if (type === TYPE_P) {
        if (move.captured !== EMPTY) {
          san += FILES[move.from & 7] + 'x';
        }
        san += sqToAlgebraic(move.to);
        if (move.promo) {
          san += '=' + TYPE_TO_CHAR[pieceType(move.promo)].toUpperCase();
        }
      } else {
        san += TYPE_TO_CHAR[type].toUpperCase();
        // Disambiguation
        const same = allLegalBefore.filter(
          o => o !== move && o.piece === move.piece && o.to === move.to
        );
        if (same.length > 0) {
          const sameFile = same.some(o => (o.from & 7) === (move.from & 7));
          const sameRank = same.some(o => (o.from >> 3) === (move.from >> 3));
          if (!sameFile) san += FILES[move.from & 7];
          else if (!sameRank) san += (8 - (move.from >> 3));
          else san += sqToAlgebraic(move.from);
        }
        if (move.captured !== EMPTY) san += 'x';
        san += sqToAlgebraic(move.to);
      }
      return san;
    }

    makeMove(moveOrUci) {
      let move = moveOrUci;
      if (typeof moveOrUci === 'string') {
        move = this.findLegalMoveByUCI(moveOrUci);
        if (!move) return null;
      }
      const allLegalBefore = this.getLegalMoves(false);
      // Verify legality
      const matched = allLegalBefore.find(
        m => m.from === move.from && m.to === move.to && (m.promo || 0) === (move.promo || 0)
      );
      if (!matched) return null;

      let san = this._formatSAN(matched, allLegalBefore);
      const uci = this.moveToUCI(matched);
      const undo = this._makeMoveFast(matched);
      this._recordPosition();

      const inChk = this.inCheck(this.turn);
      const nextMoves = this.getLegalMoves(false);
      if (inChk) {
        san += nextMoves.length === 0 ? '#' : '+';
      }

      const record = {
        undo,
        move: matched,
        uci,
        san,
        inCheck: inChk,
        fenAfter: this.toFEN()
      };
      this.history.push(record);
      return record;
    }

    undoMove() {
      if (this.history.length === 0) return null;
      const record = this.history.pop();
      this._unrecordPosition();
      this._unmakeMoveFast(record.undo);
      return record;
    }

    isThreefoldRepetition() {
      return (this.positionCounts.get(this.positionKey()) || 0) >= 3;
    }

    isFiftyMoveRule() {
      return this.halfmoveClock >= 100;
    }

    isInsufficientMaterial() {
      let wMinors = [], bMinors = [];
      for (let sq = 0; sq < 64; sq++) {
        const p = this.board[sq];
        if (p === EMPTY || p === WK || p === BK) continue;
        const t = pieceType(p);
        if (t === TYPE_P || t === TYPE_R || t === TYPE_Q) return false;
        const sqColor = ((sq >> 3) + (sq & 7)) & 1;
        if (p <= 6) wMinors.push({ t, sqColor });
        else bMinors.push({ t, sqColor });
      }
      const total = wMinors.length + bMinors.length;
      if (total === 0) return true; // K vs K
      if (total === 1) return true; // K+B vs K or K+N vs K
      if (wMinors.length === 1 && bMinors.length === 1 &&
          wMinors[0].t === TYPE_B && bMinors[0].t === TYPE_B &&
          wMinors[0].sqColor === bMinors[0].sqColor) {
        return true; // K+B vs K+B on same color squares
      }
      return false;
    }

    getStatus() {
      const legal = this.getLegalMoves(false);
      const inChk = this.inCheck(this.turn);
      if (legal.length === 0) {
        if (inChk) {
          return {
            over: true,
            result: this.turn === WHITE ? '0-1' : '1-0',
            winner: this.turn === WHITE ? BLACK : WHITE,
            reason: 'checkmate'
          };
        }
        return { over: true, result: '1/2-1/2', winner: null, reason: 'stalemate' };
      }
      if (this.isThreefoldRepetition()) {
        return { over: true, result: '1/2-1/2', winner: null, reason: 'repetition' };
      }
      if (this.isFiftyMoveRule()) {
        return { over: true, result: '1/2-1/2', winner: null, reason: 'fifty-move' };
      }
      if (this.isInsufficientMaterial()) {
        return { over: true, result: '1/2-1/2', winner: null, reason: 'insufficient' };
      }
      return { over: false, result: '*', winner: null, reason: null, inCheck: inChk };
    }

    getCapturedAndMaterial() {
      // Standard starting counts: P:8, N:2, B:2, R:2, Q:1
      const start = { 1: 8, 2: 2, 3: 2, 4: 2, 5: 1 };
      const countW = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
      const countB = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
      const vals = { 1: 1, 2: 3, 3: 3, 4: 5, 5: 9 };
      let matW = 0, matB = 0;

      for (let sq = 0; sq < 64; sq++) {
        const p = this.board[sq];
        if (p === EMPTY || p === WK || p === BK) continue;
        const t = pieceType(p);
        if (p <= 6) { countW[t]++; matW += vals[t]; }
        else { countB[t]++; matB += vals[t]; }
      }

      // Pieces captured BY White (missing Black pieces) and BY Black (missing White pieces)
      const capturedByWhite = [];
      const capturedByBlack = [];
      const order = [5, 4, 3, 2, 1]; // Q, R, B, N, P
      for (const t of order) {
        for (let i = 0; i < Math.max(0, start[t] - countB[t]); i++) {
          capturedByWhite.push(PIECE_CODE[t + 6]);
        }
        for (let i = 0; i < Math.max(0, start[t] - countW[t]); i++) {
          capturedByBlack.push(PIECE_CODE[t]);
        }
      }
      return {
        capturedByWhite,
        capturedByBlack,
        diffWhite: matW - matB,
        diffBlack: matB - matW
      };
    }

    getUciHistory() {
      return this.history.map(h => h.uci);
    }
  }

  const ChessCore = {
    WHITE, BLACK, EMPTY,
    WP, WN, WB, WR, WQ, WK, BP, BN, BB, BR, BQ, BK,
    TYPE_P, TYPE_N, TYPE_B, TYPE_R, TYPE_Q, TYPE_K,
    PIECE_CHAR, CHAR_TO_PIECE, PIECE_CODE, PROMO_MAP, TYPE_TO_CHAR,
    CASTLE_WK, CASTLE_WQ, CASTLE_BK, CASTLE_BQ,
    START_FEN,
    pieceColor, pieceType, makePiece, sqToAlgebraic, algebraicToSq,
    ChessGame
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = ChessCore;
  } else {
    root.ChessCore = ChessCore;
  }
})(typeof self !== 'undefined' ? self : this);
