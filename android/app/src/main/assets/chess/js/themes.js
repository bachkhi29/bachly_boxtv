/**
 * K-Pop Chess — 5 Structurally Distinct SVG Piece Sets & 6 Textured Board Themes
 * Every piece set has completely unique vector silhouettes (not color swaps).
 * Every board theme uses lightweight SVG data-URI surface patterns (zero blur, 60fps on RK3528).
 */
(function (root) {
  'use strict';

  function encSvg(svg) {
    return 'data:image/svg+xml,' + encodeURIComponent(svg.replace(/\s+/g, ' ').trim());
  }

  // Helper to wrap piece SVG body in a clean 45x45 viewBox
  function wrapPiece(body) {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 45 45" class="piece-svg" aria-hidden="true">${body}</svg>`;
  }

  // Palette helpers per piece set so both White and Black pieces have high TV contrast
  const SET_COLORS = {
    neo: {
      w: { fill: '#f8f6f0', shade: '#ddd8cc', stroke: '#23211e', detail: '#4a4741' },
      b: { fill: '#2c2a27', shade: '#1b1917', stroke: '#12110f', detail: '#d9d6ce' }
    },
    stage: {
      w: { fill: '#faf7f0', shade: '#e7decb', stroke: '#2b2620', detail: '#c49d4d' },
      b: { fill: '#26242b', shade: '#18161c', stroke: '#100f13', detail: '#e6c88c' }
    },
    bauhaus: {
      w: { fill: '#f5f2ea', shade: '#dcd6c8', stroke: '#1d1c1a', detail: '#81b64c' },
      b: { fill: '#252422', shade: '#171615', stroke: '#0f0e0d', detail: '#e6c88c' }
    },
    hanok: {
      w: { fill: '#f6f0e2', shade: '#dfd3bc', stroke: '#2b231b', detail: '#9e4736' },
      b: { fill: '#262320', shade: '#171513', stroke: '#0e0d0c', detail: '#e2c58d' }
    },
    lineart: {
      w: { fill: '#f7f6f2', shade: '#f7f6f2', stroke: '#1e1d1a', detail: '#1e1d1a' },
      b: { fill: '#1f1e1b', shade: '#1f1e1b', stroke: '#f0eee8', detail: '#f0eee8' }
    }
  };

  // =========================================================================
  // 1. NEO STAUNTON — Classic Chess.com Tournament Silhouettes
  // =========================================================================
  function buildNeoStaunton(color, type) {
    const c = SET_COLORS.neo[color];
    const isB = color === 'b';
    const d = c.detail;
    switch (type) {
      case 'P': return wrapPiece(`
        <path d="M22.5 9.5a5 5 0 1 0 0 10 5 5 0 0 0 0-10z" fill="${c.fill}" stroke="${c.stroke}" stroke-width="1.8"/>
        <path d="M16.5 22.5c0-2 2.5-3.2 6-3.2s6 1.2 6 3.2c0 1.4-1.3 2.5-2.6 3.2 1.6 3.4 3.4 6.8 4.6 9.8H14.5c1.2-3 3-6.4 4.6-9.8-1.3-.7-2.6-1.8-2.6-3.2z" fill="${c.fill}" stroke="${c.stroke}" stroke-width="1.8" stroke-linejoin="round"/>
        <rect x="11.5" y="35.5" width="22" height="4" rx="1.6" fill="${c.fill}" stroke="${c.stroke}" stroke-width="1.8"/>
        <line x1="16.5" y1="35.5" x2="28.5" y2="35.5" stroke="${d}" stroke-width="1.2"/>
      `);
      case 'R': return wrapPiece(`
        <path d="M11 9.5h5v3.5h4V9.5h5v3.5h4V9.5h5v7l-3.5 3v12.5l3 3.5H11.5l3-3.5V19.5L11 16.5z" fill="${c.fill}" stroke="${c.stroke}" stroke-width="1.8" stroke-linejoin="round"/>
        <rect x="10" y="35.5" width="25" height="4" rx="1.4" fill="${c.fill}" stroke="${c.stroke}" stroke-width="1.8"/>
        <line x1="14.5" y1="19.5" x2="30.5" y2="19.5" stroke="${d}" stroke-width="1.3"/>
        <line x1="14.5" y1="32" x2="30.5" y2="32" stroke="${d}" stroke-width="1.3"/>
      `);
      case 'N': return wrapPiece(`
        <path d="M13 35.5c.8-7.5 4.2-11.2 7.5-13.5-2.2.8-5.5 2.4-7.5 1.8-1.5-.5-1.6-2.5-.6-4.2l5.8-7.4c1.2-1.5 2.4-3.7 2.8-5 2.2 1.2 4 3 4.8 4.2 5.4 1.6 8.2 7.6 7.7 15.8-.2 3.2-.8 6-1.5 8.3z" fill="${c.fill}" stroke="${c.stroke}" stroke-width="1.8" stroke-linejoin="round"/>
        <rect x="10.5" y="35.5" width="24" height="4" rx="1.5" fill="${c.fill}" stroke="${c.stroke}" stroke-width="1.8"/>
        <circle cx="19.2" cy="15.2" r="1.4" fill="${isB ? '#f0eee8' : '#23211e'}"/>
        <path d="M25.5 13.5c3.2 2.4 4.5 7.5 4.1 14" fill="none" stroke="${d}" stroke-width="1.3" stroke-linecap="round"/>
      `);
      case 'B': return wrapPiece(`
        <circle cx="22.5" cy="8" r="2.6" fill="${c.fill}" stroke="${c.stroke}" stroke-width="1.7"/>
        <path d="M22.5 11.2c-5.2 3.2-7.8 8.4-6.4 14.3 1 3.6 3 5.2 3 6.5h6.8c0-1.3 2-2.9 3-6.5 1.4-5.9-1.2-11.1-6.4-14.3z" fill="${c.fill}" stroke="${c.stroke}" stroke-width="1.8" stroke-linejoin="round"/>
        <path d="M15.5 32h14l2.5 3.5H13z" fill="${c.fill}" stroke="${c.stroke}" stroke-width="1.8" stroke-linejoin="round"/>
        <rect x="10.5" y="35.5" width="24" height="4" rx="1.5" fill="${c.fill}" stroke="${c.stroke}" stroke-width="1.8"/>
        <path d="M22.5 16v6M19.5 19h6" stroke="${d}" stroke-width="1.6" stroke-linecap="round"/>
        <line x1="16.8" y1="29" x2="28.2" y2="29" stroke="${d}" stroke-width="1.2"/>
      `);
      case 'Q': return wrapPiece(`
        <circle cx="8.5" cy="13.5" r="2.2" fill="${c.fill}" stroke="${c.stroke}" stroke-width="1.6"/>
        <circle cx="15.2" cy="10" r="2.2" fill="${c.fill}" stroke="${c.stroke}" stroke-width="1.6"/>
        <circle cx="22.5" cy="8.5" r="2.3" fill="${c.fill}" stroke="${c.stroke}" stroke-width="1.6"/>
        <circle cx="29.8" cy="10" r="2.2" fill="${c.fill}" stroke="${c.stroke}" stroke-width="1.6"/>
        <circle cx="36.5" cy="13.5" r="2.2" fill="${c.fill}" stroke="${c.stroke}" stroke-width="1.6"/>
        <path d="M9.5 15.8l5 16.2h16l5-16.2-6.8 8.6L29.2 12l-6.7 11.2L15.8 12l.5 12.4z" fill="${c.fill}" stroke="${c.stroke}" stroke-width="1.8" stroke-linejoin="round"/>
        <path d="M13 32h19l1.5 3.5h-22z" fill="${c.fill}" stroke="${c.stroke}" stroke-width="1.8" stroke-linejoin="round"/>
        <rect x="10" y="35.5" width="25" height="4" rx="1.5" fill="${c.fill}" stroke="${c.stroke}" stroke-width="1.8"/>
        <line x1="14.5" y1="32" x2="30.5" y2="32" stroke="${d}" stroke-width="1.3"/>
      `);
      case 'K': return wrapPiece(`
        <path d="M22.5 5.5v7.5M19 8.8h7" stroke="${c.stroke}" stroke-width="2.6" stroke-linecap="round"/>
        <path d="M22.5 5.5v7.5M19 8.8h7" stroke="${isB ? '#d9d6ce' : c.fill}" stroke-width="1.2" stroke-linecap="round"/>
        <path d="M22.5 13.5c-5.8-1.8-12 1.6-11.5 8.2.4 5 4.2 8.2 4.5 10.3h14c.3-2.1 4.1-5.3 4.5-10.3.5-6.6-5.7-10-11.5-8.2z" fill="${c.fill}" stroke="${c.stroke}" stroke-width="1.8" stroke-linejoin="round"/>
        <path d="M22.5 14v18" stroke="${d}" stroke-width="1.3"/>
        <path d="M13.5 32h18l1.5 3.5h-21z" fill="${c.fill}" stroke="${c.stroke}" stroke-width="1.8" stroke-linejoin="round"/>
        <rect x="10" y="35.5" width="25" height="4" rx="1.5" fill="${c.fill}" stroke="${c.stroke}" stroke-width="1.8"/>
      `);
    }
  }

  // =========================================================================
  // 2. STAGE CROWN — K-Pop Lightstick, Diamond Tiara & Stage Pedestal Motif
  // =========================================================================
  function buildStageCrown(color, type) {
    const c = SET_COLORS.stage[color];
    const d = c.detail;
    switch (type) {
      case 'P': return wrapPiece(`
        <polygon points="22.5,8 28.5,14.5 22.5,21 16.5,14.5" fill="${c.fill}" stroke="${c.stroke}" stroke-width="1.8" stroke-linejoin="round"/>
        <polygon points="22.5,11.2 25.4,14.5 22.5,17.8 19.6,14.5" fill="${d}"/>
        <path d="M18.5 22.5h8l3.5 12.5H15z" fill="${c.fill}" stroke="${c.stroke}" stroke-width="1.8" stroke-linejoin="round"/>
        <polygon points="11.5,35 33.5,35 35,39.5 10,39.5" fill="${c.fill}" stroke="${c.stroke}" stroke-width="1.8" stroke-linejoin="round"/>
      `);
      case 'R': return wrapPiece(`
        <path d="M12 8.5l3.5 4h3.5l3.5-4 3.5 4h3.5l3.5-4v9.5l-4 3.5v13.5h-13V21.5l-4-3.5z" fill="${c.fill}" stroke="${c.stroke}" stroke-width="1.8" stroke-linejoin="round"/>
        <line x1="16" y1="21.5" x2="29" y2="21.5" stroke="${d}" stroke-width="1.8"/>
        <rect x="20.5" y="24.5" width="4" height="7" rx="1" fill="${d}"/>
        <polygon points="10.5,35 34.5,35 36,39.5 9,39.5" fill="${c.fill}" stroke="${c.stroke}" stroke-width="1.8" stroke-linejoin="round"/>
      `);
      case 'N': return wrapPiece(`
        <path d="M13.5 35L17 22l-5.5-2.5L19 9l4.5 3.5L26 8l5.5 7.5c2.5 5 2 12.5.5 19.5z" fill="${c.fill}" stroke="${c.stroke}" stroke-width="1.8" stroke-linejoin="round"/>
        <polygon points="19.5,14.2 22.2,15.8 19.5,17.4 17.8,15.8" fill="${d}"/>
        <path d="M24 14l4.5 6.5L26.5 30" fill="none" stroke="${d}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
        <polygon points="10.5,35 34.5,35 36,39.5 9,39.5" fill="${c.fill}" stroke="${c.stroke}" stroke-width="1.8" stroke-linejoin="round"/>
      `);
      case 'B': return wrapPiece(`
        <path d="M22.5 6l2.2 3.8L22.5 13l-2.2-3.2z" fill="${d}" stroke="${c.stroke}" stroke-width="1.4"/>
        <path d="M22.5 13l7.5 10.5-3.8 11.5h-7.4L15 23.5z" fill="${c.fill}" stroke="${c.stroke}" stroke-width="1.8" stroke-linejoin="round"/>
        <path d="M22.5 16.5v13M18.5 23.5h8" stroke="${d}" stroke-width="1.7" stroke-linecap="round"/>
        <polygon points="10.5,35 34.5,35 36,39.5 9,39.5" fill="${c.fill}" stroke="${c.stroke}" stroke-width="1.8" stroke-linejoin="round"/>
      `);
      case 'Q': return wrapPiece(`
        <path d="M9 14l6 17h15l6-17-7.5 7.5L22.5 8l-6 13.5z" fill="${c.fill}" stroke="${c.stroke}" stroke-width="1.8" stroke-linejoin="round"/>
        <polygon points="22.5,5.5 24.5,8.5 22.5,11.5 20.5,8.5" fill="${d}" stroke="${c.stroke}" stroke-width="1.2"/>
        <circle cx="9" cy="13" r="2.1" fill="${d}" stroke="${c.stroke}" stroke-width="1.3"/>
        <circle cx="36" cy="13" r="2.1" fill="${d}" stroke="${c.stroke}" stroke-width="1.3"/>
        <polygon points="22.5,20 25.5,24.5 22.5,29 19.5,24.5" fill="${d}"/>
        <path d="M13 31h19l2 4H11z" fill="${c.fill}" stroke="${c.stroke}" stroke-width="1.8" stroke-linejoin="round"/>
        <polygon points="9.5,35 35.5,35 36.5,39.5 8.5,39.5" fill="${c.fill}" stroke="${c.stroke}" stroke-width="1.8" stroke-linejoin="round"/>
      `);
      case 'K': return wrapPiece(`
        <polygon points="22.5,4.5 24.4,9 29,9.4 25.4,12.2 26.6,16.5 22.5,14 18.4,16.5 19.6,12.2 16,9.4 20.6,9" fill="${d}" stroke="${c.stroke}" stroke-width="1.5" stroke-linejoin="round"/>
        <path d="M13 17.5h19l-2.5 13.5h-14z" fill="${c.fill}" stroke="${c.stroke}" stroke-width="1.8" stroke-linejoin="round"/>
        <path d="M17.5 17.5l5 13.5 5-13.5" fill="none" stroke="${d}" stroke-width="1.6"/>
        <path d="M12.5 31h20l2 4h-24z" fill="${c.fill}" stroke="${c.stroke}" stroke-width="1.8" stroke-linejoin="round"/>
        <polygon points="9.5,35 35.5,35 36.5,39.5 8.5,39.5" fill="${c.fill}" stroke="${c.stroke}" stroke-width="1.8" stroke-linejoin="round"/>
      `);
    }
  }

  // =========================================================================
  // 3. BAUHAUS GEOMETRIC — Minimalist Architectural Block Forms
  // =========================================================================
  function buildBauhaus(color, type) {
    const c = SET_COLORS.bauhaus[color];
    const d = c.detail;
    switch (type) {
      case 'P': return wrapPiece(`
        <circle cx="22.5" cy="14" r="5.5" fill="${c.fill}" stroke="${c.stroke}" stroke-width="2"/>
        <polygon points="22.5,20 32,37 13,37" fill="${c.fill}" stroke="${c.stroke}" stroke-width="2" stroke-linejoin="miter"/>
        <rect x="13" y="37" width="19" height="3" fill="${d}" stroke="${c.stroke}" stroke-width="1.5"/>
      `);
      case 'R': return wrapPiece(`
        <rect x="11" y="10" width="23" height="27" fill="${c.fill}" stroke="${c.stroke}" stroke-width="2"/>
        <rect x="16" y="15" width="13" height="13" fill="${c.shade}" stroke="${c.stroke}" stroke-width="1.8"/>
        <rect x="11" y="34" width="23" height="5.5" fill="${d}" stroke="${c.stroke}" stroke-width="1.8"/>
      `);
      case 'N': return wrapPiece(`
        <path d="M12 39V18h9V9h13v13H23v17z" fill="${c.fill}" stroke="${c.stroke}" stroke-width="2" stroke-linejoin="miter"/>
        <rect x="25" y="13" width="5" height="5" fill="${d}"/>
        <rect x="12" y="34" width="11" height="5" fill="${d}" stroke="${c.stroke}" stroke-width="1.6"/>
      `);
      case 'B': return wrapPiece(`
        <polygon points="22.5,7 36,22.5 22.5,38 9,22.5" fill="${c.fill}" stroke="${c.stroke}" stroke-width="2"/>
        <line x1="15.5" y1="15.5" x2="29.5" y2="29.5" stroke="${d}" stroke-width="3"/>
        <line x1="29.5" y1="15.5" x2="15.5" y2="29.5" stroke="${d}" stroke-width="3"/>
        <rect x="12" y="36" width="21" height="3.5" fill="${c.fill}" stroke="${c.stroke}" stroke-width="1.8"/>
      `);
      case 'Q': return wrapPiece(`
        <rect x="10" y="17" width="25" height="22" fill="${c.fill}" stroke="${c.stroke}" stroke-width="2"/>
        <circle cx="22.5" cy="14" r="7.5" fill="${d}" stroke="${c.stroke}" stroke-width="2"/>
        <circle cx="22.5" cy="28" r="4.5" fill="${c.shade}" stroke="${c.stroke}" stroke-width="1.8"/>
      `);
      case 'K': return wrapPiece(`
        <rect x="10" y="16" width="25" height="23" fill="${c.fill}" stroke="${c.stroke}" stroke-width="2"/>
        <rect x="19" y="6" width="7" height="14" fill="${d}" stroke="${c.stroke}" stroke-width="1.8"/>
        <rect x="15.5" y="9.5" width="14" height="7" fill="${d}" stroke="${c.stroke}" stroke-width="1.8"/>
        <rect x="15" y="24" width="15" height="9" fill="${c.shade}" stroke="${c.stroke}" stroke-width="1.8"/>
      `);
    }
  }

  // =========================================================================
  // 4. ROYAL HANOK — Traditional East-Asian Carved Roof & Lotus Aesthetics
  // =========================================================================
  function buildRoyalHanok(color, type) {
    const c = SET_COLORS.hanok[color];
    const d = c.detail;
    switch (type) {
      case 'P': return wrapPiece(`
        <path d="M22.5 8c3.5 3.5 5 6.5 5 9.5a5 5 0 0 1-10 0c0-3 1.5-6 5-9.5z" fill="${c.fill}" stroke="${c.stroke}" stroke-width="1.8"/>
        <path d="M13 24c4.5 1.6 14.5 1.6 19 0l-2.5 11H15.5z" fill="${c.fill}" stroke="${c.stroke}" stroke-width="1.8" stroke-linejoin="round"/>
        <path d="M10.5 35.5c6 1.5 18 1.5 24 0l1 4H9.5z" fill="${c.fill}" stroke="${c.stroke}" stroke-width="1.8" stroke-linejoin="round"/>
        <circle cx="22.5" cy="16.5" r="2" fill="${d}"/>
      `);
      case 'R': return wrapPiece(`
        <path d="M7.5 15c5 0 9-2.2 15-6.5 6 4.3 10 6.5 15 6.5l-3 4.5H10.5z" fill="${c.fill}" stroke="${c.stroke}" stroke-width="1.8" stroke-linejoin="round"/>
        <rect x="13.5" y="19.5" width="18" height="15.5" fill="${c.fill}" stroke="${c.stroke}" stroke-width="1.8"/>
        <path d="M18 19.5v15.5M27 19.5v15.5M13.5 26.5h18" stroke="${d}" stroke-width="1.4"/>
        <path d="M9.5 35h26l1.5 4.5H8z" fill="${c.fill}" stroke="${c.stroke}" stroke-width="1.8" stroke-linejoin="round"/>
      `);
      case 'N': return wrapPiece(`
        <path d="M13 35c1-8.5 5.5-12.5 8.5-14.5-3.2 0-6.2 1.2-8.2.4-1.4-.6-.8-3.4 1-5.4 3.5-3.8 7-7 10.2-8.5 1.5 2 1.2 4 .8 5.2 5.2 1.2 8.7 5.8 8.2 13.8-.3 3.8-1 6.6-1.8 9z" fill="${c.fill}" stroke="${c.stroke}" stroke-width="1.8" stroke-linejoin="round"/>
        <path d="M23.5 14c4 2.5 5.8 7.5 4.5 15" fill="none" stroke="${d}" stroke-width="1.7" stroke-linecap="round"/>
        <circle cx="19.5" cy="14.5" r="1.5" fill="${d}"/>
        <path d="M9.5 35h26l1.5 4.5H8z" fill="${c.fill}" stroke="${c.stroke}" stroke-width="1.8" stroke-linejoin="round"/>
      `);
      case 'B': return wrapPiece(`
        <path d="M22.5 7c4.8 4.2 7.5 9.6 7.5 15.2 0 5.4-3.2 9.8-7.5 12.8-4.3-3-7.5-7.4-7.5-12.8C15 16.6 17.7 11.2 22.5 7z" fill="${c.fill}" stroke="${c.stroke}" stroke-width="1.8"/>
        <path d="M22.5 13a5.5 5.5 0 1 0 5 7.8 4.4 4.4 0 1 1-5-7.8z" fill="${d}"/>
        <path d="M9.5 35h26l1.5 4.5H8z" fill="${c.fill}" stroke="${c.stroke}" stroke-width="1.8" stroke-linejoin="round"/>
      `);
      case 'Q': return wrapPiece(`
        <path d="M22.5 7c3.2 4.5 4.5 9 4 14.5-1.5 1.5-6.5 1.5-8 0-.5-5.5.8-10 4-14.5z" fill="${c.fill}" stroke="${c.stroke}" stroke-width="1.8"/>
        <path d="M10 15c4.5 1.8 7.8 5.8 9.2 12.5l-5.2 4.5C11.2 26.8 9.5 21 10 15z" fill="${c.fill}" stroke="${c.stroke}" stroke-width="1.8" stroke-linejoin="round"/>
        <path d="M35 15c-4.5 1.8-7.8 5.8-9.2 12.5l5.2 4.5c2.8-5.2 4.5-11 4-17z" fill="${c.fill}" stroke="${c.stroke}" stroke-width="1.8" stroke-linejoin="round"/>
        <path d="M13 31.5h19l2 3.5H11z" fill="${c.fill}" stroke="${c.stroke}" stroke-width="1.8"/>
        <circle cx="22.5" cy="18.5" r="2.6" fill="${d}"/>
        <path d="M9.5 35h26l1.5 4.5H8z" fill="${c.fill}" stroke="${c.stroke}" stroke-width="1.8" stroke-linejoin="round"/>
      `);
      case 'K': return wrapPiece(`
        <path d="M8 14c5.5 0 10-2.5 14.5-7 4.5 4.5 9 7 14.5 7l-2.5 4.5h-24z" fill="${c.fill}" stroke="${c.stroke}" stroke-width="1.8" stroke-linejoin="round"/>
        <path d="M13 18.5h19l-2 13.5H15z" fill="${c.fill}" stroke="${c.stroke}" stroke-width="1.8" stroke-linejoin="round"/>
        <circle cx="22.5" cy="25" r="4.5" fill="none" stroke="${d}" stroke-width="1.8"/>
        <path d="M22.5 20.5v9M18 25h9" stroke="${d}" stroke-width="1.6"/>
        <path d="M11 32h23l1.5 3H9.5z" fill="${c.fill}" stroke="${c.stroke}" stroke-width="1.8"/>
        <path d="M9.5 35h26l1.5 4.5H8z" fill="${c.fill}" stroke="${c.stroke}" stroke-width="1.8" stroke-linejoin="round"/>
      `);
    }
  }

  // =========================================================================
  // 5. MINIMAL LINE-ART — Crisp Monoline High-Contrast Technical Vector
  // =========================================================================
  function buildMinimalLineArt(color, type) {
    const c = SET_COLORS.lineart[color];
    const outer = color === 'w' ? '#1e1d1a' : '#f2f0ea';
    const inner = color === 'w' ? '#f7f6f2' : '#1f1e1b';
    // Double-layered crisp badge + clean technical stroke icon
    const badge = `<circle cx="22.5" cy="22.5" r="18.5" fill="${inner}" stroke="${outer}" stroke-width="2.6"/>`;
    let glyph = '';
    switch (type) {
      case 'P':
        glyph = `
          <circle cx="22.5" cy="14.5" r="4.2" fill="none" stroke="${outer}" stroke-width="2.5"/>
          <path d="M16 32.5h13l-2.8-12h-7.4z" fill="none" stroke="${outer}" stroke-width="2.5" stroke-linejoin="round"/>
          <line x1="13.5" y1="32.5" x2="31.5" y2="32.5" stroke="${outer}" stroke-width="2.5" stroke-linecap="round"/>
        `;
        break;
      case 'R':
        glyph = `
          <path d="M14 12.5h3.5v3.5h3.3v-3.5h3.4v3.5h3.3v-3.5H31v6l-2.5 2.2v11.8h-12V20.7L14 18.5z" fill="none" stroke="${outer}" stroke-width="2.4" stroke-linejoin="round"/>
          <line x1="13" y1="32.5" x2="32" y2="32.5" stroke="${outer}" stroke-width="2.5" stroke-linecap="round"/>
        `;
        break;
      case 'N':
        glyph = `
          <path d="M15 32.5c.8-6.5 3.6-9.5 6.2-11.2-2 .5-4.4 1.6-6 1.2-1-.3-1.2-1.8-.3-3.2l5.2-6.5c1-1.2 1.8-2.4 2.2-3.3 2 1 3.4 2.4 4.2 3.4 4 1.4 5.8 6 5.4 12.2-.2 2.8-.6 5.4-1.2 7.4z" fill="none" stroke="${outer}" stroke-width="2.4" stroke-linejoin="round"/>
          <circle cx="19.8" cy="16.5" r="1.4" fill="${outer}"/>
        `;
        break;
      case 'B':
        glyph = `
          <circle cx="22.5" cy="10.8" r="2" fill="${outer}"/>
          <path d="M22.5 13.5c-4.5 2.8-6.4 7-5.2 11.8.8 2.8 2.2 4.5 2.2 5.7h6c0-1.2 1.4-2.9 2.2-5.7 1.2-4.8-.7-9-5.2-11.8z" fill="none" stroke="${outer}" stroke-width="2.4" stroke-linejoin="round"/>
          <path d="M22.5 18v5.5M19.8 20.8h5.4" stroke="${outer}" stroke-width="2.2" stroke-linecap="round"/>
          <line x1="13.5" y1="32.5" x2="31.5" y2="32.5" stroke="${outer}" stroke-width="2.5" stroke-linecap="round"/>
        `;
        break;
      case 'Q':
        glyph = `
          <path d="M11.5 15.5l4.2 15h13.6l4.2-15-5.5 6.2-5.5-8.7-5.5 8.7z" fill="none" stroke="${outer}" stroke-width="2.4" stroke-linejoin="round"/>
          <circle cx="11.5" cy="14" r="1.7" fill="${outer}"/>
          <circle cx="22.5" cy="11.2" r="1.9" fill="${outer}"/>
          <circle cx="33.5" cy="14" r="1.7" fill="${outer}"/>
          <line x1="13.5" y1="33" x2="31.5" y2="33" stroke="${outer}" stroke-width="2.5" stroke-linecap="round"/>
        `;
        break;
      case 'K':
        glyph = `
          <path d="M22.5 9.2v6.3M19.5 12.2h6" stroke="${outer}" stroke-width="2.4" stroke-linecap="round"/>
          <path d="M22.5 16c-4.8-1.4-9.5 1.4-9 6.6.4 4.2 3.2 6.8 3.6 8.4h10.8c.4-1.6 3.2-4.2 3.6-8.4.5-5.2-4.2-8-9-6.6z" fill="none" stroke="${outer}" stroke-width="2.4" stroke-linejoin="round"/>
          <line x1="22.5" y1="16.5" x2="22.5" y2="31" stroke="${outer}" stroke-width="2"/>
          <line x1="13.5" y1="33.2" x2="31.5" y2="33.2" stroke="${outer}" stroke-width="2.5" stroke-linecap="round"/>
        `;
        break;
    }
    return wrapPiece(badge + glyph);
  }

  const PIECE_SETS = [
    { id: 'neo', name: 'Neo Staunton', desc: 'Chuẩn giải đấu Chess.com sắc nét', build: buildNeoStaunton },
    { id: 'stage', name: 'Stage Crown', desc: 'Vương miện & trượng ánh sáng sân khấu', build: buildStageCrown },
    { id: 'bauhaus', name: 'Bauhaus Geometric', desc: 'Hình khối kiến trúc hiện đại tối giản', build: buildBauhaus },
    { id: 'hanok', name: 'Royal Hanok', desc: 'Chạm khắc truyền thống Á Đông sang trọng', build: buildRoyalHanok },
    { id: 'lineart', name: 'Minimal Line-Art', desc: 'Nét vẽ kỹ thuật tương phản cao', build: buildMinimalLineArt }
  ];

  // Cache rendered SVGs per (setId, pieceCode) for zero-allocation DOM rendering
  const _pieceCache = new Map();
  function getPieceSVG(setId, pieceCode) {
    const key = `${setId}_${pieceCode}`;
    let svg = _pieceCache.get(key);
    if (!svg) {
      const set = PIECE_SETS.find(s => s.id === setId) || PIECE_SETS[0];
      svg = set.build(pieceCode[0], pieceCode[1]);
      _pieceCache.set(key, svg);
    }
    return svg;
  }

  // =========================================================================
  // 6 TEXTURED BOARD THEMES (Lightweight SVG Pattern Textures + Custom Frame)
  // =========================================================================
  const PATTERNS = {
    tournamentLight: encSvg(`<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"><rect width="32" height="32" fill="#eeeed2"/><path d="M0 8h32M0 24h32M8 0v32M24 0v32" stroke="#e5e5c5" stroke-width="0.6" opacity="0.5"/></svg>`),
    tournamentDark:  encSvg(`<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"><rect width="32" height="32" fill="#769656"/><path d="M0 8h32M0 24h32M8 0v32M24 0v32" stroke="#6a884c" stroke-width="0.6" opacity="0.55"/></svg>`),

    walnutLight:     encSvg(`<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><rect width="64" height="64" fill="#e6cfa8"/><path d="M0 10q32 5 64 0M0 28q32 -4 64 0M0 46q32 5 64 0M0 58q32 -3 64 0" fill="none" stroke="#d4b88a" stroke-width="1.6" opacity="0.65"/></svg>`),
    walnutDark:      encSvg(`<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><rect width="64" height="64" fill="#8b5a34"/><path d="M0 12q32 -5 64 0M0 30q32 6 64 0M0 48q32 -4 64 0M0 60q32 3 64 0" fill="none" stroke="#744726" stroke-width="1.8" opacity="0.7"/></svg>`),

    marbleLight:     encSvg(`<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><rect width="64" height="64" fill="#ecebe7"/><path d="M-8 54L54 -8M12 70L72 10" stroke="#d8d7d1" stroke-width="1.8" opacity="0.75"/><path d="M4 34q20 -8 42 4" fill="none" stroke="#cfd0cb" stroke-width="1.2" opacity="0.6"/></svg>`),
    marbleDark:      encSvg(`<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><rect width="64" height="64" fill="#6f7a85"/><path d="M-8 50L50 -8M14 70L70 14" stroke="#828d98" stroke-width="1.6" opacity="0.5"/><path d="M6 42q22 -6 44 6" fill="none" stroke="#5d6772" stroke-width="1.3" opacity="0.7"/></svg>`),

    slateLight:      encSvg(`<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"><rect width="32" height="32" fill="#9aa3ad"/><path d="M0 0L32 32M32 0L0 32" stroke="#8e97a1" stroke-width="0.7" opacity="0.45"/></svg>`),
    slateDark:       encSvg(`<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"><rect width="32" height="32" fill="#49535f"/><path d="M0 0L32 32M32 0L0 32" stroke="#3f4853" stroke-width="0.8" opacity="0.55"/></svg>`),

    hanjiLight:      encSvg(`<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48"><rect width="48" height="48" fill="#f1eadb"/><path d="M6 12l10 2M28 8l12 -2M10 34l14 -3M30 40l12 2" stroke="#e1d6c1" stroke-width="1.2" stroke-linecap="round" opacity="0.8"/></svg>`),
    hanjiDark:       encSvg(`<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48"><rect width="48" height="48" fill="#6b675f"/><path d="M6 14l12 -2M26 10l12 2M12 36l14 2M28 38l12 -3" stroke="#5b5750" stroke-width="1.2" stroke-linecap="round" opacity="0.8"/></svg>`),

    terraLight:      encSvg(`<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40"><rect width="40" height="40" fill="#f0dfc8"/><circle cx="10" cy="12" r="1" fill="#dfc9ac"/><circle cx="30" cy="24" r="1.2" fill="#dfc9ac"/><circle cx="18" cy="34" r="0.9" fill="#dfc9ac"/></svg>`),
    terraDark:       encSvg(`<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40"><rect width="40" height="40" fill="#b76347"/><circle cx="12" cy="14" r="1.1" fill="#a25339"/><circle cx="28" cy="28" r="1.2" fill="#a25339"/><circle cx="34" cy="10" r="0.9" fill="#a25339"/></svg>`)
  };

  const BOARD_THEMES = [
    {
      id: 'tournament',
      name: 'Tournament Green',
      desc: 'Xanh lá – Kem chuẩn Chess.com',
      lightBg: `url("${PATTERNS.tournamentLight}")`,
      darkBg: `url("${PATTERNS.tournamentDark}")`,
      lightColor: '#eeeed2',
      darkColor: '#769656',
      coordLight: '#769656',
      coordDark: '#eeeed2',
      frameBg: '#2e2c28',
      frameBorder: '#45423c',
      lastMoveLight: 'rgba(245, 246, 130, 0.52)',
      lastMoveDark: 'rgba(185, 202, 67, 0.56)'
    },
    {
      id: 'walnut',
      name: 'Walnut Woodcraft',
      desc: 'Gỗ Óc Chó & gỗ Phong viền đồng',
      lightBg: `url("${PATTERNS.walnutLight}")`,
      darkBg: `url("${PATTERNS.walnutDark}")`,
      lightColor: '#e6cfa8',
      darkColor: '#8b5a34',
      coordLight: '#8b5a34',
      coordDark: '#e6cfa8',
      frameBg: '#3c2718',
      frameBorder: '#c9a25e',
      lastMoveLight: 'rgba(242, 211, 108, 0.48)',
      lastMoveDark: 'rgba(218, 179, 76, 0.46)'
    },
    {
      id: 'marble',
      name: 'Carrara Marble',
      desc: 'Đá cẩm thạch trắng & phiến xám',
      lightBg: `url("${PATTERNS.marbleLight}")`,
      darkBg: `url("${PATTERNS.marbleDark}")`,
      lightColor: '#ecebe7',
      darkColor: '#6f7a85',
      coordLight: '#5a646e',
      coordDark: '#ecebe7',
      frameBg: '#2a2d31',
      frameBorder: '#8d969f',
      lastMoveLight: 'rgba(155, 207, 108, 0.45)',
      lastMoveDark: 'rgba(139, 192, 92, 0.48)'
    },
    {
      id: 'slate',
      name: 'Midnight Slate',
      desc: 'Xám than kim loại dịu mắt ban đêm',
      lightBg: `url("${PATTERNS.slateLight}")`,
      darkBg: `url("${PATTERNS.slateDark}")`,
      lightColor: '#9aa3ad',
      darkColor: '#49535f',
      coordLight: '#363f4a',
      coordDark: '#cad1d8',
      frameBg: '#1f242a',
      frameBorder: '#576270',
      lastMoveLight: 'rgba(149, 199, 96, 0.44)',
      lastMoveDark: 'rgba(129, 182, 76, 0.48)'
    },
    {
      id: 'hanji',
      name: 'Hanji & Ink',
      desc: 'Giấy mộc sáng & mực đá thanh lịch',
      lightBg: `url("${PATTERNS.hanjiLight}")`,
      darkBg: `url("${PATTERNS.hanjiDark}")`,
      lightColor: '#f1eadb',
      darkColor: '#6b675f',
      coordLight: '#5c5850',
      coordDark: '#f1eadb',
      frameBg: '#282623',
      frameBorder: '#a89f8f',
      lastMoveLight: 'rgba(230, 200, 120, 0.5)',
      lastMoveDark: 'rgba(214, 180, 96, 0.48)'
    },
    {
      id: 'terracotta',
      name: 'Warm Sand & Terracotta',
      desc: 'Cát ấm & đất nung trẻ trung',
      lightBg: `url("${PATTERNS.terraLight}")`,
      darkBg: `url("${PATTERNS.terraDark}")`,
      lightColor: '#f0dfc8',
      darkColor: '#b76347',
      coordLight: '#9d4f35',
      coordDark: '#f5e7d4',
      frameBg: '#37231c',
      frameBorder: '#d38a6b',
      lastMoveLight: 'rgba(246, 224, 118, 0.52)',
      lastMoveDark: 'rgba(236, 198, 96, 0.46)'
    }
  ];

  // Cached SVG Data-URI per (setId, pieceCode) for single-node GPU <img> rendering on RK3528
  const _pieceUriCache = new Map();
  function getPieceDataURI(setId, pieceCode) {
    const key = `${setId}_${pieceCode}`;
    let uri = _pieceUriCache.get(key);
    if (!uri) {
      uri = encSvg(getPieceSVG(setId, pieceCode));
      _pieceUriCache.set(key, uri);
    }
    return uri;
  }

  // =========================================================================
  // EXACT CHESS.COM GAME REVIEW 10-BADGE VECTOR SET (Post-Game Review Only)
  // Matches official Chess.com colors & crisp white vector symbols
  // =========================================================================
  const REVIEW_BADGES = {
    brilliant: {
      id: 'brilliant',
      label: 'Thiên tài',
      short: '!!',
      color: '#1baca6',
      ring: '#138580',
      glyph: `
        <rect x="12.6" y="8.8" width="4.5" height="12.6" rx="1.4" fill="#ffffff"/>
        <circle cx="14.85" cy="25.2" r="2.45" fill="#ffffff"/>
        <rect x="19.9" y="8.8" width="4.5" height="12.6" rx="1.4" fill="#ffffff"/>
        <circle cx="22.15" cy="25.2" r="2.45" fill="#ffffff"/>
      `
    },
    great: {
      id: 'great',
      label: 'Xuất sắc',
      short: '!',
      color: '#2e93db',
      ring: '#2174b0',
      glyph: `
        <rect x="15.8" y="8.6" width="5.4" height="12.8" rx="1.6" fill="#ffffff"/>
        <circle cx="18.5" cy="25.3" r="2.75" fill="#ffffff"/>
      `
    },
    best: {
      id: 'best',
      label: 'Tốt nhất',
      short: '★',
      color: '#76b900',
      ring: '#5d9300',
      glyph: `
        <polygon points="18.5,8.2 21.3,14.5 28.2,15.2 23,19.7 24.5,26.5 18.5,22.9 12.5,26.5 14,19.7 8.8,15.2 15.7,14.5" fill="#ffffff" stroke="#ffffff" stroke-width="0.9" stroke-linejoin="round"/>
      `
    },
    excellent: {
      id: 'excellent',
      label: 'Tuyệt vời',
      short: '👍',
      color: '#76b900',
      ring: '#5d9300',
      glyph: `
        <rect x="10.2" y="16.4" width="3.8" height="9.4" rx="1.1" fill="#ffffff"/>
        <path d="M15.4 16.6l3.4-6.4c.5-.9 1.6-1.2 2.4-.7.7.4 1 1.2.8 2l-.9 3.7h4.2c1.4 0 2.4 1.2 2.1 2.6l-1.1 5.6c-.3 1.3-1.4 2.3-2.7 2.3h-8.2z" fill="#ffffff"/>
      `
    },
    good: {
      id: 'good',
      label: 'Khá tốt',
      short: '✓',
      color: '#8bb958',
      ring: '#6f9843',
      glyph: `
        <path d="M11 19l5.2 5.2L26.5 13.8" fill="none" stroke="#ffffff" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/>
      `
    },
    book: {
      id: 'book',
      label: 'Sách khai cuộc',
      short: 'BK',
      color: '#a88865',
      ring: '#84694c',
      glyph: `
        <path d="M9.8 11.4c2.8-.2 5.6.5 7.7 1.9v12.8c-2.1-1.2-4.9-1.8-7.7-1.6z" fill="#ffffff"/>
        <path d="M27.2 11.4c-2.8-.2-5.6.5-7.7 1.9v12.8c2.1-1.2 4.9-1.8 7.7-1.6z" fill="#ffffff"/>
      `
    },
    inaccuracy: {
      id: 'inaccuracy',
      label: 'Chưa chuẩn',
      short: '?!',
      color: '#f0c11a',
      ring: '#c89e0c',
      glyph: `
        <path d="M9.6 13.8c0-2.7 2.2-4.5 5-4.5 2.7 0 4.6 1.5 4.6 3.9 0 1.8-.9 2.9-2.4 3.8-.9.5-1.3 1-1.3 2v.7h-3.2v-1c0-1.8.7-2.8 2.1-3.6.9-.5 1.4-1 1.4-1.8 0-.9-.6-1.4-1.5-1.4-1 0-1.6.7-1.6 1.9z" fill="#ffffff"/>
        <circle cx="13.9" cy="24.9" r="2.1" fill="#ffffff"/>
        <rect x="21.4" y="9.4" width="4.1" height="11.6" rx="1.2" fill="#ffffff"/>
        <circle cx="23.45" cy="24.9" r="2.2" fill="#ffffff"/>
      `
    },
    mistake: {
      id: 'mistake',
      label: 'Sai lầm',
      short: '?',
      color: '#e58f2a',
      ring: '#bf7219',
      glyph: `
        <path d="M12.7 14.3c0-3.2 2.6-5.3 6-5.3 3.2 0 5.5 1.8 5.5 4.6 0 2.2-1.1 3.5-2.9 4.5-1.1.6-1.5 1.2-1.5 2.3v.8h-3.8v-1.2c0-2.1.8-3.3 2.5-4.3 1.1-.6 1.7-1.2 1.7-2.1 0-1.1-.8-1.7-1.8-1.7-1.2 0-1.9.8-1.9 2.4z" fill="#ffffff"/>
        <circle cx="17.9" cy="25.5" r="2.55" fill="#ffffff"/>
      `
    },
    miss: {
      id: 'miss',
      label: 'Bỏ lỡ cơ hội',
      short: '×',
      color: '#ef6044',
      ring: '#c7472e',
      glyph: `
        <path d="M12.2 12.2l12.6 12.6M24.8 12.2L12.2 24.8" stroke="#ffffff" stroke-width="4.4" stroke-linecap="round"/>
      `
    },
    blunder: {
      id: 'blunder',
      label: 'Sai lầm nghiêm trọng',
      short: '??',
      color: '#ca3431',
      ring: '#9e2422',
      glyph: `
        <path d="M8.4 14c0-2.6 2-4.3 4.6-4.3 2.5 0 4.3 1.4 4.3 3.7 0 1.7-.9 2.8-2.2 3.6-.9.5-1.2 1-1.2 1.9v.6h-3v-1c0-1.7.7-2.7 2-3.4.8-.5 1.3-1 1.3-1.7 0-.8-.6-1.3-1.4-1.3-.9 0-1.4.6-1.4 1.9z" fill="#ffffff"/>
        <circle cx="12.4" cy="24.9" r="2" fill="#ffffff"/>
        <path d="M19.5 14c0-2.6 2-4.3 4.6-4.3 2.5 0 4.3 1.4 4.3 3.7 0 1.7-.9 2.8-2.2 3.6-.9.5-1.2 1-1.2 1.9v.6h-3v-1c0-1.7.7-2.7 2-3.4.8-.5 1.3-1 1.3-1.7 0-.8-.6-1.3-1.4-1.3-.9 0-1.4.6-1.4 1.9z" fill="#ffffff"/>
        <circle cx="23.5" cy="24.9" r="2" fill="#ffffff"/>
      `
    }
  };

  const _badgeSvgCache = new Map();
  function getReviewBadgeSVG(type) {
    const b = REVIEW_BADGES[type] || REVIEW_BADGES.good;
    let svg = _badgeSvgCache.get(b.id);
    if (!svg) {
      svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 37 37" class="review-badge-svg" aria-hidden="true">
        <circle cx="18.5" cy="18.5" r="17.2" fill="${b.color}" stroke="${b.ring}" stroke-width="1.6"/>
        ${b.glyph}
      </svg>`;
      _badgeSvgCache.set(b.id, svg);
    }
    return svg;
  }

  root.ChessThemes = {
    PIECE_SETS,
    BOARD_THEMES,
    REVIEW_BADGES,
    getPieceSVG,
    getPieceDataURI,
    getReviewBadgeSVG,
    getBoardTheme(id) {
      return BOARD_THEMES.find(t => t.id === id) || BOARD_THEMES[0];
    }
  };
})(typeof self !== 'undefined' ? self : this);
