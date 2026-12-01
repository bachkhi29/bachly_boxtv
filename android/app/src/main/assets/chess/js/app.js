/**
 * K-Pop Chess — TV & Desktop Hybrid Application Controller
 * Dual Input Auto-Switching: Android TV Remote D-Pad + Mouse (Drag & Drop, Click, Right-Click Arrows)
 * Features: Smart 2-Phase D-Pad Cursor, 2.0s Long-Press OK Undo (with repeat & release-click guards),
 *           Back Button Stack, Stockfish 10 WASM + JS Fallback, 8 Idols, 5 Piece Sets, 6 Board Themes.
 */
(function () {
  'use strict';

  const Core = window.ChessCore;
  const Themes = window.ChessThemes;
  const Idols = window.ChessIdols;
  const Audio = window.ChessAudio;
  const AI = new window.AIBridge();

  const STORAGE_KEY = 'kpop_chess_tv_state_v1';
  const HOLD_UNDO_MS = 2000;
  const HOLD_SHOW_DELAY_MS = 220;
  const LONG_THINK_MS = 18000;

  // =========================================================================
  // PERSISTENT STATE
  // =========================================================================
  const prefs = loadPrefs();

  function loadPrefs() {
    const defaults = {
      idolId: 'ian',
      boardTheme: 'tournament',
      pieceSet: 'neo',
      sidePref: 'w',       // 'w' | 'b' | 'random'
      timeControl: 'unlimited', // 'unlimited' | '10+0' | '15+10' | '5+0'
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
  // RUNTIME GAME & INPUT STATE
  // =========================================================================
  const state = {
    game: new Core.ChessGame(),
    playerColor: Core.WHITE,
    flipped: false,
    inputMode: 'dpad',      // 'dpad' | 'mouse'
    focusZone: 'board',     // 'board' | 'actions' | 'promo' | 'menu' | 'gameover'
    cursorSq: 52,           // e2
    actionIdx: 0,           // 0: undo, 1: hint, 2: menu
    selectedSq: -1,
    legalFromSelected: [],
    lastMove: null,         // { from, to }
    hintArrow: null,        // { from, to }
    userMarks: new Set(),   // right-click squares
    userArrows: [],         // right-drag arrows [{from, to}]
    aiThinking: false,
    gameOver: false,
    pendingPromo: null,     // { from, to, color, idx }
    evalWhiteCp: 0,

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

    // Menu modal navigation
    menuTab: 'match',
    menuFocusEl: null,
    gameoverFocusIdx: 0,
    speechTimer: null,
    toastTimer: null
  };

  // =========================================================================
  // DOM REFERENCES
  // =========================================================================
  const $ = (id) => document.getElementById(id);
  const dom = {
    stage: $('tv-stage'),
    board: $('board'),
    boardFrame: $('board-frame'),
    arrowsSvg: $('board-arrows'),
    dpadCursor: $('dpad-cursor'),
    evalBar: $('eval-bar'),
    evalFillWhite: $('eval-fill-white'),
    evalTop: $('eval-label-top'),
    evalBottom: $('eval-label-bottom'),

    topAvatar: $('idol-avatar-top'),
    topThinkDot: $('idol-think-dot'),
    topName: $('top-name'),
    topElo: $('top-elo'),
    topCaptured: $('top-captured'),
    clockTop: $('clock-top'),

    playerSidePill: $('player-side-pill'),
    turnBadge: $('turn-badge'),
    bottomCaptured: $('bottom-captured'),
    clockBottom: $('clock-bottom'),

    btnUndo: $('btn-undo'),
    btnHint: $('btn-hint'),
    btnMenu: $('btn-menu'),

    idolPanelName: $('idol-panel-name'),
    idolPanelTier: $('idol-panel-tier'),
    idolPanelElo: $('idol-panel-elo'),
    idolBeatenBadge: $('idol-beaten-badge'),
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
    goRematch: $('go-btn-rematch'),
    goIdols: $('go-btn-idols'),
    goClose: $('go-btn-close'),

    menuOverlay: $('menu-overlay'),
    menuClose: $('btn-menu-close'),
    menuStartNew: $('menu-start-new'),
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
  const squareEls = new Array(64);

  // =========================================================================
  // BOARD COORDINATE & VISUAL HELPERS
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
    return !state.gameOver && !state.aiThinking && state.game.turn === state.playerColor;
  }

  function showToast(msg) {
    dom.toast.textContent = msg;
    dom.toast.classList.remove('hidden');
    clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(() => dom.toast.classList.add('hidden'), 2200);
  }

  // =========================================================================
  // THEME & PIECE SET APPLICATION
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
    dom.evalBar.classList.toggle('hidden', !prefs.showEval);
    dom.stage.classList.toggle('eval-hidden', !prefs.showEval);
    dom.valEval.textContent = prefs.showEval ? 'Đang bật' : 'Đang tắt';
    dom.valEval.classList.toggle('on', prefs.showEval);
    dom.valSound.textContent = prefs.muted ? 'Đang tắt' : 'Đang bật';
    dom.valSound.classList.toggle('on', !prefs.muted);

    // Show "Thoát về LTvLauncher" button when running inside native Android ChessActivity
    if (window.AndroidChess && typeof window.AndroidChess.exitApp === 'function') {
      dom.menuExitTv.classList.remove('hidden');
    }
  }

  // =========================================================================
  // IDOL STAGE & SPEECH BUBBLE
  // =========================================================================
  let currentPose = '';

  function renderIdolMeta() {
    const idol = Idols.getIdol(prefs.idolId);
    dom.topName.textContent = idol.name;
    dom.topElo.textContent = `${idol.elo} Elo`;
    dom.idolPanelName.textContent = idol.name;
    dom.idolPanelTier.textContent = idol.tier;
    dom.idolPanelElo.textContent = `${idol.elo} Elo`;

    const beaten = prefs.beatenIdols.includes(idol.id);
    dom.idolBeatenBadge.classList.toggle('hidden', !beaten);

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

  function idolSpeak(eventName, pose) {
    const line = Idols.getLine(prefs.idolId, eventName);
    if (pose) setIdolPose(pose);
    dom.idolSpeech.classList.add('speech-fade');
    clearTimeout(state.speechTimer);
    state.speechTimer = setTimeout(() => {
      dom.idolSpeech.textContent = line;
      dom.idolSpeech.classList.remove('speech-fade');
    }, 140);
  }

  // =========================================================================
  // BOARD DOM CREATION & RENDERING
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
        dom.board.appendChild(el);
        squareEls[(vr << 3) | vc] = el;
      }
    }
  }

  function renderBoard() {
    const g = state.game;
    const inChk = g.inCheck(g.turn);
    const kingInCheckSq = inChk ? g.kingSq[g.turn] : -1;
    const legalMap = new Map();
    for (const m of state.legalFromSelected) {
      if (!legalMap.has(m.to)) legalMap.set(m.to, m);
    }

    const files = 'abcdefgh';

    for (let vr = 0; vr < 8; vr++) {
      for (let vc = 0; vc < 8; vc++) {
        const sq = visualToSq(vr, vc);
        const el = squareEls[(vr << 3) | vc];
        const isLight = ((sq >> 3) + (sq & 7)) % 2 === 0;
        el.className = 'sq ' + (isLight ? 'light' : 'dark');
        el.dataset.sq = String(sq);

        if (state.lastMove && (sq === state.lastMove.from || sq === state.lastMove.to)) {
          el.classList.add('last-move');
        }
        if (sq === state.selectedSq) {
          el.classList.add('selected');
        }
        if (sq === kingInCheckSq) {
          el.classList.add('in-check');
        }
        if (state.userMarks.has(sq)) {
          el.classList.add('user-mark');
        }

        let html = '';
        // Coordinates on left & bottom edges
        if (vc === 0) {
          html += `<span class="coord-rank">${8 - (sq >> 3)}</span>`;
        }
        if (vr === 7) {
          html += `<span class="coord-file">${files[sq & 7]}</span>`;
        }

        const p = g.board[sq];
        if (p !== Core.EMPTY) {
          const code = Core.PIECE_CODE[p];
          const draggingCls = (state.drag && state.drag.fromSq === sq) ? ' dragging-origin' : '';
          html += `<div class="piece${draggingCls}">${Themes.getPieceSVG(prefs.pieceSet, code)}</div>`;
        }

        const legalTarget = legalMap.get(sq);
        if (legalTarget) {
          if (p !== Core.EMPTY || legalTarget.ep) {
            html += '<div class="legal-ring"></div>';
          } else {
            html += '<div class="legal-dot"></div>';
          }
        }

        el.innerHTML = html;
      }
    }

    renderArrows();
    renderStrips();
    renderCursor();
  }

  function renderArrows() {
    const list = [];
    if (state.hintArrow) {
      list.push({ from: state.hintArrow.from, to: state.hintArrow.to, color: '#81b64c', opacity: 0.88 });
    }
    for (const a of state.userArrows) {
      list.push({ from: a.from, to: a.to, color: '#e6a23c', opacity: 0.86 });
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

  function renderStrips() {
    const cap = state.game.getCapturedAndMaterial();
    const playerIsW = state.playerColor === Core.WHITE;
    const playerCaps = playerIsW ? cap.capturedByWhite : cap.capturedByBlack;
    const idolCaps = playerIsW ? cap.capturedByBlack : cap.capturedByWhite;
    const playerDiff = playerIsW ? cap.diffWhite : cap.diffBlack;
    const idolDiff = playerIsW ? cap.diffBlack : cap.diffWhite;

    dom.topCaptured.innerHTML =
      idolCaps.map(c => `<span class="cap-piece">${Themes.getPieceSVG(prefs.pieceSet, c)}</span>`).join('') +
      (idolDiff > 0 ? `<span class="mat-diff">+${idolDiff}</span>` : '');

    dom.bottomCaptured.innerHTML =
      playerCaps.map(c => `<span class="cap-piece">${Themes.getPieceSVG(prefs.pieceSet, c)}</span>`).join('') +
      (playerDiff > 0 ? `<span class="mat-diff">+${playerDiff}</span>` : '');

    dom.playerSidePill.textContent = playerIsW ? 'Trắng' : 'Đen';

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

    dom.topThinkDot.classList.toggle('hidden', !state.aiThinking);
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
      // Smooth logistic curve mapping centipawns to bar %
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
      if (state.gameOver || state.game.history.length === 0) return;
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
    if (!state.clockEnabled) return;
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
  // D-PAD CURSOR RENDERING & SMART 2-PHASE FLOW
  // =========================================================================
  function setInputMode(mode) {
    if (state.inputMode === mode) return;
    state.inputMode = mode;
    document.body.classList.toggle('mode-dpad', mode === 'dpad');
    document.body.classList.toggle('mode-mouse', mode === 'mouse');
    renderCursor();
  }

  function renderCursor() {
    // Clear action focus classes
    actionBtns.forEach((b, i) => {
      b.classList.toggle('dpad-focus', state.inputMode === 'dpad' && state.focusZone === 'actions' && state.actionIdx === i);
    });

    if (state.inputMode !== 'dpad' || state.focusZone !== 'board') {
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

  /**
   * Smart turn-start focus: automatically lands cursor on a movable piece of Bách Lý
   * (prefers last interacted piece or closest movable piece to center).
   */
  function autoFocusMovablePlayerPiece() {
    const legal = state.game.getLegalMoves(false);
    if (legal.length === 0) return;
    const movableSet = new Set(legal.map(m => m.from));

    if (movableSet.has(state.cursorSq)) {
      renderCursor();
      return;
    }
    // Prefer piece nearest to current cursor or central squares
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

    // Smart Phase-2 auto-jump for Remote TV: immediately jump cursor to nearest legal target
    if (fromDpad) {
      const origV = sqToVisual(sq);
      let bestTarget = moves[0].to;
      let bestScore = Infinity;
      for (const m of moves) {
        const tv = sqToVisual(m.to);
        const dist = Math.hypot(tv.vr - origV.vr, tv.vc - origV.vc);
        // Slightly favor captures and forward advance
        const bonus = (m.captured !== Core.EMPTY ? -0.9 : 0) + (tv.vr < origV.vr ? -0.35 : 0);
        if (dist + bonus < bestScore) {
          bestScore = dist + bonus;
          bestTarget = m.to;
        }
      }
      state.cursorSq = bestTarget;
    }
    renderBoard();
  }

  function clearSelection(returnCursorToSelected) {
    if (returnCursorToSelected && state.selectedSq >= 0) {
      state.cursorSq = state.selectedSq;
    }
    state.selectedSq = -1;
    state.legalFromSelected = [];
    renderBoard();
  }

  function handleBoardDpad(dir) {
    const curV = sqToVisual(state.cursorSq);
    const dvr = dir === 'up' ? -1 : dir === 'down' ? 1 : 0;
    const dvc = dir === 'left' ? -1 : dir === 'right' ? 1 : 0;

    // PHASE 2: Piece is locked — smart directional snapping among legal targets (+ origin square)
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
        const proj = dr * dvr + dc * dvc; // forward progress along pressed direction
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

      // If no legal square in that direction, cycle smoothly to next legal target in order
      const list = Array.from(new Set(state.legalFromSelected.map(m => m.to)));
      if (list.length > 1) {
        const idx = list.indexOf(state.cursorSq);
        const step = (dir === 'right' || dir === 'down') ? 1 : -1;
        state.cursorSq = list[(idx + step + list.length) % list.length];
        renderCursor();
      }
      return;
    }

    // PHASE 1: Free 8x8 grid movement with right-edge jump to Action Buttons & left-edge wrap
    if (dir === 'right' && curV.vc === 7) {
      state.focusZone = 'actions';
      state.actionIdx = curV.vr < 3 ? 0 : (curV.vr < 6 ? 1 : 2);
      renderCursor();
      return;
    }

    let nvr = curV.vr + dvr;
    let nvc = curV.vc + dvc;
    if (nvc < 0) nvc = 7; // Wrap-around from file a -> file h
    if (nvr < 0) nvr = 7;
    if (nvr > 7) nvr = 0;

    state.cursorSq = visualToSq(nvr, nvc);
    renderCursor();
  }

  function handleBoardOk() {
    if (!isPlayerTurn()) return;
    const sq = state.cursorSq;

    if (state.selectedSq >= 0) {
      // Pressing OK on selected piece itself cancels selection
      if (sq === state.selectedSq) {
        clearSelection(false);
        return;
      }
      // Pressing OK on a legal destination executes move
      const matching = state.legalFromSelected.filter(m => m.to === sq);
      if (matching.length > 0) {
        attemptPlayerMove(state.selectedSq, sq);
        return;
      }
      // Pressing OK on another own movable piece switches immediately
      const p = state.game.board[sq];
      if (p !== Core.EMPTY && Core.pieceColor(p) === state.playerColor) {
        selectSquare(sq, true);
        return;
      }
      clearSelection(true);
      return;
    }

    // Phase 1: lock own movable piece
    selectSquare(sq, true);
  }

  // =========================================================================
  // EXECUTING MOVES, PROMOTION & AI TURN
  // =========================================================================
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

    // Clock increment
    if (state.clockEnabled && state.clockInc > 0) {
      if (moverColor === Core.WHITE) state.clockW += state.clockInc;
      else state.clockB += state.clockInc;
    }

    state.lastMove = { from: rec.move.from, to: rec.move.to };
    state.cursorSq = rec.move.to;

    // Audio cue
    if (rec.inCheck) Audio.playCheck();
    else if (rec.move.promo) Audio.playPromote();
    else if (rec.move.castle) Audio.playCastle();
    else if (rec.move.captured !== Core.EMPTY) Audio.playCapture();
    else Audio.playMove();

    renderBoard();

    // Check FIDE game termination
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
      finishGame(status.winner, reasonMap[status.reason] || 'Kết thúc ván cờ');
      return;
    }

    // Live Idol commentary on key events
    if (byPlayer) {
      if (rec.move.captured !== Core.EMPTY && Math.random() < 0.72) {
        idolSpeak('playerCapture', 'thinking');
      } else {
        setIdolPose('thinking');
      }
      requestEvalUpdate();
      triggerIdolMove();
    } else {
      if (rec.inCheck) {
        idolSpeak('check', 'neutral');
      } else if (rec.move.captured !== Core.EMPTY && Math.random() < 0.72) {
        idolSpeak('idolCapture', 'neutral');
      } else {
        setIdolPose('neutral');
      }
      requestEvalUpdate();
      if (state.inputMode === 'dpad' && state.focusZone === 'board') {
        autoFocusMovablePlayerPiece();
      }
      startLongThinkTimer();
    }
  }

  function triggerIdolMove() {
    if (state.gameOver) return;
    state.aiThinking = true;
    renderStrips();

    const idol = Idols.getIdol(prefs.idolId);
    const fen = state.game.toFEN();
    const uciHist = state.game.getUciHistory();
    const minThinkMs = 340;
    const t0 = performance.now();

    AI.getBestMove(fen, uciHist, idol.elo).then((res) => {
      if (!res || !res.uci || state.gameOver || state.game.toFEN() !== fen) {
        state.aiThinking = false;
        renderStrips();
        return;
      }
      const elapsed = performance.now() - t0;
      const wait = Math.max(0, minThinkMs - elapsed);
      setTimeout(() => {
        if (state.gameOver || state.game.toFEN() !== fen) {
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
          // Ultra-safe guard: pick first legal move if UCI mismatched
          const fallback = state.game.getLegalMoves(false)[0];
          if (fallback) executeMove(fallback, false);
        }
      }, wait);
    });
  }

  function requestEvalUpdate() {
    if (!prefs.showEval || state.gameOver) return;
    const fen = state.game.toFEN();
    AI.getEval(fen).then((res) => {
      if (res && typeof res.whiteCp === 'number' && state.game.toFEN() === fen) {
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
  // UNDO, HINT & NEW GAME
  // =========================================================================
  function performUndo() {
    if (state.aiThinking) return;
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

    // Undo a full turn pair (Idol + Player) so it stays Bách Lý's turn
    let undone = 0;
    while (state.game.history.length > 0 && undone < 2) {
      state.game.undoMove();
      undone++;
      if (state.game.turn === state.playerColor) break;
    }
    // If Bách Lý is Black and undid back to move 0 (White's turn), let Idol open again
    const prev = state.game.history[state.game.history.length - 1];
    state.lastMove = prev ? { from: prev.move.from, to: prev.move.to } : null;

    Audio.playUndo();
    idolSpeak('undo', 'neutral');
    renderBoard();
    requestEvalUpdate();

    if (state.game.turn !== state.playerColor) {
      triggerIdolMove();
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
      if (!res || !res.bestUci || state.game.toFEN() !== fen) return;
      const m = state.game.findLegalMoveByUCI(res.bestUci);
      if (!m) return;
      state.hintArrow = { from: m.from, to: m.to };
      state.cursorSq = m.from;
      state.focusZone = 'board';
      renderBoard();
      showToast(`Gợi ý: ${Core.sqToAlgebraic(m.from)} → ${Core.sqToAlgebraic(m.to)}`);
    });
  }

  function startNewGame() {
    AI.cancelAll();
    clearLongThinkTimer();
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
    state.focusZone = 'board';
    state.cursorSq = state.playerColor === Core.WHITE ? 52 : 12;

    renderIdolMeta();
    setupClock();
    renderEvalBar(0);
    renderBoard();
    idolSpeak('start', 'greeting');

    if (state.game.turn !== state.playerColor) {
      triggerIdolMove();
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
    } else if (isDraw) {
      dom.gameoverBadge.textContent = 'Hòa cờ';
      dom.gameoverBadge.className = 'gameover-badge draw';
      dom.gameoverTitle.textContent = 'Ván cờ hòa';
      idolSpeak('draw', 'neutral');
      Audio.playGameOver(false);
    } else {
      dom.gameoverBadge.textContent = 'Thất bại';
      dom.gameoverBadge.className = 'gameover-badge loss';
      dom.gameoverTitle.textContent = `${idol.name} thắng`;
      idolSpeak('loss', 'victory');
      Audio.playGameOver(false);
    }

    dom.gameoverReason.textContent = reasonText;
    dom.gameoverOverlay.classList.remove('hidden');
    state.focusZone = 'gameover';
    state.gameoverFocusIdx = 0;
    updateGameOverFocus();
  }

  function closeGameOverOverlay() {
    dom.gameoverOverlay.classList.add('hidden');
    if (state.focusZone === 'gameover') {
      state.focusZone = 'board';
      renderCursor();
    }
  }

  function updateGameOverFocus() {
    const btns = [dom.goRematch, dom.goIdols, dom.goClose];
    btns.forEach((b, i) => b.classList.toggle('dpad-focus', state.inputMode === 'dpad' && i === state.gameoverFocusIdx));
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
        ${Themes.getPieceSVG(prefs.pieceSet, code)}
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
  // QUICK MENU MODAL (TABS + FULL D-PAD & MOUSE NAVIGATION)
  // =========================================================================
  function renderMenuContent() {
    // Side & Time pills
    document.querySelectorAll('#opt-side .opt-pill').forEach(btn => {
      btn.classList.toggle('selected', btn.dataset.side === prefs.sidePref);
    });
    document.querySelectorAll('#opt-time .opt-pill').forEach(btn => {
      btn.classList.toggle('selected', btn.dataset.time === prefs.timeControl);
    });

    // 8 Idols Grid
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

    // 6 Board Themes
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

    // 5 Piece Sets
    dom.pieceSetGrid.innerHTML = Themes.PIECE_SETS.map(s => {
      const sel = s.id === prefs.pieceSet ? ' selected' : '';
      return `<button class="piece-tile${sel}" data-piece-set="${s.id}" type="button">
        <div class="piece-preview-pair">
          ${Themes.getPieceSVG(s.id, 'wN')}
          ${Themes.getPieceSVG(s.id, 'bK')}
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
      state.focusZone = 'board';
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

    let best = null;
    let bestScore = Infinity;

    for (const el of items) {
      if (el === state.menuFocusEl) continue;
      const r = el.getBoundingClientRect();
      const ex = r.left + r.width / 2;
      const ey = r.top + r.height / 2;
      const dx = ex - cx;
      const dy = ey - cy;

      if (dir === 'left' && dx >= -8) continue;
      if (dir === 'right' && dx <= 8) continue;
      if (dir === 'up' && dy >= -8) continue;
      if (dir === 'down' && dy <= 8) continue;

      const primary = (dir === 'left' || dir === 'right') ? Math.abs(dx) : Math.abs(dy);
      const secondary = (dir === 'left' || dir === 'right') ? Math.abs(dy) : Math.abs(dx);
      const score = primary + secondary * 2.6;
      if (score < bestScore) {
        bestScore = score;
        best = el;
      }
    }

    if (best) setMenuFocus(best);
  }

  // =========================================================================
  // 2.0s LONG-PRESS OK UNDO ENGINE (BULLETPROOF FOR ANDROID TV REMOTE)
  // =========================================================================
  const RING_CIRC = 2 * Math.PI * 18; // ~113.1

  function startOkHold() {
    // Ignore if already holding (anti-repeat guard) or suppressed right after Undo
    if (state.okHolding) return;
    if (performance.now() < state.suppressOkUntil) return;

    state.okHolding = true;
    state.okHoldStart = performance.now();
    state.okHoldFired = false;

    const canLongPressUndo =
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
        // Trigger Undo immediately at 2.0s WITHOUT waiting for key release!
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

    // Critical guard: if 2.0s Undo just fired, swallow the release completely!
    if (state.okHoldFired || performance.now() < state.suppressOkUntil) {
      state.okHolding = false;
      state.okHoldFired = false;
      return;
    }
    if (!state.okHolding) return;
    state.okHolding = false;

    // Normal short OK press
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
    } else if (state.focusZone === 'promo') {
      confirmPromotion(state.pendingPromo.idx);
    } else if (state.focusZone === 'gameover') {
      const btns = [dom.goRematch, dom.goIdols, dom.goClose];
      if (btns[state.gameoverFocusIdx]) btns[state.gameoverFocusIdx].click();
    } else if (state.focusZone === 'menu') {
      if (state.menuFocusEl) state.menuFocusEl.click();
    }
  }

  // =========================================================================
  // UNIFIED REMOTE TV KEY DISPATCHER (BROWSER + NATIVE ANDROID TV BRIDGE)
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
    } else if (state.focusZone === 'promo') {
      if (dir === 'left') {
        state.pendingPromo.idx = (state.pendingPromo.idx + 3) % 4;
        updatePromoFocus();
      } else if (dir === 'right') {
        state.pendingPromo.idx = (state.pendingPromo.idx + 1) % 4;
        updatePromoFocus();
      }
    } else if (state.focusZone === 'gameover') {
      if (dir === 'up') {
        state.gameoverFocusIdx = (state.gameoverFocusIdx + 2) % 3;
        updateGameOverFocus();
      } else if (dir === 'down') {
        state.gameoverFocusIdx = (state.gameoverFocusIdx + 1) % 3;
        updateGameOverFocus();
      }
    } else if (state.focusZone === 'menu') {
      handleMenuDpad(dir);
    }
  }

  function handleBack() {
    setInputMode('dpad');
    cancelOkHold();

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
      if (e.repeat) return; // Anti-repeat guard for 2.0s Long-Press Undo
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

  // Native Android TV Key Bridge hooks (called directly from ChessActivity.java dispatchKeyEvent)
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
    if (name === 'ok') {
      endOkHold();
    }
  };

  // Block accidental browser history back exit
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
    if (clientX < rect.left || clientX >= rect.right || clientY < rect.top || clientY >= rect.bottom) {
      return -1;
    }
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
        dom.dragGhost.innerHTML = Themes.getPieceSVG(prefs.pieceSet, state.drag.pieceCode);
        dom.dragGhost.classList.remove('hidden');
        renderBoard();
      }
      if (state.drag.active) {
        const half = dom.dragGhost.offsetWidth / 2;
        dom.dragGhost.style.transform = `translate3d(${e.clientX - half}px, ${e.clientY - half}px, 0)`;
      }
    }
  });

  dom.board.addEventListener('contextmenu', (e) => e.preventDefault());

  function handleRightDown(sq) {
    if (sq < 0) return;
    state.rightDragFrom = sq;
  }

  function handleRightUp(sq) {
    if (state.rightDragFrom < 0 || sq < 0) {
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
    renderBoard();
  }

  // Native Android 13 Mouse Right-Button Bridge (prevents OS mapping right-click to Back)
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
    const sq = sqFromPoint(e.clientX, e.clientY);
    if (sq < 0) return;

    // Right button: mark square or start arrow
    if (e.button === 2) {
      e.preventDefault();
      handleRightDown(sq);
      return;
    }

    if (e.button !== 0) return;

    // Left-click clears user markings & arrows
    if (state.userMarks.size > 0 || state.userArrows.length > 0) {
      state.userMarks.clear();
      state.userArrows = [];
      renderBoard();
    }

    if (!isPlayerTurn()) return;
    state.cursorSq = sq;

    // If clicking a legal target of currently selected piece -> move immediately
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
    if (e.button === 2) {
      handleRightUp(sqFromPoint(e.clientX, e.clientY));
      return;
    }
    if (!state.drag) return;
    const d = state.drag;
    state.drag = null;
    dom.dragGhost.classList.add('hidden');

    if (d.active) {
      const targetSq = sqFromPoint(e.clientX, e.clientY);
      if (targetSq >= 0 && targetSq !== d.fromSq && state.legalFromSelected.some(m => m.to === targetSq)) {
        attemptPlayerMove(d.fromSq, targetSq);
        return;
      }
      renderBoard();
    } else if (d.wasSelected) {
      // Clicking the already selected piece deselects it
      clearSelection(false);
    }
  });

  // =========================================================================
  // BUTTON & MODAL EVENT WIRING
  // =========================================================================
  dom.btnUndo.addEventListener('click', () => {
    if (performance.now() < state.suppressOkUntil) return;
    performUndo();
  });

  dom.btnHint.addEventListener('click', () => {
    if (performance.now() < state.suppressOkUntil) return;
    performHint();
  });

  dom.btnMenu.addEventListener('click', () => {
    if (performance.now() < state.suppressOkUntil) return;
    openMenu('match');
  });

  dom.menuClose.addEventListener('click', closeMenu);
  dom.menuOverlay.addEventListener('click', (e) => {
    if (e.target === dom.menuOverlay) closeMenu();
  });

  document.querySelectorAll('.menu-tab').forEach(btn => {
    btn.addEventListener('click', () => switchMenuTab(btn.dataset.tab));
  });

  document.querySelectorAll('#opt-side .opt-pill').forEach(btn => {
    btn.addEventListener('click', () => {
      prefs.sidePref = btn.dataset.side;
      savePrefs();
      renderMenuContent();
    });
  });

  document.querySelectorAll('#opt-time .opt-pill').forEach(btn => {
    btn.addEventListener('click', () => {
      prefs.timeControl = btn.dataset.time;
      savePrefs();
      renderMenuContent();
    });
  });

  dom.menuStartNew.addEventListener('click', startNewGame);

  dom.menuResign.addEventListener('click', () => {
    if (state.gameOver) { closeMenu(); return; }
    closeMenu();
    state.gameOver = true;
    AI.cancelAll();
    const opp = state.playerColor === Core.WHITE ? Core.BLACK : Core.WHITE;
    finishGame(opp, 'Bách Lý xin đầu hàng');
  });

  dom.menuExitTv.addEventListener('click', () => {
    if (window.AndroidChess && typeof window.AndroidChess.exitApp === 'function') {
      window.AndroidChess.exitApp();
    }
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
    renderBoard();
    showToast(`Đã đổi bàn cờ: ${Themes.getBoardTheme(prefs.boardTheme).name}`);
  });

  dom.pieceSetGrid.addEventListener('click', (e) => {
    const tile = e.target.closest('.piece-tile');
    if (!tile) return;
    prefs.pieceSet = tile.dataset.pieceSet;
    savePrefs();
    renderMenuContent();
    renderBoard();
    const setObj = Themes.PIECE_SETS.find(s => s.id === prefs.pieceSet);
    showToast(`Đã đổi quân cờ: ${setObj ? setObj.name : ''}`);
  });

  dom.toggleEval.addEventListener('click', () => {
    prefs.showEval = !prefs.showEval;
    savePrefs();
    applySettingsUI();
    if (prefs.showEval) requestEvalUpdate();
  });

  dom.toggleSound.addEventListener('click', () => {
    prefs.muted = !prefs.muted;
    savePrefs();
    applySettingsUI();
    if (!prefs.muted) Audio.playSelect();
  });

  dom.promoOptions.addEventListener('click', (e) => {
    const btn = e.target.closest('.promo-btn');
    if (!btn) return;
    confirmPromotion(parseInt(btn.dataset.promoIdx, 10));
  });

  dom.goRematch.addEventListener('click', startNewGame);
  dom.goIdols.addEventListener('click', () => {
    closeGameOverOverlay();
    openMenu('idols');
  });
  dom.goClose.addEventListener('click', closeGameOverOverlay);

  window.addEventListener('resize', renderCursor);

  // Poll engine readiness once to show status cleanly in Settings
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
