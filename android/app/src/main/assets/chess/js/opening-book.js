/**
 * K-Pop Chess — Diverse Classical & Modern Opening Book
 * Indexed by UCI move prefix ("e2e4 e7e5 g1f3") so both Stockfish & JS engine
 * can play varied, natural openings calibrated by Idol Elo tier.
 */
(function (root) {
  'use strict';

  // Format: "move1 move2 ...": [[uci, weight], ...]
  const BOOK = {
    // Move 1 (White)
    '': [
      ['e2e4', 38], ['d2d4', 32], ['c2c4', 16], ['g1f3', 14]
    ],
    // Responses to 1.e4
    'e2e4': [
      ['e7e5', 34], ['c7c5', 30], ['e7e6', 16], ['c7c6', 14], ['d7d6', 6]
    ],
    // Responses to 1.d4
    'd2d4': [
      ['d7d5', 36], ['g8f6', 36], ['e7e6', 14], ['f7f5', 6], ['d7d6', 8]
    ],
    // Responses to 1.c4
    'c2c4': [
      ['e7e5', 32], ['g8f6', 30], ['c7c5', 22], ['e7e6', 16]
    ],
    // Responses to 1.Nf3
    'g1f3': [
      ['d7d5', 34], ['g8f6', 34], ['c7c5', 18], ['e7e6', 14]
    ],

    // 1.e4 e5
    'e2e4 e7e5': [
      ['g1f3', 64], ['f1c4', 18], ['b1c3', 12], ['f2f4', 6]
    ],
    'e2e4 e7e5 g1f3': [
      ['b8c6', 68], ['g8f6', 24], ['d7d6', 8]
    ],
    'e2e4 e7e5 g1f3 b8c6': [
      ['f1b5', 38], ['f1c4', 38], ['d2d4', 16], ['b1c3', 8]
    ],
    // Ruy Lopez
    'e2e4 e7e5 g1f3 b8c6 f1b5': [
      ['a7a6', 54], ['g8f6', 30], ['f8c5', 10], ['d7d6', 6]
    ],
    'e2e4 e7e5 g1f3 b8c6 f1b5 a7a6': [
      ['b5a4', 78], ['b5c6', 22]
    ],
    'e2e4 e7e5 g1f3 b8c6 f1b5 a7a6 b5a4': [
      ['g8f6', 72], ['b7b5', 16], ['d7d6', 12]
    ],
    'e2e4 e7e5 g1f3 b8c6 f1b5 a7a6 b5a4 g8f6': [
      ['e1g1', 74], ['d2d3', 16], ['b1c3', 10]
    ],
    'e2e4 e7e5 g1f3 b8c6 f1b5 a7a6 b5a4 g8f6 e1g1': [
      ['f8e7', 65], ['b7b5', 20], ['f6e4', 15]
    ],
    // Italian Game
    'e2e4 e7e5 g1f3 b8c6 f1c4': [
      ['f8c5', 52], ['g8f6', 40], ['f8e7', 8]
    ],
    'e2e4 e7e5 g1f3 b8c6 f1c4 f8c5': [
      ['c2c3', 42], ['d2d3', 32], ['e1g1', 16], ['b2b4', 10]
    ],
    'e2e4 e7e5 g1f3 b8c6 f1c4 f8c5 c2c3': [
      ['g8f6', 78], ['d7d6', 22]
    ],
    'e2e4 e7e5 g1f3 b8c6 f1c4 f8c5 c2c3 g8f6': [
      ['d2d3', 52], ['d2d4', 48]
    ],
    'e2e4 e7e5 g1f3 b8c6 f1c4 g8f6': [
      ['d2d3', 46], ['f3g5', 32], ['d2d4', 22]
    ],
    'e2e4 e7e5 g1f3 b8c6 f1c4 g8f6 d2d3': [
      ['f8c5', 56], ['f8e7', 30], ['h7h6', 14]
    ],
    // Scotch
    'e2e4 e7e5 g1f3 b8c6 d2d4': [
      ['e5d4', 90], ['d7d6', 10]
    ],
    'e2e4 e7e5 g1f3 b8c6 d2d4 e5d4': [
      ['f3d4', 82], ['f1c4', 18]
    ],
    'e2e4 e7e5 g1f3 b8c6 d2d4 e5d4 f3d4': [
      ['g8f6', 50], ['f8c5', 42], ['d8h4', 8]
    ],
    // Petrov
    'e2e4 e7e5 g1f3 g8f6': [
      ['f3e5', 60], ['b1c3', 24], ['d2d4', 16]
    ],
    'e2e4 e7e5 g1f3 g8f6 f3e5': [
      ['d7d6', 88], ['b8c6', 12]
    ],
    'e2e4 e7e5 g1f3 g8f6 f3e5 d7d6': [
      ['e5f3', 92], ['e5d3', 8]
    ],
    'e2e4 e7e5 g1f3 g8f6 f3e5 d7d6 e5f3': [
      ['f6e4', 95]
    ],

    // Sicilian Defense
    'e2e4 c7c5': [
      ['g1f3', 62], ['b1c3', 20], ['c2c3', 18]
    ],
    'e2e4 c7c5 g1f3': [
      ['d7d6', 44], ['b8c6', 32], ['e7e6', 24]
    ],
    'e2e4 c7c5 g1f3 d7d6': [
      ['d2d4', 72], ['f1b5', 28]
    ],
    'e2e4 c7c5 g1f3 d7d6 d2d4': [
      ['c5d4', 96]
    ],
    'e2e4 c7c5 g1f3 d7d6 d2d4 c5d4': [
      ['f3d4', 94], ['d1d4', 6]
    ],
    'e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4': [
      ['g8f6', 88], ['a7a6', 12]
    ],
    'e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4 g8f6': [
      ['b1c3', 86], ['f2f3', 14]
    ],
    'e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4 g8f6 b1c3': [
      ['a7a6', 45], ['g7g6', 30], ['b8c6', 25]
    ],
    'e2e4 c7c5 g1f3 b8c6': [
      ['d2d4', 66], ['f1b5', 34]
    ],
    'e2e4 c7c5 g1f3 b8c6 d2d4': [
      ['c5d4', 95]
    ],
    'e2e4 c7c5 g1f3 b8c6 d2d4 c5d4': [
      ['f3d4', 96]
    ],
    'e2e4 c7c5 g1f3 b8c6 d2d4 c5d4 f3d4': [
      ['g8f6', 46], ['e7e5', 30], ['g7g6', 24]
    ],
    'e2e4 c7c5 c2c3': [
      ['g8f6', 55], ['d7d5', 45]
    ],

    // French Defense
    'e2e4 e7e6': [
      ['d2d4', 82], ['d2d3', 18]
    ],
    'e2e4 e7e6 d2d4': [
      ['d7d5', 96]
    ],
    'e2e4 e7e6 d2d4 d7d5': [
      ['b1c3', 38], ['e4e5', 32], ['b1d2', 20], ['e4d5', 10]
    ],
    'e2e4 e7e6 d2d4 d7d5 e4e5': [
      ['c7c5', 92]
    ],
    'e2e4 e7e6 d2d4 d7d5 e4e5 c7c5': [
      ['c2c3', 88]
    ],
    'e2e4 e7e6 d2d4 d7d5 b1c3': [
      ['g8f6', 54], ['f8b4', 46]
    ],

    // Caro-Kann
    'e2e4 c7c6': [
      ['d2d4', 84], ['b1c3', 16]
    ],
    'e2e4 c7c6 d2d4': [
      ['d7d5', 96]
    ],
    'e2e4 c7c6 d2d4 d7d5': [
      ['b1c3', 38], ['e4e5', 38], ['e4d5', 24]
    ],
    'e2e4 c7c6 d2d4 d7d5 e4e5': [
      ['c8f5', 66], ['c6c5', 34]
    ],
    'e2e4 c7c6 d2d4 d7d5 b1c3': [
      ['d5e4', 94]
    ],
    'e2e4 c7c6 d2d4 d7d5 b1c3 d5e4': [
      ['c3e4', 96]
    ],
    'e2e4 c7c6 d2d4 d7d5 b1c3 d5e4 c3e4': [
      ['c8f5', 56], ['b8d7', 30], ['g8f6', 14]
    ],

    // Queen's Gambit & London
    'd2d4 d7d5': [
      ['c2c4', 60], ['c1f4', 26], ['g1f3', 14]
    ],
    'd2d4 d7d5 c2c4': [
      ['e7e6', 50], ['c7c6', 36], ['d5c4', 14]
    ],
    'd2d4 d7d5 c2c4 e7e6': [
      ['b1c3', 58], ['g1f3', 42]
    ],
    'd2d4 d7d5 c2c4 e7e6 b1c3': [
      ['g8f6', 76], ['f8e7', 24]
    ],
    'd2d4 d7d5 c2c4 e7e6 b1c3 g8f6': [
      ['c4d5', 42], ['c1g5', 38], ['g1f3', 20]
    ],
    'd2d4 d7d5 c2c4 c7c6': [
      ['g1f3', 56], ['b1c3', 44]
    ],
    'd2d4 d7d5 c2c4 c7c6 g1f3': [
      ['g8f6', 84], ['e7e6', 16]
    ],
    'd2d4 d7d5 c1f4': [
      ['g8f6', 56], ['c7c5', 24], ['e7e6', 20]
    ],
    'd2d4 d7d5 c1f4 g8f6': [
      ['e2e3', 74], ['g1f3', 26]
    ],
    'd2d4 d7d5 c1f4 g8f6 e2e3': [
      ['c7c5', 48], ['e7e6', 32], ['c8f5', 20]
    ],

    // Indian Defenses (1.d4 Nf6)
    'd2d4 g8f6': [
      ['c2c4', 62], ['c1f4', 20], ['g1f3', 18]
    ],
    'd2d4 g8f6 c2c4': [
      ['e7e6', 44], ['g7g6', 40], ['c7c5', 16]
    ],
    'd2d4 g8f6 c2c4 e7e6': [
      ['b1c3', 52], ['g1f3', 48]
    ],
    'd2d4 g8f6 c2c4 e7e6 b1c3': [
      ['f8b4', 66], ['d7d5', 34]
    ],
    'd2d4 g8f6 c2c4 g7g6': [
      ['b1c3', 76], ['g1f3', 24]
    ],
    'd2d4 g8f6 c2c4 g7g6 b1c3': [
      ['f8g7', 66], ['d7d5', 34]
    ],
    'd2d4 g8f6 c2c4 g7g6 b1c3 f8g7': [
      ['e2e4', 82], ['g1f3', 18]
    ],
    'd2d4 g8f6 c2c4 g7g6 b1c3 f8g7 e2e4': [
      ['d7d6', 92]
    ],
    'd2d4 g8f6 c2c4 g7g6 b1c3 f8g7 e2e4 d7d6': [
      ['g1f3', 60], ['f2f3', 20], ['f1e2', 20]
    ],

    // English
    'c2c4 e7e5': [
      ['b1c3', 66], ['g2g3', 34]
    ],
    'c2c4 e7e5 b1c3': [
      ['g8f6', 54], ['b8c6', 30], ['f8b4', 16]
    ],
    'c2c4 g8f6': [
      ['b1c3', 56], ['g1f3', 44]
    ]
  };

  function pickBookMove(uciHistory, elo) {
    // Low Elo bots only occasionally use book on first 1-2 moves so games stay natural
    const maxPly =
      elo <= 450 ? 2 :
      elo <= 800 ? 4 :
      elo <= 1100 ? 5 :
      elo <= 1400 ? 7 :
      elo <= 1700 ? 9 : 12;

    if (uciHistory.length >= maxPly) return null;
    if (elo <= 450 && Math.random() > 0.35) return null;
    if (elo <= 800 && Math.random() > 0.65) return null;

    const key = uciHistory.join(' ');
    const entries = BOOK[key];
    if (!entries || entries.length === 0) return null;

    let total = 0;
    for (let i = 0; i < entries.length; i++) total += entries[i][1];
    let r = Math.random() * total;
    for (let i = 0; i < entries.length; i++) {
      r -= entries[i][1];
      if (r <= 0) return entries[i][0];
    }
    return entries[0][0];
  }

  const OpeningBook = { BOOK, pickBookMove };
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = OpeningBook;
  } else {
    root.OpeningBook = OpeningBook;
  }
})(typeof self !== 'undefined' ? self : this);
