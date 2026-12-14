// planet.js: the neon gas giant, drawn in code so its spin loops forever and every pixel is
// on the grid. The surface is a band map (planet_map.png, snapped to the palette), wrapped onto a sphere with
// an axial tilt; the light is the low sunset (from below-left), stepped through the palette's darker neighbours with
// the house dither on the terminator, plus a thin neon rim on the lit edge. A flat ring crosses it: back half behind
// the disc, front half over it.
import { PAL, DARKER, nearest, bayer, loadPixels, pixelCanvas, hex, mute, GLYPHS } from './paint.js';
// ?build (public/mrzoo/build.js): the glyph planet starts empty and, when buildIn() is
// called, its cells land in a scattered order, each flickering through noise in cyan first
const BUILD_ON = document.documentElement.classList.contains('build-on');
const cellRank = (x, y) => { const v = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453; return v - Math.floor(v); };
const NOISE = '%#@:+=*<>/\\';

export async function makePlanet(opt) {
  if (opt.render === 'glyph') return glyphPlanet(opt);
  const R = opt.r ?? 96;                       // radius, art px
  const tilt = (opt.tilt ?? -16) * Math.PI / 180;
  const ringIn = (opt.ringIn ?? 1.32) * R, ringOut = (opt.ringOut ?? 2.05) * R, flat = opt.ringFlat ?? 0.2;
  const pad = Math.ceil(ringOut + 2);
  const W = pad * 2, H = Math.ceil(Math.max(R, ringOut * flat + R * 0.4) * 2 + 4);
  const { c, ctx } = pixelCanvas(W, H);
  const img = ctx.createImageData(W, H);
  const tex = await loadPixels(opt.map);
  // the map as palette indices once, so each frame is a lookup
  const tw = tex.w, th = tex.h, tidx = new Uint8Array(tw * th);
  const cache = new Map();
  for (let i = 0; i < tw * th; i++) {
    const k = (tex.data[i * 4] << 16) | (tex.data[i * 4 + 1] << 8) | tex.data[i * 4 + 2];
    let v = cache.get(k); if (v === undefined) { v = nearest([tex.data[i * 4], tex.data[i * 4 + 1], tex.data[i * 4 + 2]]); cache.set(k, v); }
    tidx[i] = v;
  }
  const night = nearest(hex('#0C1029')), rimA = nearest(hex(opt.rim ?? '#FF6FD2')), rimB = nearest(hex('#00E8FF'));
  const ringCols = (opt.ringColors ?? ['#FFB3EA', '#D6338A', '#8E35A3', '#FF6FD2', '#682382', '#00B8E8', '#45195E']).map((h) => nearest(hex(h)));
  // light: from the sunset, below and to the left, a little toward us
  let lx = -0.55, ly = 0.62, lz = 0.56; const ln = Math.hypot(lx, ly, lz); lx /= ln; ly /= ln; lz /= ln;
  const ct = Math.cos(tilt), st = Math.sin(tilt);
  const cx = W / 2, cy = H / 2;
  const put = (x, y, pi) => { const o = (y * W + x) * 4, p = PAL[pi]; img.data[o] = p[0]; img.data[o + 1] = p[1]; img.data[o + 2] = p[2]; img.data[o + 3] = 255; };

  function ring(front) {
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const dx = x + 0.5 - cx, dy = y + 0.5 - cy;
      const rx = dx * ct + dy * st, ry = (-dx * st + dy * ct) / flat;   // into the ring's plane
      const r = Math.hypot(rx, ry);
      if (r < ringIn || r > ringOut) continue;
      if ((ry < 0) === front) continue;           // ry < 0: the far half
      const inDisc = dx * dx + dy * dy <= R * R;
      if (!front && inDisc) continue;
      const band = Math.floor(((r - ringIn) / (ringOut - ringIn)) * ringCols.length * 1.0001);
      let pi = ringCols[Math.min(band, ringCols.length - 1)];
      if (((r * 3.7) | 0) % 5 === 0) continue;     // gaps between ringlets
      // the disc's shadow on the far side of the ring, lit side toward the light
      if (rx * lx + ry * flat * ly < -0.2 * R && bayer(x, y) < 0.6) pi = DARKER[pi];
      put(x, y, pi);
    }
  }

  function draw(rot) {
    img.data.fill(0);
    ring(false);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const dx = (x + 0.5 - cx) / R, dy = (y + 0.5 - cy) / R, d2 = dx * dx + dy * dy;
      if (d2 > 1) continue;
      const dz = Math.sqrt(1 - d2);
      // un-tilt the normal, then latitude/longitude on the turning sphere
      const nx = dx * ct + dy * st, ny = -dx * st + dy * ct;
      const lat = Math.asin(Math.max(-1, Math.min(1, ny))), lon = Math.atan2(nx, dz) + rot;
      const u = ((lon / (2 * Math.PI)) % 1 + 1) % 1, v = lat / Math.PI + 0.5;
      let pi = tidx[Math.min(th - 1, (v * th) | 0) * tw + Math.min(tw - 1, (u * tw) | 0)];
      const lit = dx * lx + dy * ly + dz * lz, b = bayer(x, y);
      if (lit < -0.12) pi = b < 0.5 ? night : DARKER[DARKER[DARKER[pi]]];
      else if (lit < 0.08) pi = DARKER[DARKER[pi]];
      else if (lit < 0.28) pi = b < (lit - 0.08) / 0.2 ? pi : DARKER[pi];
      if (d2 > 0.93 && lit > 0.25) pi = d2 > 0.975 ? rimA : (b < 0.5 ? rimA : pi);
      else if (d2 > 0.965 && lit < -0.12 && dx > 0.2) pi = b < 0.35 ? rimB : pi;   // a cold cyan back-rim
      put(x, y, pi);
    }
    ring(true);
    ctx.putImageData(img, 0, 0);
  }

  let rot = opt.start ?? 0;
  draw(rot);
  return {
    canvas: c, w: W, h: H, cx, cy,
    // speed: turns per minute; frames come at the world's 12 fps
    tick(dt) { rot += (opt.speed ?? 0.35) * 2 * Math.PI * dt / 60; draw(rot); },
  };
}

