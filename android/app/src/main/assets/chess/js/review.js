/**
 * K-Pop Chess — Chess.com-Calibrated Post-Game Review Analyzer
 * Runs non-blocking analysis over completed games using Stockfish 10 WASM (or JS Worker fallback),
 * classifying every ply into the exact 10 Chess.com categories:
 *   brilliant (!!), great (!), best (★), excellent (👍), good (✓),
 *   book (📖), inaccuracy (?!), mistake (?), miss (×), blunder (??)
 * Computes White/Black accuracy %, best-move arrows, and Idol commentary hooks.
 */
(function (root) {
  'use strict';

  const Core = root.ChessCore;
  const Book = root.OpeningBook;
  const MATE_THRESHOLD = 400000;

  // Standard Chess.com sigmoid win-probability curve from centipawns
  function cpToWinProb(cp) {
    if (cp >= MATE_THRESHOLD) return 1.0;
    if (cp <= -MATE_THRESHOLD) return 0.0;
    const clamped = Math.max(-2000, Math.min(2000, cp));
    return 1 / (1 + Math.exp(-0.00368208 * clamped));
  }

  function calcMoveAccuracy(probDrop) {
    const d = Math.max(0, probDrop);
    const acc = 103.1668 * Math.exp(-4.354 * d) - 3.1668;
    return Math.max(0, Math.min(100, acc));
  }

  function isBookMove(uciPrefix, uciMove) {
    if (!Book || !Book.BOOK || uciPrefix.length >= 10) return false;
    const key = uciPrefix.join(' ');
    const list = Book.BOOK[key];
    if (!list) return false;
    return list.some(entry => entry[0] === uciMove);
  }

  function materialSum(game, color) {
    const vals = [0, 1, 3, 3, 5, 9, 0];
    let total = 0;
    const isW = color === Core.WHITE;
    for (let sq = 0; sq < 64; sq++) {
      const p = game.board[sq];
      if (p === 0) continue;
      if ((p <= 6) === isW) total += vals[Core.pieceType(p)];
    }
    return total;
  }

  function formatUciToSan(fenBefore, uci) {
    if (!uci) return '';
    try {
      const g = new Core.ChessGame(fenBefore);
      const rec = g.makeMove(uci);
      return rec ? rec.san : uci;
    } catch (_) {
      return uci;
    }
  }

  /**
   * Analyzes an array of game history records [{ uci, san, move, fenAfter }, ...]
   * Returns a complete review object with per-ply classifications, arrows & accuracy.
   */
  async function analyzeGame(history, aiBridge, onProgress, isCancelledFn) {
    const total = history.length;
    if (total === 0) return null;

    // Build all FENs: fens[0] = start position, fens[i+1] = after ply i
    const fens = [Core.START_FEN];
    for (let i = 0; i < total; i++) {
      fens.push(history[i].fenAfter);
    }

    // Evaluate each position sequentially through the single-thread Worker (non-blocking UI)
    const evals = new Array(total + 1);
    const uciSoFar = [];

    for (let i = 0; i <= total; i++) {
      if (isCancelledFn && isCancelledFn()) return null;

      // Skip engine search on known early book plies (fast-path on RK3528!)
      if (i > 0 && i < total && isBookMove(uciSoFar.slice(0, i - 1), history[i - 1].uci) &&
          isBookMove(uciSoFar.slice(0, i), history[i].uci)) {
        evals[i] = {
          bestUci: history[i].uci,
          whiteCp: 15,
          secondUci: null,
          secondWhiteCp: null,
          skippedBook: true
        };
      } else if (i === total) {
        // Final position: check mate/draw directly to avoid unnecessary search
        const endGame = new Core.ChessGame(fens[i]);
        const st = endGame.getStatus();
        if (st.over) {
          const cp = st.winner === Core.WHITE ? 500000 : (st.winner === Core.BLACK ? -500000 : 0);
          evals[i] = { bestUci: null, whiteCp: cp, secondUci: null, secondWhiteCp: null };
        } else {
          evals[i] = await aiBridge.analyzeForReview(fens[i]) || { bestUci: null, whiteCp: 0 };
        }
      } else {
        evals[i] = await aiBridge.analyzeForReview(fens[i]) || { bestUci: null, whiteCp: 0 };
      }

      if (i < total) uciSoFar.push(history[i].uci);
      if (onProgress) onProgress(i + 1, total + 1);
    }

    if (isCancelledFn && isCancelledFn()) return null;

    const plies = [];
    const accWhite = [];
    const accBlack = [];
    const countsWhite = {};
    const countsBlack = {};
    const allCats = ['brilliant', 'great', 'best', 'excellent', 'good', 'book', 'inaccuracy', 'mistake', 'miss', 'blunder'];
    allCats.forEach(c => { countsWhite[c] = 0; countsBlack[c] = 0; });

    const replay = new Core.ChessGame();

    for (let i = 0; i < total; i++) {
      const rec = history[i];
      const mover = (i % 2 === 0) ? Core.WHITE : Core.BLACK;
      const sign = mover === Core.WHITE ? 1 : -1;
      const prefix = history.slice(0, i).map(h => h.uci);

      const beforeEval = evals[i] || { whiteCp: 0 };
      const afterEval = evals[i + 1] || { whiteCp: 0 };

      const moverCpBefore = (beforeEval.whiteCp || 0) * sign;
      const moverCpAfter = (afterEval.whiteCp || 0) * sign;
      const probBefore = cpToWinProb(moverCpBefore);
      const probAfter = cpToWinProb(moverCpAfter);
      const probDrop = Math.max(0, probBefore - probAfter);

      const bestUci = beforeEval.bestUci || rec.uci;
      const bestSan = formatUciToSan(fens[i], bestUci);
      const secondUci = beforeEval.secondUci || null;
      const secondProb = (typeof beforeEval.secondWhiteCp === 'number')
        ? cpToWinProb(beforeEval.secondWhiteCp * sign)
        : null;

      // Detect sacrifice on board (for Brilliant detection)
      const matBeforeSelf = materialSum(replay, mover);
      const opp = mover === Core.WHITE ? Core.BLACK : Core.WHITE;
      const movedObj = replay.makeMove(rec.uci);
      const destSq = movedObj ? movedObj.move.to : rec.move.to;
      const movedPieceVal = [0, 1, 3, 3, 5, 9, 0][Core.pieceType(rec.move.piece)];
      const capturedVal = [0, 1, 3, 3, 5, 9, 0][Core.pieceType(rec.move.captured || 0)];
      const isEnPriseSacrifice =
        movedPieceVal >= 3 &&
        capturedVal < movedPieceVal &&
        replay.isSquareAttacked(destSq, opp) &&
        matBeforeSelf >= 8;

      let classification = 'good';
      const bookHit = isBookMove(prefix, rec.uci);

      if (bookHit) {
        classification = 'book';
      } else if (rec.uci === bestUci || probDrop <= 0.012) {
        if (isEnPriseSacrifice && probAfter >= 0.56 && (secondProb === null || (probBefore - secondProb) >= 0.06)) {
          classification = 'brilliant';
        } else if (secondProb !== null && (probBefore - secondProb) >= 0.14 && probBefore >= 0.30) {
          classification = 'great';
        } else {
          classification = 'best';
        }
      } else if (probDrop <= 0.035) {
        classification = 'excellent';
      } else if (probDrop <= 0.075) {
        classification = 'good';
      } else if (probBefore >= 0.65 && probDrop >= 0.13 && probAfter >= 0.35) {
        classification = 'miss';
      } else if (probDrop <= 0.13) {
        classification = 'inaccuracy';
      } else if (probDrop <= 0.23) {
        classification = 'mistake';
      } else {
        classification = 'blunder';
      }

      const moveAcc = bookHit ? 100 : calcMoveAccuracy(probDrop);
      if (mover === Core.WHITE) {
        accWhite.push(moveAcc);
        countsWhite[classification]++;
      } else {
        accBlack.push(moveAcc);
        countsBlack[classification]++;
      }

      // Build suggested better-move arrows (Chess.com style)
      const suggestArrows = [];
      const showBetter = ['inaccuracy', 'mistake', 'miss', 'blunder', 'good'].includes(classification) &&
        bestUci && bestUci !== rec.uci;
      if (showBetter) {
        const bf = Core.algebraicToSq(bestUci.slice(0, 2));
        const bt = Core.algebraicToSq(bestUci.slice(2, 4));
        if (bf >= 0 && bt >= 0) {
          suggestArrows.push({ from: bf, to: bt, kind: 'best' });
        }
      }
      // Also show a subtle secondary strong alternative if it's close to best and different from played
      if (showBetter && secondUci && secondUci !== rec.uci && secondUci !== bestUci &&
          secondProb !== null && (probBefore - secondProb) <= 0.045) {
        const sf = Core.algebraicToSq(secondUci.slice(0, 2));
        const st = Core.algebraicToSq(secondUci.slice(2, 4));
        if (sf >= 0 && st >= 0) {
          suggestArrows.push({ from: sf, to: st, kind: 'alt' });
        }
      }

      plies.push({
        ply: i + 1,
        moveNumber: Math.floor(i / 2) + 1,
        mover,
        uci: rec.uci,
        san: rec.san,
        from: rec.move.from,
        to: rec.move.to,
        move: rec.move,
        fenBefore: fens[i],
        fenAfter: fens[i + 1],
        whiteCpAfter: afterEval.whiteCp || 0,
        classification,
        bestUci,
        bestSan,
        suggestArrows
      });
    }

    const avg = (arr) => arr.length ? Math.round((arr.reduce((a, b) => a + b, 0) / arr.length) * 10) / 10 : 100;

    return {
      startFen: Core.START_FEN,
      plies,
      accuracyWhite: avg(accWhite),
      accuracyBlack: avg(accBlack),
      countsWhite,
      countsBlack
    };
  }

  root.ChessReview = {
    analyzeGame,
    cpToWinProb
  };
})(typeof self !== 'undefined' ? self : this);
