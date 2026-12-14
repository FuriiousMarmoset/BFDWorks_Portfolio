// fish.js: the flying goldfish with the lion riding on its back. A swim loop cut into a pixel sprite sheet
// (world/art/fish_sheet.webp + fish.json) drifts across the screen now and then. It glides (no pixel stepping), its
// swim cycle runs at half speed and cross-fades between frames, a water ripple runs through it, it bobs slow and deep
// and tilts with the bob, and a soft trail smears behind it: pixel afterimages, checker-dithered. It flies in front
// of the world and behind the page's words.
// It alternates: right to left, then left to right. The first comes 4 s in, then at random gaps (6 s to over 2 min).
// Fairy dust: specks and four-point sparkles shed from random pixels of the lion + fish's own silhouette each frame,
// left behind in the page where they fell off; they puff up a touch, drift down slowly, twinkle and fade, on the
// world's pixel grid (one dust px = one fish art px).
// The magic touch: the pointer is hit-tested against their own pixels (they never block the page), and a touch sends
// a bright wave out across their bodies from that point in the world's 4x4 dither, white at the front with cyan and
// pink behind, plus a dithered pixel ring, a burst of sparkles out into the page and a surge of their dust. Hover
// fires on entering and again every so often while it stays on them; a click fires a bigger one. The wave uncovers
// their original warm colours (art/fish_sheet_bright.webp, the sheet before the space grade, a touch richer),
// slowly, and they linger for seconds before dithering back; the ring and the sparkles are in warm golds and oranges.
// ?fish=now sends one at once and then every few seconds, for reviewing (dev hosts only). Reduce Motion: no fish.
const BASE = '/mrzoo/world/art/';
// the review switch is honoured on dev hosts only, the same test as world.js
const DEV = /^(localhost|127\.0\.0\.1|\[::1\])$|\.local$|\.vercel\.app$/.test(location.hostname);
const rand = (a, b) => a + Math.random() * (b - a);
// With the build (html.build-on, public/mrzoo/build.js): the first pass builds itself on the way in, a box dragged
// out round them with its size tag, the lion + fish in coloured characters landing through noise, then their
// pixels. Later passes are as ever
const BUILD_ON = document.documentElement.classList.contains('build-on');
const bzRank = (x, y) => { const v = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453; return v - Math.floor(v); };
const BZ_NOISE = '%#@:+=*<>/\\', BZ_RAMP = ' .:-=+*#%@', bzLift = (v) => Math.round(56 + v * 0.8);

