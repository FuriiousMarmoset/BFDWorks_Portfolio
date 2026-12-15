// [DD FAIRY] A fairy flutters in and hovers mid-viewport while the DoorDash section scrolls by, her eyes blinking and
// following the cursor. She touches a hidden line of text with her wand (CURRENTLY / HUNTING FULLTIME / BRAND SIDE
// ROLES!) and reveals it.
// Loaded by main.js's [DD FAIRY] block when DoorDash comes near. Pieces:
//   .dd-fairy       fixed to the viewport: the transparent hover loop (eyes painted out of it) + a canvas that
//                   draws her eyes on top, so they can follow the pointer and blink;
//   .dd-fairy-msg   the message, inside the DoorDash section on the fact grid (it scrolls with the page), hidden
//                   until her wand touches it, then revealed cell by cell as the page's pixels fall away;
//   .dd-fairy-chips the falling pixels (fixed, viewport-sized, only while they fall);
//   .dd-fairy-dust  a 1x canvas of pixie dust shed by the wand (particles live in page coords).
// The window she owns: from the screen's midline reaching DoorDash's top edge until the top edge of the subway 3-up
// posters shot comes on screen (DoorDash's halfway point if that block is missing). Inside it she flies in
// DoorDash's halfway point if that block is missing). Inside it she flies in
// (from the left) and hovers mid-screen; once the message's spot is on screen she flies to it and touches the H,
// then rests beside it (or under it, where the copy fills that space); outside the window she takes off.
// Reduced motion: no flight and no crumble, she fades in and out mid-screen, the message fades in whole.
import { FAIRY } from '../data/fairy.js';

const HV = FAIRY.hover;
const clamp = (a, v, b) => Math.max(a, Math.min(b, v));

