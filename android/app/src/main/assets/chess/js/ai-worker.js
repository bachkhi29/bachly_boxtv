/**
 * K-Pop Chess — Fallback Pure-JS AI Web Worker
 * Runs off the main UI thread so D-Pad navigation and animations stay 60fps.
 */
importScripts('chess-core.js', 'opening-book.js', 'js-engine.js');

const searcher = new self.JsEngine.Searcher();

self.onmessage = function (e) {
  const msg = e.data || {};
  if (msg.type === 'bestmove') {
    const res = searcher.searchBest(msg.fen, msg.uciHistory || [], msg.elo || 1350, msg.timeMs);
    self.postMessage({
      type: 'bestmove',
      reqId: msg.reqId,
      uci: res.uci,
      whiteCp: res.scoreCp,
      depth: res.depth,
      fromBook: !!res.fromBook
    });
  } else if (msg.type === 'eval') {
    const res = searcher.quickEval(msg.fen, msg.depth || 3, msg.timeMs || 260);
    self.postMessage({
      type: 'eval',
      reqId: msg.reqId,
      bestUci: res.bestUci,
      whiteCp: res.whiteCp
    });
  }
};