// The same planet in characters (the ASCII look): one SF Mono glyph per
// cell, its density from the light, its colour the band map's own, muted. Drawn at screen resolution, not art pixels.
async function glyphPlanet(opt) {
  const R = opt.r ?? 96;
  const tilt = (opt.tilt ?? -16) * Math.PI / 180;
  const ringIn = (opt.ringIn ?? 1.32) * R, ringOut = (opt.ringOut ?? 2.05) * R, flat = opt.ringFlat ?? 0.2;
  const pad = Math.ceil(ringOut + 2);
  const W = pad * 2, H = Math.ceil(Math.max(R, ringOut * flat + R * 0.4) * 2 + 4);
  const k = (opt.scale ?? 3.75) * Math.min(2, devicePixelRatio || 1);      // device px per art px
  const c = document.createElement('canvas');
  c.width = Math.round(W * k); c.height = Math.round(H * k);
  const ctx = c.getContext('2d');
  const cw = (opt.cell ?? 7) * Math.min(2, devicePixelRatio || 1), ch = Math.round(cw * 1.75);
  ctx.font = `600 ${Math.round(ch * 0.9)}px ui-monospace, "SF Mono", Menlo, monospace`;
  ctx.textBaseline = 'top';
  const tex = await loadPixels(opt.map), tw = tex.w, th = tex.h;
  const chroma = opt.chroma ?? 0.5, lightK = opt.lightness ?? 0.86;
  const mcache = new Map();
  const muted = (r, g, b) => { const key = (r << 16) | (g << 8) | b; let v = mcache.get(key); if (!v) { v = mute([r, g, b], chroma, lightK); mcache.set(key, v); } return v; };
  const ringCols = (opt.ringColors ?? ['#FFB3EA', '#D6338A', '#8E35A3', '#FF6FD2', '#682382', '#00B8E8', '#45195E']).map((h) => mute(hex(h), chroma, lightK));
  let lx = -0.55, ly = 0.62, lz = 0.56; const ln = Math.hypot(lx, ly, lz); lx /= ln; ly /= ln; lz /= ln;
  const ct = Math.cos(tilt), st = Math.sin(tilt), cx = W / 2, cy = H / 2;
  const glyph = (b) => GLYPHS[Math.max(1, Math.min(GLYPHS.length - 1, Math.round(b * (GLYPHS.length - 1))))];
  // ?build: bp = the build's progress for this draw, past 1.15 = built; null = no build at all
  let b0 = BUILD_ON ? -1 : null, bMs = 1800, bp = 9;
  // Drawing ~12,000 characters a tick with fillText, each with its own colour string, is the page's biggest idle cost.
  // So the characters live white on a canvas of their own that persists between ticks, and
  // a tick redraws only the cells whose character changed (the planet turns a third of a turn a minute, so few do),
  // each stamped from a strip with every character drawn once (the atlas). Their colours go into a map of one pixel per
  // cell, and the tick ends with two whole-canvas draws: the white characters, then the map over them at cell size with
  // 'source-in'. Same output, a fraction of the work.
  const SET = [...new Set(GLYPHS + NOISE)], SI = Object.fromEntries(SET.map((g, i) => [g, i]));
  const cols = Math.ceil(c.width / cw), rows = Math.ceil(c.height / ch);
  const cx0 = (i) => Math.round(i * cw), cy0 = (j) => Math.round(j * ch);
  const AW = Math.ceil(cw) + 1, AH = Math.ceil(ch) + 1;
  const atlas = document.createElement('canvas'); atlas.width = AW * SET.length; atlas.height = AH;
  { const a = atlas.getContext('2d'); a.font = ctx.font; a.textBaseline = 'top'; a.fillStyle = '#fff'; SET.forEach((g, i) => a.fillText(g, i * AW, 0)); }
  const ink = document.createElement('canvas'); ink.width = c.width; ink.height = c.height;
  const ix = ink.getContext('2d');
  const have = new Int16Array(cols * rows).fill(-1), want = new Int16Array(cols * rows);
  const tint = document.createElement('canvas'); tint.width = cols; tint.height = rows;
  const tx = tint.getContext('2d'), timg = tx.createImageData(cols, rows), td = timg.data;
  const put = (px, py, ci, r, g, bl, b) => {
    if (b < 0.06) return;
    let gl = glyph(b);
    if (bp < 1.15) {
      const rank = cellRank(px / cw, py / ch);
      if (rank > bp) return;
      if (rank > bp - 0.15) { gl = NOISE[(Math.random() * NOISE.length) | 0]; r = 157; g = 246; bl = 255; }
    }
    want[ci] = SI[gl];
    const o = ci * 4; td[o] = r; td[o + 1] = g; td[o + 2] = bl; td[o + 3] = 255;
  };
  function draw(rot) {
    ctx.clearRect(0, 0, c.width, c.height);
    bp = b0 === null ? 9 : b0 < 0 ? 0 : ((performance.now() - b0) / bMs) * 1.15;
    if (b0 !== null && bp >= 1.15) b0 = null;
    if (bp <= 0) return;
    td.fill(0); want.fill(-1);
    for (let cy_ = 0, py = 0; py < c.height; cy_++, py = cy_ * ch) for (let cx_ = 0, px = 0; px < c.width; cx_++, px = cx_ * cw) {
      const ci = cy_ * cols + cx_;   // (the cell's pixel in the colour map)
      const ax = (px + cw / 2) / k, ay = (py + ch / 2) / k;
      const dx = ax - cx, dy = ay - cy;
      const rx = dx * ct + dy * st, ry = (-dx * st + dy * ct) / flat, rr = Math.hypot(rx, ry);
      const inRing = rr >= ringIn && rr <= ringOut && ((rr * 3.7) | 0) % 5 !== 0;
      const nx0 = dx / R, ny0 = dy / R, d2 = nx0 * nx0 + ny0 * ny0, inDisc = d2 <= 1;
      if (inRing && (ry >= 0 || !inDisc)) {
        const band = Math.min(ringCols.length - 1, Math.floor(((rr - ringIn) / (ringOut - ringIn)) * ringCols.length));
        const shade = rx * lx + ry * flat * ly < -0.2 * R ? 0.45 : 0.9;
        // the ring turns: each ringlet carries its own clumps of brighter and thinner material round,
        // inner ones faster than outer ones (Kepler: speed ~ r^-1.5), so the bands slip past each other
        const ringlet = (rr * 3.7 / 5) | 0, phi = Math.atan2(ry, rx);
        const w = ringW * Math.pow(ringIn / rr, 1.5), seed = ringlet * 1.618;
        const a = phi - w * t;
        const clump = 0.55 + 0.25 * Math.sin(a * 3 + seed * 5) + 0.2 * Math.sin(a * 7 - seed * 3) + 0.12 * Math.sin(a * 13 + seed);
        const rc = ringCols[band], f = shade * (0.65 + 0.5 * clump);
        put(px, py, ci, Math.min(255, rc[0] * f) | 0, Math.min(255, rc[1] * f) | 0, Math.min(255, rc[2] * f) | 0, Math.max(0.12, Math.min(1, (0.2 + 0.62 * shade) * clump)));
        continue;
      }
      if (!inDisc) continue;
      const dz = Math.sqrt(1 - d2), nx = nx0 * ct + ny0 * st, ny = -nx0 * st + ny0 * ct;
      const lat = Math.asin(Math.max(-1, Math.min(1, ny))), lon = Math.atan2(nx, dz) + rot;
      const u = ((lon / (2 * Math.PI)) % 1 + 1) % 1, v = lat / Math.PI + 0.5;
      const i = (Math.min(th - 1, (v * th) | 0) * tw + Math.min(tw - 1, (u * tw) | 0)) * 4;
      const lit = nx0 * lx + ny0 * ly + dz * lz;
      const light = Math.max(0.04, Math.min(1, 0.18 + lit * 0.95));
      const m = muted(tex.data[i], tex.data[i + 1], tex.data[i + 2]);
      const lum = (0.3 * m[0] + 0.55 * m[1] + 0.15 * m[2]) / 255;
      const f = 0.3 + 0.95 * light;
      put(px, py, ci, Math.min(255, m[0] * f) | 0, Math.min(255, m[1] * f) | 0, Math.min(255, m[2] * f) | 0, Math.min(1, 0.08 + light * (0.5 + lum * 0.8)));
    }
    // (the cells whose character changed: cleared, and stamped with the new one, clipped to the cell)
    for (let ci = 0; ci < want.length; ci++) {
      const w = want[ci]; if (w === have[ci]) continue;
      const i = ci % cols, j = (ci / cols) | 0, x = cx0(i), y = cy0(j), cwI = cx0(i + 1) - x, chI = cy0(j + 1) - y;
      ix.clearRect(x, y, cwI, chI);
      if (w >= 0) ix.drawImage(atlas, w * AW, 0, cwI, chI, x, y, cwI, chI);
      have[ci] = w;
    }
    // (then the colours, all at once: the white characters, and each cell's pixel of the map over its character's ink)
    tx.putImageData(timg, 0, 0);
    ctx.drawImage(ink, 0, 0);
    ctx.globalCompositeOperation = 'source-in'; ctx.imageSmoothingEnabled = false;
    ctx.drawImage(tint, 0, 0, cols, rows, 0, 0, cols * cw, rows * ch);
    ctx.imageSmoothingEnabled = true; ctx.globalCompositeOperation = 'source-over';
  }
  // the ring's own clock: ringSpeed = turns a minute for the inner edge (the outer edge is ~2.4x slower)
  const ringW = (opt.ringSpeed ?? 1.6) * 2 * Math.PI / 60;
  let rot = opt.start ?? 0, t = 0;
  draw(rot);
  c.style.imageRendering = 'auto';
  const api = { canvas: c, w: W, h: H, cx, cy, tick(dt) { rot += (opt.speed ?? 0.35) * 2 * Math.PI * dt / 60; t += dt; draw(rot); },
    // start the build; it draws itself at the world's 12 fps, so it lands in little retro steps
    buildIn(ms = 1800) { if (b0 === -1) { bMs = ms; b0 = performance.now(); } } };
  if (BUILD_ON) {                                           // (build.js's 6th step; 45 s on, or 4 s on with build.js not running, it builds anyway)
    (window.mrzooBuild ||= {}).planet = api; setTimeout(() => api.buildIn(1800), 45000);
    setTimeout(() => { if (!document.documentElement.classList.contains('bz-run')) api.buildIn(600); }, 4000);
  }
  return api;
}