export function initFairy(section, { phone = false } = {}) {
  if (!section || document.querySelector('.dd-fairy')) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---- sizes (css px) ------------------------------------------------------------------------------------------
  let fh, fw;
  // SHRINK scales her size; her flight speed, counted in her heights a second, is held constant (calmV() divides
  // it back out)
  const SHRINK = 0.8;
  const measure = () => {
    // base size x 0.6 x SHRINK
    fh = (phone ? clamp(170, innerHeight * 0.27, 250) : clamp(220, innerHeight * 0.36, 380)) * 0.6 * SHRINK;
    fw = fh * HV.w / HV.h;
  };
  measure();

  // ---- the fairy ---------------------------------------------------------------------------------------------------
  const root = document.createElement('div');
  root.className = 'dd-fairy';
  root.setAttribute('aria-hidden', 'true');
  const video = document.createElement('video');
  video.muted = true; video.loop = true; video.playsInline = true; video.preload = 'auto';
  video.setAttribute('muted', ''); video.setAttribute('playsinline', '');
  video.poster = HV.poster;
  video.innerHTML = `<source src="${HV.mov}" type='video/mp4; codecs="hvc1"'><source src="${HV.webm}" type="video/webm">`;
  const eyes = document.createElement('canvas');
  // Her turn (FAIRY.turn): a turn's frames on one sheet, drawn here (over the hidden hover video) while she turns round.
  // The twirl (FAIRY.twirl) is a second take, a spin through her back, used for the turns she makes chasing (or
  // darting back from) the arrow; the calm turn is used everywhere else.
  const TN = FAIRY.turn, TS = FAIRY.turnShadow, TW = FAIRY.twirl, TWS = FAIRY.twirlShadow;
  const turnCv = document.createElement('canvas');
  turnCv.style.visibility = 'hidden';
  const tctx = turnCv.getContext('2d');
  let turnImg = null, twirlImg = null;
  const sheetImg = (S, SS) => { // the frames + a cache-warm of the shadow's mask (for the swap)
    const im = new Image(); im.decoding = 'async'; im.src = S.sheet;
    if (SS) { const i = new Image(); i.src = SS.sheet; }
    return im;
  };
  if (TN && !reduce) turnImg = sheetImg(TN, TS);
  if (TW && !reduce) twirlImg = sheetImg(TW, TWS);
  // Her back: FAIRY.back, a hover loop seen from behind (a transparent video, like the hover's), in a box bigger than
  // the hover's (from behind her wings and wand reach past it: w x h sprite px, its corner `off` from the hover
  // sprite's); FAIRY.backIn, the whole twirl in that box (right-facing -> her back at frame `mid` -> left-facing), to
  // turn her round into it from either side and back out. The reveal's sweep is done with her back to us (see `back`
  // below).
  const BK = FAIRY.back, BI = FAIRY.backIn, BKS = FAIRY.backShadow, BIS = FAIRY.backInShadow;
  let bwrap = null, bvideo = null, binCv = null, bctx = null, binImg = null, back = 0;
  if (BK && BI && !reduce) {
    bwrap = document.createElement('div');
    bwrap.style.cssText = 'position:absolute;visibility:hidden;pointer-events:none';
    bvideo = document.createElement('video');
    bvideo.muted = true; bvideo.loop = true; bvideo.playsInline = true; bvideo.preload = 'auto';
    bvideo.setAttribute('muted', ''); bvideo.setAttribute('playsinline', '');
    bvideo.innerHTML = `<source src="${BK.mov}" type='video/mp4; codecs="hvc1"'><source src="${BK.webm}" type="video/webm">`;
    binCv = document.createElement('canvas');
    for (const el of [bvideo, binCv]) el.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;object-fit:fill';
    bwrap.append(bvideo, binCv);
    bctx = binCv.getContext('2d');
    binImg = sheetImg(BI, BIS);
    if (BKS && BIS) { const i = new Image(); i.src = BKS.sheet; BKS.box = BIS.box = [BK.off[0], BK.off[1], BK.w, BK.h]; }
  }
  root.append(video, turnCv, ...(bwrap ? [bwrap] : []), eyes);
  document.body.append(root);
  const ectx = eyes.getContext('2d');
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const sizeFairy = () => {
    root.style.width = `${fw}px`; root.style.height = `${fh}px`;
    root.style.setProperty('--fh', `${fh}px`); // the drop shadow scales with her (global.css)
    eyes.width = Math.round(fw * dpr); eyes.height = Math.round(fh * dpr);
    turnCv.width = eyes.width; turnCv.height = eyes.height;
    if (bwrap) {
      const k = fh / HV.h;
      Object.assign(bwrap.style, { left: `${BK.off[0] * k}px`, top: `${BK.off[1] * k}px`, width: `${BK.w * k}px`, height: `${BK.h * k}px` });
      binCv.width = Math.round(BK.w * k * dpr); binCv.height = Math.round(BK.h * k * dpr);
    }
  };
  sizeFairy();
  const eyeImgs = FAIRY.eyeSprites.map((src) => { const i = new Image(); i.src = src; return i; });

  // her shadow: a darker, richer copy of whatever is behind her, cut to her silhouette (global.css .dd-fairy-shade)
  const SH = FAIRY.shadow;
  const shade = SH && (CSS.supports('backdrop-filter', 'blur(1px)') || CSS.supports('-webkit-backdrop-filter', 'blur(1px)')) ? document.createElement('div') : null;
  let shW = 0, shH = 0, shFrame = -1, shS = SH; // shS = the mask sheet in use (the hover's, or the turn's while she turns)
  if (shade) {
    shade.className = 'dd-fairy-shade';
    shade.setAttribute('aria-hidden', 'true');
    shade.style.webkitMaskImage = shade.style.maskImage = `url(${SH.sheet})`;
    document.body.append(shade);
    root.classList.add('has-shade');
  }
  const sizeShade = () => {
    if (!shade) return;
    const b = shS.box, k = fh / HV.h; // (her back's sheets: their own box, [x, y, w, h] sprite px from the hover sprite's corner)
    shW = (b ? b[2] * k : fw) * (1 + 2 * (shS.padX || SH.padX)); shH = (b ? b[3] * k : fh) * (1 + 2 * (shS.padY || SH.padY));
    shade.style.width = `${shW}px`; shade.style.height = `${shH}px`;
    shade.style.webkitMaskSize = shade.style.maskSize = `${shW * shS.cols}px ${shH * shS.rows}px`;
    shFrame = -1;
  };
  const shadeSheet = (S) => {
    if (!shade || S === shS) return;
    shS = S; shade.style.webkitMaskImage = shade.style.maskImage = `url(${S.sheet})`; sizeShade();
  };
  sizeShade();
  const moveShade = () => { // follows her, dropped 10% x 30% of her height, on the video's frame
    if (!shade) return;
    const bS = back && BKS && BIS ? (back.ph === 'on' ? BKS : BIS) : null;
    shadeSheet(bS || (turning && turning.SS ? turning.SS : SH));
    const f = back && bS ? (back.ph === 'on' ? bFrameNow() : backFrame()) : turning ? turnFrame() : frameNow();
    if (f !== shFrame) {
      shFrame = f;
      shade.style.webkitMaskPosition = shade.style.maskPosition = `${(-(f % shS.cols) * shW).toFixed(1)}px ${(-Math.floor(f / shS.cols) * shH).toFixed(1)}px`;
    }
    const b = shS.box, k = fh / HV.h, bw = b ? b[2] * k : fw, bh = b ? b[3] * k : fh;
    const left = fw / 2 + ((b ? b[0] * k : 0) + bw / 2 - fw / 2) * sx - bw / 2, top = b ? b[1] * k : 0; // (a box off her centre mirrors with her)
    shade.style.transform = `translate3d(${(pos.x + left - bw * (shS.padX || SH.padX) + fh * 0.1).toFixed(1)}px, ${(pos.y + swapY + top - bh * (shS.padY || SH.padY) + fh * 0.3).toFixed(1)}px, 0) rotate(${rot.toFixed(2)}deg) scaleX(${sx.toFixed(3)})`;
  };

  // which frame is on screen (exact where requestVideoFrameCallback exists, the clock otherwise)
  let frame = 0;
  if ('requestVideoFrameCallback' in video) {
    const onFrame = (_now, meta) => { frame = Math.round(meta.mediaTime * HV.fps) % HV.n; video.requestVideoFrameCallback(onFrame); };
    video.requestVideoFrameCallback(onFrame);
  }
  const frameNow = () => ('requestVideoFrameCallback' in video ? frame : Math.floor(video.currentTime * HV.fps + 1e-3) % HV.n);

  // ---- dust --------------------------------------------------------------------------------------------------------
  const dust = document.createElement('canvas');
  dust.className = 'dd-fairy-dust';
  dust.setAttribute('aria-hidden', 'true');
  document.body.append(dust);
  const dctx = dust.getContext('2d');
  // The two fixed canvases are sized in px to the backing size: 100vh on iOS Safari is the height with the toolbar
  // HIDDEN, so a 100vh CSS box would stretch everything drawn downward off the words while the toolbar shows. Re-checked
  // every frame (the toolbar can change innerHeight between resize events).
  const sizeDust = () => { dust.width = innerWidth; dust.height = innerHeight; dust.style.width = `${innerWidth}px`; dust.style.height = `${innerHeight}px`; };
  sizeDust();
  const sparkle = (() => { // one soft 4-point glint, tinted per particle by alpha only
    const c = document.createElement('canvas'); c.width = c.height = 32;
    const g = c.getContext('2d');
    const rg = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    rg.addColorStop(0, 'rgba(255,252,236,1)'); rg.addColorStop(0.25, 'rgba(255,238,170,0.75)'); rg.addColorStop(1, 'rgba(255,220,120,0)');
    g.fillStyle = rg; g.fillRect(0, 0, 32, 32);
    g.fillStyle = 'rgba(255,255,245,0.95)';
    g.beginPath(); g.moveTo(16, 1); g.lineTo(18, 14); g.lineTo(31, 16); g.lineTo(18, 18); g.lineTo(16, 31); g.lineTo(14, 18); g.lineTo(1, 16); g.lineTo(14, 14); g.closePath(); g.fill();
    return c;
  })();
  const parts = [];
  const lay = (x, py, hw = 3) => { // page coords: motes of an underline, barely drifting, lingering 8-10 s; hw = the stroke's half-width,
    // just under a third of the motes scattered 1.6-3.4 hw out (smaller, easing away) so the sparkle spreads round the stroke
    for (let i = 0; i < 3; i++) {
      if (parts.length > 2400) parts.shift();
      const far = Math.random() < 0.3, r = hw * (far ? 1.6 + Math.random() * 1.8 : Math.sqrt(Math.random())), an = Math.random() * Math.PI * 2;
      parts.push({ x: x + Math.cos(an) * r, y: py + Math.sin(an) * r * 0.8, vx: (Math.random() - 0.5) * 6 + (far ? Math.cos(an) * 5 : 0),
        vy: Math.random() * 0.8 + (far ? Math.sin(an) * 3 : 0), life: 0, max: 8 + Math.random() * 2,
        s: far ? 2 + Math.random() * 4 : 4 + Math.random() * 7, g: 0.25, hold: true });
    }
  };
  const emit = (cx, cy, n, spread = 1, life = 1) => { // client coords in, page coords stored
    for (let i = 0; i < n; i++) {
      if (parts.length > 2400) parts.shift();
      parts.push({ x: cx + (Math.random() - 0.5) * 6 * spread, y: cy + scrollY + (Math.random() - 0.5) * 6 * spread,
        vx: (Math.random() - 0.5) * 40 * spread, vy: (10 + Math.random() * 40) / life, life: 0, max: (0.6 + Math.random() * 0.9) * life,
        s: 5 + Math.random() * 9 });
    }
  };

  // ---- the message ---------------------------------------------------------------------------------------------------
  // The message (traced letters: FAIRY.msg) waits UNDER the page on the fact grid's overview row: in the pour reveal her
  // wand's touch knocks the red surface over the letters loose as tiny square pixels that tumble and fall away, the
  // crumbling spreading out from the touch until the whole line shows.
  // Desktop: placed + sized in units of the grid's right column; where the overview copy runs under that spot
  // (narrower windows) it slides right to the grid's edge, then shrinks.
  // Phones: under the overview's bottom rule (mobile.css makes the room).
  const MS = FAIRY.msg;
  // Which reveal: the glow (default) keeps the writing invisible until the fairy's wand lights it, with a feathered
  // fade, as she points along the words; ?reveal=ink (secret ink), soak (ink on blotting paper) and pour (waterfall)
  // select the others.
  const REVEAL = (() => { try { const v = new URLSearchParams(location.search).get('reveal'); return v === 'soak' || v === 'pour' || v === 'ink' ? v : 'glow'; } catch (e) { return 'glow'; } })();
  const SEEKS = REVEAL === 'ink' || REVEAL === 'glow'; // she goes looking for it (vs touching the H)
  const grid = section.querySelector('.cs-intro-grid'), side = section.querySelector('.cs-ig-side'), ovRow = section.querySelector('.cs-ig-overview');
  const copyEl = ovRow && ovRow.querySelector('.cs-intro-copy');
  const letters = new Image(); letters.decoding = 'async'; letters.src = MS.src;
  let msg = null, mcv = null, mctx = null;
  let msgState = 'hidden'; // hidden | crumbling (pour) | soaking (soak) | settling (ink) | shown
  const REST = 0.1; // at rest her wand star waits this far (x the message's width) left of the H
  let mw = 0, mh = 0, mdpr = 1, roomLeft = false; // css px; roomLeft = space for her beside the H, clear of the copy
  if (grid && ovRow) {
    msg = document.createElement('div');
    msg.className = 'dd-fairy-msg';
    msg.setAttribute('role', 'img');
    msg.setAttribute('aria-label', 'Currently hunting full-time brand-side roles!');
    mcv = document.createElement('canvas');
    mcv.setAttribute('aria-hidden', 'true');
    msg.append(mcv);
    grid.append(msg); // rides with the grid: images above it that load late can't leave it behind (Safari did)
    mctx = mcv.getContext('2d');
  }
  const touchPx = () => (phone ? MS.touchPhone : MS.touch);
  const copyRight = () => { // the overview copy's longest line, client px
    if (!copyEl) return -1;
    const g = document.createRange(); g.selectNodeContents(copyEl);
    let r = -1; for (const q of g.getClientRects()) if (q.width) r = Math.max(r, q.right);
    return r;
  };
  // The box is worked out in full size, then shrunk to half (MSG_SCALE) about its own centre across, and centred
  // vertically between the overview row's two rules (its letters fill the box top to bottom).
  // Phones: centred under the copy, the rule through its top third: there's no room beside the copy.
  const MSG_SCALE = 0.5;
  const placeMsg = () => {
    if (!msg) return;
    const gr = grid.getBoundingClientRect(), orr = ovRow.getBoundingClientRect(), sd = side && side.getBoundingClientRect();
    let x, y, w;
    const cr = copyRight();
    if (!phone && sd && sd.left > gr.left + 40) {
      const u = sd.width, gap = u * 0.1; // air between the copy's longest line and the letters (the blackletter needs the room)
      w = MS.box[2] * u; x = sd.left + MS.box[0] * u;
      const cx = x + w / 2; // the full-size box's centre: the half-size one sits on it, clear of the copy and the grid's edge
      w *= MSG_SCALE;
      if (cr > 0) w = Math.min(w, gr.right - cr - gap);
      x = clamp(cr > 0 ? cr + gap : -1e9, cx - w / 2, gr.right - w);
      y = (orr.top + orr.bottom) / 2 - MS.h * w / MS.w / 2 + (MS.dy || 0) * MS.h * w / MS.w; // dy: the design sits it a little above centre
      const star = HV.star[0][0] * fh / HV.h; // her sprite's left edge sits this far left of the H when she's beside it
      roomLeft = x + MS.touch[0] * w / MS.w - star - REST * w + fw * 0.1 > cr;
    } else {
      // Phones: centre the message between the overview's bottom rule and the film's top, right-aligned to the rule's
      // end less the underline's overshoot (~0.075 of the box width), so the underline finishes on the rule.
      w = Math.min(gr.width * 0.92, 420) * MSG_SCALE;
      const vEl = section.querySelector('.block-video video'), vt = vEl ? vEl.getBoundingClientRect().top : orr.bottom + w * MS.h / MS.w * 1.6;
      x = gr.right - w * 1.075; y = (orr.bottom + vt) / 2 - w * MS.h / MS.w / 2;
      roomLeft = false;
    }
    mw = w; mh = MS.h * w / MS.w;
    msg.style.width = `${mw}px`; msg.style.height = `${mh}px`;
    msg.style.left = '0px'; msg.style.top = '0px';
    const r0 = msg.getBoundingClientRect();
    msg.style.left = `${x - r0.left}px`; msg.style.top = `${y - r0.top}px`;
    mdpr = Math.min(2, window.devicePixelRatio || 1);
    mcv.width = Math.round(mw * mdpr); mcv.height = Math.round(mh * mdpr);
    if (msgState === 'crumbling' || msgState === 'soaking') finishMsg(); // resized mid-reveal: just show it
    else if (msgState === 'shown') drawShown();
    else if (REVEAL === 'ink') inkResize();
    else if (REVEAL === 'glow') glowResize();
  };
  const msgPoint = (px, py) => { const r = msg.getBoundingClientRect(); return [r.left + px * r.width / MS.w, r.top + py * r.height / MS.h]; };
  const msgInView = (lo = 0.08, hi = 0.92) => {
    if (!msg) return false;
    const r = msg.getBoundingClientRect();
    return r.top > innerHeight * lo && r.bottom < innerHeight * hi;
  };
  const drawShown = () => {
    mctx.setTransform(1, 0, 0, 1, 0, 0); mctx.globalCompositeOperation = 'source-over';
    mctx.clearRect(0, 0, mcv.width, mcv.height);
    if (letters.complete && letters.naturalWidth) mctx.drawImage(letters, 0, 0, mcv.width, mcv.height);
  };
  letters.onload = () => { if (msgState === 'shown') drawShown(); else if (REVEAL === 'ink') inkResize(); else if (REVEAL === 'glow') glowResize(); };

  // the crumble: the letters' area on a grid of tiny cells, each released at a time set by its distance from the
  // touch (+ a clumpy noise so bits break off together); a released cell shows the letters under it and drops a
  // chip of page red that tumbles (its face catching the light), casts a little shadow and falls away.
  // The strike: she draws the wand back and STRIKES the page; the strike rings out (a flash, a long soft star flare,
  // two shock rings, a burst of sparkles) and the grid shudders; a beat later the page starts to go: the cells about
  // to fall glow hot coral, the freshly bared letters flash pale pink, the chips pop off toward you and fall, and
  // sparkles fall with them (some chips glint as they turn). After the strike the letters' shapes glow through the
  // page for a beat (POUR), then every cell lets go within ~0.2 s and the page pours straight down: no scatter, each
  // chip on its own gravity so they stream and stretch like falling water, sparkles drifting down like mist. Every
  // sparkle in this reveal is some red (redSparks: crimson to pink, drawn over, not added, so they show on the red
  // page).
  const POUR = 0.32, BEAT = 0.16, FRONT = 0.3, HOT = 0.2; // s: the glow before the pour, strike -> glow, glow ahead, flash behind
  const hash = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  let cells = null, ci = 0, cell = 3, cols = 0, rows = 0, crumbleT = 0, rmask = null, rmctx = null, crumbleLook = null;
  const chips = [], glints = [];
  let ding = null, shakeT = -1;
  let chipCv = null, chctx = null, cdpr = 1, chipW = 0, chipH = 0;
  // the reveal's sparkles, each a 4-point glint in its own red (the wand's dust keeps the gold `sparkle`)
  const redSparks = [[110, 0, 0], [170, 0, 20], [214, 0, 40], [255, 96, 84], [255, 138, 128], [255, 180, 176]].map(([r, g, b]) => {
    const c = document.createElement('canvas'); c.width = c.height = 32;
    const x = c.getContext('2d'), rg = x.createRadialGradient(16, 16, 0, 16, 16, 16);
    rg.addColorStop(0, `rgba(${r},${g},${b},1)`); rg.addColorStop(0.3, `rgba(${r},${g},${b},0.55)`); rg.addColorStop(1, `rgba(${r},${g},${b},0)`);
    x.fillStyle = rg; x.fillRect(0, 0, 32, 32);
    x.fillStyle = `rgb(${r},${g},${b})`;
    x.beginPath(); x.moveTo(16, 1); x.lineTo(18, 14); x.lineTo(31, 16); x.lineTo(18, 18); x.lineTo(16, 31); x.lineTo(14, 18); x.lineTo(1, 16); x.lineTo(14, 14); x.closePath(); x.fill();
    return c;
  });
  // the glints over the letters (the reveal's pops + the twinkle after the "!" tap) are the section's own red, #FF3008
  const bgSpark = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 32;
    const x = c.getContext('2d'), rg = x.createRadialGradient(16, 16, 0, 16, 16, 16);
    rg.addColorStop(0, 'rgba(255,48,8,1)'); rg.addColorStop(0.3, 'rgba(255,48,8,0.55)'); rg.addColorStop(1, 'rgba(255,48,8,0)');
    x.fillStyle = rg; x.fillRect(0, 0, 32, 32);
    x.fillStyle = 'rgb(255,48,8)';
    x.beginPath(); x.moveTo(16, 1); x.lineTo(18, 14); x.lineTo(31, 16); x.lineTo(18, 18); x.lineTo(16, 31); x.lineTo(14, 18); x.lineTo(1, 16); x.lineTo(14, 14); x.closePath(); x.fill();
    return c;
  })();
  const SHADES = ['rgb(150,14,0)', 'rgb(180,22,2)', 'rgb(212,34,4)', 'rgb(240,44,8)', 'rgb(255,60,22)', 'rgb(255,92,58)', 'rgb(255,128,100)', 'rgb(255,166,142)']; // the page red, turned away -> catching the light
  const flare = (() => { // the ding's star: two long soft rays + two short ones + a hot core
    const n = 256, c = document.createElement('canvas'); c.width = c.height = n;
    const g = c.getContext('2d');
    const ray = (ang, len, thin, a) => {
      g.save(); g.translate(n / 2, n / 2); g.rotate(ang); g.scale(1, thin);
      const rg = g.createRadialGradient(0, 0, 0, 0, 0, len);
      rg.addColorStop(0, `rgba(255,255,250,${a})`); rg.addColorStop(0.18, `rgba(255,240,200,${a * 0.6})`); rg.addColorStop(1, 'rgba(255,214,140,0)');
      g.fillStyle = rg; g.beginPath(); g.arc(0, 0, len, 0, 6.2832); g.fill(); g.restore();
    };
    ray(0, n / 2, 0.03, 1); ray(Math.PI / 2, n / 2, 0.03, 1);
    ray(Math.PI / 4, n * 0.24, 0.045, 0.7); ray(-Math.PI / 4, n * 0.24, 0.045, 0.7);
    const rg = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n * 0.14);
    rg.addColorStop(0, 'rgba(255,255,250,1)'); rg.addColorStop(0.35, 'rgba(255,236,180,0.6)'); rg.addColorStop(1, 'rgba(255,210,120,0)');
    g.fillStyle = rg; g.fillRect(0, 0, n, n);
    return c;
  })();
  const sizeChips = () => {
    if (!chipCv) return;
    cdpr = Math.min(2, window.devicePixelRatio || 1);
    chipCv.width = Math.round(innerWidth * cdpr); chipCv.height = Math.round(innerHeight * cdpr);
    chipCv.style.width = `${innerWidth}px`; chipCv.style.height = `${innerHeight}px`; chipH = innerHeight; chipW = innerWidth;
  };
  const ensureChips = () => {
    if (!chipCv) {
      chipCv = document.createElement('canvas'); chipCv.className = 'dd-fairy-chips'; chipCv.setAttribute('aria-hidden', 'true');
      document.body.append(chipCv); chctx = chipCv.getContext('2d');
    }
    if (!chipCv.classList.contains('is-on')) { sizeChips(); chipCv.classList.add('is-on'); }
  };
  const TWINKLE_T = 1.8; // s: the shimmer after her tap on the "!" runs back through the letters over this long
  const sparkleAt = (x, y, vx, vy, big, g = 140, lo = 0, lifeK = 1) => { // page coords (g: their fall, px/s^2; small = they hang and
    // twinkle; lo: the darkest red allowed, 3 = only the light ones; 'bg' = the section's red (bgSpark), for the letters)
    if (glints.length > 900) return;
    glints.push({ x, y, vx, vy, g, life: 0, max: (0.8 + Math.random() * 1.1) * lifeK, s: big ? 14 + Math.random() * 12 : 4 + Math.random() * 8,
      tw: 14 + Math.random() * 26, ph: Math.random() * 6.28, k: lo === 'bg' ? -1 : lo + ((Math.random() * (redSparks.length - lo)) | 0) });
  };
  const dingAt = (cx, cy, size = 1) => { // client coords: her wand strikes the page (size < 1: a little tap, no shudder)
    const k = fh / 300 * size;
    ding = { x: cx, y: cy + scrollY, t: 0, k, rot: (Math.random() - 0.5) * 0.4 };
    if (size >= 1) shakeT = 0;
    for (let i = 0, n = Math.round((phone ? 30 : 46) * size); i < n; i++) {
      const a = Math.random() * 6.2832, v = (160 + Math.random() * 380) * k;
      sparkleAt(cx, cy + scrollY, Math.cos(a) * v, Math.sin(a) * v - 60 * k, Math.random() < 0.15);
    }
    ensureChips(); kickMsg();
  };
  const sparkAt = (cx, cy) => { // client coords: her wand touches the page: a small spark (no rings, no sparkles)
    ding = { x: cx, y: cy + scrollY, t: 0, k: fh / 300 * 0.3, rot: (Math.random() - 0.5) * 0.4, small: true };
    ensureChips(); kickMsg();
  };
  const crumble = (tx, ty) => { // the touch, in the message's css px
    msgState = 'crumbling';
    cell = clamp(2.5, mw / 170, 4.5);
    cols = Math.ceil(mw / cell); rows = Math.ceil(mh / cell);
    const off = document.createElement('canvas'); off.width = cols; off.height = rows;
    const o = off.getContext('2d', { willReadFrequently: true });
    o.drawImage(letters, 0, 0, mw / cell, mh / cell);
    const data = o.getImageData(0, 0, cols, rows).data;
    rmask = document.createElement('canvas'); rmask.width = cols; rmask.height = rows;
    rmctx = rmask.getContext('2d'); rmctx.fillStyle = '#fff';
    cells = [];
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      if (data[(j * cols + i) * 4 + 3] < 10) continue;
      cells.push({ i, j, t: POUR + (j / rows) * 0.08 + Math.random() * 0.12 + hash(i >> 2, j >> 2) * 0.04 }); // all at once (a hair top-first)
    }
    cells.sort((a, b) => a.t - b.t); ci = 0; crumbleT = -BEAT;
    ensureChips();
    mctx.setTransform(1, 0, 0, 1, 0, 0); mctx.clearRect(0, 0, mcv.width, mcv.height);
    kickMsg();
  };
  const finishMsg = () => {
    msgState = 'shown'; cells = null; rmask = rmctx = null; crumbleLook = inkLook = null;
    ghost = inkCv = inkx = acc = accx = heat = heatx = hotL = null; settleT = -1; soak = null;
    gRev = gMap = gMapX = gID = gLines = gLight = gHot = gHotMap = gHotX = gHotID = gLet = flashL = null; gLive = 0; gHotN = 0;
    drawShown();
  };
  const paintMsg = () => { // the letters, only where cells have fallen away; the hot band around the crumbling edge
    const c = mctx, q = cell * mdpr;
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over';
    c.clearRect(0, 0, mcv.width, mcv.height);
    c.imageSmoothingEnabled = false;
    c.drawImage(rmask, 0, 0, cols * q, rows * q);
    c.imageSmoothingEnabled = true;
    c.globalCompositeOperation = 'source-in';
    c.drawImage(letters, 0, 0, mcv.width, mcv.height);
    c.globalCompositeOperation = 'source-over';
    c.fillStyle = 'rgb(255,118,96)'; // about to go: the page glows hot coral over the letters' shapes
    for (let j = ci; j < cells.length; j++) {
      const d = cells[j].t - crumbleT; if (d > FRONT) break;
      c.globalAlpha = (1 - d / FRONT) * 0.75 * (0.75 + 0.25 * Math.sin(crumbleT * 40 + j));
      c.fillRect(cells[j].i * q, cells[j].j * q, q, q);
    }
    c.fillStyle = 'rgb(255,206,200)'; // just bared: the letters flash pale pink, then cool to their red
    for (let j = ci - 1; j >= 0; j--) {
      const d = crumbleT - cells[j].t; if (d > HOT) break;
      c.globalAlpha = (1 - d / HOT) * 0.8;
      c.fillRect(cells[j].i * q, cells[j].j * q, q, q);
    }
    c.globalAlpha = 1;
  };
  const showMsg = () => { // her wand struck it
    if (msgState !== 'hidden') return;
    if (reduce || !letters.complete) { // no crumble: the letters fade in whole
      msgState = 'shown'; drawShown();
      mcv.style.transition = 'opacity .5s ease'; mcv.style.opacity = '0';
      requestAnimationFrame(() => { mcv.style.opacity = '1'; });
      return;
    }
    if (REVEAL === 'ink') { inkSettle(); return; }
    if (REVEAL === 'glow') { glowSettle(); return; }
    const [tx, ty] = touchPx();
    if (REVEAL === 'soak') soakStart(tx * mw / MS.w, ty * mh / MS.h);
    else crumble(tx * mw / MS.w, ty * mh / MS.h);
  };
  let mraf = 0, mtlast = 0;
  const kickMsg = () => { if (!mraf) mraf = requestAnimationFrame(msgTick); };
  const msgTick = (now) => {
    mraf = 0;
    const dt = Math.min(0.05, mtlast ? (now - mtlast) / 1000 : 0.016); mtlast = now;
    if (shakeT >= 0) { // the grid shudders with the strike
      shakeT += dt;
      if (shakeT > 0.5) { grid.style.transform = ''; shakeT = -1; }
      else {
        const amp = (phone ? 3 : 4.5) * Math.exp(-shakeT * 8);
        grid.style.transform = `translate(${(Math.sin(shakeT * 95) * amp).toFixed(2)}px, ${(Math.cos(shakeT * 71) * amp * 0.6).toFixed(2)}px)`;
      }
    }
    if (msgState === 'crumbling') {
      crumbleT += dt;
      const br = msg.getBoundingClientRect(), sx = br.left, sy = br.top + scrollY;
      const [tx] = touchPx(), tcx = tx * mw / MS.w;
      while (ci < cells.length && cells[ci].t <= crumbleT) {
        const c = cells[ci++];
        rmctx.fillRect(c.i, c.j, 1, 1);
        const cx = (c.i + 0.5) * cell, cy = (c.j + 0.5) * cell;
        const dx = cx - tcx, d = Math.abs(dx) || 1;
        if (chips.length < 4200) { // the waterfall: straight down, a little spread off the touch, every chip its own gravity
          const big = Math.random() < 0.08; // now and then a chunk
          chips.push({
            x: sx + cx, y: sy + cy, vx: dx / d * Math.random() * 14 + (Math.random() - 0.5) * 30, vy: 10 + Math.random() * 120,
            g: 640 + Math.random() * 560,
            s: cell * (big ? 1.7 + Math.random() * 0.5 : 1 + Math.random() * 0.5), ph: Math.random() * 6.28,
            w: (2 + Math.random() * 7) * (Math.random() < 0.5 ? -1 : 1), axis: Math.random() < 0.5, life: 0, max: 1.5 + Math.random() * 1.1,
            gl: Math.random() < 0.18, tk: (Math.random() * redSparks.length) | 0,
          });
        }
        if (Math.random() < (phone ? 0.2 : 0.14)) { // mist off the fall
          sparkleAt(sx + cx + (Math.random() - 0.5) * cell * 3, sy + cy + (Math.random() - 0.5) * cell * 3,
            (Math.random() - 0.5) * 50, 30 + Math.random() * 120, Math.random() < 0.07);
        }
        crumbleLook = { x: sx + cx, y: br.top + cy };
      }
      if (crumbleT >= 0) paintMsg();
      if (!cells.length || (ci >= cells.length && crumbleT > cells[cells.length - 1].t + HOT)) finishMsg();
    }
    let busy = false;
    if (msgState === 'soaking') busy = soakStep(dt);
    if (REVEAL === 'ink' && (msgState === 'hidden' || msgState === 'settling')) busy = inkStep(dt) || busy;
    if (REVEAL === 'glow' && (msgState === 'hidden' || msgState === 'settling')) busy = glowStep(dt) || busy;
    if (chipCv) {
      if (chipH !== innerHeight || chipW !== innerWidth) sizeChips();
      const c = chctx, sy = scrollY;
      c.setTransform(cdpr, 0, 0, cdpr, 0, 0); c.clearRect(0, 0, innerWidth, innerHeight);
      for (let i = chips.length - 1; i >= 0; i--) {
        const p = chips[i];
        p.life += dt;
        if (p.life >= p.max) { chips.splice(i, 1); continue; }
        p.vy += (p.g || 950) * dt; p.vx *= 0.99; p.x += p.vx * dt; p.y += p.vy * dt; p.ph += p.w * dt;
      }
      const drag = Math.exp(-2.2 * dt);
      for (let i = glints.length - 1; i >= 0; i--) {
        const p = glints[i];
        p.life += dt;
        if (p.life >= p.max) { glints.splice(i, 1); continue; }
        p.vx *= drag; p.vy = p.vy * drag + (p.g === undefined ? 140 : p.g) * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      }
      c.fillStyle = 'rgb(110,0,0)'; // shadows first: the chips have come off the page, toward you
      // each chip stretches with its fall speed (st, css px, trailing above it): the pour reads as falling water
      for (const p of chips) {
        const u = p.life / p.max, a = u > 0.7 ? (1 - u) / 0.3 : 1, s = p.s * (1 + 0.45 * u), f = Math.max(0.15, Math.abs(Math.cos(p.ph)));
        const st = Math.min(18, Math.max(0, p.vy) * 0.016), w = p.axis ? s * f : s, h = (p.axis ? s : s * f) + st, o = p.s * 0.5 + 12 * u;
        c.globalAlpha = 0.4 * a * (1 - 0.3 * u);
        c.fillRect(p.x + o - w / 2, p.y - sy + o * 1.3 - h / 2 - st / 2, w, h);
      }
      for (const p of chips) {
        const u = p.life / p.max, a = u > 0.7 ? (1 - u) / 0.3 : 1, s = p.s * (1 + 0.45 * u), f = Math.max(0.15, Math.abs(Math.cos(p.ph)));
        const st = Math.min(18, Math.max(0, p.vy) * 0.016), w = p.axis ? s * f : s, h = (p.axis ? s : s * f) + st;
        c.globalAlpha = a;
        c.fillStyle = SHADES[Math.min(7, Math.floor((0.5 + 0.5 * Math.sin(p.ph)) * 8))];
        c.fillRect(p.x - w / 2, p.y - sy - h / 2 - st / 2, w, h);
      }
      for (const p of chips) { // a chip turning its face to the light glints (red)
        if (!p.gl) continue;
        const l = Math.sin(p.ph); if (l < 0.82) continue;
        const u = p.life / p.max, a = u > 0.7 ? (1 - u) / 0.3 : 1, s = p.s * (1 + 0.45 * u) * 4;
        c.globalAlpha = a * (l - 0.82) / 0.18;
        c.drawImage(redSparks[p.tk], p.x - s / 2, p.y - sy - s / 2, s, s);
      }
      for (const p of glints) {
        const u = p.life / p.max, tw = 0.55 + 0.45 * Math.sin(p.life * p.tw + p.ph);
        c.globalAlpha = (u < 0.1 ? u / 0.1 : u > 0.6 ? (1 - u) / 0.4 : 1) * tw;
        const s = p.s * (0.75 + 0.25 * tw);
        c.drawImage(p.k < 0 ? bgSpark : redSparks[p.k], p.x - s / 2, p.y - sy - s / 2, s, s);
      }
      c.globalCompositeOperation = 'lighter'; // her spark
      if (ding) { // a tap: a flash, the star flare, two shock rings (small: the spark, flash + flare only)
        ding.t += dt;
        const t = ding.t, k = ding.k, x = ding.x, y = ding.y - sy;
        if (t > (ding.small ? 0.45 : 1)) ding = null;
        else {
          const fa = t < 0.05 ? t / 0.05 : Math.exp(-(t - 0.05) * 7), R = 95 * k * (0.7 + 0.5 * Math.min(1, t / 0.12));
          const rg = c.createRadialGradient(x, y, 0, x, y, R);
          rg.addColorStop(0, `rgba(255,252,240,${0.95 * fa})`); rg.addColorStop(0.25, `rgba(255,226,150,${0.55 * fa})`); rg.addColorStop(1, 'rgba(255,180,80,0)');
          c.globalAlpha = 1; c.fillStyle = rg; c.beginPath(); c.arc(x, y, R, 0, 6.2832); c.fill();
          const L = 330 * k * (t < 0.07 ? 0.4 + 0.6 * t / 0.07 : 1 + (t - 0.07) * 0.5);
          c.globalAlpha = t < 0.07 ? 1 : Math.exp(-(t - 0.07) * 4.5);
          c.save(); c.translate(x, y); c.rotate(ding.rot + t * 0.35); c.drawImage(flare, -L / 2, -L / 2, L, L); c.restore();
          c.strokeStyle = 'rgb(255,238,200)';
          if (!ding.small) for (const [d0, lw, am] of [[0, 5, 0.75], [0.09, 2.5, 0.45]]) {
            const u = (t - d0) / 0.75; if (u <= 0 || u >= 1) continue;
            c.globalAlpha = am * Math.pow(1 - u, 1.6); c.lineWidth = Math.max(0.6, lw * k * (1 - u));
            c.beginPath(); c.arc(x, y, 320 * k * (1 - Math.pow(1 - u, 3)), 0, 6.2832); c.stroke();
          }
        }
      }
      c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
      if (!chips.length && !glints.length && !ding && msgState !== 'crumbling') { chipCv.classList.remove('is-on'); c.clearRect(0, 0, innerWidth, innerHeight); }
    }
    if (busy || msgState === 'crumbling' || chips.length || glints.length || ding || shakeT >= 0) kickMsg(); else mtlast = 0;
  };

  // ---- secret ink: the message is on the page from the start, pressed into it red on red (a faint deboss: a shadowed
  // top rim, a lit bottom rim); her wand's star is a light, and so is the arrow. Letters near a light glow pink and
  // soak up the ink (#DB0000) the longer it lingers; she sweeps the three lines (L->R, R->L, L->R) to find it; once
  // it's found (her sweep done, or the arrow has inked ~90% of it) the rest fills in with a soft glow across the
  // whole line.
  const INK_Q = 3; // css px per cell of the ink + heat maps
  let ghost = null, inkCv = null, inkx = null, acc = null, accx = null, heat = null, heatx = null, hotL = null;
  let lmask = null, lcount = 0, covT = 0, heatLeft = 0, settleT = -1, inkLook = null;
  const sheet = (W, H) => { const c = document.createElement('canvas'); c.width = W; c.height = H; return [c, c.getContext('2d', { willReadFrequently: W * H < 2e5 })]; };
  const tintOf = (col, W, H, cut) => { // the letters in one colour (cut: minus themselves shifted, = an inner rim)
    const [t, x] = sheet(W, H);
    x.drawImage(letters, 0, 0, W, H);
    if (cut) { x.globalCompositeOperation = 'destination-out'; x.drawImage(letters, cut[0], cut[1], W, H); }
    x.globalCompositeOperation = 'source-in'; x.fillStyle = col; x.fillRect(0, 0, W, H);
    return t;
  };
  const inkResize = () => {
    if (REVEAL !== 'ink' || !msg || msgState === 'shown' || !letters.complete || !letters.naturalWidth) return;
    const W = mcv.width, H = mcv.height;
    if (!W || !H) return;
    const d = clamp(1, mw / 480, 2) * mdpr, dx = d * 0.35; // the deboss, lit from the top left
    let g; [ghost, g] = sheet(W, H);
    g.drawImage(tintOf('rgba(150,0,0,0.05)', W, H), 0, 0);
    g.drawImage(tintOf('rgba(110,0,0,0.3)', W, H, [dx, d]), 0, 0); // top inner rim, in shadow
    g.drawImage(tintOf('rgba(255,196,180,0.2)', W, H, [-dx, -d]), 0, 0); // bottom inner rim, catching the light
    hotL = tintOf('rgb(255,160,150)', W, H);
    [inkCv, inkx] = sheet(W, H);
    const aw = Math.max(8, Math.ceil(mw / INK_Q)), ah = Math.max(4, Math.ceil(mh / INK_Q));
    const remap = (old) => { const [c, x] = sheet(aw, ah); if (old) x.drawImage(old, 0, 0, aw, ah); return [c, x]; }; // carried over a resize
    [acc, accx] = remap(acc); [heat, heatx] = remap(heat);
    const [, m] = sheet(aw, ah); m.drawImage(letters, 0, 0, aw, ah);
    const md = m.getImageData(0, 0, aw, ah).data; lmask = new Uint8Array(aw * ah); lcount = 0;
    for (let i = 0; i < aw * ah; i++) if (md[i * 4 + 3] > 128) { lmask[i] = 1; lcount++; }
    paintInk();
  };
  const paintInk = () => {
    if (!ghost) return;
    const c = mctx, W = mcv.width, H = mcv.height;
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
    c.clearRect(0, 0, W, H);
    c.drawImage(ghost, 0, 0);
    for (const [map, src, a] of [[acc, letters, 1], [heat, hotL, 0.85]]) { // the ink it has soaked up, then the glow
      inkx.globalCompositeOperation = 'source-over'; inkx.clearRect(0, 0, W, H);
      inkx.drawImage(map, 0, 0, W, H);
      inkx.globalCompositeOperation = 'source-in'; inkx.drawImage(src, 0, 0, W, H);
      c.globalAlpha = a; c.drawImage(inkCv, 0, 0);
    }
    c.globalAlpha = 1;
  };
  const inkLights = () => { // client px: her wand star while she's out, the arrow (desktop)
    const L = [], R = MS.lightR * mw / MS.w;
    if (state !== 'off' && !reduce) { const so = starOff(); L.push([pos.x + so.x, pos.y + swapY + so.y, R, 1]); }
    if (pointer && !phone) L.push([pointer.x, pointer.y, R * 0.8, 0.7]);
    return L;
  };
  const inkCover = () => {
    const d = accx.getImageData(0, 0, acc.width, acc.height).data; let n = 0;
    for (let i = 0; i < lmask.length; i++) if (lmask[i] && d[i * 4 + 3] > 140) n++;
    return lcount ? n / lcount : 1;
  };
  const inkSettle = () => { // found: the rest fills in, a soft glow across the whole line
    if (msgState !== 'hidden') return;
    if (!ghost) { finishMsg(); return; }
    msgState = 'settling'; settleT = 0;
    heatx.globalCompositeOperation = 'lighter'; heatx.fillStyle = 'rgba(255,255,255,0.4)'; heatx.fillRect(0, 0, heat.width, heat.height);
    heatx.globalCompositeOperation = 'source-over';
    kickMsg();
  };
  const inkStep = (dt) => { // true while there's something to draw
    if (!ghost) return false;
    const br = msg.getBoundingClientRect();
    let lit = false;
    heatx.globalCompositeOperation = 'destination-out'; // the glow cools
    heatx.fillStyle = `rgba(0,0,0,${(1 - Math.exp(-dt / 0.45)).toFixed(4)})`; heatx.fillRect(0, 0, heat.width, heat.height);
    heatx.globalCompositeOperation = accx.globalCompositeOperation = 'lighter';
    if (msgState === 'hidden') for (const [x, y, r, wt] of inkLights()) {
      if (x < br.left - r || x > br.right + r || y < br.top - r || y > br.bottom + r) continue;
      lit = true; inkLook = { x, y };
      const lx = (x - br.left) / INK_Q, ly = (y - br.top) / INK_Q, lr = r / INK_Q;
      for (const [cx, rate, rr] of [[accx, 16 * wt, lr], [heatx, 12, lr * 0.75]]) {
        const a = Math.min(1, rate * dt), gr = cx.createRadialGradient(lx, ly, 0, lx, ly, rr);
        gr.addColorStop(0, `rgba(255,255,255,${a})`); gr.addColorStop(0.5, `rgba(255,255,255,${a})`); gr.addColorStop(1, 'rgba(255,255,255,0)');
        cx.fillStyle = gr; cx.fillRect(lx - rr, ly - rr, rr * 2, rr * 2);
      }
    }
    if (settleT >= 0) { settleT += dt; accx.fillStyle = `rgba(255,255,255,${Math.min(1, dt / 0.5)})`; accx.fillRect(0, 0, acc.width, acc.height); }
    heatx.globalCompositeOperation = accx.globalCompositeOperation = 'source-over';
    if (lit) heatLeft = 1.4; else heatLeft -= dt;
    if (msgState === 'hidden' && lit && state !== 'seek' && (covT += dt) > 0.25) { covT = 0; if (inkCover() > 0.9) inkSettle(); } // the arrow found it (her own sweep runs to its end)
    if (settleT > 1.4) { finishMsg(); return false; }
    if (heatLeft > 0 || settleT >= 0) { paintInk(); return true; }
    return false;
  };

  // ---- ?reveal=glow (default): nothing shows until her wand's glow (radius 2 x lightR, a solid core of 30% feathering
  // out to nothing) passes over it; whatever it has lit stays lit at the brightest it got (gRev, css/3 px). The
  // letters in the glow right now are lit warmer (gLive), and the page brightens around her wand (drawn on the dust
  // canvas). Once she starts she is on auto: she rides with the page (a scroll carries her along) and nothing stops
  // her until it's done. ONE pass along the message's middle line (20 image px above it: the letters reach 272 px
  // above that line and 231 below) in a glow whose solid core (2.6 x lightR) covers all three lines. The feather is
  // broken up: a ragged edge (two octaves of value noise, up to +-0.35 R; the core stays whole) and, inside that,
  // every cell of the map (2.5 css px) pops fully lit on its own random threshold as the glow nears it (the grain),
  // each pop a quick light-red flash on the letters and now and then a red glint that hangs and twinkles; the
  // settle pops whatever's left the same way.
  const GLOW_R = 6.2, GLOW_CORE = 0.42, GQ = 2.5; // GQ: css px per cell of the glow's maps; the feather = the outer 58% of R
  const GLOW_PASSES = (() => { // image px: [[x0, y0], [x1, y1]] along the pass + the lines it lights
    const L = MS.lines, l = L[1], yAt = (x) => l[1] + (l[3] - l[1]) * (x - l[0]) / (l[2] - l[0]) - (MS.passOff ?? 20);
    const x0 = Math.min(...L.map((q) => q[0])) - MS.w * 0.05, x1 = Math.max(...L.map((q) => q[2])) + MS.w * 0.03;
    return [{ ends: [[x0, yAt(x0)], [x1, yAt(x1)]], lines: [0, 1, 2] }];
  })();
  let gRev = null, gW = 0, gH = 0, gMap = null, gMapX = null, gID = null, gLines = null, gDirty = false, gLive = 0, gLight = null;
  let gHot = null, gHotMap = null, gHotX = null, gHotID = null, gHotN = 0, gLet = null, flashL = null;
  const glowR = () => MS.lightR * GLOW_R * mw / MS.w; // css px
  // glowR() is about half the message's width, so a circle that size would cover her body and light letters well ahead
  // of the wand. The light is an upright ellipse centred on the wand instead: GLOW_RX of glowR() across (it lights
  // only what the wand is passing), GLOW_RY of it up and down (enough to reach the outer lines from the middle pass).
  const GLOW_RX = 0.28, GLOW_RY = 0.8;
  const glowF = (d) => (d < GLOW_CORE ? 1 : d >= 1 ? 0 : 1 - ((u) => u * u * (3 - 2 * u))((d - GLOW_CORE) / (1 - GLOW_CORE)));
  const grain = (i, j) => 0.05 + 0.92 * hash(i * 7 + 3, j * 13 + 5); // a cell's own threshold
  const glowResize = () => {
    if (REVEAL !== 'glow' || !msg || msgState === 'shown' || !letters.complete || !letters.naturalWidth) return;
    const W = mcv.width, H = mcv.height;
    if (!W || !H) return;
    const gw = Math.max(8, Math.ceil(mw / GQ)), gh = Math.max(4, Math.ceil(mh / GQ));
    const old = gRev, ow = gW, oh = gH; // carried over a resize
    gRev = new Float32Array(gw * gh); gHot = new Float32Array(gw * gh); gHotN = 0;
    if (old) for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) gRev[j * gw + i] = old[Math.min(oh - 1, (j * oh / gh) | 0) * ow + Math.min(ow - 1, (i * ow / gw) | 0)];
    gW = gw; gH = gh;
    [gMap, gMapX] = sheet(gw, gh); gID = gMapX.createImageData(gw, gh); gID.data.fill(255);
    [gHotMap, gHotX] = sheet(gw, gh); gHotID = gHotX.createImageData(gw, gh); gHotID.data.fill(255);
    // The letters in her glow are a hotter pure red that settles to the letters' own colour; her light on the page is a
    // warm red; the pops flash the section's red (#FF3008).
    hotL = tintOf('rgb(244,0,0)', W, H); flashL = tintOf('rgb(255,48,8)', W, H); [inkCv, inkx] = sheet(W, H);
    const [, m] = sheet(gw, gh); m.drawImage(letters, 0, 0, gw, gh);
    const md = m.getImageData(0, 0, gw, gh).data, k = mw / MS.w / GQ;
    const L = MS.lines.map((l) => l.map((v) => v * k)), per = L.map(() => []);
    gLet = new Uint8Array(gw * gh);
    for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) { // each letter cell to its nearest line
      if (md[(j * gw + i) * 4 + 3] < 128) continue;
      gLet[j * gw + i] = 1;
      let best = 0, bd = 1e9;
      L.forEach(([x0, y0, x1, y1], n) => {
        const vx = x1 - x0, vy = y1 - y0, t = clamp(0, ((i - x0) * vx + (j - y0) * vy) / (vx * vx + vy * vy), 1);
        const d = Math.hypot(i - x0 - vx * t, j - y0 - vy * t); if (d < bd) { bd = d; best = n; }
      });
      per[best].push(j * gw + i);
    }
    gLines = per.map((a) => Int32Array.from(a));
    gDirty = true; glowPaint();
  };
  const gPop = (q, br) => { // a cell pops fully lit: its flash, and on a letter now and then a red glint that hangs
    gRev[q] = 1; gHot[q] = 1; gHotN = 1; gDirty = true;
    if (gLet[q] && Math.random() < (phone ? 0.06 : 0.08)) {
      sparkleAt(br.left + ((q % gW) + Math.random()) * GQ, br.top + scrollY + (((q / gW) | 0) + Math.random()) * GQ,
        (Math.random() - 0.5) * 24, -8 - Math.random() * 26, Math.random() < 0.04, 12, 'bg');
      ensureChips();
    }
  };
  const glowPaint = () => {
    if (!gRev) return;
    if (gDirty) { const a = gID.data; for (let i = 0; i < gRev.length; i++) a[i * 4 + 3] = gRev[i] * 255; gMapX.putImageData(gID, 0, 0); gDirty = false; }
    const c = mctx, W = mcv.width, H = mcv.height;
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
    c.clearRect(0, 0, W, H);
    inkx.globalCompositeOperation = 'source-over'; inkx.clearRect(0, 0, W, H);
    inkx.drawImage(gMap, 0, 0, W, H);
    inkx.globalCompositeOperation = 'source-in'; inkx.drawImage(letters, 0, 0, W, H);
    c.drawImage(inkCv, 0, 0);
    if (gLive > 0.01 && gLight) { // the letters in her glow right now, lit warmer
      const x = gLight[0] * mdpr, y = gLight[1] * mdpr, r = gLight[2] * mdpr, gr = inkx.createRadialGradient(0, 0, 0, 0, 0, r);
      [[0, 1], [GLOW_CORE, 1], [0.6, 0.84], [0.75, 0.5], [0.88, 0.16], [1, 0]].forEach(([o, a]) => gr.addColorStop(o, `rgba(255,255,255,${a})`));
      inkx.globalCompositeOperation = 'source-over'; inkx.clearRect(0, 0, W, H);
      inkx.save(); inkx.translate(x, y); inkx.scale(GLOW_RX, GLOW_RY); inkx.fillStyle = gr; inkx.fillRect(-r, -r, r * 2, r * 2); inkx.restore(); // (the light's ellipse)
      inkx.globalCompositeOperation = 'source-in'; inkx.drawImage(hotL, 0, 0, W, H);
      c.globalAlpha = 0.7 * gLive; c.drawImage(inkCv, 0, 0); c.globalAlpha = 1;
    }
    if (gHotN) { // the cells that just popped: a light-red flash on their letters
      const a = gHotID.data; for (let i = 0; i < gHot.length; i++) a[i * 4 + 3] = gHot[i] * 255;
      gHotX.putImageData(gHotID, 0, 0);
      inkx.globalCompositeOperation = 'source-over'; inkx.clearRect(0, 0, W, H);
      inkx.drawImage(gHotMap, 0, 0, W, H);
      inkx.globalCompositeOperation = 'source-in'; inkx.drawImage(flashL, 0, 0, W, H);
      c.drawImage(inkCv, 0, 0);
    }
  };
  const glowMiss = (ns, sx, sy) => { // css px from the message's corner: the still-dark letter cell of lines ns nearest her star, or null
    if (!gLines) return null;
    let all = 0, miss = 0, best = -1, bd = 1e9; const cx = sx / GQ, cy = sy / GQ;
    for (const n of ns) for (const i of gLines[n] || []) {
      all++;
      if (gRev[i] >= 0.9) continue;
      miss++;
      const d = Math.hypot((i % gW) + 0.5 - cx, ((i / gW) | 0) + 0.5 - cy); if (d < bd) { bd = d; best = i; }
    }
    return !all || miss / all < 0.05 || best < 0 ? null : { x: ((best % gW) + 0.5) * GQ, y: (((best / gW) | 0) + 0.5) * GQ };
  };
  const glowSettle = () => { // all of it's lit: whatever's left pops in, her glow fades
    if (msgState !== 'hidden') return;
    if (!gRev) { finishMsg(); return; }
    msgState = 'settling'; settleT = 0; kickMsg();
  };
  const GLOW_SETTLE = 0.45;
  const glowStep = (dt) => {
    if (!gRev) return false;
    const br = msg.getBoundingClientRect(), R = glowR();
    let near = false;
    if (state === 'seek' && !reduce && msgState === 'hidden' && gSeq && gSeq.ph !== 'ready') { // (only once the sweep is under way: flying in, turning her back and settling at the start light nothing)
      const so = starOff(), sx = pos.x + so.x - br.left, sy = pos.y + swapY + so.y - br.top, Rox = R * GLOW_RX * 1.25, Roy = R * GLOW_RY * 1.25;
      near = sx > -Rox && sx < br.width + Rox && sy > -Roy && sy < br.height + Roy;
      if (near) {
        gLight = [sx, sy, R];
        const Ax = R * GLOW_RX / GQ, Ay = R * GLOW_RY / GQ, cx = sx / GQ, cy = sy / GQ; // the ellipse's radii, in cells
        const i0 = Math.max(0, Math.floor(cx - Ax * 1.25)), i1 = Math.min(gW - 1, Math.ceil(cx + Ax * 1.25)), j0 = Math.max(0, Math.floor(cy - Ay * 1.25)), j1 = Math.min(gH - 1, Math.ceil(cy + Ay * 1.25));
        for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
          const q = j * gW + i; if (gRev[q] >= 1) continue;
          const dn = Math.hypot((i + 0.5 - cx) / Ax, (j + 0.5 - cy) / Ay); if (dn > 1.25) continue;
          const nz = 0.62 * vnoise(i, j, 7) + 0.38 * vnoise(i + 91, j + 37, 3) - 0.5; // the ragged edge
          const f = glowF(dn + nz * 0.7 * clamp(0, (dn - GLOW_CORE * 0.7) / 0.35, 1));
          if (f >= grain(i, j)) gPop(q, br); // the grain: it pops whole (nothing before that: specks on bare page)
        }
      }
    }
    gLive += ((near ? 1 : 0) - gLive) * (1 - Math.exp(-dt / 0.25));
    if (settleT >= 0) {
      settleT += dt; const u = settleT / GLOW_SETTLE;
      for (let q = 0; q < gRev.length; q++) if (gRev[q] < 1) {
        if (u >= grain(q % gW, (q / gW) | 0)) gPop(q, br);
      }
    }
    if (gHotN) { // the flashes cool
      const f = Math.exp(-dt / 0.16); let n = 0;
      for (let q = 0; q < gHot.length; q++) if (gHot[q]) { gHot[q] = gHot[q] * f < 0.02 ? 0 : gHot[q] * f; if (gHot[q]) n++; }
      gHotN = n;
    }
    if (settleT > GLOW_SETTLE + 0.35) { finishMsg(); return false; }
    if (near || gDirty || gHotN || gLive > 0.01 || settleT >= 0) { glowPaint(); return true; }
    return false;
  };

  // ---- ?reveal=soak: she touches the H and the ink seeps out from there through the letters like ink on blotting
  // paper: each cell's arrival ~ distance^2 (capillary spread, r ~ sqrt t) wobbled by a fibrous noise; a soft front,
  // a dark wet edge that dries to the red, a faint bleed while wet. ~2 s to the far end.
  const SOAK_T = 2.5, SOAK_FE = 0.2, SOAK_WET = 0.75;
  let soak = null;
  const vnoise = (x, y, s) => {
    const X = Math.floor(x / s), Y = Math.floor(y / s), fx = x / s - X, fy = y / s - Y;
    const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    const a = hash(X, Y), b = hash(X + 1, Y), c = hash(X, Y + 1), d = hash(X + 1, Y + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
  const soakStart = (tx, ty) => { // the touch, in the message's css px
    msgState = 'soaking';
    const q = 2.5, sw = Math.max(8, Math.ceil(mw / q)), sh = Math.max(4, Math.ceil(mh / q)), W = mcv.width, H = mcv.height;
    const [, mx] = sheet(sw, sh); mx.drawImage(letters, 0, 0, sw, sh);
    const md = mx.getImageData(0, 0, sw, sh).data;
    const cx = tx / q, cy = ty / q, sd = Math.floor(Math.random() * 1000);
    let dmax = 1;
    for (let j = 0; j < sh; j++) for (let i = 0; i < sw; i++) if (md[(j * sw + i) * 4 + 3] > 20) dmax = Math.max(dmax, Math.hypot(i - cx, j - cy));
    const arr = new Float32Array(sw * sh); let end = 0;
    for (let j = 0; j < sh; j++) for (let i = 0; i < sw; i++) {
      const d = Math.min(1.2, Math.hypot(i - cx, j - cy) / dmax);
      const n = 0.5 * vnoise(i + sd, j, 40 / q) + 0.3 * vnoise(i, j + sd, 16 / q) + 0.2 * vnoise(i + 2 * sd, j + sd, 6 / q);
      const t = SOAK_T * (0.65 * d * d + 0.35 * d) * (0.78 + 0.44 * n);
      arr[j * sw + i] = t;
      if (md[(j * sw + i) * 4 + 3] > 20) end = Math.max(end, t);
    }
    const [ink, ikx] = sheet(sw, sh), [wet, wtx] = sheet(sw, sh);
    const id = ikx.createImageData(sw, sh), wd = wtx.createImageData(sw, sh);
    id.data.fill(255); wd.data.fill(255);
    const [blur, bx] = sheet(Math.max(4, Math.round(W / 6)), Math.max(2, Math.round(H / 6))); bx.drawImage(letters, 0, 0, blur.width, blur.height);
    const [scr, scx] = sheet(W, H);
    soak = { t: 0, arr, end, ink, ikx, wet, wtx, id, wd, scr, scx, dark: tintOf('rgb(120,0,0)', W, H), halo: (() => {
      const [h, hx] = sheet(W, H); hx.drawImage(blur, 0, 0, W, H); hx.globalCompositeOperation = 'source-in'; hx.fillStyle = 'rgb(200,0,0)'; hx.fillRect(0, 0, W, H); return h; })() };
    crumbleLook = { x: msgPoint(...touchPx())[0], y: msgPoint(...touchPx())[1] };
    kickMsg();
  };
  const soakStep = (dt) => {
    const S = soak; if (!S) return false;
    S.t += dt;
    const { arr, id, wd } = S, t = S.t, a8 = id.data, w8 = wd.data;
    for (let i = 0, n = arr.length; i < n; i++) {
      const e = t - arr[i], a = e <= 0 ? 0 : e >= SOAK_FE ? 255 : (e / SOAK_FE) * 255;
      a8[i * 4 + 3] = a;
      w8[i * 4 + 3] = e > 0 && e < SOAK_WET ? a * (1 - e / SOAK_WET) : 0;
    }
    S.ikx.putImageData(id, 0, 0); S.wtx.putImageData(wd, 0, 0);
    const c = mctx, W = mcv.width, H = mcv.height, x = S.scx;
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
    c.clearRect(0, 0, W, H);
    for (const [map, src, al] of [[S.wet, S.halo, 0.18], [S.ink, letters, 1], [S.wet, S.dark, 0.6]]) { // the bleed, the ink, its wet edge
      x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, W, H);
      x.drawImage(map, 0, 0, W, H);
      x.globalCompositeOperation = 'source-in'; x.drawImage(src, 0, 0, W, H);
      c.globalAlpha = al; c.drawImage(S.scr, 0, 0);
    }
    c.globalAlpha = 1;
    if (t > S.end + SOAK_WET) { finishMsg(); return false; }
    return true;
  };

  // ---- motion ------------------------------------------------------------------------------------------------------
  let state = 'off'; // off | in | touch | seek (secret ink) | hover | out
  let pos = { x: -fw - 60, y: innerHeight * 0.3 }, vel = { x: 0, y: 0 }, rot = 0;
  let stateT = 0, touchAt = -1, windAt = -1, flightFrom = null;
  // Until the message is out she hovers mid-screen; once it is out and on screen she rests by it: beside the H with her
  // wand just off it, or under it where the overview copy fills the space beside it (and on phones)
  const hoverSpot = (t) => {
    const bx = Math.sin(t * 0.9) * 10, by = Math.sin(t * 1.4) * 7;
    if (msg && msgState !== 'hidden') {
      const r = msg.getBoundingClientRect();
      if (r.bottom > innerHeight * 0.1 && r.top < innerHeight * 0.85) {
        if (roomLeft) {
          const [px, py] = msgPoint(MS.touch[0], MS.touch[1]), so = starOff();
          return { x: px - so.x - REST * mw + bx * 0.4, y: clamp(6, py - so.y, innerHeight - fh - 6) + by };
        }
        return { x: clamp(6, r.left + r.width / 2 - fw / 2, innerWidth - fw - 6) + bx, y: clamp(6, r.bottom - fh * 0.06, innerHeight - fh - 6) + by };
      }
    }
    return { x: innerWidth / 2 - fw / 2 + bx, y: innerHeight / 2 - fh / 2 + by };
  };
  const starOff = () => {
    if (back) {
      const k = fh / HV.h, on = back.ph === 'on', S = on ? BK : BI, s = S.star[on ? bFrameNow() : backFrame()] || S.star[0];
      return { x: mirX((BK.off[0] + s[0]) * k), y: (BK.off[1] + s[1]) * k };
    }
    if (turning && turning.S.star) { const S = turning.S, s = S.star[turnFrame()]; return { x: s[0] * fh / S.h, y: s[1] * fh / S.h }; }
    const s = HV.star[frameNow()] || HV.star[0]; return { x: mirX(s[0] * fh / HV.h), y: s[1] * fh / HV.h };
  };
  // Every move she makes is capped at calmV() (1.6 of her heights a second, x SPEED) and eases up to it (calmV() x 3
  // /s^2): she lags a quick target and never darts. SPEED scales her calm cap, the sweep, the underline, the swoops
  // in and out, the hops (and their shortest times).
  const SPEED = 1.2;
  const calmV = () => fh / SHRINK * 1.6 * SPEED; // (her speed is independent of her size)
  const spring = (target, w, dt, z = 0.85) => {
    let ax = w * w * (target.x - pos.x) - 2 * z * w * vel.x, ay = w * w * (target.y - pos.y) - 2 * z * w * vel.y;
    const V = calmV(), A = V * 3, a = Math.hypot(ax, ay);
    if (a > A) { ax *= A / a; ay *= A / a; }
    vel.x += ax * dt; vel.y += ay * dt;
    const v = Math.hypot(vel.x, vel.y);
    if (v > V) { vel.x *= V / v; vel.y *= V / v; }
    pos.x += vel.x * dt; pos.y += vel.y * dt;
  };
  const ease = (t) => 1 - Math.pow(1 - t, 3);
  // secret ink: her star's route over the three lines (L->R, R->L, L->R), easing in and out of each, with a loop
  // round the line's end between them (she turns in it); client px
  let seekAt = -1, seekFace = 1, gSeq = null;
  const seekPath = () => {
    const v = Math.max(80 * SPEED, Math.min(mw * 0.75 * SPEED, calmV() * 0.8)), segs = []; let T = 0, prev = null;
    MS.lines.forEach((l, i) => {
      let a = msgPoint(l[0], l[1]), b = msgPoint(l[2], l[3]);
      if (i % 2) [a, b] = [b, a];
      const f = b[0] > a[0] ? 1 : -1;
      if (prev) { segs.push({ t0: T, D: 0.5, hop: [prev, a], f }); T += 0.5; }
      const D = Math.max(0.45 / SPEED, Math.hypot(b[0] - a[0], b[1] - a[1]) / v);
      segs.push({ t0: T, D, line: [a, b], f }); T += D; prev = b;
    });
    const at = (u) => {
      const g = segs.find((q) => u < q.t0 + q.D) || segs[segs.length - 1];
      const e = 0.5 - 0.5 * Math.cos(Math.PI * clamp(0, (u - g.t0) / g.D, 1));
      if (g.line) { const [a, b] = g.line; return { x: a[0] + (b[0] - a[0]) * e, y: a[1] + (b[1] - a[1]) * e, face: g.f }; }
      const [a, b] = g.hop, cx = (a[0] + b[0]) / 2 - g.f * mw * 0.09, cy = (a[1] + b[1]) / 2; // bulging out past the line's end
      return { x: (1 - e) * (1 - e) * a[0] + 2 * e * (1 - e) * cx + e * e * b[0], y: (1 - e) * (1 - e) * a[1] + 2 * e * (1 - e) * cy + e * e * b[1], face: g.f };
    };
    return { T, at };
  };

  // ---- facing: face +1 = right (the clip's own way), -1 = left. She turns round with FAIRY.turn: its frames play
  // forwards for right -> left, backwards for left -> right, then the hover loop takes over mirrored (sx = -1: sprite,
  // eyes and shadow together, starOff()/eye spots via mirX()). Until the sheet has loaded: a quick 0.22 s flip with
  // dust. Faces: the arrow while playing (and while darting back from it), the way she's drawing while she underlines,
  // where she's going when flying fast, the message while resting by it; right for the swoop in, the strike's side for
  // the strike, take-off.
  let face = 1, fp = 0, sx = 1, flipAt = -1e9, touchFace = 1;
  let turning = null; // { to, t } while the turn's frames play (sx stays 1: the frames themselves turn her)
  // the turn starts and ends on the hover loop's first frame; the loop bobs her up to ~15 sprite px, so the hand-offs
  // glide that difference out (swapY, css px) instead of jumping it, and the loop is seeked to land on frame 0 as the
  // turn ends
  let swapY = 0;
  const bobY = (f) => { const e = HV.eyes[f] || HV.eyes[0], e0 = HV.eyes[0]; return ((e[1] + e[3]) - (e0[1] + e0[3])) / 2 * fh / HV.h; };
  const mirX = (x) => fw / 2 + (x - fw / 2) * sx; // a point on her sprite (css px from its left) as drawn
  const turnFrame = () => { const S = turning.S, i = Math.min(S.n - 1, Math.floor(turning.t * S.fps)); return turning.to < 0 ? i : S.n - 1 - i; };
  const drawTurn = () => {
    const S = turning.S, i = turnFrame(), c = S.cols;
    tctx.setTransform(1, 0, 0, 1, 0, 0); tctx.clearRect(0, 0, turnCv.width, turnCv.height);
    tctx.drawImage(turning.img, (i % c) * S.w, Math.floor(i / c) * S.h, S.w, S.h, 0, 0, turnCv.width, turnCv.height);
  };
  const ready = (im) => im && im.complete && im.naturalWidth;
  let twirlAt = -1e9; // a chase turn twirls ~1 in 3, never within 15 s of the last
  const turn = (f, now, spin = false) => { // spin: the twirl (the arrow chase), if its sheet is in
    if (f === face || turning || back || now - flipAt < 350) return;
    face = f; flipAt = now;
    const tw = spin && ready(twirlImg) && now - twirlAt > 15000 && Math.random() < 0.35;
    if (tw) twirlAt = now;
    if (tw || ready(turnImg)) { // the turn / twirl: forwards right -> left, backwards left -> right
      turning = tw ? { to: f, t: 0, S: TW, SS: TWS, img: twirlImg } : { to: f, t: 0, S: TN, SS: TS, img: turnImg };
      sx = 1; fp = f < 0 ? 1 : 0;
      swapY += bobY(frameNow());
      const D = video.duration, S = turning.S;
      if (D > 0 && isFinite(D)) try { video.currentTime = (D - S.n / S.fps + 2 * D) % D; } catch (e) { /* not seekable yet */ }
      drawTurn(); turnCv.style.visibility = 'visible'; video.style.visibility = 'hidden';
    } else emit(pos.x + fw / 2, pos.y + fh * 0.45, 6, 2); // no sheet yet: the quick mirror flip
  };
  const turnTick = (dt, now) => {
    turning.t += dt;
    if (turning.t * turning.S.fps >= turning.S.n) { // done: the (mirrored) hover loop takes over
      turning = null; sx = face; flipAt = now;
      frame = Math.floor(video.currentTime * HV.fps + 1e-3) % HV.n; // fresh, in case the hidden video sent no frames
      swapY -= bobY(frame);
      video.style.visibility = ''; turnCv.style.visibility = 'hidden';
    } else drawTurn();
  };

  // ---- her back: back.ph 'in' = the twirl's frames from the side she faces to its back view (`mid`: forwards
  // from right-facing, backwards from left-facing), 'on' = the back loop, 'out' = round to face us again (to the nearer
  // side; from the back view, to the right, the way her underline goes). sx stays 1 (the frames face her); the hover
  // video waits paused, seeked to land on its first frame as she comes round. The loop drifts a little against the
  // turn's back view (BK.mv, sprite px per frame): each hand-off moves her by it, so the picture doesn't jump.
  let bframe = 0;
  const bRVFC = bvideo && 'requestVideoFrameCallback' in bvideo;
  if (bRVFC) { const cb = (_n, m) => { bframe = Math.round(m.mediaTime * BK.fps) % BK.n; bvideo.requestVideoFrameCallback(cb); }; bvideo.requestVideoFrameCallback(cb); }
  const bFrameNow = () => (bRVFC ? bframe : Math.floor(bvideo.currentTime * BK.fps + 1e-3) % BK.n);
  const backFrame = () => back.a + Math.sign(back.b - back.a) * Math.min(Math.abs(back.b - back.a), Math.floor(back.t * BI.fps));
  const backT = () => (Math.abs(back.b - back.a) + 1) / BI.fps; // the turn's length, s
  const drawBackIn = () => {
    const i = backFrame(), c = BI.cols;
    bctx.setTransform(1, 0, 0, 1, 0, 0); bctx.clearRect(0, 0, binCv.width, binCv.height);
    bctx.drawImage(binImg, (i % c) * BI.w, Math.floor(i / c) * BI.h, BI.w, BI.h, 0, 0, binCv.width, binCv.height);
  };
  const landOn0 = (v, T) => { const D = v.duration; if (D > 0 && isFinite(D)) try { v.currentTime = ((D - T) % D + D) % D; } catch (e) { /* not seekable yet */ } v.play().catch(() => {}); };
  const backIn = () => {
    if (back || turning || !bwrap || !ready(binImg) || bvideo.readyState < 2) return false;
    back = { ph: 'in', t: 0, a: face > 0 ? 0 : BI.n - 1, b: BI.mid };
    swapY += bobY(frameNow()); sx = 1; fp = 0;
    landOn0(bvideo, backT()); video.pause();
    drawBackIn(); binCv.style.visibility = ''; bvideo.style.visibility = 'hidden'; bwrap.style.visibility = 'visible'; video.style.visibility = 'hidden';
    return true;
  };
  const backOut = () => {
    if (!back || back.ph === 'out') return;
    const k = fh / HV.h;
    if (back.ph === 'on') { const m = BK.mv[bFrameNow()] || [0, 0]; swapY += m[1] * k; pos.x += m[0] * k; back = { ph: 'out', t: 0, a: BI.mid, b: 0 }; }
    else { const at = backFrame(); back = { ph: 'out', t: 0, a: at, b: at > BI.mid ? BI.n - 1 : 0 }; } // cut short: back the way she came
    landOn0(video, backT());
    drawBackIn(); binCv.style.visibility = ''; bvideo.style.visibility = 'hidden';
  };
  const backReset = () => {
    if (!back) return;
    back = 0; sx = face; fp = face < 0 ? 1 : 0;
    bwrap.style.visibility = 'hidden'; bvideo.pause(); video.style.visibility = '';
  };
  const backTick = (dt, now) => {
    back.t += dt;
    if (back.ph === 'on') return;
    if (back.t < backT()) { drawBackIn(); return; }
    const k = fh / HV.h;
    if (back.ph === 'in') { // round: the loop takes over
      back = { ph: 'on', t: 0 };
      const m = BK.mv[bFrameNow()] || [0, 0]; swapY -= m[1] * k; pos.x -= m[0] * k;
      bvideo.style.visibility = ''; binCv.style.visibility = 'hidden';
    } else { // facing us again: the hover loop takes over (mirrored if she came round to the left)
      face = back.b === 0 ? 1 : -1; back = 0; sx = face; fp = face < 0 ? 1 : 0; flipAt = now;
      frame = Math.floor(video.currentTime * HV.fps + 1e-3) % HV.n;
      swapY -= bobY(frame);
      video.style.visibility = ''; bwrap.style.visibility = 'hidden'; bvideo.pause();
    }
  };

  // ---- hover play: if you stay near the sentence after it is revealed she circles it every once in a while, and
  // follows the arrow as if it were a tiny fairy she is trying to interact with: she might touch it with her wand,
  // or fly back if the arrow has momentum towards her.
  //   rest     her hover spot (beside / under the message, else mid-screen)
  //   underline  a beat after the message shows, and again each time it comes back on screen, once per visit: one
  //            stroke under the last line, left to right (SWASH), in dust that hangs 8-10 s,
  //            then a tap on the "!" that sends a twinkle back through the letters
  //   play     a mouse arrow that's moving lately: she keeps her wand side to it at a curious distance, drifting after it
  //   reach    the arrow sits still near her: wand out, a little tap (a tiny ding), back off
  //   startle  the arrow rushes at her: she darts back, then stays shy (keeps further off) for a bit
  let mode = 'rest', modeT = 0, shownSince = 0, underDone = false, underFace = 1, lineDust = false, nextReach = 0, shyUntil = 0, circ = null, startleTo = null, reachHit = false;
  // The message is small, so one flourish instead of three lines: under the last line, left to right a little past its
  // end (one way only, no curl or way back), ending in a small flick up; then she flies to the "!" and taps it, and a
  // twinkle of red glints runs back through the letters from it.
  const SWASH = (() => { // image px: a dense polyline + its running length
    const [x0, y0, x1, y1] = MS.lines[2], L = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / L, uy = (y1 - y0) / L, nx = -uy, ny = ux;
    const sp = MS.lightR / 0.62, off = (MS.under ?? 70) + sp * 0.3; // under the letters (they reach MS.under px below the line's centre)
    const P = [], at = (a, b) => P.push([x0 + ux * a + nx * b, y0 + uy * a + ny * b]);
    // one stroke, left to right, a slight sag, a little flick up at its end; its dust hangs 8-10 s
    for (let i = 0; i <= 80; i++) { const t = i / 80, fl = t > 0.9 ? ((t - 0.9) / 0.1) ** 2 : 0; at(L * (-0.04 + 1.08 * t), off + sp * 0.07 * Math.sin(Math.PI * t) - sp * 0.06 * t - sp * 0.22 * fl); }
    const C = [0]; for (let i = 1; i < P.length; i++) C.push(C[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    return { P, C, bang: MS.bang || [1630, 290] }; // bang: the "!" (image px, from the message's data)
  })();
  let letterPts = null; // image px, a coarse sampling of the letters, nearest the "!" first (the tap's twinkle)
  const lettersNearBang = () => {
    if (letterPts || !letters.complete || !letters.naturalWidth) return letterPts;
    const q = 8, w = Math.round(MS.w / q), h = Math.round(MS.h / q), [, x] = sheet(w, h); x.drawImage(letters, 0, 0, w, h);
    const d = x.getImageData(0, 0, w, h).data, [bx, by] = SWASH.bang; letterPts = [];
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (d[(j * w + i) * 4 + 3] > 140) letterPts.push([(i + 0.5) * q, (j + 0.5) * q]);
    letterPts.sort((a, b) => Math.hypot(a[0] - bx, a[1] - by) - Math.hypot(b[0] - bx, b[1] - by));
    return letterPts;
  };
  const setMode = (m) => { mode = m; modeT = 0; };
  const bodyClamp = (p) => ({ x: clamp(-fw * 0.15, p.x, innerWidth - fw * 0.85), y: clamp(-fh * 0.1, p.y, innerHeight - fh * 0.9) });
  const play = (t, dt) => {
    modeT += dt;
    const now = performance.now(), k = fh / 300, so = starOff(), star = { x: pos.x + so.x, y: pos.y + so.y };
    if (now - pAt > 100) { pv.x = 0; pv.y = 0; }
    const live = !phone && pointer && now - pAt < 4000, ps = Math.hypot(pv.x, pv.y);
    const shown = msg && msgState === 'shown' && msgInView(0.05, 0.95);
    if (!shown) { shownSince = 0; underDone = false; } else if (!shownSince) shownSince = now; // off screen = a new visit
    // the arrow rushing at her: dart back
    if (live && mode !== 'startle') {
      const bx = pos.x + fw / 2, by = pos.y + fh / 2, dx = bx - pointer.x, dy = by - pointer.y, d = Math.hypot(dx, dy) || 1;
      if (d < Math.max(fw, fh) * 0.85 && ps > 650 && (pv.x * dx + pv.y * dy) / d > ps * 0.55) {
        const ux = dx / d, uy = dy / d;
        setMode('startle'); circ = null;
        vel.x += ux * 900 * k; vel.y += uy * 700 * k - 150 * k;
        startleTo = bodyClamp({ x: pos.x + ux * 210 * k, y: pos.y + uy * 160 * k - 40 * k });
        shyUntil = now + 2600; emit(star.x, star.y, 8, 2);
      }
    }
    if (mode === 'startle') {
      if (modeT > 0.9) setMode(live ? 'play' : 'rest');
      return { target: startleTo, w: 4 };
    }
    // underline the message, once per visit
    lineDust = false;
    if (mode !== 'underline' && mode !== 'reach' && shown && !underDone && now - shownSince > 500) {
      underDone = true; circ = { ph: 'to', t: 0 }; setMode('underline');
    }
    if (mode === 'underline') {
      if (!msgInView(-0.6, 1.6)) { setMode('rest'); circ = null; } // (a small scroll just carries her along)
      else {
        const C = circ, br = msg.getBoundingClientRect(), sxk = br.width / MS.w, syk = br.height / MS.h, P = SWASH.P, CL = SWASH.C;
        const cl = (i) => [br.left + P[i][0] * sxk, br.top + P[i][1] * syk];
        const tot = CL[CL.length - 1] * sxk, bang = [br.left + SWASH.bang[0] * sxk, br.top + SWASH.bang[1] * syk];
        C.t += dt;
        let p, w = 8;
        if (C.ph === 'to') { // to the swash's start
          p = cl(0);
          if (Math.abs(p[0] - star.x) > 20 * k) underFace = p[0] > star.x ? 1 : -1;
          if (Math.hypot(star.x - p[0], star.y - p[1]) < 10 * k || C.t > 2.6) { C.ph = 'draw'; C.t = 0; C.k = 0; C.D = Math.max(1.2 / SPEED, tot / Math.min(calmV() * 0.85, 320 * SPEED)); }
        } else if (C.ph === 'draw') { // the stroke: her wand along it, dust laid every ~2 px where it passes, hanging there
          const e = 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, C.t / C.D)), sl = e * CL[CL.length - 1];
          let i = Math.min(C.k, P.length - 2); while (i < P.length - 2 && CL[i + 1] < sl) i++;
          const f = clamp(0, (sl - CL[i]) / ((CL[i + 1] - CL[i]) || 1), 1), a0 = cl(i), a1 = cl(i + 1);
          p = [a0[0] + (a1[0] - a0[0]) * f, a0[1] + (a1[1] - a0[1]) * f]; w = 16; lineDust = true;
          const dx = a1[0] - a0[0]; if (Math.abs(dx) > Math.abs(a1[1] - a0[1]) * 0.6) underFace = dx > 0 ? 1 : -1;
          let n = C.k, bd = 1e9; // the dust: up to the point of the stroke nearest her wand
          for (let j = C.k; j <= Math.min(P.length - 1, i + 2); j++) { const q = cl(j), d = Math.hypot(q[0] - star.x, q[1] - star.y); if (d < bd) { bd = d; n = j; } }
          const hw = clamp(3, br.width * 0.014, 10); // the stroke's half-width, with the message's size
          for (let j = C.k; j < n; j++) {
            const q0 = cl(j), q1 = cl(j + 1), d = Math.hypot(q1[0] - q0[0], q1[1] - q0[1]);
            for (let u = 0; u < d; u += 2) lay(q0[0] + (q1[0] - q0[0]) * u / d, q0[1] + (q1[1] - q0[1]) * u / d + scrollY, hw);
          }
          C.k = n;
          if (C.t >= C.D + 0.15) { C.ph = 'bang'; C.t = 0; }
        } else if (C.ph === 'bang') { // up to the "!", a little wind-up above it, the tap
          if (Math.abs(bang[0] - star.x) > 24 * k) underFace = bang[0] > star.x ? 1 : -1;
          const wx = bang[0] - 10 * k * underFace, wy = bang[1] - 26 * k;
          if (!C.wind) { p = [wx, wy]; w = 10; if (Math.hypot(star.x - wx, star.y - wy) < 9 * k || C.t > 1.8) { C.wind = true; C.t = 0; } }
          else if (C.t < 0.22) { const e = ease(C.t / 0.22); p = [wx - 8 * k * e * underFace, wy - 12 * k * e]; w = 14; }
          else {
            p = bang; w = 30;
            if (Math.hypot(star.x - bang[0], star.y - bang[1]) < 6 || C.t > 0.42) {
              dingAt(bang[0], bang[1], 0.32); emit(bang[0], bang[1], 8, 1.5);
              vel.x -= 120 * k * underFace; vel.y -= 160 * k; // the bounce off it
              C.ph = 'twinkle'; C.t = 0; C.n = 0;
            }
          }
        } else { // the twinkle runs back through the letters from the "!", then she drifts off to her spot
          const L = lettersNearBang();
          if (L) {
            const upto = Math.min(L.length, Math.floor(L.length * Math.min(1, C.t / TWINKLE_T)));
            for (; C.n < upto; C.n++) if (Math.random() < 0.13) { // (a higher rate hides the words for a beat)
              const q = L[C.n];
              sparkleAt(br.left + (q[0] + (Math.random() - 0.5) * 8) * sxk, br.top + scrollY + (q[1] + (Math.random() - 0.5) * 8) * syk,
                (Math.random() - 0.5) * 10, -4 - Math.random() * 12, false, 6, 'bg', 2.6); // (a long shimmer: 2-4.9 s each, drifting little)
            }
            ensureChips(); kickMsg();
          }
          p = [bang[0] - 30 * k * underFace, bang[1] - 40 * k]; w = 5;
          if (C.t > TWINKLE_T + 0.6) { setMode(live ? 'play' : 'rest'); circ = null; return { target: hoverSpot(t), w: 5 }; }
        }
        return { target: { x: p[0] - so.x, y: p[1] - so.y }, w };
      }
    }
    // the arrow as a tiny fairy
    if (live) {
      if (mode === 'rest') setMode('play');
      let ux = star.x - pointer.x, uy = star.y - pointer.y;
      const d = Math.hypot(ux, uy) || 1; ux /= d; uy /= d;
      if (ux * face > -0.35) ux = ux * 0.5 - 0.5 * face; // stay on the side she faces it from: her wand hand toward it
      const n = Math.hypot(ux, uy) || 1; ux /= n; uy /= n;
      const D = (now < shyUntil ? 150 : 62) * k + Math.sin(t * 1.3) * 8 * k;
      if (mode === 'reach') {
        if (modeT < 0.35) {
          if (!reachHit && (Math.hypot(star.x - pointer.x, star.y - pointer.y) < 7 || modeT > 0.33)) {
            reachHit = true; dingAt(pointer.x, pointer.y, 0.32); emit(pointer.x, pointer.y, 10, 2);
          }
          return { target: { x: pointer.x - so.x, y: pointer.y - so.y }, w: 13 };
        }
        if (modeT < 0.8) return { target: bodyClamp({ x: pointer.x + ux * D * 0.7 - so.x, y: pointer.y + uy * D * 0.7 - so.y }), w: 6 };
        setMode('play'); nextReach = now + 2600 + Math.random() * 2400;
      }
      if (mode === 'play' && now > nextReach && now > shyUntil && ps < 40 && now - pAt > 500 && d < D * 2.2) { setMode('reach'); reachHit = false; }
      return { target: bodyClamp({ x: pointer.x + ux * D - so.x, y: pointer.y + uy * D - so.y + Math.sin(t * 2.1) * 5 * k }), w: 4.2 };
    }
    if (mode !== 'rest') setMode('rest');
    return { target: hoverSpot(t), w: 5 };
  };

  const go = (next) => {
    if (next === state) return;
    if (next === 'in') {
      if (state === 'off') { pos = { x: -fw - 60, y: innerHeight * 0.28 }; vel = { x: 0, y: 0 }; }
      flightFrom = { ...pos };
      root.classList.add('is-on'); dust.classList.add('is-on'); if (shade) shade.classList.add('is-on');
      video.play().catch(() => {});
      if (reduce) {
        pos = hoverSpot(0); root.style.opacity = '0'; if (shade) shade.style.opacity = '0';
        requestAnimationFrame(() => { root.style.opacity = '1'; if (shade) shade.style.opacity = '1'; });
      }
    }
    if (next === 'out') {
      flightFrom = { ...pos };
      if (reduce) { root.style.opacity = '0'; if (shade) shade.style.opacity = '0'; }
    }
    if (next === 'touch') {
      touchAt = -1; windAt = -1; placeMsg();
      // strike from the left (facing right) unless she's well right of the touch point or there's no room left of it
      const [px] = msgPoint(...touchPx()), sr = (HV.star[0][0] * fh / HV.h);
      touchFace = px - sr < 6 || pos.x + fw / 2 > px + fw * 0.35 ? -1 : 1;
    }
    if (next === 'seek') { seekAt = -1; gSeq = null; placeMsg(); }
    if (state === 'seek' && next !== 'off') backOut(); // the reveal's done (or cut short): round to face us
    if (next === 'off') backReset();
    if (next === 'hover') { mode = 'rest'; modeT = 0; circ = null; }
    if (next === 'off') { root.classList.remove('is-on'); if (shade) shade.classList.remove('is-on'); video.pause(); }
    state = next; stateT = 0;
    kick();
  };

  // ---- eyes --------------------------------------------------------------------------------------------------------
  let pointer = null, touchLook = null, gaze = { x: 0, y: 0 }, idleLook = { x: 0, y: 0, until: 0 };
  let blinkAt = performance.now() + 1200, blinkStart = -1, blinkDouble = false;
  let pv = { x: 0, y: 0 }, pAt = 0; // the arrow's velocity (px/s, smoothed) + when it last moved
  addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    const n = performance.now();
    if (pointer && pAt) { const d = Math.max(8, n - pAt) / 1000; pv.x = pv.x * 0.5 + (e.clientX - pointer.x) / d * 0.5; pv.y = pv.y * 0.5 + (e.clientY - pointer.y) / d * 0.5; }
    pointer = { x: e.clientX, y: e.clientY }; pAt = n;
    if (REVEAL === 'ink' && msgState === 'hidden') kickMsg(); // the arrow is a light too
  }, { passive: true });
  document.documentElement.addEventListener('mouseleave', () => { pointer = null; });
  addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') touchLook = { x: e.clientX, y: e.clientY, until: performance.now() + 1400 }; }, { passive: true });
  let penClient = null;
  const drawEyes = (now) => {
    ectx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ectx.clearRect(0, 0, fw, fh);
    const f = HV.eyes[frameNow()] || HV.eyes[0];
    const k = fh / HV.h;
    // where to look: the pointer (mouse), a fresh tap, the pen while writing, else the viewer with stray glances
    const fx = pos.x + mirX((f[0] + f[2]) / 2 * k), fy = pos.y + (f[1] + f[3]) / 2 * k;
    let tgt = null;
    if (pointer) tgt = pointer;
    else if (touchLook && now < touchLook.until) tgt = touchLook;
    else if ((state === 'touch' || state === 'seek') && penClient) tgt = { x: penClient[0], y: penClient[1] };
    else if (crumbleLook) tgt = crumbleLook; // the page crumbling away
    let want = { x: 0, y: 0 };
    if (tgt) {
      const dx = tgt.x - fx, dy = tgt.y - fy, d = Math.hypot(dx, dy) || 1, m = Math.min(1, d / 260);
      want = { x: dx / d * m * (sx < 0 ? -1 : 1), y: dy / d * m }; // the canvas is mirrored with her
    } else {
      if (now > idleLook.until) {
        const look = Math.random() < 0.55;
        idleLook = { x: look ? (Math.random() * 2 - 1) * 0.8 : 0, y: look ? (Math.random() * 2 - 1) * 0.5 : 0, until: now + 1400 + Math.random() * 2600 };
      }
      want = idleLook;
    }
    gaze.x += (want.x - gaze.x) * 0.22; gaze.y += (want.y - gaze.y) * 0.22;
    // blink: ~45 ms half, ~110 ms shut, ~45 ms half; every 2-5.5 s, a quarter of them double
    if (blinkStart < 0 && now >= blinkAt) { blinkStart = now; }
    let lid = 0; // 0 open, 1 half, 2 shut
    if (blinkStart >= 0) {
      const t = now - blinkStart;
      lid = t < 45 ? 1 : t < 155 ? 2 : t < 200 ? 1 : 0;
      if (t >= 200) {
        blinkStart = -1;
        if (!blinkDouble && Math.random() < 0.25) { blinkDouble = true; blinkAt = now + 140; }
        else { blinkDouble = false; blinkAt = now + 2000 + Math.random() * 3500; }
      }
    }
    for (let j = 0; j < 2; j++) {
      const [ew, eh] = HV.eyeSize[j];
      const w = ew * k, h = eh * k;
      const cx = f[2 * j] * k + gaze.x * w * 0.55, cy = f[2 * j + 1] * k + gaze.y * h * 0.3;
      const img = eyeImgs[j];
      const sw = 32 * HV.srcScale * k, sh = 40 * HV.srcScale * k;
      if (lid === 0 && img.complete) ectx.drawImage(img, cx - sw / 2, cy - sh / 2, sw, sh);
      else if (lid === 1 && img.complete) ectx.drawImage(img, cx - sw / 2, cy - sh * 0.22 + h * 0.18, sw, sh * 0.45);
      else if (lid === 2) {
        ectx.strokeStyle = '#2b1d16'; ectx.lineWidth = Math.max(1.2, w * 0.3); ectx.lineCap = 'round';
        ectx.beginPath(); ectx.moveTo(cx - w * 0.75, cy + h * 0.08);
        ectx.quadraticCurveTo(cx, cy + h * 0.5, cx + w * 0.75, cy + h * 0.08); ectx.stroke();
      }
    }
  };

  // ---- the loop ----------------------------------------------------------------------------------------------------
  let raf = 0, last = 0;
  let lastSY = scrollY;
  const tick = (now) => {
    raf = 0;
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016); last = now;
    stateT += dt;
    const t = now / 1000;
    let target = null, w = 8;
    penClient = null;
    const dsy = scrollY - lastSY; lastSY = scrollY;
    if (dsy && (state === 'seek' || (state === 'hover' && mode === 'underline'))) pos.y -= dsy; // at work she's on the page: a scroll carries her along
    if (state === 'in') {
      const spot = hoverSpot(t);
      if (reduce) { pos = spot; target = spot; }
      else {
        const T = Math.max(1.35 / SPEED, Math.hypot(spot.x - flightFrom.x, spot.y - flightFrom.y) / (calmV() * 0.8)), u = Math.min(1, stateT / T), e = 0.5 - 0.5 * Math.cos(Math.PI * u);
        // a swoop: in from the left, dipping, then rising onto the spot (paced to her calm speed)
        target = { x: flightFrom.x + (spot.x - flightFrom.x) * e, y: flightFrom.y + (spot.y - flightFrom.y) * e + Math.sin(u * Math.PI) * innerHeight * 0.12 };
        w = 9;
        if (stateT > T + 0.25) go('hover');
      }
      if (reduce && stateT > 0.4) go('hover');
    } else if (state === 'touch') {
      // fly the wand star up to the touch point (the H), draw it back and STRIKE: the ding, she recoils, it crumbles
      const so = starOff(), tp = msgPoint(...touchPx()), k = fh / 300;
      penClient = tp;
      if (reduce) { showMsg(); go('hover'); }
      else if (touchAt < 0 && !msgInView(-0.05, 1.05)) go('hover'); // scrolled away before she got there
      else if (touchAt < 0) {
        const wx = tp[0] - so.x - 14 * k * touchFace, wy = tp[1] - so.y - 34 * k; // just off the page, up and back
        if (windAt < 0) {
          target = { x: wx, y: wy }; w = 11;
          if (Math.hypot(pos.x - wx, pos.y - wy) < 10 * k || stateT > 1.3) windAt = stateT;
        } else {
          const u = stateT - windAt;
          if (u < 0.24) { const e = ease(u / 0.24); target = { x: wx - 10 * k * e * touchFace, y: wy - 16 * k * e }; w = 16; } // the wind-up
          else {
            target = { x: tp[0] - so.x + 4 * k * touchFace, y: tp[1] - so.y + 4 * k }; w = 44; // the strike
            if (Math.hypot(pos.x + so.x - tp[0], pos.y + so.y - tp[1]) < 6 || u > 0.4) {
              touchAt = stateT; sparkAt(tp[0], tp[1]); showMsg();
              vel.x = -260 * k * touchFace; vel.y = -320 * k; // the recoil
            }
          }
        }
      } else {
        target = { x: tp[0] - so.x - 6 * k * touchFace, y: tp[1] - so.y - 18 * k }; w = 6; // watches it start to go
        if (stateT - touchAt > 1.3) go('hover');
      }
    } else if (state === 'seek') {
      // secret ink: she sweeps her wand's light along the lines; inkStep reads her star and inks what it passes
      const so = starOff(), k = fh / 300;
      if (reduce) { showMsg(); go('hover'); }
      else if (msgState !== 'hidden') { go('hover'); queue(); } // found (the arrow beat her to it); scrolling never stops her
      else if (REVEAL === 'glow') { // checking each pass before moving on (G.at / G.from: css px from the message's corner)
        const br = msg.getBoundingClientRect(), sx = pos.x + so.x, sy = pos.y + so.y, rel = (q) => [br.left + q[0], br.top + q[1]];
        const Lc = GLOW_PASSES.map((g, i) => { let a = msgPoint(...g.ends[0]), b = msgPoint(...g.ends[1]); if (i % 2) [a, b] = [b, a]; return [a, b]; });
        let p;
        if (!gSeq) { // to the first line's start, turning her back to us once she's close, holding still while she turns
          p = Lc[0][0]; w = 10; seekFace = p[0] >= sx - 4 ? 1 : -1;
          const d = Math.hypot(sx - p[0], sy - p[1]);
          if (!back && d < fh * 1.1) backIn();
          const turningRound = back && back.ph === 'in';
          if (turningRound) { p = [sx, sy]; w = 8; }
          if ((d < 16 * k && !turningRound) || stateT > 3) gSeq = { i: 0, ph: 'ready', t: 0, n: 0 };
        } else {
          const G = gSeq, [a, b] = Lc[G.i]; G.t += dt;
          if (G.ph === 'ready') { // settled at the start, back to us: a breath, wand lifted and lowered, then the sweep
            const u = Math.min(1, G.t / 0.8); p = [a[0], a[1] - 10 * k * Math.sin(Math.PI * u)]; w = 9;
            if (G.t >= 0.8) { G.ph = 'line'; G.t = 0; }
          } else if (G.ph === 'line') { // along it, easing in and out
            const D = Math.max(0.6 / SPEED, Math.hypot(b[0] - a[0], b[1] - a[1]) / Math.max(80 * SPEED, Math.min(mw * 1.1 * SPEED, calmV() * 0.9))), e = 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, G.t / D));
            p = [a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e]; w = 17; seekFace = b[0] > a[0] ? 1 : -1;
            if (G.t >= D && (Math.hypot(sx - b[0], sy - b[1]) < 14 * k || G.t > D + 1.2)) { G.ph = 'check'; G.t = 0; G.at = [b[0] - br.left, b[1] - br.top]; }
          } else if (G.ph === 'check') { // all of the lines this pass lights, lit?
            p = rel(G.at); w = 14;
            if (G.t > 0.1) {
              const m = G.n < 2 && glowMiss(GLOW_PASSES[G.i].lines, sx - br.left, sy - br.top);
              if (m) { G.ph = 'fix'; G.t = 0; G.fix = m; G.n++; }
              else if (G.i < Lc.length - 1) { G.ph = 'hop'; G.t = 0; G.from = G.at; }
              else { glowSettle(); go('hover'); queue(); }
            }
          } else if (G.ph === 'fix') { // back to the dark bit, wand over it
            p = [br.left + G.fix.x, br.top + G.fix.y]; w = 12;
            if (Math.abs(p[0] - sx) > 30 * k) seekFace = p[0] > sx ? 1 : -1;
            if ((Math.hypot(sx - p[0], sy - p[1]) < 10 * k && G.t > 0.2) || G.t > 2.2) { G.ph = 'check'; G.t = 0; G.at = [G.fix.x, G.fix.y]; }
          } else { // the hop to the next line's start, bulging out past the line ends; she turns in it
            const [na, nb] = Lc[G.i + 1], f = nb[0] > na[0] ? 1 : -1, fr = rel(G.from);
            G.hd = G.hd || Math.max(0.55 / SPEED, Math.hypot(na[0] - fr[0], na[1] - fr[1]) * 1.4 / (calmV() * 0.8));
            const e = 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, G.t / G.hd));
            const cx = (fr[0] + na[0]) / 2 - f * mw * 0.09, cy = (fr[1] + na[1]) / 2;
            p = [(1 - e) * (1 - e) * fr[0] + 2 * e * (1 - e) * cx + e * e * na[0], (1 - e) * (1 - e) * fr[1] + 2 * e * (1 - e) * cy + e * e * na[1]];
            w = 15; seekFace = f;
            if (G.t >= G.hd) { G.i++; G.ph = 'line'; G.t = 0; G.n = 0; G.hd = 0; }
          }
        }
        target = { x: p[0] - so.x, y: p[1] - so.y }; penClient = p;
      } else {
        const P = seekPath();
        if (seekAt < 0) { // to the first line's start
          const p = P.at(0); target = { x: p.x - so.x, y: p.y - so.y }; w = 10; penClient = [p.x, p.y];
          seekFace = p.x >= pos.x + so.x - 4 ? 1 : -1;
          if (Math.hypot(pos.x + so.x - p.x, pos.y + so.y - p.y) < 16 * k || stateT > 1.8) seekAt = stateT;
        } else {
          const u = stateT - seekAt, p = P.at(u);
          target = { x: p.x - so.x, y: p.y - so.y }; w = 17; seekFace = p.face; penClient = [p.x, p.y];
          if (u > P.T + 0.4) { inkSettle(); go('hover'); queue(); }
        }
      }
    } else if (state === 'hover') {
      if (reduce) { target = hoverSpot(t); w = 1e3; }
      else ({ target, w } = play(t, dt));
      if (msgState === 'hidden' && msgInView()) go(SEEKS ? 'seek' : 'touch'); // its spot is on screen: go and find it / touch it
    } else if (state === 'out') {
      if (reduce) { target = pos; if (stateT > 0.45) go('off'); }
      else {
        const dx = innerWidth + fw - flightFrom.x, dy = -fh * 1.6 - flightFrom.y;
        const T = Math.max(1.15 / SPEED, Math.hypot(dx, dy) / (calmV() * 0.85)), u = Math.min(1, stateT / T), e = u * u * (3 - 2 * u);
        target = { x: flightFrom.x + dx * e, y: flightFrom.y - Math.sin(u * Math.PI) * 30 + dy * e }; // up and away, unhurried
        w = 9;
        if (pos.x > innerWidth + 4 || pos.y + fh < -4 || stateT > T + 2) go('off');
      }
    }
    if (target && state !== 'off') {
      if (reduce) { pos = { ...target }; vel = { x: 0, y: 0 }; }
      else { const n = Math.max(1, Math.ceil(w * dt / 0.4)); for (let i = 0; i < n; i++) spring(target, w, dt / n, 0.8); } // substeps keep the stiff strike stable
      if (!reduce) { // which way she faces
        const bcx = pos.x + fw / 2, vx = vel.x, shown = msg && msgState !== 'hidden';
        if (state === 'in' || state === 'out') turn(1, now);
        else if (state === 'touch') turn(touchFace, now);
        else if (state === 'seek') turn(seekFace, now);
        else if (state === 'hover' && mode === 'underline') turn(underFace, now);
        else if ((mode === 'play' || mode === 'startle') && pointer) {
          if (pointer.x < bcx - fw * 0.2) turn(-1, now, true); else if (pointer.x > bcx + fw * 0.2) turn(1, now, true); // chasing it: the twirl
        } else if (mode === 'reach') { /* keep */ }
        else if (Math.abs(vx) > 240) turn(Math.sign(vx), now);
        else if (mode === 'rest' && Math.abs(vx) < 100) {
          if (shown) { const r = msg.getBoundingClientRect(), mcx = r.left + r.width / 2; if (mcx > bcx + fw * 0.3) turn(1, now); else if (mcx < bcx - fw * 0.3) turn(-1, now); }
          else turn(1, now);
        }
        if (back) backTick(dt, now);
        else if (turning) turnTick(dt, now);
        else { fp = clamp(0, fp + (face < 0 ? 1 : -1) * dt / 0.22, 1); sx = Math.cos(fp * Math.PI); }
      }
      const want = clamp(-14, vel.x * 0.014 - vel.y * 0.004, 14);
      rot += (want - rot) * 0.15;
      swapY *= Math.exp(-dt / 0.1);
      root.style.transform = `translate3d(${pos.x.toFixed(1)}px, ${(pos.y + swapY).toFixed(1)}px, 0) rotate(${rot.toFixed(2)}deg) scaleX(${sx.toFixed(3)})`;
      moveShade();
      // the wand sheds dust in flight
      const sp = Math.hypot(vel.x, vel.y);
      if (!reduce && sp > 60 && !lineDust) { const so = starOff(); emit(pos.x + so.x, pos.y + so.y, sp > 600 ? 2 : 1); } // (not while she draws an underline: only its own dust)
      else if (!reduce && Math.random() < 0.12) { const so = starOff(); emit(pos.x + so.x, pos.y + so.y, 1, 0.5); }
      if (turning || back) { ectx.setTransform(1, 0, 0, 1, 0, 0); ectx.clearRect(0, 0, eyes.width, eyes.height); } // her own eyes turn with her (none from behind)
      else drawEyes(now);
    }
    // dust
    if (dust.height !== innerHeight || dust.width !== innerWidth) sizeDust();
    dctx.clearRect(0, 0, dust.width, dust.height);
    if (REVEAL === 'glow' && gLive > 0.01) { // ?reveal=glow: the page brightens round her wand
      const so = starOff(), x = pos.x + so.x, y = pos.y + swapY + so.y, R = glowR();
      const gr = dctx.createRadialGradient(0, 0, 0, 0, 0, R);
      gr.addColorStop(0, `rgba(255,92,52,${(0.2 * gLive).toFixed(3)})`); gr.addColorStop(0.35, `rgba(255,72,36,${(0.1 * gLive).toFixed(3)})`); gr.addColorStop(1, 'rgba(255,60,24,0)');
      dctx.save(); dctx.translate(x, y); dctx.scale(GLOW_RX, GLOW_RY); // the same ellipse as the light that reveals
      dctx.fillStyle = gr; dctx.fillRect(-R, -R, R * 2, R * 2); dctx.restore();
    }
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.life += dt;
      if (p.life >= p.max) { parts.splice(i, 1); continue; }
      p.vx *= 0.96; p.vy += (p.g === undefined ? 30 : p.g) * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      const a = p.hold ? Math.min(1, (1 - p.life / p.max) / 0.4) : 1 - p.life / p.max, y = p.y - scrollY; // (an underline's mote holds, then fades over its last 40%)
      if (y < -20 || y > dust.height + 20) continue;
      const s = p.s * (0.5 + 0.5 * a) * (0.8 + 0.2 * Math.sin(p.life * 30 + i));
      dctx.globalAlpha = a * a;
      dctx.drawImage(sparkle, p.x - s / 2, y - s / 2, s, s);
    }
    dctx.globalAlpha = 1;
    if (SEEKS && msgState === 'hidden' && state !== 'off') kickMsg(); // her wand's light
    if (state !== 'off' || parts.length) kick(); else { dust.classList.remove('is-on'); last = 0; }
  };
  const kick = () => { if (!raf) raf = requestAnimationFrame(tick); };

  // ---- the window ----------------------------------------------------------------------------------------------------
  const exitEl = (() => { const b = section.querySelectorAll('.block-posters')[0]; return b && (b.querySelector('img, video') || b); })(); // the subway 3-up, not the PREWAR billboard after it
  const check = () => {
    const r = section.getBoundingClientRect(), mid = innerHeight / 2;
    const e = exitEl && exitEl.getBoundingClientRect();
    // she takes off as the 3-up's TOP edge comes up onto the screen, before the billboard under it shows
    const before = e && e.height > 0 ? e.top > innerHeight : mid < r.top + r.height * 0.5;
    const inside = mid >= r.top && before && !document.hidden;
    if (inside && (state === 'off' || state === 'out')) go('in');
    else if (!inside && (state === 'in' || state === 'touch' || state === 'hover')) go('out'); // (not mid-reveal: 'seek' finishes, then re-checks)
  };
  let sraf = 0;
  const queue = () => { if (!sraf) sraf = requestAnimationFrame(() => { sraf = 0; check(); }); };
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', () => { measure(); sizeFairy(); sizeShade(); sizeDust(); placeMsg(); sizeChips(); queue(); }, { passive: true });
  placeMsg();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(placeMsg); // the copy's width settles with its font
  document.addEventListener('visibilitychange', queue);
  check();
}
