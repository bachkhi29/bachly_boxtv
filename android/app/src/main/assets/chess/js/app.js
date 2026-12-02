/**
 * K-Pop Chess — TV & Desktop Hybrid Application Controller (v1.4 60fps GPU Edition)
 * - Persistent GPU Piece Layer (smooth 235ms translate3d glide, synchronized Castling & Undo reverse-glide,
 *   capture dissolve + ripple FX, king-check shake, zero 64-square innerHTML thrashing on RK3528)
 * - Chess.com Post-Game Review Mode (10 exact Chess.com badges, green/blue better-move arrows,
 *   accuracy %, and authentic real-life Idol coach commentary on every single ply)
 * - Dual Auto-Switching Controls: Android TV Remote D-Pad + Mouse (Drag & Drop, Right-Click Arrows)
 */
(function () {
  'use strict';

  const Core = window.ChessCore;
  const Themes = window.ChessThemes;
  const Idols = window.ChessIdols;
  const Audio = window.ChessAudio;
  const Review = window.ChessReview;
  const AI = new window.AIBridge();

  const STORAGE_KEY = 'kpop_chess_tv_state_v1';
  const HOLD_UNDO_MS = 2000;
  const HOLD_SHOW_DELAY_MS = 220;
  const LONG_THINK_MS = 18000;
  const GLIDE_DEFER_MS = 245;

  // =========================================================================
  // PERSISTENT PREFERENCES
  // =========================================================================
  const prefs = loadPrefs();

  function loadPrefs() {
    const defaults = {
      idolId: 'ian',
      boardTheme: 'tournament',
      pieceSet: 'neo',
      sidePref: 'w',
      timeControl: 'unlimited',
      showEval: true,
      muted: false,
      beatenIdols: []
    };
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaults;
      const parsed = JSON.parse(raw);
      return Object.assign(defaults, parsed, {
        beatenIdols: Array.isArray(parsed.beatenIdols) ? parsed.beatenIdols : []
      });
    } catch (_) {
      return defaults;
    }
  }

  function savePrefs() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    } catch (_) {}
  }

  // =========================================================================
  // RUNTIME STATE
  // =========================================================================
  const state = {
    game: new Core.ChessGame(),
    playerColor: Core.WHITE,
    flipped: false,
    inputMode: 'dpad',
    focusZone: 'board', // 'board' | 'actions' | 'promo' | 'menu' | 'gameover' | 'review' | 'analyze' | 'summary'
    cursorSq: 52,
    actionIdx: 0,
    selectedSq: -1,
    legalFromSelected: [],
    lastMove: null,
    hintArrow: null,
    userMarks: new Set(),
    userArrows: [],
    aiThinking: false,
    gameOver: false,
    pendingPromo: null,
    evalWhiteCp: 0,
    quietMovesSinceTalk: 0,
    endgameAnnounced: false,

    // Clocks
    clockEnabled: false,
    clockW: 600,
    clockB: 600,
    clockInc: 0,
    clockTimer: null,

    // Long-think timer (>18s)
    thinkTimer: null,
    thinkSpokenThisTurn: false,

    // Long-press OK Undo state (anti-repeat & post-undo release suppression)
    okHolding: false,
    okHoldStart: 0,
    okHoldRaf: 0,
    okHoldFired: false,
    suppressOkUntil: 0,

    // Mouse Drag & Right-Drag state
    drag: null,
    rightDragFrom: -1,

    // Menu & Overlays
    menuTab: 'match',
    menuFocusEl: null,
    gameoverFocusIdx: 0,
    summaryFocusIdx: 0,
    speechTimer: null,
    toastTimer: null,

    // Post-Game Review State
    reviewActive: false,
    reviewData: null,
    reviewPly: 0,        // 0 = start pos, 1..N = after ply i
    reviewFocusIdx: 1,   // 0: prev, 1: next, 2: summary, 3: exit
    reviewCancelled: false
  };

  // =========================================================================
  // DOM REFERENCES
  // =========================================================================
  const $ = (id) => document.getElementById(id);
  const dom = {
    stage: $('tv-stage'),
    board: $('board'),
    pieceLayer: $('piece-layer'),
    fxLayer: $('fx-layer'),
    arrowsSvg: $('board-arrows'),
    reviewBadgePin: $('review-badge-pin'),
    dpadCursor: $('dpad-cursor'),
    evalBar: $('eval-bar'),
    evalFillWhite: $('eval-fill-white'),
    evalTop: $('eval-label-top'),
    evalBottom: $('eval-label-bottom'),

    topAvatar: $('idol-avatar-top'),
    topThinkDot: $('idol-think-dot'),
    topName: $('top-name'),
    topElo: $('top-elo'),
    topAccPill: $('top-acc-pill'),
    topCaptured: $('top-captured'),
    clockTop: $('clock-top'),

    playerSidePill: $('player-side-pill'),
    bottomAccPill: $('bottom-acc-pill'),
    turnBadge: $('turn-badge'),
    bottomCaptured: $('bottom-captured'),
    clockBottom: $('clock-bottom'),

    playControls: $('play-controls'),
    btnUndo: $('btn-undo'),
    btnHint: $('btn-hint'),
    btnMenu: $('btn-menu'),

    reviewControls: $('review-controls'),
    revPlyCounter: $('rev-ply-counter'),
    revCardIcon: $('rev-card-icon'),
    revMoveSan: $('rev-move-san'),
    revMoveClass: $('rev-move-class'),
    revBestHint: $('rev-best-hint'),
    revBtnPrev: $('rev-btn-prev'),
    revBtnNext: $('rev-btn-next'),
    revBtnSummary: $('rev-btn-summary'),
    revBtnExit: $('rev-btn-exit'),

    idolPanelName: $('idol-panel-name'),
    idolPanelTier: $('idol-panel-tier'),
    idolPanelElo: $('idol-panel-elo'),
    idolBeatenBadge: $('idol-beaten-badge'),
    ladderPill: $('ladder-progress-pill'),
    idolStandee: $('idol-standee'),
    idolSpeech: $('idol-speech'),

    dragGhost: $('drag-ghost'),
    holdHud: $('hold-undo-hud'),
    holdRingFg: $('hold-ring-fg'),
    holdPct: $('hold-pct'),

    promoOverlay: $('promo-overlay'),
    promoOptions: $('promo-options'),

    gameoverOverlay: $('gameover-overlay'),
    gameoverBadge: $('gameover-badge'),
    gameoverTitle: $('gameover-title'),
    gameoverReason: $('gameover-reason'),
    goReview: $('go-btn-review'),
    goNextIdol: $('go-btn-next-idol'),
    goRematch: $('go-btn-rematch'),
    goIdols: $('go-btn-idols'),
    goClose: $('go-btn-close'),

    analyzeOverlay: $('analyze-overlay'),
    analyzeSub: $('analyze-subtitle'),
    analyzeFill: $('analyze-bar-fill'),
    analyzeCancel: $('analyze-btn-cancel'),

    summaryOverlay: $('summary-overlay'),
    summaryMatchLabel: $('summary-match-label'),
    sumAccPlayer: $('sum-acc-player'),
    sumAccIdol: $('sum-acc-idol'),
    sumIdolName: $('sum-idol-name'),
    summaryRows: $('summary-rows'),
    sumBtnStep: $('sum-btn-step'),
    sumBtnRematch: $('sum-btn-rematch'),

    menuOverlay: $('menu-overlay'),
    menuClose: $('btn-menu-close'),
    menuStartNew: $('menu-start-new'),
    menuReviewGame: $('menu-review-game'),
    menuResign: $('menu-resign'),
    menuExitTv: $('menu-exit-tv'),
    idolGrid: $('idol-grid'),
    boardThemeGrid: $('board-theme-grid'),
    pieceSetGrid: $('piece-set-grid'),
    toggleEval: $('toggle-eval'),
    valEval: $('val-eval'),
    toggleSound: $('toggle-sound'),
    valSound: $('val-sound'),
    engineStatusText: $('engine-status-text'),
    engineStatusPill: $('engine-status-pill'),
    toast: $('toast')
  };

  const actionBtns = [dom.btnUndo, dom.btnHint, dom.btnMenu];
  const reviewBtns = [dom.revBtnPrev, dom.revBtnNext, dom.revBtnSummary, dom.revBtnExit];
  const squareEls = new Array(64);
  const pieceNodesBySq = new Map(); // sq (0..63) -> { el, img, piece }

  // =========================================================================
  // COORDINATE & BOARD HELPERS
  // =========================================================================
  function sqToVisual(sq) {
    const r = sq >> 3;
    const f = sq & 7;
    return state.flipped ? { vr: 7 - r, vc: 7 - f } : { vr: r, vc: f };
  }

  function visualToSq(vr, vc) {
    const r = state.flipped ? 7 - vr : vr;
    const f = state.flipped ? 7 - vc : vc;
    return (r << 3) | f;
  }

  function isPlayerTurn() {
    return !state.reviewActive && !state.gameOver && !state.aiThinking && state.game.turn === state.playerColor;
  }

  function showToast(msg) {
    dom.toast.textContent = msg;
    dom.toast.classList.remove('hidden');
    clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(() => dom.toast.classList.add('hidden'), 2200);
  }

  // =========================================================================
  // THEME & SETTINGS
  // =========================================================================
  function applyBoardTheme(themeId) {
    const t = Themes.getBoardTheme(themeId);
    const rootStyle = document.documentElement.style;
    rootStyle.setProperty('--sq-light-bg', t.lightBg);
    rootStyle.setProperty('--sq-dark-bg', t.darkBg);
    rootStyle.setProperty('--sq-light-color', t.lightColor);
    rootStyle.setProperty('--sq-dark-color', t.darkColor);
    rootStyle.setProperty('--coord-light', t.coordLight);
    rootStyle.setProperty('--coord-dark', t.coordDark);
    rootStyle.setProperty('--frame-bg', t.frameBg);
    rootStyle.setProperty('--frame-border', t.frameBorder);
    rootStyle.setProperty('--last-light', t.lastMoveLight);
    rootStyle.setProperty('--last-dark', t.lastMoveDark);
  }

  function applySettingsUI() {
    Audio.setMuted(prefs.muted);
    const showEvalNow = prefs.showEval || state.reviewActive;
    dom.evalBar.classList.toggle('hidden', !showEvalNow);
    dom.stage.classList.toggle('eval-hidden', !showEvalNow);
    dom.valEval.textContent = prefs.showEval ? 'Đang bật' : 'Đang tắt';
    dom.valEval.classList.toggle('on', prefs.showEval);
    dom.valSound.textContent = prefs.muted ? 'Đang tắt' : 'Đang bật';
    dom.valSound.classList.toggle('on', !prefs.muted);

    if (window.AndroidChess && typeof window.AndroidChess.exitApp === 'function') {
      dom.menuExitTv.classList.remove('hidden');
    }
  }

  // =========================================================================
  // IDOL STAGE, PRELOAD & SPEECH BUBBLE
  // =========================================================================
  let currentPose = '';

  function renderIdolMeta() {
    const idol = Idols.getIdol(prefs.idolId);
    Idols.preloadIdolAssets(idol.id);

    dom.topName.textContent = idol.name;
    dom.topElo.textContent = `${idol.elo} Elo`;
    dom.idolPanelName.textContent = idol.name;
    dom.idolPanelTier.textContent = idol.tier;
    dom.idolPanelElo.textContent = `${idol.elo} Elo`;

    const beatenCount = prefs.beatenIdols.length;
    dom.ladderPill.textContent = `${beatenCount} / 8 Idol`;
    dom.idolBeatenBadge.classList.toggle('hidden', !prefs.beatenIdols.includes(idol.id));

    const fallbackSvg = Idols.getFallbackPortraitSVG(idol);
    dom.topAvatar.onerror = () => { dom.topAvatar.src = fallbackSvg; };
    dom.topAvatar.src = Idols.getPortraitUrl(idol.id, 'avatar');
  }

  function setIdolPose(pose) {
    const idol = Idols.getIdol(prefs.idolId);
    const key = `${idol.id}_${pose}`;
    if (currentPose === key) return;
    currentPose = key;

    const url = Idols.getPortraitUrl(idol.id, pose);
    const fallbackSvg = Idols.getFallbackPortraitSVG(idol);
    dom.idolStandee.classList.add('swapping');
    const img = new Image();
    img.onload = () => {
      dom.idolStandee.src = url;
      dom.idolStandee.classList.remove('swapping');
    };
    img.onerror = () => {
      dom.idolStandee.src = fallbackSvg;
      dom.idolStandee.classList.remove('swapping');
    };
    img.src = url;
  }

  function setSpeechText(text, pose) {
    if (pose) setIdolPose(pose);
    dom.idolSpeech.classList.add('speech-fade');
    clearTimeout(state.speechTimer);
    state.speechTimer = setTimeout(() => {
      dom.idolSpeech.textContent = text;
      dom.idolSpeech.classList.remove('speech-fade');
    }, 120);
  }

  function idolSpeak(eventName, pose) {
    setSpeechText(Idols.getLine(prefs.idolId, eventName), pose);
  }

  // =========================================================================
  // STATIC 64-SQUARE BOARD + PERSISTENT GPU PIECE LAYER (ZERO INNERHTML THRASH)
  // =========================================================================
  function buildBoardDOM() {
    dom.board.innerHTML = '';
    for (let vr = 0; vr < 8; vr++) {
      for (let vc = 0; vc < 8; vc++) {
        const el = document.createElement('div');
        el.className = 'sq ' + (((vr + vc) & 1) === 0 ? 'light' : 'dark');
        el.dataset.vr = String(vr);
        el.dataset.vc = String(vc);
        el.setAttribute('role', 'gridcell');

        if (vc === 0) {
          const rk = document.createElement('span');
          rk.className = 'coord-rank';
          el.appendChild(rk);
        }
        if (vr === 7) {
          const fl = document.createElement('span');
          fl.className = 'coord-file';
          el.appendChild(fl);
        }
        const marker = document.createElement('span');
        marker.className = 'legal-marker';
        el.appendChild(marker);

        dom.board.appendChild(el);
        squareEls[(vr << 3) | vc] = el;
      }
    }
    updateBoardCoordinates();
  }

  function updateBoardCoordinates() {
    const files = 'abcdefgh';
    for (let vr = 0; vr < 8; vr++) {
      for (let vc = 0; vc < 8; vc++) {
        const sq = visualToSq(vr, vc);
        const el = squareEls[(vr << 3) | vc];
        el.dataset.sq = String(sq);
        const isLight = ((sq >> 3) + (sq & 7)) % 2 === 0;
        el.classList.toggle('light', isLight);
        el.classList.toggle('dark', !isLight);
        if (vc === 0) {
          const rk = el.querySelector('.coord-rank');
          if (rk) rk.textContent = String(8 - (sq >> 3));
        }
        if (vr === 7) {
          const fl = el.querySelector('.coord-file');
          if (fl) fl.textContent = files[sq & 7];
        }
      }
    }
  }

  function createPieceNode(sq, piece, instant) {
    const el = document.createElement('div');
    el.className = 'piece-node' + (instant ? ' no-anim' : '');
    const img = document.createElement('img');
    img.className = 'piece-img';
    img.draggable = false;
    img.src = Themes.getPieceDataURI(prefs.pieceSet, Core.PIECE_CODE[piece]);
    el.appendChild(img);

    const { vr, vc } = sqToVisual(sq);
    el.style.transform = `translate3d(${vc * 100}%, ${vr * 100}%, 0)`;
    dom.pieceLayer.appendChild(el);

    const node = { el, img, piece };
    pieceNodesBySq.set(sq, node);
    if (instant) {
      // Remove no-anim after first frame so subsequent moves glide smoothly
      requestAnimationFrame(() => el.classList.remove('no-anim'));
    }
    return node;
  }

  function positionNodeAtSq(node, sq, isReview) {
    const { vr, vc } = sqToVisual(sq);
    node.el.classList.toggle('review-glide', !!isReview);
    node.el.style.transform = `translate3d(${vc * 100}%, ${vr * 100}%, 0)`;
  }

  function removePieceNodeAnimated(sq, instant) {
    const node = pieceNodesBySq.get(sq);
    if (!node) return;
    pieceNodesBySq.delete(sq);
    if (instant) {
      node.el.remove();
      return;
    }
    node.el.classList.add('captured-out');
    setTimeout(() => node.el.remove(), 170);
  }

  function spawnCaptureRipple(sq) {
    const { vr, vc } = sqToVisual(sq);
    const fx = document.createElement('div');
    fx.className = 'capture-ripple';
    fx.style.transform = `translate3d(${vc * 100}%, ${vr * 100}%, 0)`;
    dom.fxLayer.appendChild(fx);
    setTimeout(() => fx.remove(), 320);
  }

  /**
   * Full instant sync of the GPU Piece Layer to a given board Uint8Array
   * (used on New Game, Orientation Flip, Piece Set Change, or direct jump).
   */
  function syncPiecesHard(boardArr) {
    dom.pieceLayer.innerHTML = '';
    pieceNodesBySq.clear();
    for (let sq = 0; sq < 64; sq++) {
      const p = boardArr[sq];
      if (p !== Core.EMPTY) {
        createPieceNode(sq, p, true);
      }
    }
  }

  function refreshPieceSetImages() {
    for (const node of pieceNodesBySq.values()) {
      node.img.src = Themes.getPieceDataURI(prefs.pieceSet, Core.PIECE_CODE[node.piece]);
    }
  }

  /**
   * Smoothly animates a forward chess move on the persistent GPU Piece Layer
   * (handles normal moves, captures, En Passant, synchronized Castling, Promotions).
   */
  function animateForwardMove(move, isReview) {
    const { from, to, captured, ep, epCapSq, promo, castle } = move;
    const moving = pieceNodesBySq.get(from);
    if (!moving) {
      syncPiecesHard(getActiveBoardGame().board);
      return;
    }

    // Handle captured piece dissolve + ripple FX
    if (ep && epCapSq >= 0) {
      removePieceNodeAnimated(epCapSq, false);
      spawnCaptureRipple(to);
    } else if (captured !== Core.EMPTY) {
      removePieceNodeAnimated(to, false);
      spawnCaptureRipple(to);
    }

    // Glide moving piece smoothly to destination
    pieceNodesBySq.delete(from);
    pieceNodesBySq.set(to, moving);
    moving.el.classList.add('is-moving');
    positionNodeAtSq(moving, to, isReview);

    if (promo) {
      moving.piece = promo;
      moving.img.src = Themes.getPieceDataURI(prefs.pieceSet, Core.PIECE_CODE[promo]);
    }

    setTimeout(() => moving.el.classList.remove('is-moving'), 250);

    // Synchronized Castling Rook glide!
    if (castle) {
      let rFrom = -1, rTo = -1;
      if (castle === 'K') { rFrom = 63; rTo = 61; }
      else if (castle === 'Q') { rFrom = 56; rTo = 59; }
      else if (castle === 'k') { rFrom = 7; rTo = 5; }
      else if (castle === 'q') { rFrom = 0; rTo = 3; }
      const rook = pieceNodesBySq.get(rFrom);
      if (rook) {
        pieceNodesBySq.delete(rFrom);
        pieceNodesBySq.set(rTo, rook);
        positionNodeAtSq(rook, rTo, isReview);
      }
    }
  }

  /**
   * Smoothly reverse-glides an undone move (used by Undo and Review Backward step).
   */
  function animateReverseMove(move, isReview) {
    const { from, to, piece, captured, ep, epCapSq, castle } = move;
    const moving = pieceNodesBySq.get(to);
    if (!moving) {
      syncPiecesHard(getActiveBoardGame().board);
      return;
    }

    pieceNodesBySq.delete(to);
    pieceNodesBySq.set(from, moving);
    if (moving.piece !== piece) {
      moving.piece = piece;
      moving.img.src = Themes.getPieceDataURI(prefs.pieceSet, Core.PIECE_CODE[piece]);
    }
    moving.el.classList.add('is-moving');
    positionNodeAtSq(moving, from, isReview);
    setTimeout(() => moving.el.classList.remove('is-moving'), 240);

    // Reverse Castling Rook
    if (castle) {
      let rFrom = -1, rTo = -1;
      if (castle === 'K') { rFrom = 61; rTo = 63; }
      else if (castle === 'Q') { rFrom = 59; rTo = 56; }
      else if (castle === 'k') { rFrom = 5; rTo = 7; }
      else if (castle === 'q') { rFrom = 3; rTo = 0; }
      const rook = pieceNodesBySq.get(rFrom);
      if (rook) {
        pieceNodesBySq.delete(rFrom);
        pieceNodesBySq.set(rTo, rook);
        positionNodeAtSq(rook, rTo, isReview);
      }
    }

    // Restore captured piece with gentle fade-in
    if (captured !== Core.EMPTY) {
      const capSq = ep ? epCapSq : to;
      const restored = createPieceNode(capSq, captured, true);
      restored.el.style.opacity = '0';
      requestAnimationFrame(() => {
        restored.el.style.opacity = '1';
      });
    }
  }

  function triggerKingCheckShake(kingSq) {
    const node = pieceNodesBySq.get(kingSq);
    if (!node) return;
    node.el.classList.remove('king-shake');
    void node.el.offsetWidth;
    node.el.classList.add('king-shake');
  }

  function getActiveBoardGame() {
    if (state.reviewActive && state.reviewData) {
      const fen = state.reviewPly === 0
        ? state.reviewData.startFen
        : state.reviewData.plies[state.reviewPly - 1].fenAfter;
      return new Core.ChessGame(fen);
    }
    return state.game;
  }

  /**
   * Lightweight square-state update (CSS classes only — ZERO innerHTML rebuild!).
   */
  function renderSquareHighlights() {
    const g = getActiveBoardGame();
    const inChk = g.inCheck(g.turn);
    const kingInCheckSq = inChk ? g.kingSq[g.turn] : -1;

    let activeLastMove = state.lastMove;
    if (state.reviewActive && state.reviewData) {
      const plyObj = state.reviewPly > 0 ? state.reviewData.plies[state.reviewPly - 1] : null;
      activeLastMove = plyObj ? { from: plyObj.from, to: plyObj.to } : null;
    }

    const legalMap = new Map();
    if (!state.reviewActive) {
      for (const m of state.legalFromSelected) {
        if (!legalMap.has(m.to)) legalMap.set(m.to, m);
      }
    }

    for (let vr = 0; vr < 8; vr++) {
      for (let vc = 0; vc < 8; vc++) {
        const sq = visualToSq(vr, vc);
        const el = squareEls[(vr << 3) | vc];
        const legalTarget = legalMap.get(sq);
        const hasPiece = g.board[sq] !== Core.EMPTY;

        el.classList.toggle('last-move', !!(activeLastMove && (sq === activeLastMove.from || sq === activeLastMove.to)));
        el.classList.toggle('selected', !state.reviewActive && sq === state.selectedSq);
        el.classList.toggle('in-check', sq === kingInCheckSq);
        el.classList.toggle('user-mark', !state.reviewActive && state.userMarks.has(sq));
        el.classList.toggle('legal-dot-sq', !!(legalTarget && !hasPiece && !legalTarget.ep));
        el.classList.toggle('legal-cap-sq', !!(legalTarget && (hasPiece || legalTarget.ep)));
      }
    }

    // Update piece selection & drag classes
    for (const [sq, node] of pieceNodesBySq.entries()) {
      node.el.classList.toggle('selected-piece', !state.reviewActive && sq === state.selectedSq);
      node.el.classList.toggle('dragging-origin', !!(state.drag && state.drag.active && state.drag.fromSq === sq));
    }

    renderArrows();
    renderReviewBadgePin();
    renderStrips(g);
    renderCursor();
  }

  function renderArrows() {
    const list = [];
    if (state.reviewActive && state.reviewData && state.reviewPly > 0) {
      const plyObj = state.reviewData.plies[state.reviewPly - 1];
      for (const a of (plyObj.suggestArrows || [])) {
        list.push({
          from: a.from,
          to: a.to,
          color: a.kind === 'best' ? '#76b900' : '#2e93db',
          opacity: a.kind === 'best' ? 0.90 : 0.72
        });
      }
    } else {
      if (state.hintArrow) {
        list.push({ from: state.hintArrow.from, to: state.hintArrow.to, color: '#81b64c', opacity: 0.88 });
      }
      for (const a of state.userArrows) {
        list.push({ from: a.from, to: a.to, color: '#e6a23c', opacity: 0.86 });
      }
    }

    if (list.length === 0) {
      dom.arrowsSvg.innerHTML = '';
      return;
    }

    let svg = '<defs>';
    list.forEach((a, idx) => {
      svg += `<marker id="ah-${idx}" markerWidth="4.2" markerHeight="4.2" refX="2.6" refY="2.1" orient="auto">
        <polygon points="0 0, 4.2 2.1, 0 4.2" fill="${a.color}" />
      </marker>`;
    });
    svg += '</defs>';

    list.forEach((a, idx) => {
      const p1 = sqToVisual(a.from);
      const p2 = sqToVisual(a.to);
      const x1 = p1.vc * 100 + 50;
      const y1 = p1.vr * 100 + 50;
      const x2 = p2.vc * 100 + 50;
      const y2 = p2.vr * 100 + 50;
      const dx = x2 - x1, dy = y2 - y1;
      const len = Math.hypot(dx, dy) || 1;
      const sx = x1 + (dx / len) * 16;
      const sy = y1 + (dy / len) * 16;
      const ex = x2 - (dx / len) * 24;
      const ey = y2 - (dy / len) * 24;
      svg += `<line x1="${sx}" y1="${sy}" x2="${ex}" y2="${ey}" stroke="${a.color}" stroke-opacity="${a.opacity}" stroke-width="15" stroke-linecap="round" marker-end="url(#ah-${idx})" />`;
    });
    dom.arrowsSvg.innerHTML = svg;
  }

  function renderReviewBadgePin() {
    if (!state.reviewActive || !state.reviewData || state.reviewPly === 0) {
      dom.reviewBadgePin.classList.add('hidden');
      return;
    }
    const plyObj = state.reviewData.plies[state.reviewPly - 1];
    const { vr, vc } = sqToVisual(plyObj.to);
    const sqPx = dom.board.clientWidth / 8;
    dom.reviewBadgePin.classList.remove('hidden');
    dom.reviewBadgePin.style.width = `${sqPx}px`;
    dom.reviewBadgePin.style.height = `${sqPx}px`;
    dom.reviewBadgePin.style.transform = `translate3d(${vc * sqPx}px, ${vr * sqPx}px, 0)`;
    dom.reviewBadgePin.innerHTML = `<div class="review-badge-inner">${Themes.getReviewBadgeSVG(plyObj.classification)}</div>`;
  }

  function renderStrips(boardGame) {
    const g = boardGame || state.game;
    const cap = g.getCapturedAndMaterial();
    const playerIsW = state.playerColor === Core.WHITE;
    const playerCaps = playerIsW ? cap.capturedByWhite : cap.capturedByBlack;
    const idolCaps = playerIsW ? cap.capturedByBlack : cap.capturedByWhite;
    const playerDiff = playerIsW ? cap.diffWhite : cap.diffBlack;
    const idolDiff = playerIsW ? cap.diffBlack : cap.diffWhite;

    dom.topCaptured.innerHTML =
      idolCaps.map(c => `<img class="cap-piece" src="${Themes.getPieceDataURI(prefs.pieceSet, c)}" alt="" />`).join('') +
      (idolDiff > 0 ? `<span class="mat-diff">+${idolDiff}</span>` : '');

    dom.bottomCaptured.innerHTML =
      playerCaps.map(c => `<img class="cap-piece" src="${Themes.getPieceDataURI(prefs.pieceSet, c)}" alt="" />`).join('') +
      (playerDiff > 0 ? `<span class="mat-diff">+${playerDiff}</span>` : '');

    dom.playerSidePill.textContent = playerIsW ? 'Trắng' : 'Đen';

    if (state.reviewActive && state.reviewData) {
      const pAcc = playerIsW ? state.reviewData.accuracyWhite : state.reviewData.accuracyBlack;
      const iAcc = playerIsW ? state.reviewData.accuracyBlack : state.reviewData.accuracyWhite;
      dom.topAccPill.textContent = `${iAcc.toFixed(1)}%`;
      dom.bottomAccPill.textContent = `${pAcc.toFixed(1)}%`;
      dom.topAccPill.classList.remove('hidden');
      dom.bottomAccPill.classList.remove('hidden');
      dom.turnBadge.textContent = 'Đang xem lại';
      dom.turnBadge.classList.add('waiting');
    } else {
      dom.topAccPill.classList.add('hidden');
      dom.bottomAccPill.classList.add('hidden');
      if (state.gameOver) {
        dom.turnBadge.textContent = 'Hết ván';
        dom.turnBadge.classList.add('waiting');
      } else if (state.aiThinking) {
        dom.turnBadge.textContent = `${Idols.getIdol(prefs.idolId).name} đang nghĩ...`;
        dom.turnBadge.classList.add('waiting');
      } else {
        dom.turnBadge.textContent = 'Lượt của cậu';
        dom.turnBadge.classList.remove('waiting');
      }
    }

    dom.topThinkDot.classList.toggle('hidden', !state.aiThinking || state.reviewActive);
    dom.btnUndo.disabled = state.game.history.length === 0 || state.aiThinking;
    dom.btnHint.disabled = !isPlayerTurn();

    renderClocks();
  }

  function renderEvalBar(whiteCp) {
    state.evalWhiteCp = whiteCp;
    const isMate = Math.abs(whiteCp) > 400000;
    let whitePct;
    let label;

    if (isMate) {
      whitePct = whiteCp > 0 ? 98 : 2;
      const plies = Math.max(1, Math.round((500000 - Math.abs(whiteCp)) / 10));
      label = `M${plies}`;
    } else {
      const pawns = whiteCp / 100;
      whitePct = 50 + 46 * (2 / (1 + Math.exp(-0.42 * pawns)) - 1);
      whitePct = Math.max(4, Math.min(96, whitePct));
      label = Math.abs(pawns).toFixed(1);
    }

    dom.evalBar.classList.toggle('flipped', state.flipped);
    dom.evalFillWhite.style.height = `${whitePct.toFixed(1)}%`;

    if (whiteCp >= 0) {
      dom.evalBottom.textContent = state.flipped ? '' : label;
      dom.evalTop.textContent = state.flipped ? label : '';
    } else {
      dom.evalTop.textContent = state.flipped ? '' : label;
      dom.evalBottom.textContent = state.flipped ? label : '';
    }
  }

  // =========================================================================
  // CLOCKS
  // =========================================================================
  function setupClock() {
    clearInterval(state.clockTimer);
    state.clockTimer = null;
    if (prefs.timeControl === 'unlimited') {
      state.clockEnabled = false;
      dom.clockTop.classList.add('hidden');
      dom.clockBottom.classList.add('hidden');
      return;
    }
    const [mins, inc] = prefs.timeControl.split('+').map(Number);
    state.clockEnabled = true;
    state.clockW = mins * 60;
    state.clockB = mins * 60;
    state.clockInc = inc || 0;
    dom.clockTop.classList.remove('hidden');
    dom.clockBottom.classList.remove('hidden');
    renderClocks();

    state.clockTimer = setInterval(() => {
      if (state.reviewActive || state.gameOver || state.game.history.length === 0) return;
      if (state.game.turn === Core.WHITE) {
        state.clockW = Math.max(0, state.clockW - 1);
        if (state.clockW === 0) handleTimeout(Core.WHITE);
      } else {
        state.clockB = Math.max(0, state.clockB - 1);
        if (state.clockB === 0) handleTimeout(Core.BLACK);
      }
      renderClocks();
    }, 1000);
  }

  function formatClock(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  }

  function renderClocks() {
    if (!state.clockEnabled || state.reviewActive) {
      dom.clockTop.classList.add('hidden');
      dom.clockBottom.classList.add('hidden');
      return;
    }
    dom.clockTop.classList.remove('hidden');
    dom.clockBottom.classList.remove('hidden');
    const playerIsW = state.playerColor === Core.WHITE;
    const topSec = playerIsW ? state.clockB : state.clockW;
    const botSec = playerIsW ? state.clockW : state.clockB;
    const topActive = !state.gameOver && state.game.turn !== state.playerColor;
    const botActive = !state.gameOver && state.game.turn === state.playerColor;

    dom.clockTop.textContent = formatClock(topSec);
    dom.clockBottom.textContent = formatClock(botSec);
    dom.clockTop.className = 'clock-box' + (topActive ? ' active-clock' : '') + (topSec <= 30 ? ' low-clock' : '');
    dom.clockBottom.className = 'clock-box' + (botActive ? ' active-clock' : '') + (botSec <= 30 ? ' low-clock' : '');
  }

  function handleTimeout(loserColor) {
    clearInterval(state.clockTimer);
    state.gameOver = true;
    AI.cancelAll();
    const winner = loserColor === Core.WHITE ? Core.BLACK : Core.WHITE;
    finishGame(winner, 'Hết thời gian');
  }

  // =========================================================================
  // D-PAD CURSOR & SMART 2-PHASE NAVIGATION
  // =========================================================================
  function setInputMode(mode) {
    if (state.inputMode === mode) return;
    state.inputMode = mode;
    document.body.classList.toggle('mode-dpad', mode === 'dpad');
    document.body.classList.toggle('mode-mouse', mode === 'mouse');
    renderCursor();
  }

  function renderCursor() {
    actionBtns.forEach((b, i) => {
      b.classList.toggle('dpad-focus', state.inputMode === 'dpad' && state.focusZone === 'actions' && state.actionIdx === i);
    });
    reviewBtns.forEach((b, i) => {
      b.classList.toggle('dpad-focus', state.inputMode === 'dpad' && state.focusZone === 'review' && state.reviewFocusIdx === i);
    });

    if (state.inputMode !== 'dpad' || state.focusZone !== 'board' || state.reviewActive) {
      dom.dpadCursor.classList.add('cursor-hidden');
      return;
    }

    dom.dpadCursor.classList.remove('cursor-hidden');
    dom.dpadCursor.classList.toggle('phase-locked', state.selectedSq >= 0);

    const { vr, vc } = sqToVisual(state.cursorSq);
    const sqPx = dom.board.clientWidth / 8;
    dom.dpadCursor.style.width = `${sqPx}px`;
    dom.dpadCursor.style.height = `${sqPx}px`;
    dom.dpadCursor.style.transform = `translate3d(${vc * sqPx}px, ${vr * sqPx}px, 0)`;
  }

  function autoFocusMovablePlayerPiece() {
    const legal = state.game.getLegalMoves(false);
    if (legal.length === 0) return;
    const movableSet = new Set(legal.map(m => m.from));

    if (movableSet.has(state.cursorSq)) {
      renderCursor();
      return;
    }
    const curVis = sqToVisual(state.cursorSq);
    let bestSq = legal[0].from;
    let bestScore = Infinity;
    for (const sq of movableSet) {
      const v = sqToVisual(sq);
      const distCursor = Math.hypot(v.vr - curVis.vr, v.vc - curVis.vc);
      const distCenter = Math.hypot((sq >> 3) - 3.5, (sq & 7) - 3.5);
      const score = distCursor * 0.7 + distCenter * 0.5;
      if (score < bestScore) {
        bestScore = score;
        bestSq = sq;
      }
    }
    state.cursorSq = bestSq;
    renderCursor();
  }

  function selectSquare(sq, fromDpad) {
    if (!isPlayerTurn()) return;
    const p = state.game.board[sq];
    if (p === Core.EMPTY || Core.pieceColor(p) !== state.playerColor) return;

    const moves = state.game.getLegalMovesFrom(sq);
    if (moves.length === 0) {
      showToast('Quân này hiện không có nước đi hợp lệ');
      return;
    }

    state.selectedSq = sq;
    state.legalFromSelected = moves;
    Audio.playSelect();

    if (fromDpad) {
      const origV = sqToVisual(sq);
      let bestTarget = moves[0].to;
      let bestScore = Infinity;
      for (const m of moves) {
        const tv = sqToVisual(m.to);
        const dist = Math.hypot(tv.vr - origV.vr, tv.vc - origV.vc);
        const bonus = (m.captured !== Core.EMPTY ? -0.9 : 0) + (tv.vr < origV.vr ? -0.35 : 0);
        if (dist + bonus < bestScore) {
          bestScore = dist + bonus;
          bestTarget = m.to;
        }
      }
      state.cursorSq = bestTarget;
    }
    renderSquareHighlights();
  }

  function clearSelection(returnCursorToSelected) {
    if (returnCursorToSelected && state.selectedSq >= 0) {
      state.cursorSq = state.selectedSq;
    }
    state.selectedSq = -1;
    state.legalFromSelected = [];
    renderSquareHighlights();
  }

  function handleBoardDpad(dir) {
    const curV = sqToVisual(state.cursorSq);
    const dvr = dir === 'up' ? -1 : dir === 'down' ? 1 : 0;
    const dvc = dir === 'left' ? -1 : dir === 'right' ? 1 : 0;

    if (state.selectedSq >= 0 && state.legalFromSelected.length > 0) {
      const candidateSqs = new Set(state.legalFromSelected.map(m => m.to));
      candidateSqs.add(state.selectedSq);

      let bestSq = -1;
      let bestMetric = Infinity;

      for (const sq of candidateSqs) {
        if (sq === state.cursorSq) continue;
        const v = sqToVisual(sq);
        const dr = v.vr - curV.vr;
        const dc = v.vc - curV.vc;
        const proj = dr * dvr + dc * dvc;
        if (proj <= 0) continue;
        const perp = Math.abs(dr * dvc - dc * dvr);
        const metric = proj + perp * 2.4;
        if (metric < bestMetric) {
          bestMetric = metric;
          bestSq = sq;
        }
      }

      if (bestSq >= 0) {
        state.cursorSq = bestSq;
        renderCursor();
        return;
      }

      const list = Array.from(new Set(state.legalFromSelected.map(m => m.to)));
      if (list.length > 1) {
        const idx = list.indexOf(state.cursorSq);
        const step = (dir === 'right' || dir === 'down') ? 1 : -1;
        state.cursorSq = list[(idx + step + list.length) % list.length];
        renderCursor();
      }
      return;
    }

    if (dir === 'right' && curV.vc === 7) {
      state.focusZone = 'actions';
      state.actionIdx = curV.vr < 3 ? 0 : (curV.vr < 6 ? 1 : 2);
      renderCursor();
      return;
    }

    let nvr = curV.vr + dvr;
    let nvc = curV.vc + dvc;
    if (nvc < 0) nvc = 7;
    if (nvr < 0) nvr = 7;
    if (nvr > 7) nvr = 0;

    state.cursorSq = visualToSq(nvr, nvc);
    renderCursor();
  }

  function handleBoardOk() {
    if (!isPlayerTurn()) return;
    const sq = state.cursorSq;

    if (state.selectedSq >= 0) {
      if (sq === state.selectedSq) {
        clearSelection(false);
        return;
      }
      const matching = state.legalFromSelected.filter(m => m.to === sq);
      if (matching.length > 0) {
        attemptPlayerMove(state.selectedSq, sq);
        return;
      }
      const p = state.game.board[sq];
      if (p !== Core.EMPTY && Core.pieceColor(p) === state.playerColor) {
        selectSquare(sq, true);
        return;
      }
      clearSelection(true);
      return;
    }
    selectSquare(sq, true);
  }

  // =========================================================================
  // EXECUTING MOVES WITH SMOOTH GPU GLIDE & CONTEXT-RICH IDOL REACTIONS
  // =========================================================================
  function countNonKingPieces(game) {
    let n = 0;
    for (let sq = 0; sq < 64; sq++) {
      const p = game.board[sq];
      if (p !== Core.EMPTY && p !== Core.WK && p !== Core.BK) n++;
    }
    return n;
  }

  function attemptPlayerMove(fromSq, toSq) {
    const matches = state.game.getLegalMoves(false).filter(m => m.from === fromSq && m.to === toSq);
    if (matches.length === 0) return false;
    if (matches.length > 1 && matches[0].promo) {
      openPromotionBar(fromSq, toSq);
      return true;
    }
    executeMove(matches[0], true);
    return true;
  }

  function executeMove(move, byPlayer) {
    clearLongThinkTimer();
    state.selectedSq = -1;
    state.legalFromSelected = [];
    state.hintArrow = null;
    state.userMarks.clear();
    state.userArrows = [];

    const moverColor = state.game.turn;
    const rec = state.game.makeMove(move);
    if (!rec) return;

    // Smooth GPU glide animation BEFORE firing background AI/eval!
    animateForwardMove(rec.move, false);

    if (state.clockEnabled && state.clockInc > 0) {
      if (moverColor === Core.WHITE) state.clockW += state.clockInc;
      else state.clockB += state.clockInc;
    }

    state.lastMove = { from: rec.move.from, to: rec.move.to };
    state.cursorSq = rec.move.to;

    if (rec.inCheck) {
      Audio.playCheck();
      setTimeout(() => triggerKingCheckShake(state.game.kingSq[state.game.turn]), 160);
    } else if (rec.move.promo) {
      Audio.playPromote();
    } else if (rec.move.castle) {
      Audio.playCastle();
    } else if (rec.move.captured !== Core.EMPTY) {
      Audio.playCapture();
    } else {
      Audio.playMove();
    }

    renderSquareHighlights();

    const status = state.game.getStatus();
    if (status.over) {
      state.gameOver = true;
      const reasonMap = {
        checkmate: 'Chiếu hết',
        stalemate: 'Hòa hết nước đi (Stalemate)',
        repetition: 'Hòa lặp lại thế cờ 3 lần',
        'fifty-move': 'Hòa theo luật 50 nước',
        insufficient: 'Hòa do không đủ lực lượng chiếu hết'
      };
      setTimeout(() => finishGame(status.winner, reasonMap[status.reason] || 'Kết thúc ván cờ'), 320);
      return;
    }

    // Rich contextual Idol dialogue reactions (zero mid-game engine badges!)
    const capType = Core.pieceType(rec.move.captured || 0);
    const plyCount = state.game.history.length;
    const nonKingLeft = countNonKingPieces(state.game);

    if (byPlayer) {
      let spoke = false;
      if (rec.move.promo) {
        idolSpeak('promotion', 'thinking'); spoke = true;
      } else if (rec.inCheck) {
        idolSpeak('playerCheck', 'thinking'); spoke = true;
      } else if (capType === Core.TYPE_Q || capType === Core.TYPE_R) {
        idolSpeak('playerBigCapture', 'thinking'); spoke = true;
      } else if (rec.move.castle) {
        idolSpeak('castle', 'thinking'); spoke = true;
      } else if (capType > 0 && Math.random() < 0.78) {
        idolSpeak('playerCapture', 'thinking'); spoke = true;
      } else if (plyCount >= 3 && plyCount <= 6 && Math.random() < 0.45) {
        idolSpeak('opening', 'thinking'); spoke = true;
      } else if (!state.endgameAnnounced && nonKingLeft <= 10) {
        state.endgameAnnounced = true;
        idolSpeak('endgame', 'thinking'); spoke = true;
      } else {
        setIdolPose('thinking');
      }
      state.quietMovesSinceTalk = spoke ? 0 : (state.quietMovesSinceTalk + 1);

      // Defer Eval & AI search until the 235ms GPU piece glide completes (zero frame drops on RK3528!)
      setTimeout(() => {
        if (state.gameOver || state.reviewActive) return;
        requestEvalUpdate();
        triggerIdolMove();
      }, GLIDE_DEFER_MS);
    } else {
      let spoke = false;
      if (rec.inCheck) {
        idolSpeak('idolCheck', 'neutral'); spoke = true;
      } else if (capType > 0 && Math.random() < 0.78) {
        idolSpeak('idolCapture', 'neutral'); spoke = true;
      } else if (state.quietMovesSinceTalk >= 4 && Math.random() < 0.65) {
        idolSpeak('quietMidgame', 'neutral'); spoke = true;
      } else {
        setIdolPose('neutral');
      }
      state.quietMovesSinceTalk = spoke ? 0 : (state.quietMovesSinceTalk + 1);

      setTimeout(() => {
        if (state.gameOver || state.reviewActive) return;
        requestEvalUpdate();
      }, GLIDE_DEFER_MS);

      if (state.inputMode === 'dpad' && state.focusZone === 'board') {
        autoFocusMovablePlayerPiece();
      }
      startLongThinkTimer();
    }
  }

  function triggerIdolMove() {
    if (state.gameOver || state.reviewActive) return;
    state.aiThinking = true;
    renderStrips();

    const idol = Idols.getIdol(prefs.idolId);
    const fen = state.game.toFEN();
    const uciHist = state.game.getUciHistory();
    const minThinkMs = 260;
    const t0 = performance.now();

    AI.getBestMove(fen, uciHist, idol.elo).then((res) => {
      if (!res || !res.uci || state.gameOver || state.reviewActive || state.game.toFEN() !== fen) {
        state.aiThinking = false;
        renderStrips();
        return;
      }
      const elapsed = performance.now() - t0;
      const wait = Math.max(0, minThinkMs - elapsed);
      setTimeout(() => {
        if (state.gameOver || state.reviewActive || state.game.toFEN() !== fen) {
          state.aiThinking = false;
          renderStrips();
          return;
        }
        state.aiThinking = false;
        if (typeof res.whiteCp === 'number') renderEvalBar(res.whiteCp);
        const moveObj = state.game.findLegalMoveByUCI(res.uci);
        if (moveObj) {
          executeMove(moveObj, false);
        } else {
          const fallback = state.game.getLegalMoves(false)[0];
          if (fallback) executeMove(fallback, false);
        }
      }, wait);
    });
  }

  function requestEvalUpdate() {
    if (!prefs.showEval || state.gameOver || state.reviewActive) return;
    const fen = state.game.toFEN();
    AI.getEval(fen).then((res) => {
      if (res && typeof res.whiteCp === 'number' && !state.reviewActive && state.game.toFEN() === fen) {
        renderEvalBar(res.whiteCp);
      }
    });
  }

  function startLongThinkTimer() {
    clearLongThinkTimer();
    state.thinkSpokenThisTurn = false;
    state.thinkTimer = setTimeout(() => {
      if (isPlayerTurn() && !state.thinkSpokenThisTurn && state.focusZone === 'board') {
        state.thinkSpokenThisTurn = true;
        idolSpeak('longThink', 'neutral');
      }
    }, LONG_THINK_MS);
  }

  function clearLongThinkTimer() {
    clearTimeout(state.thinkTimer);
    state.thinkTimer = null;
  }

  // =========================================================================
  // UNDO (WITH SMOOTH REVERSE GLIDE), HINT & NEW GAME
  // =========================================================================
  function performUndo() {
    if (state.aiThinking || state.reviewActive) return;
    if (state.game.history.length === 0) {
      showToast('Chưa có nước đi nào để hoàn tác');
      return;
    }

    AI.cancelAll();
    clearLongThinkTimer();
    state.gameOver = false;
    closeGameOverOverlay();
    state.selectedSq = -1;
    state.legalFromSelected = [];
    state.hintArrow = null;

    const undoneRecords = [];
    while (state.game.history.length > 0 && undoneRecords.length < 2) {
      const rec = state.game.undoMove();
      if (rec) undoneRecords.push(rec);
      if (state.game.turn === state.playerColor) break;
    }

    // Reverse-glide cleanly
    if (undoneRecords.length === 1) {
      animateReverseMove(undoneRecords[0].move, false);
    } else if (undoneRecords.length === 2) {
      animateReverseMove(undoneRecords[0].move, false);
      setTimeout(() => animateReverseMove(undoneRecords[1].move, false), 115);
    }

    const prev = state.game.history[state.game.history.length - 1];
    state.lastMove = prev ? { from: prev.move.from, to: prev.move.to } : null;

    Audio.playUndo();
    idolSpeak('undo', 'neutral');
    renderSquareHighlights();
    setTimeout(requestEvalUpdate, GLIDE_DEFER_MS);

    if (state.game.turn !== state.playerColor) {
      setTimeout(triggerIdolMove, GLIDE_DEFER_MS);
    } else {
      if (state.inputMode === 'dpad') {
        state.focusZone = 'board';
        autoFocusMovablePlayerPiece();
      }
      startLongThinkTimer();
    }
  }

  function performHint() {
    if (!isPlayerTurn()) return;
    const fen = state.game.toFEN();
    showToast('Đang tìm nước đi gợi ý...');
    AI.getHint(fen).then((res) => {
      if (!res || !res.bestUci || state.reviewActive || state.game.toFEN() !== fen) return;
      const m = state.game.findLegalMoveByUCI(res.bestUci);
      if (!m) return;
      state.hintArrow = { from: m.from, to: m.to };
      state.cursorSq = m.from;
      state.focusZone = 'board';
      renderSquareHighlights();
      showToast(`Gợi ý: ${Core.sqToAlgebraic(m.from)} → ${Core.sqToAlgebraic(m.to)}`);
    });
  }

  function startNewGame() {
    AI.cancelAll();
    clearLongThinkTimer();
    exitReviewMode(true);
    closeMenu();
    closeGameOverOverlay();
    closePromotionBar();

    state.game = new Core.ChessGame();
    if (prefs.sidePref === 'random') {
      state.playerColor = Math.random() < 0.5 ? Core.WHITE : Core.BLACK;
    } else {
      state.playerColor = prefs.sidePref;
    }
    state.flipped = state.playerColor === Core.BLACK;
    state.selectedSq = -1;
    state.legalFromSelected = [];
    state.lastMove = null;
    state.hintArrow = null;
    state.userMarks.clear();
    state.userArrows = [];
    state.aiThinking = false;
    state.gameOver = false;
    state.quietMovesSinceTalk = 0;
    state.endgameAnnounced = false;
    state.focusZone = 'board';
    state.cursorSq = state.playerColor === Core.WHITE ? 52 : 12;

    updateBoardCoordinates();
    syncPiecesHard(state.game.board);
    renderIdolMeta();
    setupClock();
    renderEvalBar(0);
    renderSquareHighlights();
    idolSpeak('start', 'greeting');

    if (state.game.turn !== state.playerColor) {
      setTimeout(triggerIdolMove, 320);
    } else {
      autoFocusMovablePlayerPiece();
      startLongThinkTimer();
    }
  }

  function finishGame(winnerColor, reasonText) {
    clearLongThinkTimer();
    clearInterval(state.clockTimer);
    state.aiThinking = false;
    renderStrips();

    const idol = Idols.getIdol(prefs.idolId);
    const nextIdol = Idols.getNextIdol(idol.id);
    const isDraw = winnerColor === null;
    const playerWon = winnerColor === state.playerColor;

    if (playerWon) {
      if (!prefs.beatenIdols.includes(idol.id)) {
        prefs.beatenIdols.push(idol.id);
        savePrefs();
        renderIdolMeta();
      }
      dom.gameoverBadge.textContent = 'Chiến thắng';
      dom.gameoverBadge.className = 'gameover-badge';
      dom.gameoverTitle.textContent = 'Bách Lý thắng!';
      idolSpeak('win', 'defeat');
      Audio.playGameOver(true);

      if (nextIdol) {
        dom.goNextIdol.textContent = `Thử thách tiếp: ${nextIdol.name} (${nextIdol.elo} Elo)`;
        dom.goNextIdol.classList.remove('hidden');
      } else {
        dom.goNextIdol.classList.add('hidden');
      }
    } else if (isDraw) {
      dom.gameoverBadge.textContent = 'Hòa cờ';
      dom.gameoverBadge.className = 'gameover-badge draw';
      dom.gameoverTitle.textContent = 'Ván cờ hòa';
      dom.goNextIdol.classList.add('hidden');
      idolSpeak('draw', 'neutral');
      Audio.playGameOver(false);
    } else {
      dom.gameoverBadge.textContent = 'Thất bại';
      dom.gameoverBadge.className = 'gameover-badge loss';
      dom.gameoverTitle.textContent = `${idol.name} thắng`;
      dom.goNextIdol.classList.add('hidden');
      idolSpeak('loss', 'victory');
      Audio.playGameOver(false);
    }

    dom.goReview.classList.toggle('hidden', state.game.history.length === 0);
    dom.gameoverReason.textContent = reasonText;
    dom.gameoverOverlay.classList.remove('hidden');
    state.focusZone = 'gameover';
    state.gameoverFocusIdx = 0;
    updateGameOverFocus();
  }

  function getVisibleGameOverButtons() {
    return [dom.goReview, dom.goNextIdol, dom.goRematch, dom.goIdols, dom.goClose]
      .filter(b => !b.classList.contains('hidden'));
  }

  function closeGameOverOverlay() {
    dom.gameoverOverlay.classList.add('hidden');
    if (state.focusZone === 'gameover') {
      state.focusZone = 'board';
      renderCursor();
    }
  }

  function updateGameOverFocus() {
    const btns = getVisibleGameOverButtons();
    if (state.gameoverFocusIdx >= btns.length) state.gameoverFocusIdx = 0;
    [dom.goReview, dom.goNextIdol, dom.goRematch, dom.goIdols, dom.goClose].forEach(b => b.classList.remove('dpad-focus'));
    if (state.inputMode === 'dpad' && btns[state.gameoverFocusIdx]) {
      btns[state.gameoverFocusIdx].classList.add('dpad-focus');
    }
  }

  // =========================================================================
  // CHESS.COM POST-GAME REVIEW MODE (ANALYZE + STEP + BADGES + ARROWS + IDOL COACH)
  // =========================================================================
  async function startGameReview() {
    if (state.game.history.length === 0) {
      showToast('Chưa có nước đi nào để phân tích');
      return;
    }
    AI.cancelAll();
    clearLongThinkTimer();
    closeMenu();
    closeGameOverOverlay();

    state.reviewCancelled = false;
    state.focusZone = 'analyze';
    dom.analyzeFill.style.width = '4%';
    dom.analyzeSub.textContent = `Đang phân tích 0 / ${state.game.history.length} nước...`;
    dom.analyzeCancel.classList.toggle('dpad-focus', state.inputMode === 'dpad');
    dom.analyzeOverlay.classList.remove('hidden');
    renderCursor();

    const histCopy = state.game.history.slice();
    const result = await Review.analyzeGame(
      histCopy,
      AI,
      (done, total) => {
        const pct = Math.min(100, Math.round((done / total) * 100));
        dom.analyzeFill.style.width = `${pct}%`;
        dom.analyzeSub.textContent = `Đang chấm điểm thế cờ... ${Math.min(done, histCopy.length)} / ${histCopy.length} nước (${pct}%)`;
      },
      () => state.reviewCancelled
    );

    dom.analyzeOverlay.classList.add('hidden');
    if (!result || state.reviewCancelled) {
      state.focusZone = 'board';
      renderCursor();
      return;
    }

    // Enter Review Mode & show Summary Modal first (just like Chess.com!)
    state.reviewActive = true;
    state.reviewData = result;
    state.reviewPly = 0;
    dom.playControls.classList.add('hidden');
    dom.reviewControls.classList.remove('hidden');
    applySettingsUI();

    const startGame = new Core.ChessGame(result.startFen);
    syncPiecesHard(startGame.board);
    renderReviewPly(0, false);
    openReviewSummary();
  }

  function openReviewSummary() {
    if (!state.reviewData) return;
    const idol = Idols.getIdol(prefs.idolId);
    const playerIsW = state.playerColor === Core.WHITE;
    const pAcc = playerIsW ? state.reviewData.accuracyWhite : state.reviewData.accuracyBlack;
    const iAcc = playerIsW ? state.reviewData.accuracyBlack : state.reviewData.accuracyWhite;
    const pCnt = playerIsW ? state.reviewData.countsWhite : state.reviewData.countsBlack;
    const iCnt = playerIsW ? state.reviewData.countsBlack : state.reviewData.countsWhite;

    dom.summaryMatchLabel.textContent = `Bách Lý vs ${idol.name} (${idol.elo} Elo)`;
    dom.sumIdolName.textContent = idol.name;
    dom.sumAccPlayer.textContent = `${pAcc.toFixed(1)}%`;
    dom.sumAccIdol.textContent = `${iAcc.toFixed(1)}%`;

    const order = ['brilliant', 'great', 'best', 'excellent', 'good', 'book', 'inaccuracy', 'mistake', 'miss', 'blunder'];
    dom.summaryRows.innerHTML = order.map(cat => {
      const meta = Themes.REVIEW_BADGES[cat];
      return `<div class="sum-row">
        <div class="sum-row-left">
          <span class="sum-icon">${Themes.getReviewBadgeSVG(cat)}</span>
          <span class="sum-label">${meta.label}</span>
        </div>
        <div class="sum-counts">
          <span class="sum-cnt-player">${pCnt[cat] || 0}</span>
          <span class="sum-cnt-sep">/</span>
          <span class="sum-cnt-idol">${iCnt[cat] || 0}</span>
        </div>
      </div>`;
    }).join('');

    dom.summaryOverlay.classList.remove('hidden');
    state.focusZone = 'summary';
    state.summaryFocusIdx = 0;
    updateSummaryFocus();
  }

  function updateSummaryFocus() {
    const btns = [dom.sumBtnStep, dom.sumBtnRematch];
    btns.forEach((b, i) => b.classList.toggle('dpad-focus', state.inputMode === 'dpad' && i === state.summaryFocusIdx));
  }

  function closeReviewSummary() {
    dom.summaryOverlay.classList.add('hidden');
    if (state.reviewActive) {
      state.focusZone = 'review';
      state.reviewFocusIdx = 1; // Focus "Sau"
      renderCursor();
    }
  }

  function stepReview(delta) {
    if (!state.reviewActive || !state.reviewData) return;
    const maxPly = state.reviewData.plies.length;
    const nextPly = Math.max(0, Math.min(maxPly, state.reviewPly + delta));
    if (nextPly === state.reviewPly) return;

    const prevPly = state.reviewPly;
    state.reviewPly = nextPly;

    if (delta === 1) {
      const plyObj = state.reviewData.plies[nextPly - 1];
      animateForwardMove(plyObj.move, true);
      if (plyObj.move.captured !== Core.EMPTY) Audio.playCapture();
      else Audio.playMove();
    } else if (delta === -1) {
      const plyObj = state.reviewData.plies[prevPly - 1];
      animateReverseMove(plyObj.move, true);
      Audio.playSelect();
    } else {
      const g = getActiveBoardGame();
      syncPiecesHard(g.board);
    }

    renderReviewPly(nextPly, true);
  }

  function renderReviewPly(ply, speakCoach) {
    const total = state.reviewData ? state.reviewData.plies.length : 0;
    dom.revBtnPrev.disabled = ply <= 0;
    dom.revBtnNext.disabled = ply >= total;

    if (ply === 0 || !state.reviewData) {
      dom.revPlyCounter.textContent = `Khởi đầu · 0 / ${total}`;
      dom.revCardIcon.innerHTML = Themes.getReviewBadgeSVG('book');
      dom.revMoveSan.textContent = 'Thế cờ xuất phát';
      dom.revMoveClass.textContent = 'Bấm Phải để xem từng nước';
      dom.revBestHint.classList.add('hidden');
      renderEvalBar(15);
      if (speakCoach) {
        setSpeechText('Mình cùng xem lại từng nước đi của ván này nhé Bách Lý! Bấm phím Phải để bắt đầu phân tích.', 'greeting');
      }
      renderSquareHighlights();
      return;
    }

    const item = state.reviewData.plies[ply - 1];
    const badgeMeta = Themes.REVIEW_BADGES[item.classification] || Themes.REVIEW_BADGES.good;
    const moverIsPlayer = item.mover === state.playerColor;
    const who = moverIsPlayer ? 'Bách Lý' : Idols.getIdol(prefs.idolId).name;

    dom.revPlyCounter.textContent = `Nước ${item.moveNumber} · ${who} (${ply}/${total})`;
    dom.revCardIcon.innerHTML = Themes.getReviewBadgeSVG(item.classification);
    dom.revMoveSan.textContent = item.san;
    dom.revMoveClass.textContent = badgeMeta.label;
    dom.revMoveClass.style.color = badgeMeta.color;

    if (item.suggestArrows && item.suggestArrows.length > 0 && item.bestSan && item.bestSan !== item.san) {
      dom.revBestHint.textContent = `Nước hay hơn: ${item.bestSan}`;
      dom.revBestHint.classList.remove('hidden');
    } else {
      dom.revBestHint.classList.add('hidden');
    }

    renderEvalBar(item.whiteCpAfter);

    if (speakCoach) {
      const poseMap = {
        brilliant: 'victory',
        great: 'greeting',
        best: 'greeting',
        excellent: 'neutral',
        good: 'neutral',
        book: 'neutral',
        inaccuracy: 'thinking',
        mistake: 'thinking',
        miss: 'defeat',
        blunder: 'defeat'
      };
      const comment = Idols.getReviewComment(
        prefs.idolId, item.classification, moverIsPlayer, item.san, item.bestSan
      );
      setSpeechText(comment, poseMap[item.classification] || 'neutral');
    }

    renderSquareHighlights();
  }

  function exitReviewMode(silent) {
    if (!state.reviewActive) return;
    state.reviewActive = false;
    state.reviewData = null;
    state.reviewPly = 0;
    dom.summaryOverlay.classList.add('hidden');
    dom.reviewControls.classList.add('hidden');
    dom.playControls.classList.remove('hidden');
    dom.reviewBadgePin.classList.add('hidden');
    applySettingsUI();

    if (!silent) {
      syncPiecesHard(state.game.board);
      state.focusZone = 'board';
      renderEvalBar(state.evalWhiteCp);
      renderSquareHighlights();
      setIdolPose('neutral');
    }
  }

  // =========================================================================
  // HORIZONTAL PROMOTION BAR (DEFAULT QUEEN)
  // =========================================================================
  const PROMO_CHOICES = [
    { key: 'q', type: Core.TYPE_Q, label: 'Hậu' },
    { key: 'r', type: Core.TYPE_R, label: 'Xe' },
    { key: 'b', type: Core.TYPE_B, label: 'Tượng' },
    { key: 'n', type: Core.TYPE_N, label: 'Mã' }
  ];

  function openPromotionBar(fromSq, toSq) {
    state.pendingPromo = { from: fromSq, to: toSq, color: state.playerColor, idx: 0 };
    state.focusZone = 'promo';
    dom.promoOptions.innerHTML = PROMO_CHOICES.map((c, idx) => {
      const code = state.playerColor + c.key.toUpperCase();
      return `<button class="promo-btn${idx === 0 ? ' dpad-focus' : ''}" data-promo-idx="${idx}" type="button">
        <img src="${Themes.getPieceDataURI(prefs.pieceSet, code)}" alt="${c.label}" />
        <span>${c.label}</span>
      </button>`;
    }).join('');
    dom.promoOverlay.classList.remove('hidden');
    renderCursor();
  }

  function updatePromoFocus() {
    const btns = dom.promoOptions.querySelectorAll('.promo-btn');
    btns.forEach((b, i) => b.classList.toggle('dpad-focus', i === state.pendingPromo.idx));
  }

  function confirmPromotion(idx) {
    if (!state.pendingPromo) return;
    const choice = PROMO_CHOICES[idx] || PROMO_CHOICES[0];
    const promoPiece = Core.makePiece(state.pendingPromo.color, choice.type);
    const { from, to } = state.pendingPromo;
    closePromotionBar();
    const match = state.game.getLegalMoves(false).find(m => m.from === from && m.to === to && m.promo === promoPiece);
    if (match) executeMove(match, true);
  }

  function closePromotionBar() {
    state.pendingPromo = null;
    dom.promoOverlay.classList.add('hidden');
    if (state.focusZone === 'promo') {
      state.focusZone = 'board';
      renderCursor();
    }
  }

  // =========================================================================
  // QUICK MENU MODAL
  // =========================================================================
  function renderMenuContent() {
    document.querySelectorAll('#opt-side .opt-pill').forEach(btn => {
      btn.classList.toggle('selected', btn.dataset.side === prefs.sidePref);
    });
    document.querySelectorAll('#opt-time .opt-pill').forEach(btn => {
      btn.classList.toggle('selected', btn.dataset.time === prefs.timeControl);
    });
    dom.menuReviewGame.classList.toggle('hidden', state.game.history.length === 0);

    dom.idolGrid.innerHTML = Idols.IDOLS.map(idol => {
      const beaten = prefs.beatenIdols.includes(idol.id);
      const sel = idol.id === prefs.idolId ? ' selected' : '';
      return `<button class="idol-tile${sel}" data-idol-id="${idol.id}" type="button">
        ${beaten ? '<span class="idol-tile-check"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 8.5 6.5 12 13 4.5"/></svg></span>' : ''}
        <img class="idol-tile-img" src="${Idols.getPortraitUrl(idol.id, 'avatar')}" onerror="this.src='${Idols.getFallbackPortraitSVG(idol)}'" alt="${idol.name}" />
        <div class="idol-tile-name">${idol.name}</div>
        <div class="idol-tile-sub">${idol.elo} &middot; ${idol.tier}</div>
      </button>`;
    }).join('');

    dom.boardThemeGrid.innerHTML = Themes.BOARD_THEMES.map(t => {
      const sel = t.id === prefs.boardTheme ? ' selected' : '';
      return `<button class="theme-tile${sel}" data-board-theme="${t.id}" type="button">
        <div class="theme-swatch">
          <span style="background:${t.lightColor}"></span>
          <span style="background:${t.darkColor}"></span>
          <span style="background:${t.darkColor}"></span>
          <span style="background:${t.lightColor}"></span>
        </div>
        <div class="theme-name">${t.name}</div>
      </button>`;
    }).join('');

    dom.pieceSetGrid.innerHTML = Themes.PIECE_SETS.map(s => {
      const sel = s.id === prefs.pieceSet ? ' selected' : '';
      return `<button class="piece-tile${sel}" data-piece-set="${s.id}" type="button">
        <div class="piece-preview-pair">
          <img src="${Themes.getPieceDataURI(s.id, 'wN')}" alt="" />
          <img src="${Themes.getPieceDataURI(s.id, 'bK')}" alt="" />
        </div>
        <div class="theme-name">${s.name}</div>
      </button>`;
    }).join('');

    applySettingsUI();
  }

  function openMenu(initialTab) {
    renderMenuContent();
    state.focusZone = 'menu';
    dom.menuOverlay.classList.remove('hidden');
    switchMenuTab(initialTab || 'match');
    renderCursor();
  }

  function closeMenu() {
    dom.menuOverlay.classList.add('hidden');
    if (state.menuFocusEl) {
      state.menuFocusEl.classList.remove('dpad-focus');
      state.menuFocusEl = null;
    }
    if (state.focusZone === 'menu') {
      state.focusZone = state.reviewActive ? 'review' : 'board';
      renderCursor();
    }
  }

  function switchMenuTab(tabName) {
    state.menuTab = tabName;
    document.querySelectorAll('.menu-tab').forEach(t => {
      t.classList.toggle('active', t.dataset.tab === tabName);
    });
    document.querySelectorAll('.menu-pane').forEach(p => {
      p.classList.toggle('active', p.id === `tab-${tabName}`);
    });
    const first = getMenuFocusables()[0];
    setMenuFocus(first || null);
  }

  function getMenuFocusables() {
    const topBtns = Array.from(document.querySelectorAll('.menu-tab, #btn-menu-close'));
    const pane = $(`tab-${state.menuTab}`);
    const paneBtns = pane ? Array.from(pane.querySelectorAll('button:not(.hidden)')) : [];
    return topBtns.concat(paneBtns);
  }

  function setMenuFocus(el) {
    if (state.menuFocusEl) state.menuFocusEl.classList.remove('dpad-focus');
    state.menuFocusEl = el;
    if (el && state.inputMode === 'dpad') {
      el.classList.add('dpad-focus');
      if (el.scrollIntoView) el.scrollIntoView({ block: 'nearest' });
    }
  }

  function handleMenuDpad(dir) {
    const items = getMenuFocusables();
    if (items.length === 0) return;
    if (!state.menuFocusEl || !items.includes(state.menuFocusEl)) {
      setMenuFocus(items[0]);
      return;
    }
    const curRect = state.menuFocusEl.getBoundingClientRect();
    const cx = curRect.left + curRect.width / 2;
    const cy = curRect.top + curRect.height / 2;
    let best = null, bestScore = Infinity;

    for (const el of items) {
      if (el === state.menuFocusEl) continue;
      const r = el.getBoundingClientRect();
      const dx = (r.left + r.width / 2) - cx;
      const dy = (r.top + r.height / 2) - cy;
      if (dir === 'left' && dx >= -8) continue;
      if (dir === 'right' && dx <= 8) continue;
      if (dir === 'up' && dy >= -8) continue;
      if (dir === 'down' && dy <= 8) continue;
      const primary = (dir === 'left' || dir === 'right') ? Math.abs(dx) : Math.abs(dy);
      const secondary = (dir === 'left' || dir === 'right') ? Math.abs(dy) : Math.abs(dx);
      const score = primary + secondary * 2.6;
      if (score < bestScore) { bestScore = score; best = el; }
    }
    if (best) setMenuFocus(best);
  }

  // =========================================================================
  // 2.0s LONG-PRESS OK UNDO ENGINE
  // =========================================================================
  const RING_CIRC = 2 * Math.PI * 18;

  function startOkHold() {
    if (state.okHolding) return;
    if (performance.now() < state.suppressOkUntil) return;

    state.okHolding = true;
    state.okHoldStart = performance.now();
    state.okHoldFired = false;

    const canLongPressUndo =
      !state.reviewActive &&
      (state.focusZone === 'board' || state.focusZone === 'actions') &&
      state.game.history.length > 0 &&
      !state.aiThinking;

    if (!canLongPressUndo) return;

    const tick = (now) => {
      if (!state.okHolding) return;
      const elapsed = now - state.okHoldStart;

      if (elapsed >= HOLD_SHOW_DELAY_MS) {
        const pct = Math.min(1, (elapsed - HOLD_SHOW_DELAY_MS) / (HOLD_UNDO_MS - HOLD_SHOW_DELAY_MS));
        dom.holdHud.classList.remove('hidden');
        dom.holdRingFg.style.strokeDashoffset = String(RING_CIRC * (1 - pct));
        dom.holdPct.textContent = `${Math.round(pct * 100)}%`;
      }

      if (elapsed >= HOLD_UNDO_MS) {
        state.okHoldFired = true;
        state.okHolding = false;
        state.suppressOkUntil = performance.now() + 500;
        hideHoldHud();
        performUndo();
        return;
      }
      state.okHoldRaf = requestAnimationFrame(tick);
    };
    state.okHoldRaf = requestAnimationFrame(tick);
  }

  function endOkHold() {
    cancelAnimationFrame(state.okHoldRaf);
    hideHoldHud();
    if (state.okHoldFired || performance.now() < state.suppressOkUntil) {
      state.okHolding = false;
      state.okHoldFired = false;
      return;
    }
    if (!state.okHolding) return;
    state.okHolding = false;
    dispatchShortOk();
  }

  function cancelOkHold() {
    cancelAnimationFrame(state.okHoldRaf);
    state.okHolding = false;
    state.okHoldFired = false;
    hideHoldHud();
  }

  function hideHoldHud() {
    dom.holdHud.classList.add('hidden');
    dom.holdRingFg.style.strokeDashoffset = String(RING_CIRC);
    dom.holdPct.textContent = '0%';
  }

  function dispatchShortOk() {
    if (state.focusZone === 'board') {
      handleBoardOk();
    } else if (state.focusZone === 'actions') {
      const btn = actionBtns[state.actionIdx];
      if (btn && !btn.disabled) btn.click();
    } else if (state.focusZone === 'review') {
      const btn = reviewBtns[state.reviewFocusIdx];
      if (btn && !btn.disabled) btn.click();
    } else if (state.focusZone === 'promo') {
      confirmPromotion(state.pendingPromo.idx);
    } else if (state.focusZone === 'gameover') {
      const btns = getVisibleGameOverButtons();
      if (btns[state.gameoverFocusIdx]) btns[state.gameoverFocusIdx].click();
    } else if (state.focusZone === 'analyze') {
      dom.analyzeCancel.click();
    } else if (state.focusZone === 'summary') {
      const btns = [dom.sumBtnStep, dom.sumBtnRematch];
      if (btns[state.summaryFocusIdx]) btns[state.summaryFocusIdx].click();
    } else if (state.focusZone === 'menu') {
      if (state.menuFocusEl) state.menuFocusEl.click();
    }
  }

  // =========================================================================
  // UNIFIED REMOTE TV KEY DISPATCHER
  // =========================================================================
  function handleDirection(dir) {
    setInputMode('dpad');
    cancelOkHold();

    if (state.focusZone === 'board') {
      handleBoardDpad(dir);
    } else if (state.focusZone === 'actions') {
      if (dir === 'left') {
        state.focusZone = 'board';
        renderCursor();
      } else if (dir === 'up') {
        state.actionIdx = (state.actionIdx + 2) % 3;
        renderCursor();
      } else if (dir === 'down') {
        state.actionIdx = (state.actionIdx + 1) % 3;
        renderCursor();
      }
    } else if (state.focusZone === 'review') {
      // Intuitive TV Review navigation: Left/Right steps moves immediately! Up/Down switches buttons!
      if (dir === 'left') {
        state.reviewFocusIdx = 0;
        renderCursor();
        stepReview(-1);
      } else if (dir === 'right') {
        state.reviewFocusIdx = 1;
        renderCursor();
        stepReview(1);
      } else if (dir === 'down') {
        if (state.reviewFocusIdx <= 1) state.reviewFocusIdx = 2;
        else if (state.reviewFocusIdx === 2) state.reviewFocusIdx = 3;
        else state.reviewFocusIdx = 1;
        renderCursor();
      } else if (dir === 'up') {
        if (state.reviewFocusIdx === 3) state.reviewFocusIdx = 2;
        else if (state.reviewFocusIdx === 2) state.reviewFocusIdx = 1;
        else state.reviewFocusIdx = 3;
        renderCursor();
      }
    } else if (state.focusZone === 'promo') {
      if (dir === 'left') { state.pendingPromo.idx = (state.pendingPromo.idx + 3) % 4; updatePromoFocus(); }
      else if (dir === 'right') { state.pendingPromo.idx = (state.pendingPromo.idx + 1) % 4; updatePromoFocus(); }
    } else if (state.focusZone === 'gameover') {
      const len = getVisibleGameOverButtons().length;
      if (dir === 'up') { state.gameoverFocusIdx = (state.gameoverFocusIdx + len - 1) % len; updateGameOverFocus(); }
      else if (dir === 'down') { state.gameoverFocusIdx = (state.gameoverFocusIdx + 1) % len; updateGameOverFocus(); }
    } else if (state.focusZone === 'summary') {
      if (dir === 'left' || dir === 'right' || dir === 'up' || dir === 'down') {
        state.summaryFocusIdx = 1 - state.summaryFocusIdx;
        updateSummaryFocus();
      }
    } else if (state.focusZone === 'menu') {
      handleMenuDpad(dir);
    }
  }

  function handleBack() {
    setInputMode('dpad');
    cancelOkHold();

    if (state.focusZone === 'analyze') {
      state.reviewCancelled = true;
      AI.cancelAll();
      return;
    }
    if (state.focusZone === 'summary') {
      closeReviewSummary();
      return;
    }
    if (state.focusZone === 'review') {
      exitReviewMode(false);
      return;
    }
    if (state.focusZone === 'promo') {
      closePromotionBar();
      return;
    }
    if (state.focusZone === 'gameover') {
      closeGameOverOverlay();
      return;
    }
    if (state.focusZone === 'menu') {
      closeMenu();
      return;
    }
    if (state.selectedSq >= 0) {
      clearSelection(true);
      return;
    }
    if (state.focusZone === 'actions') {
      state.focusZone = 'board';
      renderCursor();
      return;
    }
    openMenu('match');
  }

  function classifyKey(e) {
    const code = e.keyCode || e.which || 0;
    const k = e.key || '';
    if (k === 'ArrowUp' || code === 38 || code === 19) return 'up';
    if (k === 'ArrowDown' || code === 40 || code === 20) return 'down';
    if (k === 'ArrowLeft' || code === 37 || code === 21) return 'left';
    if (k === 'ArrowRight' || code === 39 || code === 22) return 'right';
    if (k === 'Enter' || k === 'NumpadEnter' || k === ' ' || code === 13 || code === 23 || code === 66) return 'ok';
    if (k === 'Escape' || k === 'Backspace' || k === 'GoBack' || k === 'BrowserBack' || code === 4 || code === 27 || code === 8) return 'back';
    return null;
  }

  window.addEventListener('keydown', (e) => {
    const act = classifyKey(e);
    if (!act) return;
    e.preventDefault();
    e.stopPropagation();

    if (act === 'ok') {
      if (e.repeat) return;
      setInputMode('dpad');
      startOkHold();
    } else if (act === 'back') {
      if (e.repeat) return;
      handleBack();
    } else {
      handleDirection(act);
    }
  }, true);

  window.addEventListener('keyup', (e) => {
    const act = classifyKey(e);
    if (act === 'ok') {
      e.preventDefault();
      e.stopPropagation();
      endOkHold();
    }
  }, true);

  // Native Android TV Key Bridge hooks
  window.__tvKeyDown = function (name, isRepeat) {
    if (name === 'ok') {
      if (isRepeat) return;
      setInputMode('dpad');
      startOkHold();
    } else if (name === 'back') {
      if (!isRepeat) handleBack();
    } else if (name === 'up' || name === 'down' || name === 'left' || name === 'right') {
      handleDirection(name);
    }
  };
  window.__tvKeyUp = function (name) {
    if (name === 'ok') endOkHold();
  };

  try {
    history.pushState({ chess: 1 }, '');
    window.addEventListener('popstate', () => {
      history.pushState({ chess: 1 }, '');
      handleBack();
    });
  } catch (_) {}

  // =========================================================================
  // MOUSE MODE: SMOOTH DRAG & DROP, CLICK-TO-MOVE & RIGHT-CLICK ARROWS
  // =========================================================================
  function sqFromPoint(clientX, clientY) {
    const rect = dom.board.getBoundingClientRect();
    if (clientX < rect.left || clientX >= rect.right || clientY < rect.top || clientY >= rect.bottom) return -1;
    const vc = Math.floor(((clientX - rect.left) / rect.width) * 8);
    const vr = Math.floor(((clientY - rect.top) / rect.height) * 8);
    if (vr < 0 || vr > 7 || vc < 0 || vc > 7) return -1;
    return visualToSq(vr, vc);
  }

  let lastMouseX = -1, lastMouseY = -1;
  window.addEventListener('mousemove', (e) => {
    if (lastMouseX >= 0 && Math.hypot(e.clientX - lastMouseX, e.clientY - lastMouseY) > 5) {
      setInputMode('mouse');
    }
    lastMouseX = e.clientX;
    lastMouseY = e.clientY;

    if (state.drag) {
      const moved = Math.hypot(e.clientX - state.drag.startX, e.clientY - state.drag.startY);
      if (!state.drag.active && moved > 6) {
        state.drag.active = true;
        dom.dragGhost.innerHTML = `<img src="${Themes.getPieceDataURI(prefs.pieceSet, state.drag.pieceCode)}" alt="" />`;
        dom.dragGhost.classList.remove('hidden');
        renderSquareHighlights();
      }
      if (state.drag.active) {
        const half = dom.dragGhost.offsetWidth / 2;
        dom.dragGhost.style.transform = `translate3d(${e.clientX - half}px, ${e.clientY - half}px, 0)`;
      }
    }
  });

  dom.board.addEventListener('contextmenu', (e) => e.preventDefault());

  function handleRightDown(sq) {
    if (sq < 0 || state.reviewActive) return;
    state.rightDragFrom = sq;
  }

  function handleRightUp(sq) {
    if (state.rightDragFrom < 0 || sq < 0 || state.reviewActive) {
      state.rightDragFrom = -1;
      return;
    }
    const from = state.rightDragFrom;
    state.rightDragFrom = -1;
    if (from === sq) {
      if (state.userMarks.has(sq)) state.userMarks.delete(sq);
      else state.userMarks.add(sq);
    } else {
      const idx = state.userArrows.findIndex(a => a.from === from && a.to === sq);
      if (idx >= 0) state.userArrows.splice(idx, 1);
      else state.userArrows.push({ from, to: sq });
    }
    renderSquareHighlights();
  }

  window.__tvRightMouseDown = function (x, y) {
    setInputMode('mouse');
    handleRightDown(sqFromPoint(x, y));
  };
  window.__tvRightMouseUp = function (x, y) {
    setInputMode('mouse');
    handleRightUp(sqFromPoint(x, y));
  };

  dom.board.addEventListener('mousedown', (e) => {
    if (performance.now() < state.suppressOkUntil) return;
    setInputMode('mouse');
    if (state.reviewActive) return;

    const sq = sqFromPoint(e.clientX, e.clientY);
    if (sq < 0) return;
    if (e.button === 2) { e.preventDefault(); handleRightDown(sq); return; }
    if (e.button !== 0) return;

    if (state.userMarks.size > 0 || state.userArrows.length > 0) {
      state.userMarks.clear();
      state.userArrows = [];
      renderSquareHighlights();
    }

    if (!isPlayerTurn()) return;
    state.cursorSq = sq;

    if (state.selectedSq >= 0 && state.legalFromSelected.some(m => m.to === sq)) {
      attemptPlayerMove(state.selectedSq, sq);
      return;
    }

    const p = state.game.board[sq];
    if (p !== Core.EMPTY && Core.pieceColor(p) === state.playerColor) {
      const wasSelected = state.selectedSq === sq;
      selectSquare(sq, false);
      state.drag = {
        fromSq: sq,
        pieceCode: Core.PIECE_CODE[p],
        startX: e.clientX,
        startY: e.clientY,
        active: false,
        wasSelected
      };
    } else {
      clearSelection(false);
    }
  });

  window.addEventListener('mouseup', (e) => {
    if (e.button === 2) { handleRightUp(sqFromPoint(e.clientX, e.clientY)); return; }
    if (!state.drag) return;
    const d = state.drag;
    state.drag = null;
    dom.dragGhost.classList.add('hidden');

    if (d.active) {
      const targetSq = sqFromPoint(e.clientX, e.clientY);
      if (targetSq >= 0 && targetSq !== d.fromSq && state.legalFromSelected.some(m => m.to === targetSq)) {
        // Instantly snap dragged piece into destination without double-sliding from origin
        const node = pieceNodesBySq.get(d.fromSq);
        if (node) node.el.classList.add('no-anim');
        attemptPlayerMove(d.fromSq, targetSq);
        if (node) requestAnimationFrame(() => node.el.classList.remove('no-anim'));
        return;
      }
      renderSquareHighlights();
    } else if (d.wasSelected) {
      clearSelection(false);
    }
  });

  // =========================================================================
  // BUTTON & MODAL EVENT WIRING
  // =========================================================================
  dom.btnUndo.addEventListener('click', () => { if (performance.now() >= state.suppressOkUntil) performUndo(); });
  dom.btnHint.addEventListener('click', () => { if (performance.now() >= state.suppressOkUntil) performHint(); });
  dom.btnMenu.addEventListener('click', () => { if (performance.now() >= state.suppressOkUntil) openMenu('match'); });

  dom.revBtnPrev.addEventListener('click', () => stepReview(-1));
  dom.revBtnNext.addEventListener('click', () => stepReview(1));
  dom.revBtnSummary.addEventListener('click', openReviewSummary);
  dom.revBtnExit.addEventListener('click', () => exitReviewMode(false));

  dom.analyzeCancel.addEventListener('click', () => {
    state.reviewCancelled = true;
    AI.cancelAll();
  });

  dom.sumBtnStep.addEventListener('click', () => {
    closeReviewSummary();
    if (state.reviewPly === 0 && state.reviewData && state.reviewData.plies.length > 0) {
      stepReview(1);
    }
  });
  dom.sumBtnRematch.addEventListener('click', startNewGame);

  dom.menuClose.addEventListener('click', closeMenu);
  dom.menuOverlay.addEventListener('click', (e) => { if (e.target === dom.menuOverlay) closeMenu(); });

  document.querySelectorAll('.menu-tab').forEach(btn => {
    btn.addEventListener('click', () => switchMenuTab(btn.dataset.tab));
  });
  document.querySelectorAll('#opt-side .opt-pill').forEach(btn => {
    btn.addEventListener('click', () => { prefs.sidePref = btn.dataset.side; savePrefs(); renderMenuContent(); });
  });
  document.querySelectorAll('#opt-time .opt-pill').forEach(btn => {
    btn.addEventListener('click', () => { prefs.timeControl = btn.dataset.time; savePrefs(); renderMenuContent(); });
  });

  dom.menuStartNew.addEventListener('click', startNewGame);
  dom.menuReviewGame.addEventListener('click', startGameReview);
  dom.menuResign.addEventListener('click', () => {
    if (state.gameOver) { closeMenu(); return; }
    closeMenu();
    state.gameOver = true;
    AI.cancelAll();
    const opp = state.playerColor === Core.WHITE ? Core.BLACK : Core.WHITE;
    finishGame(opp, 'Bách Lý xin đầu hàng');
  });
  dom.menuExitTv.addEventListener('click', () => {
    if (window.AndroidChess && typeof window.AndroidChess.exitApp === 'function') window.AndroidChess.exitApp();
  });

  dom.idolGrid.addEventListener('click', (e) => {
    const tile = e.target.closest('.idol-tile');
    if (!tile) return;
    prefs.idolId = tile.dataset.idolId;
    savePrefs();
    startNewGame();
  });

  dom.boardThemeGrid.addEventListener('click', (e) => {
    const tile = e.target.closest('.theme-tile');
    if (!tile) return;
    prefs.boardTheme = tile.dataset.boardTheme;
    savePrefs();
    applyBoardTheme(prefs.boardTheme);
    renderMenuContent();
    showToast(`Đã đổi bàn cờ: ${Themes.getBoardTheme(prefs.boardTheme).name}`);
  });

  dom.pieceSetGrid.addEventListener('click', (e) => {
    const tile = e.target.closest('.piece-tile');
    if (!tile) return;
    prefs.pieceSet = tile.dataset.pieceSet;
    savePrefs();
    refreshPieceSetImages();
    renderMenuContent();
    renderStrips();
    const setObj = Themes.PIECE_SETS.find(s => s.id === prefs.pieceSet);
    showToast(`Đã đổi quân cờ: ${setObj ? setObj.name : ''}`);
  });

  dom.toggleEval.addEventListener('click', () => {
    prefs.showEval = !prefs.showEval;
    savePrefs();
    applySettingsUI();
    if (prefs.showEval && !state.reviewActive) requestEvalUpdate();
  });

  dom.toggleSound.addEventListener('click', () => {
    prefs.muted = !prefs.muted;
    savePrefs();
    applySettingsUI();
    if (!prefs.muted) Audio.playSelect();
  });

  dom.promoOptions.addEventListener('click', (e) => {
    const btn = e.target.closest('.promo-btn');
    if (btn) confirmPromotion(parseInt(btn.dataset.promoIdx, 10));
  });

  dom.goReview.addEventListener('click', startGameReview);
  dom.goNextIdol.addEventListener('click', () => {
    const next = Idols.getNextIdol(prefs.idolId);
    if (next) {
      prefs.idolId = next.id;
      savePrefs();
      startNewGame();
    }
  });
  dom.goRematch.addEventListener('click', startNewGame);
  dom.goIdols.addEventListener('click', () => { closeGameOverOverlay(); openMenu('idols'); });
  dom.goClose.addEventListener('click', closeGameOverOverlay);

  window.addEventListener('resize', () => {
    renderCursor();
    renderReviewBadgePin();
  });

  setTimeout(() => {
    if (AI.engineMode === 'stockfish') {
      dom.engineStatusText.textContent = 'Stockfish 10 WASM (Single-thread · 8MB RAM · Chuẩn 400–2500 Elo)';
      dom.engineStatusPill.textContent = 'WASM 60fps';
    } else {
      dom.engineStatusText.textContent = 'Nhân AI Pure-JS PeSTO + Quiescence + Zobrist TT (Offline)';
      dom.engineStatusPill.textContent = 'JS Engine';
    }
  }, 1800);

  // =========================================================================
  // BOOTSTRAP
  // =========================================================================
  buildBoardDOM();
  applyBoardTheme(prefs.boardTheme);
  applySettingsUI();
  startNewGame();
})();