// scale: CSS px per art px (the trail, the bob, the dust grid and the magic touch's hit test all follow it)
// build: false (the phone layout): no built first pass; at the build's 7th step it simply swims in from the edge at a
// height you can see
// gaps / idle (the portfolio's Mr. Zoo section runs this page's hero in a frame, /embed/mrzoo-hero): gaps =
// [min, max] seconds between passes in place of the random run below; idle() true holds the next pass till it isn't (the
// frame is off screen). Neither set: as ever
export async function startFish({ scale = 2.4, first = 4, seconds = 32, swimFps = 6, build = true, gaps = null, idle = null } = {}) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const meta = await (await fetch(BASE + 'fish.json')).json();
  const review = DEV && new URLSearchParams(location.search).get('fish') === 'now';
  const img = (src) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
  const [sheet, bright] = await Promise.all([img(BASE + 'fish_sheet.webp'), img(BASE + 'fish_sheet_bright.webp')]);
  const dpr = Math.min(2, devicePixelRatio || 1);
  const w = meta.w * scale, h = meta.h * scale;             // the fish, CSS px
  // room for the smear behind and the bob, in whole art pixels so the afterimages land exactly on the fish's grid
  const TRAIL = Math.round(w * 0.45 / scale) * scale, PAD = Math.round(h * 0.35 / scale) * scale;
  const CW = w + TRAIL, CH = h + PAD * 2;
  const c = document.createElement('canvas');
  c.width = Math.round(CW * dpr); c.height = Math.round(CH * dpr);
  c.className = 'fish'; c.setAttribute('aria-hidden', 'true');
  Object.assign(c.style, { position: 'absolute', left: '0', top: '0', width: CW + 'px', height: CH + 'px', zIndex: '300',
    pointerEvents: 'none', display: 'none', willChange: 'transform', filter: 'drop-shadow(0 0 18px rgba(120, 210, 255, 0.18))' });
  // it lives in the page, not on the screen: it swims through the hero and the deep space only, so scrolling on takes
  // you past it and it never comes down near the city. It has its own lane over the page's sections, clipped at the
  // sides so its entrances never widen the page; the film's bottom edge is its floor
  const lane = document.createElement('div');
  lane.className = 'fish-lane'; lane.setAttribute('aria-hidden', 'true');
  Object.assign(lane.style, { position: 'absolute', left: '0', top: '0', width: '100%', height: '0', overflowX: 'clip', zIndex: '3', pointerEvents: 'none' });
  document.body.appendChild(lane); lane.appendChild(c);
  // the floor is also a whole screen (and the room a phone's bars take back) above the sign's lion, so no screen
  // ever holds both lions
  const floor = () => {
    const f = document.querySelector('.film-box'), l = document.querySelector('#world [data-layer="lionsit"]');
    const film = f ? f.getBoundingClientRect().bottom + scrollY : Infinity;
    const sign = l ? l.getBoundingClientRect().top + scrollY - Math.max(innerHeight, document.documentElement.clientHeight) - 120 : Infinity;
    return Math.min(film, sign);
  };
  const zone = () => {
    const f = floor(), top = innerHeight * 0.1, bottom = Number.isFinite(f) ? f - h - 24 - innerHeight * 0.08 : innerHeight * 0.6;
    return [top, Math.max(top + 10, bottom), null];
  };
  const ctx = c.getContext('2d');
  // the fairy dust's canvas: a band of the page around this pass, at art resolution (scaled up crisp), just behind the fish
  const dust = document.createElement('canvas'); dust.className = 'fish-dust'; dust.setAttribute('aria-hidden', 'true');
  Object.assign(dust.style, { position: 'absolute', left: '0', top: '0', zIndex: '299', pointerEvents: 'none', display: 'none',
    imageRendering: 'pixelated', transformOrigin: '0 0', filter: 'drop-shadow(0 0 2px rgba(255, 240, 200, 0.95)) drop-shadow(0 0 7px rgba(255, 200, 150, 0.6))' });
  c.before(dust);
  const dx2 = dust.getContext('2d');
  const SPARK = ['#FFFFFF', '#FFF4DA', '#FFE9A8', '#FFB3EA', '#9DF6FF'], DUST = ['#FFE9A8', '#FFD27A', '#FFC9A8', '#FFB3EA', '#FF8AD8', '#C9F9FF', '#FFF4DA'];
  let motes = [], dustTop = 0, flying = false, dustOn = false, dLast = 0;
  const touches = [], rings = [];
  const WARM = ['#FFE9A8', '#FFC24A', '#FF9A3C', '#FFD9A0', '#FFF4DA', '#FF7A2E'];   // their own golds and oranges
  let cur = null, pos = null, hovering = false, lastTouch = 0, excite = 0, ptr = null;   // (pos: where the canvas sits, for hit())
  function dustBand(top, H) {
    dustTop = top; dust.width = Math.ceil(innerWidth / scale); dust.height = Math.ceil(H / scale);
    dust.style.width = dust.width * scale + 'px'; dust.style.height = dust.height * scale + 'px';
    dust.style.transform = `translate(0px, ${top}px)`;
  }
  // shed from the fish's silhouette: `left`/`top` = where its art sits on the page, `flip` for a right-heading pass
  function shed(n, left, top, flip, heading) {
    for (let i = 0; i < n; i++) {
      let q = -1; for (let tries = 0; tries < 24 && q < 0; tries++) { const r = (Math.random() * body.length) | 0; if (body[r]) q = r; }
      if (q < 0) continue;
      const ax = q % meta.w, ay = (q / meta.w) | 0, spark = Math.random() < 0.3;
      motes.push({ x: (left + (flip ? meta.w - 1 - ax : ax) * scale) / scale, y: (top + ay * scale - dustTop) / scale,
        vx: rand(-4, 4) + heading * rand(0, 5), vy: rand(-10, 2), age: 0, life: spark ? rand(0.8, 1.6) : rand(1.8, 3.4), big: !spark && Math.random() < 0.18,
        spark, col: spark ? SPARK[(Math.random() * SPARK.length) | 0] : DUST[(Math.random() * DUST.length) | 0], ph: rand(0, 6.28) });
    }
    if (motes.length > 900) motes.splice(0, motes.length - 900);
  }
  function dustTick(now) {
    const dt = Math.min(0.05, (now - dLast) / 1000); dLast = now;
    // (off screen: the dust keeps falling and fading, unpainted)
    const dTop = dustTop - scrollY, dOn = dTop < innerHeight && dTop + dust.height * scale > 0;
    if (!dOn) { motes = motes.filter((m) => (m.age += dt) < m.life); for (const g of rings) g.age += dt; for (let i = rings.length - 1; i >= 0; i--) if (rings[i].age > (rings[i].big ? 2.2 : 1.7)) rings.splice(i, 1);
      if (flying || motes.length || rings.length) requestAnimationFrame(dustTick); else { dust.style.display = 'none'; dustOn = false; }
      return; }
    dx2.clearRect(0, 0, dust.width, dust.height);
    // the touch rings: a dithered pixel ring racing out from the touch, a fainter one trailing it
    for (let i = rings.length - 1; i >= 0; i--) {
      const g = rings[i]; g.age += dt; const life = g.big ? 2.2 : 1.7;
      if (g.age > life) { rings.splice(i, 1); continue; }
      for (const [lag, k2] of [[0, 1], [0.32, 0.55]]) {
        const u = Math.max(0, (g.age - lag) / life); if (u <= 0) continue;
        const R = (g.big ? 52 : 32) * Math.sqrt(u) + 2, fade = (1 - u) * k2, th = g.big ? 2.6 : 2.0;
        const xa = Math.floor(g.x - R - 3), xb = Math.ceil(g.x + R + 3), ya = Math.floor(g.y - R - 3), yb = Math.ceil(g.y + R + 3);
        for (let y = ya; y <= yb; y++) for (let x = xa; x <= xb; x++) {
          const e2 = 1 - Math.abs(Math.hypot(x - g.x, y - g.y) - R) / th;
          if (e2 <= 0 || BAYER[(y & 3) * 4 + (x & 3)] >= e2 * fade * 1.25) continue;
          dx2.globalAlpha = 1; dx2.fillStyle = e2 > 0.55 && fade > 0.45 ? '#FFE9A8' : (x + y) & 1 ? '#FFC24A' : '#FF8A3C';
          dx2.fillRect(x, y, 1, 1);
        }
      }
    }
    motes = motes.filter((m) => (m.age += dt) < m.life);
    for (const m of motes) {
      m.vy += 6 * dt; m.vx *= 1 - 0.6 * dt; m.x += m.vx * dt; m.y += m.vy * dt;
      const u = m.age / m.life, x = Math.round(m.x), y = Math.round(m.y);
      const tw = 0.5 + 0.5 * Math.sin(m.age * (m.spark ? 14 : 22) + m.ph);
      dx2.fillStyle = m.col;
      if (m.spark) {                                          // a four-point star that blinks open and shut
        dx2.globalAlpha = Math.min(1, (1 - u) * 1.4);
        const arm = Math.round(tw * 3.2 * (1 - u * 0.5));
        dx2.fillRect(x, y, 1, 1);
        if (arm > 0) { dx2.fillRect(x - arm, y, arm, 1); dx2.fillRect(x + 1, y, arm, 1); dx2.fillRect(x, y - arm, 1, arm); dx2.fillRect(x, y + 1, 1, arm); }
        if (tw > 0.85) { dx2.fillStyle = '#FFFFFF'; dx2.fillRect(x, y, 1, 1); }
      } else {                                                // a speck of dust, twinkling as it fades
        dx2.globalAlpha = (1 - u) * (0.45 + 0.55 * tw);
        dx2.fillRect(x, y, m.big ? 2 : 1, m.big ? 2 : 1);
      }
    }
    dx2.globalAlpha = 1;
    if (flying || motes.length || rings.length) requestAnimationFrame(dustTick);
    else { dust.style.display = 'none'; dustOn = false; }
  }
  // two scratch canvases at fish size: the cross-faded frame, then the rippled one
  const mk = () => { const k = document.createElement('canvas'); k.width = Math.round(w * dpr); k.height = Math.round(h * dpr); return [k, k.getContext('2d')]; };
  const [mix, mx] = mk(), [wav, wx] = mk();
  mx.imageSmoothingEnabled = false; wx.imageSmoothingEnabled = true;
  const fw = meta.w, fh = meta.h, K = w * dpr / fw;          // device px per art px
  // the ghosting's own art-resolution canvases (one art px = `scale` CSS px)
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
  const SPACE = [7, 6, 26];                                  // the deep space the trail fades into
  const ghost = document.createElement('canvas'); ghost.width = Math.ceil(CW / scale); ghost.height = Math.ceil(CH / scale);
  const gx = ghost.getContext('2d');
  const tmp = document.createElement('canvas'); tmp.width = fw; tmp.height = fh;
  const tx = tmp.getContext('2d', { willReadFrequently: true });
  // the sheet's pixels, read once (reading a canvas back every frame stalled Safari); each frame's rippled
  // picture is then put together from them in plain JS, and only ever written to a canvas, never read back
  const SPc = document.createElement('canvas'); SPc.width = sheet.naturalWidth; SPc.height = sheet.naturalHeight;
  const SPx = SPc.getContext('2d', { willReadFrequently: true }); SPx.drawImage(sheet, 0, 0);
  const SP = SPx.getImageData(0, 0, SPc.width, SPc.height).data, SW = SPc.width;
  SPc.width = SPc.height = 1;
  // frame f, each art row slid sideways by the water at time t (what the row-by-row drawImage did)
  function rippled(f, t) {
    const out = new ImageData(fw, fh), o = out.data;
    for (let y = 0; y < fh; y++) {
      const dx = Math.round(ripple(y, t)), x0 = Math.max(0, -dx), x1 = Math.min(fw, fw - dx), row = (y * SW + f * fw) * 4;
      if (x1 > x0) o.set(SP.subarray(row + x0 * 4, row + x1 * 4), (y * fw + x0 + dx) * 4);
    }
    return out;
  }

  // the water: a slow travelling wave, art px of sideways shift for art row y at time t
  const ripple = (y, t) => Math.sin(y * 0.11 + t * 1.3) * 1.6 + Math.sin(y * 0.047 - t * 0.7) * 0.9;
  // which art pixels the fish covers this frame (rippled), so its afterimages can stay out from under it
  const body = new Uint8Array(meta.w * meta.h);

  function compose(t) {
    // the swim cycle, slowed and cross-faded so it flows
    const p = t * swimFps, f0 = Math.floor(p) % meta.frames, f1 = (f0 + 1) % meta.frames, a = p - Math.floor(p);
    mx.clearRect(0, 0, mix.width, mix.height);
    mx.globalAlpha = 1; mx.drawImage(sheet, f0 * fw, 0, fw, fh, 0, 0, mix.width, mix.height);
    mx.globalAlpha = a; mx.drawImage(sheet, f1 * fw, 0, fw, fh, 0, 0, mix.width, mix.height);
    mx.globalAlpha = 1;
    // the water: thin horizontal strips slide on a slow travelling wave
    wx.clearRect(0, 0, wav.width, wav.height);
    const strip = Math.max(1, Math.round(K));
    for (let y = 0; y < wav.height; y += strip) {
      const dx = ripple(y / K, t) * K;
      wx.drawImage(mix, 0, y, mix.width, strip, dx, y, mix.width, strip);
    }
  }

  function draw(t, dir, speedPx) {
    if (bz && !bz.t0) { ctx.clearRect(0, 0, c.width, c.height); return; }   // (the build: not built yet)
    compose(t);
    ctx.clearRect(0, 0, c.width, c.height);
    const fx = (dir < 0 ? 0 : TRAIL) * dpr, fy = PAD * dpr;   // the fish's spot in the canvas; the trail sits behind it
    // the ghosting, in pixels: afterimages on the art grid, each a step darker and see-through by the world's 4x4
    // checker dither, no blur
    const n = 5, reach = Math.min(TRAIL, speedPx * 0.5) / scale;     // art px
    gx.clearRect(0, 0, ghost.width, ghost.height);
    const f = Math.floor(t * swimFps) % meta.frames;
    // (this frame, rippled: its silhouette, and the picture every afterimage below starts from)
    const base = rippled(f, t);
    { const bd = base.data; for (let q = 0; q < fw * fh; q++) body[q] = bd[q * 4 + 3] > 0 ? 1 : 0; }
    // (a pixel of slack around it: the fish on screen is cross-faded and softened, so keep the trail off its rim)
    { const b2 = body.slice(); for (let y = 1; y < fh - 1; y++) for (let x = 1; x < fw - 1; x++) { const q = y * fw + x; if (!b2[q] && (b2[q - 1] || b2[q + 1] || b2[q - fw] || b2[q + fw])) body[q] = 1; } }
    for (let i = n; i >= 1; i--) {
      // thinner, and each afterimage loses its colour, greying and sinking into the space behind it the farther
      // back it is
      const k = i / n, o = 0.34 * (1 - i / (n + 1)), fade = 0.35 + 0.55 * k;
      // the same rippled frame as the fish (so its edges never peek out around it), a copy of it
      const d = new ImageData(new Uint8ClampedArray(base.data), fw, fh), a = d.data;
      const off = Math.round(reach * (i / n));             // art px behind the fish
      for (let y = 0; y < fh; y++) for (let x = 0; x < fw; x++) {
        const j = (y * fw + x) * 4;
        if (!a[j + 3]) continue;
        // only where the fish itself isn't: an afterimage shows behind it, never through or around its front
        const fxArt = x + off; if (fxArt < fw && body[(y * fw + fxArt)]) { a[j + 3] = 0; continue; }
        if (BAYER[(y & 3) * 4 + (x & 3)] >= o) { a[j + 3] = 0; continue; }
        const g = 0.3 * a[j] + 0.55 * a[j + 1] + 0.15 * a[j + 2];
        for (let c = 0; c < 3; c++) { const grey = a[j + c] + (g - a[j + c]) * Math.min(1, k * 1.2); a[j + c] = grey + (SPACE[c] - grey) * fade; }
        a[j + 3] = 255;
      }
      tx.putImageData(d, 0, 0);
      gx.drawImage(tmp, (fx / dpr) / scale - dir * off, PAD / scale);
    }
    ctx.save(); ctx.imageSmoothingEnabled = false;
    ctx.drawImage(ghost, 0, 0, ghost.width * scale * dpr, ghost.height * scale * dpr);
    ctx.restore();
    // the fish itself, a touch soft
    ctx.save(); ctx.filter = `blur(${0.45 * dpr}px)`; ctx.drawImage(wav, fx, fy); ctx.restore();
    waves(performance.now(), fx, fy, t);
    if (bz && bz.t0) buildPass(fx, fy);
  }

  // The first pass, built (?build). Over BZ_MS the frame as drawn is shown in characters (sampled from it each
  // draw, so they swim with it), cells landing through noise; then BZ_FADE crosses to the pixels. The box around the
  // fish drags out over the first half second
  let bz = BUILD_ON && build ? { t0: 0 } : null, bzDone = null;
  let BZ_MS = 1900, BZ_FADE = 650;                          // (build.js may hand its own, go({ ms, fade }))
  const realC = document.createElement('canvas'), rcx = realC.getContext('2d');
  const smallC = document.createElement('canvas'), scx = smallC.getContext('2d', { willReadFrequently: true });
  function buildPass(fx, fy) {
    const e = performance.now() - bz.t0;
    if (e > BZ_MS + BZ_FADE) { bz = null; bzDone?.(); return; }
    if (realC.width !== c.width || realC.height !== c.height) { realC.width = c.width; realC.height = c.height; }
    rcx.clearRect(0, 0, realC.width, realC.height); rcx.drawImage(c, 0, 0);
    const cw = Math.round(6 * dpr), ch = Math.round(10 * dpr), cols = Math.ceil(c.width / cw), rows = Math.ceil(c.height / ch);
    if (smallC.width !== cols || smallC.height !== rows) { smallC.width = cols; smallC.height = rows; }
    scx.clearRect(0, 0, cols, rows); scx.drawImage(c, 0, 0, cols, rows);
    const px = scx.getImageData(0, 0, cols, rows).data;
    const p = Math.min(1, e / BZ_MS) * 1.15, q = Math.max(0, Math.min(1, (e - BZ_MS) / BZ_FADE));
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.save(); ctx.globalAlpha = 1 - q;
    ctx.font = `800 ${Math.round(ch * 1.05)}px ui-monospace, "SF Mono", Menlo, monospace`; ctx.textBaseline = 'top';
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const o = (j * cols + i) * 4; if (px[o + 3] < 70) continue;
      const rank = bzRank(i, j); if (rank > p) continue;
      if (rank > p - 0.15) { ctx.fillStyle = 'rgb(157,246,255)'; ctx.fillText(BZ_NOISE[(Math.random() * BZ_NOISE.length) | 0], i * cw, j * ch); continue; }
      const R = px[o], G = px[o + 1], B = px[o + 2], L = (0.299 * R + 0.587 * G + 0.114 * B) / 255, A = px[o + 3] / 255;
      ctx.fillStyle = `rgb(${bzLift(R)},${bzLift(G)},${bzLift(B)})`;
      ctx.fillText(BZ_RAMP[Math.min(BZ_RAMP.length - 1, Math.round(2 + A * A * (3 + L * 5)))], i * cw, j * ch);
    }
    ctx.restore();
    if (q > 0) { ctx.save(); ctx.globalAlpha = q; ctx.drawImage(realC, 0, 0); ctx.restore(); }
    const k = Math.min(1, e / 520), ease = 1 - Math.pow(1 - k, 3), bw = w * dpr * ease, bh = h * dpr * ease, hs = 7 * dpr;
    ctx.save(); ctx.globalAlpha = 1 - q; ctx.strokeStyle = 'rgb(0,214,236)'; ctx.lineWidth = dpr;
    ctx.strokeRect(fx + dpr / 2, fy + dpr / 2, bw, bh);
    for (const [hx, hy] of [[fx, fy], [fx + bw, fy], [fx, fy + bh], [fx + bw, fy + bh]]) {
      ctx.fillStyle = '#0c0a14'; ctx.fillRect(hx - hs / 2, hy - hs / 2, hs, hs); ctx.strokeRect(hx - hs / 2, hy - hs / 2, hs, hs);
    }
    const tag = `${Math.round(bw / dpr)} × ${Math.round(bh / dpr)}`;
    ctx.font = `600 ${11 * dpr}px ui-monospace, "SF Mono", Menlo, monospace`; ctx.textBaseline = 'top';
    const tw = ctx.measureText(tag).width + 12 * dpr, ty = fy + bh + 8 * dpr;   // (on the lion's head side: the one on screen)
    ctx.fillStyle = 'rgb(0,214,236)'; ctx.fillRect(fx, ty, tw, 16 * dpr); ctx.fillStyle = '#000';
    if (cur && cur.ltr) { ctx.translate(fx + tw, 0); ctx.scale(-1, 1); ctx.fillText(tag, 6 * dpr, ty + 2 * dpr); }   // (the element's flipped)
    else ctx.fillText(tag, fx + 6 * dpr, ty + 2 * dpr);
    ctx.restore();
  }

  // the magic touch's wave across their bodies: a slow front racing out from the touch over their rippled silhouette
  // (`body`), uncovering their original colours through the world's 4x4 dither, a warm glow riding the front; behind it
  // the colour lingers, then dithers back to the space grade
  const tB = document.createElement('canvas'); tB.width = fw; tB.height = fh; const tbx = tB.getContext('2d', { willReadFrequently: true });
  const tG = document.createElement('canvas'); tG.width = fw; tG.height = fh; const tgx = tG.getContext('2d');
  const mB = tbx.createImageData(fw, fh), mG = tgx.createImageData(fw, fh);
  function waves(now, fx, fy, t) {
    for (let i = touches.length - 1; i >= 0; i--) if ((now - touches[i].t0) / 1000 > touches[i].life) touches.splice(i, 1);
    if (!touches.length) return;
    const cell = scale * dpr;
    // the original colours, this frame: the same slowed cross-fade and water ripple as the fish on screen
    const p = t * swimFps, f0 = Math.floor(p) % meta.frames, f1 = (f0 + 1) % meta.frames, xa = p - Math.floor(p);
    const paint = (g) => { g.clearRect(0, 0, fw, fh); g.globalAlpha = 1;
      for (let y = 0; y < fh; y++) g.drawImage(bright, f0 * fw, y, fw, 1, Math.round(ripple(y, t)), y, fw, 1);
      g.globalAlpha = xa; for (let y = 0; y < fh; y++) g.drawImage(bright, f1 * fw, y, fw, 1, Math.round(ripple(y, t)), y, fw, 1); g.globalAlpha = 1; };
    const rv = mB.data, gv = mG.data; rv.fill(0); gv.fill(0);
    for (let y = 0; y < fh; y++) for (let x = 0; x < fw; x++) {
      const j = y * fw + x; if (!body[j]) continue;
      let cov = 0, glow = 0;
      for (const q of touches) {
        const age = (now - q.t0) / 1000, R = age * q.v, d = Math.hypot(x - q.ax, y - q.ay);
        const hold = age < q.life * 0.6 ? 1 : 1 - Math.pow((age - q.life * 0.6) / (q.life * 0.4), 1.3);
        const band = Math.exp(-(((d - R) / q.w) ** 2));
        cov = Math.max(cov, (d < R ? 0.95 * Math.exp(-(R - d) / 90) : 0) * hold + band * hold);
        glow = Math.max(glow, band * hold);
      }
      const th = BAYER[(y & 3) * 4 + (x & 3)];
      if (cov > th * 0.95) rv[j * 4 + 3] = 255;
      if (glow * 0.8 > th) gv[j * 4 + 3] = 255;
    }
    // the colours through the mask (a mask canvas, destination-in), drawn crisp on the art grid
    paint(tbx); maskInto(tbx, mB); ctx.save(); ctx.imageSmoothingEnabled = false; ctx.drawImage(tB, fx, fy, fw * cell, fh * cell);
    paint(tgx); maskInto(tgx, mG); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.5; ctx.drawImage(tG, fx, fy, fw * cell, fh * cell);
    ctx.restore();
  }
  const mc = document.createElement('canvas'); mc.width = fw; mc.height = fh; const mcx = mc.getContext('2d');
  function maskInto(g, m) { mcx.putImageData(m, 0, 0); g.globalCompositeOperation = 'destination-in'; g.drawImage(mc, 0, 0); g.globalCompositeOperation = 'source-over'; }
  // where on them a pointer is (art px of the fish as drawn, facing left), or null: their own pixels, a little slack
  // (the box is worked out from where the step just put the canvas, the same box getBoundingClientRect gave (the
  // rotated canvas's bounds), without making the browser lay the page out every frame)
  function hit(px, py) {
    if (!cur || !pos) return null;
    const a = Math.abs(pos.tilt) * Math.PI / 180, bw = CW * Math.cos(a) + CH * Math.sin(a), bh = CW * Math.sin(a) + CH * Math.cos(a);
    const rc = { left: pos.x + CW / 2 - bw / 2 - scrollX, top: pos.y + CH / 2 - bh / 2 - scrollY, width: bw, height: bh };
    let u = (px - rc.left) / rc.width; const v = (py - rc.top) / rc.height;
    if (u < 0 || v < 0 || u > 1 || v > 1) return null;
    if (cur.ltr) u = 1 - u;
    const ax = Math.floor((u * CW) / scale), ay = Math.floor((v * CH - PAD) / scale);
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
      const x = ax + dx, y = ay + dy; if (x >= 0 && y >= 0 && x < fw && y < fh && body[y * fw + x]) return [ax, ay];
    }
    return null;
  }
  function touch(px, py, at, big) {
    touches.push({ ax: at[0], ay: at[1], t0: performance.now(), big, v: big ? 46 : 36, w: big ? 9 : 7, life: big ? 6.5 : 5 });
    if (touches.length > 5) touches.shift();
    lastTouch = performance.now(); excite = big ? 1.6 : 1;
    const x = (px + scrollX) / scale, y = (py + scrollY - dustTop) / scale;
    rings.push({ x, y, age: 0, big }); if (rings.length > 4) rings.shift();
    for (let i = 0; i < (big ? 28 : 12); i++) {
      const a = Math.random() * 6.283, sp = rand(8, big ? 26 : 18), spark = Math.random() < 0.6;
      motes.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 3, age: 0, life: rand(1.4, 2.6), spark,
        col: WARM[(Math.random() * WARM.length) | 0], ph: rand(0, 6.28), big: !spark && Math.random() < 0.3 });
    }
    if (!dustOn) { dustOn = true; dust.style.display = ''; dLast = performance.now(); requestAnimationFrame(dustTick); }
  }
  // hover (checked every frame too, since they swim under a still cursor) and click; the cursor turns to a hand on them
  const plain = (el) => !(el && el.closest && el.closest('a, button, input, textarea, select, label'));
  function checkHover() {
    const at = ptr && hit(ptr.x, ptr.y), now = performance.now();
    if (at && (!hovering || now - lastTouch > 2800)) touch(ptr.x, ptr.y, at, false);
    hovering = !!at;
    const want = at && plain(ptr.el) ? 'pointer' : '';
    if (document.documentElement.style.cursor !== want) document.documentElement.style.cursor = want;
  }
  addEventListener('pointermove', (e) => { ptr = { x: e.clientX, y: e.clientY, el: e.target }; }, { passive: true });
  addEventListener('pointerleave', () => { ptr = null; }, { passive: true });
  addEventListener('pointerdown', (e) => { const at = hit(e.clientX, e.clientY); if (at) touch(e.clientX, e.clientY, at, true); }, { passive: true });

  // enter (with the build): build.js's 7th step sends this pass. It starts with them already in the window, near its
  // right edge and at a height you can see, so they build at once. enter 'swim' (the phone, build: false): the same
  // height you can see, but from just outside the edge, so it swims in
  function fly(enter = false) {
    const ltr = passes++ % 2 === 1;                         // right to left, then left to right, in turn
    const dir = ltr ? 1 : -1;                               // in the canvas, a right-heading fish is drawn flipped
    // a height in the page's upper zone: the first pass in the hero, then anywhere from the hero to the clouds
    const [z0, z1, skip] = zone(), first = passes === 1;
    let y0 = enter ? scrollY + rand(0.22, 0.5) * innerHeight : first ? rand(0.18, 0.55) * innerHeight : rand(z0, z1);
    if (!first && skip && y0 > skip[0] && y0 < skip[1]) {
      const a = Math.max(0, skip[0] - z0), b = Math.max(0, z1 - skip[1]);
      y0 = rand(0, a + b) < a ? rand(z0, skip[0]) : rand(skip[1], Math.max(skip[1], z1));
    }
    const rise = rand(-0.08, 0.08) * innerHeight;
    const lowest = floor() - h - 24 - Math.max(0, rise);    // (its lowest point, bob, drift and tilt and all, at the floor)
    if (lowest < 0) { passes--; schedule(); return; }        // (no room above the floor on this page: no pass this time)
    y0 = Math.max(Math.min(innerHeight * 0.1, lowest), Math.min(y0, lowest));
    const dur = (review ? 16 : seconds * rand(0.8, 1.25)) * (innerWidth + CW) / 1500;   // a little faster or slower each time
    const speedPx = (innerWidth + CW) / dur;               // CSS px a second
    const t0 = performance.now() - (enter === true ? ((w + 40) / (innerWidth + CW)) * dur * 1000 : 0);
    c.style.display = '';
    // the dust's band: the pass's whole height, with room for the dust to drift down after it
    const dTop = Math.min(y0, y0 + rise) - 40;
    motes = []; dustBand(dTop, Math.max(h, Math.min(h + Math.abs(rise) + 220, floor() - dTop))); dust.style.display = '';
    flying = true; let tLast = 0, drawn = -1e9;
    if (!dustOn) { dustOn = true; dLast = performance.now(); requestAnimationFrame(dustTick); }
    const step = (now) => {
      const t = (now - t0) / 1000, k = t / dur;
      if (k >= 1) { c.style.display = 'none'; flying = false; cur = null; checkHover(); schedule(); return; }
      const x = ltr ? -CW + k * (innerWidth + CW) : innerWidth - k * (innerWidth + CW);
      const bob = Math.sin(t * 0.9) * 14, tilt = Math.cos(t * 0.9) * 3.2;   // slow and deep, nose following the bob
      const y = y0 + rise * k + bob;
      // it swims in the page, so while it's off screen (you've scrolled past its pass) it keeps its course but isn't
      // drawn and sheds no dust: drawing it, with its afterimages, is the heavy part
      const seen = y - PAD < scrollY + innerHeight + 200 && y + h + PAD > scrollY - 200;
      // (with the build, the fish builds on the first pass you see, once half of it is in the window; till then it's
      // not drawn and sheds no dust)
      if (bz && !bz.t0 && (ltr ? x + CW - w * 0.5 > 0 : x < innerWidth - w * 0.5)
          && y + h * 0.5 > scrollY && y + h * 0.5 < scrollY + innerHeight) bz.t0 = now;
      const waiting = !!bz && !bz.t0;
      // (its picture, with the afterimages, is redrawn at most 30 times a second; the glide itself runs every frame)
      if (seen && now - drawn >= 30) { drawn = now; draw(t, -1, speedPx); }   // drawn facing left; the element flips for right-heading
      // fairy dust off the lion + fish (~160 specks and sparkles a second)
      const fdt = Math.min(0.05, t - tLast); tLast = t;
      excite = Math.max(0, excite - fdt * 0.5);
      if (seen && !waiting) shed(Math.round((160 + excite * 260) * fdt + Math.random() * 0.5), ltr ? x + CW - w : x, y, ltr, ltr ? 1 : -1);
      c.style.transform = `translate(${x}px, ${y - PAD}px) rotate(${(ltr ? -1 : 1) * -tilt}deg)${ltr ? ' scaleX(-1)' : ''}`;
      pos = { x, y: y - PAD, tilt }; cur = { ltr }; checkHover();
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  // the first one comes quickly (4 s), then they're much more random: sometimes soon after, sometimes a long while,
  // never on a beat
  function gap() {
    if (gaps) return rand(gaps[0], gaps[1]);
    const r = Math.random();
    return r < 0.35 ? rand(6, 18) : r < 0.75 ? rand(22, 55) : rand(60, 140);
  }
  function schedule() { setTimeout(() => (document.hidden || idle?.() ? schedule() : fly()), (review ? rand(1, 2) : gap()) * 1000); }
  let passes = 0;
  if (BUILD_ON) {
    // (build.js says when; it resolves once they're built, or 7 s on whatever happened. 45 s on with no word, the
    // first pass goes anyway)
    (window.mrzooBuild ||= {}).fish = { go: ({ ms, fade } = {}) => new Promise((res) => {
      if (ms) BZ_MS = ms; if (fade) BZ_FADE = fade;
      bzDone = res; setTimeout(res, 7000);
      if (!passes) { fly(build ? true : 'swim'); if (!build) setTimeout(res, 900); } else if (!bz) res();
    }) };
    setTimeout(() => { if (!passes) fly(); }, 45000);
    setTimeout(() => { if (!passes && !document.documentElement.classList.contains('bz-run')) fly(); }, 4000);   // (build.js isn't running)
  } else setTimeout(fly, (review ? 0.5 : first) * 1000);
}
