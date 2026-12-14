// build.js — the Mr. Zoo page builds itself as it loads and scrolls, like a design tool drawing the layout: boxes
// dragged out from a crosshair with a live W × H tag, guides flashing on their edges, the real element swept in; text
// typed with a magenta block cursor (decode.js); the sign's and the planet's cells landing through noise; the demo
// first as ASCII made from its own first frame, then the film itself.
// Order: 1 background (a blank page dithering away from the top, blue guides crossing on the big stars as the front
// reaches them), 2 planet, 3 headline, 4 download box, 5 menu, 6 BFD sign, 7 lion and fish, 8 "Introducing Mr. Zoo."
// and its lines, 9 its demo, 10 "Capture GIFs w/ a Lion" and its line, then its demo, 11 "What Makes Mr. Zoo so
// Mint?", then Video Downloader's window and Gif Capture's sliding out from behind it. Each step waits for the one
// before; demos and headings also wait until they are on screen (or already scrolled past: then they just show).
// The city builds on its own, further down the page.
// The parts it builds are hidden (html.build-on) until it gets to them. html.bz-run marks it as running; should
// anything here throw, bail() shows whatever is still hidden.
import { writeOn } from '/mrzoo/decode.js';

document.documentElement.classList.add('bz-run');
const CYAN = 'rgb(0,214,236)';
// The build's pace: every designed time below is scaled by K (smaller is faster); nap() is a designed pause,
// sleep() a plain one. The top's steps overlap (see the end).
const K = 0.4;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const nap = (ms) => sleep(ms * K);
const $ = (s) => document.querySelector(s);
const page = (el) => { const r = el.getBoundingClientRect(); return { x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height }; };
const shown = (el) => el && el.classList.add('bz-done');

const layer = document.createElement('div');
layer.className = 'bz-layer'; layer.setAttribute('aria-hidden', 'true');
document.body.appendChild(layer);

// a box dragged out from its top-left corner: a crosshair at the moving corner, the size tag counting up, corner
// handles; guides flash along its left and top edges as it lands. Resolves with the box (fade it when done with it)
function box(r, ms = 480) {
  ms *= K;
  const b = document.createElement('div');
  b.className = 'bz-box';
  Object.assign(b.style, { left: `${r.x}px`, top: `${r.y}px`, width: '0px', height: '0px' });
  b.innerHTML = '<i class="bz-h tl"></i><i class="bz-h tr"></i><i class="bz-h bl"></i><i class="bz-h br"></i><b class="bz-tag"></b><s class="bz-x"></s>';
  layer.appendChild(b);
  const tag = b.querySelector('.bz-tag'), t0 = performance.now(), ease = (t) => 1 - Math.pow(1 - t, 3);
  return new Promise((res) => {
    const step = (now) => {
      const k = ease(Math.min(1, (now - t0) / ms)), w = r.w * k, h = r.h * k;
      b.style.width = `${w}px`; b.style.height = `${h}px`;
      tag.textContent = `${Math.round(w)} × ${Math.round(h)}`;
      if (k < 1) requestAnimationFrame(step);
      else { b.classList.add('landed'); guides(r); res(b); }
    };
    requestAnimationFrame(step);
  });
}
function guides(r) {
  const lines = [['v', { left: `${r.x}px`, top: `${r.y - 360}px`, height: `${r.h + 720}px` }],
    ['h', { left: `${r.x - 520}px`, top: `${r.y}px`, width: `${r.w + 1040}px` }]];
  for (const [kind, at] of lines) {
    const g = document.createElement('div');
    g.className = `bz-guide ${kind}`; Object.assign(g.style, at); layer.appendChild(g);
    g.animate([{ opacity: 0.9 }, { opacity: 0 }], { duration: 750 * K, easing: 'ease-out', fill: 'forwards' }).finished.then(() => g.remove());
  }
}
const fade = (el, delay = 0, ms = 380) =>
  el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: ms * K, delay: delay * K, fill: 'forwards' }).finished.then(() => el.remove());
// the real thing, swept in from the top inside its box
function sweep(el, ms = 360) {
  shown(el);
  return el.animate([{ clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)' }],
    { duration: ms * K, easing: 'cubic-bezier(.3,.7,.2,1)' }).finished;
}
// typed in with the magenta block cursor (decode.js); resolves when the last letter lands
// (decode.js's own pace, ~1.3 s a line, scaled by K)
function type(el, opts = {}) {
  if (!el) return Promise.resolve();
  shown(el);
  const n = Math.max(1, el.textContent.replace(/\s+/g, '').length);
  return sleep(writeOn(el, { ...opts, step: (opts.step ?? Math.max(16, Math.min(38, 1300 / n))) * K }));
}

// ---- the demo: two windows drawn as boxes, then the frame in ASCII (its own first frame, read from the poster), then
// the film itself from its first frame. The windows' places in the frame (its first frame, measured at 1920 x 1476):
// YouTube, then the app
const FRAME_W = 1920;
const WINDOWS = [[52, 40, 1202, 966], [922, 300, 1800, 620]];   // (the app at 88%, from y 300)
// (loop 2, the GIF demo: YouTube, Slides, Mr. Zoo, back to front)
const WINDOWS2 = [[40, 150, 768, 752], [470, 660, 1771, 1432], [820, 84, 1818, 448]];
async function demo(video, windows = WINDOWS, cap = $('.hype-cap')) {
  // (the phone page's loops are their own renders, so they carry their frame's width and window boxes:
  // data-frame-w, data-windows)
  if (video.dataset.windows) { try { windows = JSON.parse(video.dataset.windows); } catch { /* the defaults */ } }
  const r = page(video), k = r.w / (+video.dataset.frameW || FRAME_W);
  video.pause();
  const boxes = await Promise.all(windows.map(([x0, y0, x1, y1], i) =>
    nap(i * 170).then(() => box({ x: r.x + x0 * k, y: r.y + y0 * k, w: (x1 - x0) * k, h: (y1 - y0) * k }, 520))));
  const art = await ascii(video.getAttribute('poster'), r, 1100 * K);
  try { video.currentTime = 0; } catch { /* not seekable yet: it starts where it is */ }
  shown(video); if (video.inView !== false) video.play().catch(() => {});   // (not if it's been scrolled past meanwhile)
  if (cap) type(cap, { step: 30 });                         // ("video encoding" under the first, "GIF capture" the second)
  video.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 520 * K, easing: 'ease-out' });
  boxes.forEach((b) => fade(b, 120));
  if (art) fade(art, 160, 520);
}
// the poster in characters, cell by cell: rows land top to bottom with a scatter, each cell flickering through noise
// in the headline's cyan before it settles on its character, in its own colour (lifted, so the dark app still reads)
async function ascii(src, r, ms) {
  const img = new Image();
  img.crossOrigin = 'anonymous'; img.src = src;
  try { await img.decode(); } catch { return null; }
  const cw = 6, ch = 11, cols = Math.ceil(r.w / cw), rows = Math.ceil(r.h / ch);
  const s = document.createElement('canvas'); s.width = cols; s.height = rows;
  const sx = s.getContext('2d', { willReadFrequently: true });
  sx.drawImage(img, 0, 0, cols, rows);
  let px; try { px = sx.getImageData(0, 0, cols, rows).data; } catch { return null; }   // (no CORS: skip the ASCII)
  const c = document.createElement('canvas'), dpr = Math.min(2, devicePixelRatio || 1);
  c.className = 'bz-ascii'; c.width = Math.round(r.w * dpr); c.height = Math.round(r.h * dpr);
  Object.assign(c.style, { left: `${r.x}px`, top: `${r.y}px`, width: `${r.w}px`, height: `${r.h}px` });
  layer.appendChild(c);
  const x = c.getContext('2d'); x.scale(dpr, dpr);
  x.font = `600 ${ch - 2}px ui-monospace, "SF Mono", Menlo, monospace`; x.textBaseline = 'top';
  const RAMP = ' .:-=+*#%@', NOISE = '%#@:+=*<>/\\', lift = (v) => Math.round(64 + v * 0.78), cells = [];
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const q = (j * cols + i) * 4; if (px[q + 3] < 60) continue;
    const R = px[q], G = px[q + 1], B = px[q + 2], L = (0.299 * R + 0.587 * G + 0.114 * B) / 255;
    cells.push({ x: i * cw, y: j * ch, chr: RAMP[Math.min(RAMP.length - 1, 1 + Math.floor(L * (RAMP.length - 1)))],
      col: `rgb(${lift(R)},${lift(G)},${lift(B)})`, t: (j / rows) * 0.72 + Math.random() * 0.28 });
  }
  cells.sort((a, b) => a.t - b.t);
  const t0 = performance.now(), EDGE = 0.1;
  let next = 0, live = [];
  await new Promise((res) => {
    const step = (now) => {
      const p = Math.min(1, (now - t0) / ms) * (1 + EDGE);
      while (next < cells.length && cells[next].t <= p) live.push(cells[next++]);
      const still = [];
      for (const q of live) {
        x.clearRect(q.x, q.y, cw, ch);
        if (p - q.t >= EDGE) { x.fillStyle = q.col; x.fillText(q.chr, q.x, q.y); }
        else { x.fillStyle = CYAN; x.fillText(NOISE[(Math.random() * NOISE.length) | 0], q.x, q.y); still.push(q); }
      }
      live = still;
      if (p < 1 + EDGE || live.length) requestAnimationFrame(step); else res();
    };
    requestAnimationFrame(step);
  });
  return c;
}

// ---- the background. A blank page (the ground colour) laid over the sky, the stars and the nebula on the world's own
// pixel grid, under the planet. A front runs down the whole page from the top, a screen every SCREEN ms; each row it
// reaches dithers away (the 8x8 Bayer order, a little scatter) over DUR. Scrolled ahead of the front, the rows on
// screen start as they come on, in a sweep down the screen. As the front reaches each big star, blue guides cross
// on it
const BAYER8 = [0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36, 14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54, 22,
  3, 35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25, 15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29, 53, 21];
const scatter = (x, y) => { const v = Math.sin(x * 91.7 + y * 47.3) * 9631.17; return v - Math.floor(v); };
const worldOn = async () => { const w = document.getElementById('world'); for (let i = 0; i < 100 && !w?.classList.contains('on'); i++) await sleep(100); return w; };
const SCREEN = 3400 * K, DUR = 1600 * K;
function space() {
  let firstDone = null;
  const firstScreen = new Promise((r) => (firstDone = r));
  (async () => {
    const root = await worldOn(); if (!root) { firstDone(); return; }
    const cover = document.createElement('canvas'), cx = cover.getContext('2d');
    cover.className = 'bz-space'; cover.setAttribute('aria-hidden', 'true');
    const GROUND = [0, 0, 0];                                 // (full black)
    let s = 1, cols = 0, rows = 0, img = null, start = new Float64Array(0);   // start[y]: 0 waiting, > 0 when it began, -1 gone
    function make() {
      const old = start, oldS = s;
      s = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--world-s')) || innerWidth / 384;
      cols = Math.ceil(root.clientWidth / s); rows = Math.ceil(Math.max(root.clientHeight, document.documentElement.scrollHeight) / s);
      cover.width = cols; cover.height = rows;
      Object.assign(cover.style, { width: `${cols * s}px`, height: `${rows * s}px` });
      img = cx.createImageData(cols, rows); start = new Float64Array(rows);
      const d = img.data;
      for (let y = 0; y < rows; y++) {
        const was = old.length ? old[Math.min(old.length - 1, Math.floor((y * s) / oldS))] : 0;
        if (was === -1) { start[y] = -1; continue; }                // (a resize keeps what's built)
        if (was > 0) start[y] = was;
        for (let x = 0; x < cols; x++) { const o = (y * cols + x) * 4; d[o] = GROUND[0]; d[o + 1] = GROUND[1]; d[o + 2] = GROUND[2]; d[o + 3] = 255; }
      }
      cx.putImageData(img, 0, 0);
    }
    make(); root.appendChild(cover);
    const stars = starGuides(root);
    // (the planet starts once the front is a third of the way down the first screen, not at its bottom)
    const speed = innerHeight / SCREEN, firstBottom = scrollY + innerHeight / 3;   // (CSS px a ms)
    let t0 = 0, raf = 0;
    const frame = (now) => {
      raf = 0;
      if (!t0) t0 = now;
      const front = (now - t0) * speed;                       // how far down the page the front has come
      if (firstDone && front >= firstBottom) { firstDone(); firstDone = null; }
      const ahead = front < scrollY;                          // (scrolled past the front: what's on screen starts now)
      const d = img.data;
      let lo = rows, hi = -1, left = 0;
      for (let y = 0; y < rows; y++) {
        let st = start[y]; if (st === -1) continue;
        left++;
        if (st === 0) {
          const top = y * s;
          if (top <= front) st = start[y] = t0 + top / speed;
          else if (ahead && top < scrollY + innerHeight) st = start[y] = now + ((top - scrollY) / innerHeight) * 1400 * K;
          else continue;
        }
        const p = (now - st) / DUR; if (p < 0) continue;
        lo = Math.min(lo, y); hi = Math.max(hi, y);
        const done = p >= 1.02;
        for (let x = 0; x < cols; x++) {
          const o = (y * cols + x) * 4;
          if (d[o + 3] && (done || p > (BAYER8[(y & 7) * 8 + (x & 7)] / 64) * 0.85 + scatter(x, y) * 0.15)) d[o + 3] = 0;
        }
        if (done) start[y] = -1;
      }
      if (hi >= lo) cx.putImageData(img, 0, 0, 0, lo, cols, hi - lo + 1);
      stars?.tick(front);
      if (!left) { cover.remove(); document.documentElement.classList.add('bz-ground'); stars?.end(); removeEventListener('resize', remake); removeEventListener('mrzoo:layout', remake); firstDone?.(); return; }
      raf = requestAnimationFrame(frame);
    };
    const remake = () => { make(); if (!raf) raf = requestAnimationFrame(frame); };
    addEventListener('resize', remake); addEventListener('mrzoo:layout', remake);
    raf = requestAnimationFrame(frame);
  })();
  return { firstScreen };
}
// the guides: a layer that rides with the stars (their canvas's own place and scroll animation, copied), over the
// blank page. Each big star the front reaches (on screen) gets a crosshair box, a guide across the page and one down
// through it, drawn out from the star, and its spot in a tag; the star holds lit (world.js) while they're on it
function starGuides(root) {
  const sc = root.querySelector('canvas[data-layer="stars"]'), all = sc?._stars;
  if (!all) return null;
  const big = all.filter((q) => q.big), seen = new Set(), lit = (sc._lit ||= new Set());
  const wrap = document.createElement('div');
  wrap.className = 'bz-stars'; wrap.setAttribute('aria-hidden', 'true');
  const KEYS = ['left', 'top', 'width', 'height', 'transform', 'animationName', 'animationDuration', 'animationTimingFunction', 'animationFillMode', 'animationTimeline'];
  const sync = () => { for (const k of KEYS) if (wrap.style[k] !== sc.style[k]) wrap.style[k] = sc.style[k]; };
  sync(); root.appendChild(wrap);
  let live = 0;
  const spots = [];                                          // (the marks up now: a star crowding one is skipped, so tags don't stack)
  const el = (cls, at) => { const e = document.createElement('i'); e.className = cls; Object.assign(e.style, at); wrap.appendChild(e); return e; };
  function mark(q, k, pageY) {
    const x = (q.x + 0.5) * k, y = (q.y + 0.5) * k, vh = innerHeight;
    const spot = { x, y }; spots.push(spot);
    live++; lit.add(q);
    const h = el('bz-sg h', { top: `${Math.round(y)}px`, transformOrigin: `${x}px 0` });
    const v = el('bz-sg v', { left: `${Math.round(x)}px`, top: `${Math.round(y - vh * 0.6)}px`, height: `${Math.round(vh * 1.2)}px` });
    const box = el('bz-sx', { left: `${Math.round(x)}px`, top: `${Math.round(y)}px` });
    const tag = el('bz-st', { left: `${Math.round(x)}px`, top: `${Math.round(y)}px` });
    tag.textContent = `X ${Math.round(x)}  Y ${Math.round(pageY)}`;
    const ease = 'cubic-bezier(.2,.7,.2,1)';
    h.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: 700 * K, easing: ease });
    v.animate([{ transform: 'scaleY(0)' }, { transform: 'scaleY(1)' }], { duration: 700 * K, easing: ease });
    box.animate([{ transform: 'scale(2.4)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], { duration: 320 * K, easing: ease });
    tag.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200 * K, delay: 260 * K, fill: 'backwards' });
    Promise.all([h, v, box, tag].map((e) => e.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 650 * K, delay: 1900 * K, fill: 'forwards' }).finished))
      .then(() => { [h, v, box, tag].forEach((e) => e.remove()); lit.delete(q); live--; spots.splice(spots.indexOf(spot), 1); });
  }
  let ending = false;
  return {
    tick(front) {
      sync();
      const r = wrap.getBoundingClientRect(), k = r.width / sc.width;   // (CSS px per star pixel)
      for (const q of big) {
        if (seen.has(q)) continue;
        const pageY = r.top + scrollY + (q.y + 0.5) * k;
        if (pageY > front) continue;
        seen.add(q);
        const x = (q.x + 0.5) * k, y = (q.y + 0.5) * k;
        if (spots.some((o) => Math.abs(o.x - x) < 110 && Math.abs(o.y - y) < 34)) continue;
        if (pageY > scrollY - 40 && pageY < scrollY + innerHeight + 40) mark(q, k, pageY);
      }
    },
    end() { if (ending) return; ending = true; const gone = () => (live ? setTimeout(gone, 400) : wrap.remove()); gone(); },
  };
}

// ---- 2-5: the headline, the download box, the menu, the BFD sign
const headline = () => type($('.headline'));
async function email() {
  const bar = $('#gate-top .gate-bar');
  if (bar) { const b = await box(page(bar), 460); await sweep(bar, 320); fade(b, 160); }
  // (the phone page: the button sits outside the bar, under it, so it gets its own small box)
  const go = $('#gate-top > .gate-go');
  if (go) { const b = await box(page(go), 300); await sweep(go, 240); fade(b, 160); }
  await type($('#gate-top .gate-req'), { step: 14 });
  // (not waited for, so the menu never waits on it; should it fail, it shows as it is, the rest of the build untouched)
  have().catch((e) => { console.error('[mrzoo build]', e); document.querySelectorAll('#gate-top-have .gate-have-q, #gate-top-have .gate-have-go').forEach(shown); });
}
// (desktop only) the line under the Mac line: the question typed like the Mac line, then its button (never typed:
// decode.js rebuilds what it types into spans, and that would take the button)
async function have() {
  const q = $('#gate-top-have .gate-have-q'), go = $('#gate-top-have .gate-have-go');
  if (!q || !go) return;
  await type(q, { step: 14 });
  shown(go);
  go.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260 * K, easing: 'ease-out' });
}
async function menu() {
  const xx = $('.top .brand .xx'), name = $('.top .brand > span:last-child'), tag = $('.top .top-tag');
  if (xx) { shown(xx); xx.animate([{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)' }], { duration: 420 * K, easing: 'steps(6, end)' }); }
  const a = type(name, { step: 40 });
  await nap(160);
  await Promise.all([a, type(tag, { step: 16 })]);
}
async function sign() {
  const el = $('.bfd-hero'); if (!el) return;
  const b = await box(page(el), 520);
  await customElements.whenDefined('bfd-icon');
  await el.buildIn?.(1500 * K);
  fade(b);
}
// ---- 6, 7: the planet builds its characters (planet.js) inside a box; the lion on the fish fly in and build (fish.js)
async function planet() {
  for (let i = 0; i < 80 && !window.mrzooBuild?.planet; i++) await sleep(100);
  const api = window.mrzooBuild?.planet, el = $('[data-layer="planet"]');
  if (!api || !el) return;
  const b = await box(page(el), 560);
  api.buildIn(1900 * K);
  nap(1950).then(() => fade(b));                             // (the headline doesn't wait for its cells to land)
  await nap(350);
}
async function fish() {
  for (let i = 0; i < 80 && !window.mrzooBuild?.fish; i++) await sleep(100);
  await window.mrzooBuild?.fish?.go({ ms: 1900 * K, fade: 650 * K });
}
// ---- 9: "Introducing Mr. Zoo." typed, then its line; 10: "Capture GIFs w/ a Lion" the same
async function intro() {
  await type($('.hype-h'));
  for (const p of document.querySelectorAll('.hype-copy .hype-p')) await type(p, { step: 14 });   // (its three paragraphs)
}
async function gifs() {
  await type($('.gifs-h'));
  await type($('.gifs-p'), { step: 14 });
}
// ---- 11: "What Makes Mr. Zoo so Mint?" typed; then Video Downloader's window dragged out as a box and swept in, and
// Gif Capture's sliding out from behind it to its place (beside it, or under it on a narrow screen)
async function faq() {
  const h = $('.faq-h');
  await (gone(h) ? now(h) : type(h));
  const [vid, gif] = document.querySelectorAll('.faq-box');
  if (!vid) return;
  await whenSeen(vid, 0.2);
  if (gone(vid)) { now(vid, gif); return; }
  await nap(150);
  const b = await box(page(vid), 520);
  await sweep(vid, 420);
  fade(b, 120);
  if (!gif) return;
  await whenSeen(gif, 0.1);                                  // (stacked on a phone, its spot is under the screen: it waits for it)
  if (gone(gif)) { now(gif); return; }
  const a = vid.getBoundingClientRect(), g = gif.getBoundingClientRect();
  shown(gif);
  await gif.animate([{ transform: `translate(${a.left - g.left}px, ${a.top - g.top}px)` }, { transform: 'none' }],
    { duration: 1800 * K, easing: 'cubic-bezier(.3,.7,.2,1)' }).finished;
}

// ---- the city. Nothing starts until the bottom of the B in "Be Brave" is in the viewport.
// Until then the lot is empty (html.bz-city-wait: the structures clipped away; the haze, smoke, craft and the street's
// reflection see-through). Then the city, flattened on the world's art grid, is cut into rectangles along its own
// straightest lines (a guillotine cut: each rectangle split where a line runs furthest across it — building edges,
// floor lines, billboard frames), the biggest first. The leaves that make up 80% of the city get boxes, and so do
// their parents: level by level, the major rectangles first, each level sweeping the other way (top left to bottom
// right, then back), every box dragged out from the sweep's side with blue nodes at its corners (its size tagged on
// the big ones), the cut that made it flashing across as a guideline. Every box hugs the shape inside it (trimmed
// to its pixels, so the skyline's towers get boxed out one by one); the big ones only frame; a shape's box (a building
// or sign sized piece: under 4.5% of the city's pixels, or a leaf) landing sweeps its true colours in from the same
// side with a flash, and the smaller boxes after it box out the detail in it. Boxes are stroked outlines only: no
// fills before a shape's own colours. The last 20% (the smallest pieces) land together at the end; then the real
// layers take over and the atmosphere fades in. ~5 s. Its own pace, not K
const STRUCTURES = ['sky-l1', 'sky-l2', 'sky-l3', 'train-high', 'train', 'sign', 'lionsit', 'street'];
const B_BOTTOM = 136 / 208;                                  // (the B of "Be Brave": its bowl ends at row 136 of the sign's 208)
const BLUE = 'rgb(13,153,255)';
document.documentElement.classList.add('bz-city-wait');
function cityWhen() {
  return new Promise((res) => {
    const ok = () => {
      const sign = document.querySelector('#world [data-layer="sign"]'), r = sign?.getBoundingClientRect();
      return (r && r.height && r.top + r.height * B_BOTTOM <= innerHeight - 4) || scrollY >= document.documentElement.scrollHeight - innerHeight - 4;
    };
    if (ok()) { res(); return; }
    const on = () => { if (ok()) { removeEventListener('scroll', on); res(); } };
    addEventListener('scroll', on, { passive: true });
  });
}
// a blue box with nodes, dragged out from its top left (or, sweeping back, its bottom right) corner
function cityBox(r, ms, back, tag, mini = false) {
  const b = document.createElement('div');
  b.className = mini ? 'bz-box cb mini' : 'bz-box cb';           // (mini: the smallest, a bare outline)
  if (!mini) b.innerHTML = '<i class="bz-h tl"></i><i class="bz-h tr"></i><i class="bz-h bl"></i><i class="bz-h br"></i>' + (tag ? '<b class="bz-tag"></b>' : '');
  layer.appendChild(b);
  const tg = b.querySelector('.bz-tag'), t0 = performance.now(), ease = (t) => 1 - Math.pow(1 - t, 3);
  return new Promise((res) => {
    const step = (now) => {
      const k = ease(Math.min(1, (now - t0) / ms)), w = Math.max(1, r.w * k), h = Math.max(1, r.h * k);
      Object.assign(b.style, { left: `${back ? r.x + r.w - w : r.x}px`, top: `${back ? r.y + r.h - h : r.y}px`, width: `${w}px`, height: `${h}px` });
      if (tg) tg.textContent = tag(k);
      if (k < 1) requestAnimationFrame(step); else res(b);
    };
    requestAnimationFrame(step);
  });
}
// a guideline, swinging into place from `spin` degrees as it stretches out, a touch past and back, then gone
function cityGuide(kind, at, from, len, spin = 0) {
  const g = document.createElement('div');
  g.className = `bz-cguide ${kind}`;
  Object.assign(g.style, kind === 'h' ? { left: `${from}px`, top: `${at}px`, width: `${len}px` } : { left: `${at}px`, top: `${from}px`, height: `${len}px` });
  layer.appendChild(g);
  const sc = kind === 'h' ? 'scaleX' : 'scaleY';
  g.animate([{ opacity: 0, transform: `rotate(${spin}deg) ${sc}(0.15)` }, { opacity: 1, transform: `rotate(${-spin * 0.08}deg) ${sc}(1.02)`, offset: 0.32 },
    { opacity: 0.9, transform: `rotate(0deg) ${sc}(1)`, offset: 0.45 }, { opacity: 0, transform: `rotate(0deg) ${sc}(1)` }],
  { duration: 820, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'forwards' }).finished.then(() => g.remove());
}
async function city() {
  const root = await worldOn(); if (!root) return;
  await cityWhen();
  const done = () => document.documentElement.classList.remove('bz-city-wait');
  const s = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--world-s')) || innerWidth / 384;
  const els = STRUCTURES.map((id) => root.querySelector(`[data-layer="${id}"]`)).filter(Boolean).sort((p, q) => (parseFloat(p.style.zIndex) || 0) - (parseFloat(q.style.zIndex) || 0));
  if (!els.length) { done(); return; }
  // the city flattened on the art grid, in the page (each structure's canvases where they stand now)
  const rects = els.map((e) => e.getBoundingClientRect());
  const zTop = Math.min(...rects.map((r) => r.top + scrollY)), zBot = Math.max(...rects.map((r) => r.bottom + scrollY));
  const CW = Math.ceil(root.clientWidth / s), CH = Math.ceil((zBot - zTop) / s);
  const comp = document.createElement('canvas'); comp.width = CW; comp.height = CH;
  const cc = comp.getContext('2d', { willReadFrequently: true }); cc.imageSmoothingEnabled = false;
  for (const e of els) for (const cv of e.tagName === 'CANVAS' ? [e] : e.querySelectorAll('canvas')) {
    const r = cv.getBoundingClientRect(), cs = getComputedStyle(cv); if (!r.width || !r.height || cs.display === 'none') continue;
    cc.globalAlpha = parseFloat(cs.opacity) || 1;
    cc.globalCompositeOperation = cs.mixBlendMode === 'screen' ? 'screen' : cs.mixBlendMode === 'plus-lighter' ? 'lighter' : 'source-over';
    try { cc.drawImage(cv, (r.left + scrollX) / s, (r.top + scrollY - zTop) / s, r.width / s, r.height / s); } catch { /* (an empty canvas) */ }
  }
  let P; try { P = cc.getImageData(0, 0, CW, CH).data; } catch { done(); return; }
  // Everything read from the page (the composite above, and here each structure canvas's place and pixels, for its
  // twin below) is read at once, in this one moment, since the layers ride the scroll; the arithmetic that follows
  // pauses between its stages (breathe) so the page keeps drawing while it works instead of one long block
  const snaps = els.map((el) => (el.tagName === 'CANVAS' ? [el] : [...el.children].filter((c) => c.tagName === 'CANVAS')).map((cv) => {
    let data = null; try { data = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; } catch { /* (skipped below) */ }
    const r = cv.getBoundingClientRect();
    return { cv, data, L: r.left + scrollX, T: r.top + scrollY, Wp: r.width || 1, Hp: r.height || 1 };
  }));
  const breathe = () => new Promise((r) => setTimeout(r, 0));
  await breathe();
  // summed-area tables (coverage, colour) and edge prefix sums, for the cuts
  const N = CW * CH, Lv = new Int16Array(N), Aa = new Uint8Array(N);
  for (let i = 0; i < N; i++) { Aa[i] = P[i * 4 + 3] > 24 ? 1 : 0; Lv[i] = Aa[i] ? (P[i * 4] * 77 + P[i * 4 + 1] * 150 + P[i * 4 + 2] * 29) >> 8 : -60; }
  const W1 = CW + 1, sat = [0, 1, 2, 3].map(() => new Float64Array(W1 * (CH + 1)));   // a, r, g, b
  for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) {
    const i = y * CW + x, o = (y + 1) * W1 + x + 1, a = Aa[i];
    const v = [a, a * P[i * 4], a * P[i * 4 + 1], a * P[i * 4 + 2]];
    for (let k = 0; k < 4; k++) sat[k][o] = v[k] + sat[k][o - 1] + sat[k][o - W1] - sat[k][o - W1 - 1];
  }
  await breathe();
  const area = (k, x, y, w, h) => sat[k][(y + h) * W1 + x + w] - sat[k][y * W1 + x + w] - sat[k][(y + h) * W1 + x] + sat[k][y * W1 + x];
  const edge = (i, j) => (Math.abs(Lv[i] - Lv[j]) > 22 ? 1 : 0);
  const cV = new Int32Array((CH + 1) * CW), cH = new Int32Array(CH * W1);   // a line between columns x-1 | x, rows y-1 | y
  for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) {
    const i = y * CW + x;
    cV[(y + 1) * CW + x] = cV[y * CW + x] + (x ? edge(i, i - 1) : 0);
    cH[y * W1 + x + 1] = cH[y * W1 + x] + (y ? edge(i, i - CW) : 0);
  }
  await breathe();
  // the cuts: each rectangle split where a line runs furthest across it, down to small pieces
  const MIN = 3, MAXD = 10;
  const node = (x, y, w, h, d, up) => {
    const a = area(0, x, y, w, h);
    return { x, y, w, h, d, up, kids: [], a, cov: a / (w * h), rgb: a ? [0, 1, 2].map((k) => Math.round(area(k + 1, x, y, w, h) / a)) : [0, 0, 0] };
  };
  // the root: the city's own bounds
  let bx0 = CW, by0 = CH, bx1 = -1, by1 = -1;
  for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) if (Aa[y * CW + x]) { if (x < bx0) bx0 = x; if (x > bx1) bx1 = x; if (y < by0) by0 = y; if (y > by1) by1 = y; }
  if (bx1 < 0) { done(); return; }
  const top = node(bx0, by0, bx1 - bx0 + 1, by1 - by0 + 1, 0, null), all = [top], queue = [top];
  while (queue.length) {
    const n = queue.shift(); if (n.d >= MAXD || n.w * n.h < 24) continue;
    let best = null;
    if (n.w >= 2 * MIN) for (let c = n.x + MIN; c <= n.x + n.w - MIN; c++) {
      const f = (cV[(n.y + n.h) * CW + c] - cV[n.y * CW + c]) / n.h, bal = Math.min(c - n.x, n.x + n.w - c) / (n.w / 2);
      const sc = f * (0.8 + 0.2 * bal); if (!best || sc > best.sc) best = { sc, v: true, c };
    }
    if (n.h >= 2 * MIN) for (let c = n.y + MIN; c <= n.y + n.h - MIN; c++) {
      const f = (cH[c * W1 + n.x + n.w] - cH[c * W1 + n.x]) / n.w, bal = Math.min(c - n.y, n.y + n.h - c) / (n.h / 2);
      const sc = f * (0.8 + 0.2 * bal); if (!best || sc > best.sc) best = { sc, v: false, c };
    }
    if (!best || (n.d > 3 && best.sc < 0.22)) continue;   // (the first levels always cut: the major rectangles)
    n.cut = best;
    const kids = best.v ? [node(n.x, n.y, best.c - n.x, n.h, n.d + 1, n), node(best.c, n.y, n.x + n.w - best.c, n.h, n.d + 1, n)]
      : [node(n.x, n.y, n.w, best.c - n.y, n.d + 1, n), node(n.x, best.c, n.w, n.y + n.h - best.c, n.d + 1, n)];
    for (const k of kids) if (k.a) { n.kids.push(k); all.push(k); queue.push(k); }
  }
  await breathe();
  // the 80%: the biggest leaves that together make up 80% of the city (by their pixels), and their parents, get boxes
  const leaves = all.filter((n) => !n.kids.length).sort((p, q) => q.a - p.a), total = top.a;
  const boxed = new Set();
  let sum = 0;
  for (const l of leaves) {
    if (sum >= total * 0.8) break;
    sum += l.a;
    let n = l; while (n.d > 6) n = n.up;
    for (let m = n; m; m = m.up) boxed.add(m);
  }
  for (const n of boxed) n.leaf = !n.kids.some((k) => boxed.has(k));
  // the shapes: the first boxes down each branch small enough to be one building, sign or tower (or a leaf)
  const shapes = new Set(), under = (n) => { for (let m = n.up; m; m = m.up) if (shapes.has(m)) return true; return false; };
  for (const n of [...boxed].sort((p, q) => p.d - q.d)) if (!under(n) && (n.a <= top.a * 0.045 || n.leaf)) shapes.add(n);
  // where the content lands: a flattened copy on the art grid can sit up to an art pixel off the real layers, which
  // stand at fractional places and ride their own scroll parallax. So: a twin of each structure, the same element with
  // the same canvases at the same size, place and scroll animation, filled from its own pixels. When the real layers
  // take over, the same pixels are in the same places, so nothing moves
  const TWIN_KEYS = ['left', 'top', 'width', 'height', 'zIndex', 'opacity', 'transform', 'translate', 'animationName', 'animationDuration',
    'animationTimingFunction', 'animationFillMode', 'animationTimeline'];
  await breathe();
  const twins = els.map((el, ei) => {
    const tw = el.cloneNode(false);
    tw.removeAttribute('data-layer'); tw.setAttribute('aria-hidden', 'true'); tw.classList.add('bz-twin');
    const parts = [];
    for (const { cv, data, L, T, Wp, Hp } of snaps[ei]) {
      const c = cv === el ? tw : cv.cloneNode(false);
      if (cv !== el) tw.appendChild(c);
      c.width = cv.width; c.height = cv.height;
      if (!data) continue;
      const ctx = c.getContext('2d');
      // its lights (bright pixels: windows, neon, screens) are built dark and blink on at the end; `dark` is the canvas
      // with them off
      const dark = new Uint8ClampedArray(data), lit = [];
      for (let i = 0, n = cv.width * cv.height; i < n; i++) {
        const o = i * 4; if (data[o + 3] < 30) continue;
        const mx = Math.max(data[o], data[o + 1], data[o + 2]), lum = (data[o] * 77 + data[o + 1] * 150 + data[o + 2] * 29) >> 8;
        if (mx >= 150 && lum >= 70) { lit.push(i); dark[o] = data[o] * 0.16 + 14; dark[o + 1] = data[o + 1] * 0.14 + 12; dark[o + 2] = data[o + 2] * 0.18 + 30; }
      }
      parts.push({ c, ctx, img: ctx.createImageData(c.width, c.height), data, dark, off: new Uint8ClampedArray(dark), lit, shown: new Uint8Array(cv.width * cv.height),
        L, T, Wp, Hp });
    }
    el.after(tw);
    return { el, tw, parts };
  });
  let syncing = true;
  const sync = () => {
    for (const t of twins) for (const k of TWIN_KEYS) if (t.tw.style[k] !== t.el.style[k]) t.tw.style[k] = t.el.style[k];
    if (syncing) requestAnimationFrame(sync);
  };
  sync();
  // the art grid's columns x0..x1, rows y0..y1 (the cut's own units), landed in every twin under them
  const paintArt = (x0, x1, y0, y1) => {
    const pl = x0 * s, pr = x1 * s, pt = zTop + y0 * s, pb = zTop + y1 * s;
    for (const t of twins) for (const q of t.parts) {
      const W = q.c.width, kx = W / q.Wp, ky = q.c.height / q.Hp;
      const a = Math.max(0, Math.floor((pl - q.L) * kx)), b = Math.min(W, Math.ceil((pr - q.L) * kx));
      const c0 = Math.max(0, Math.floor((pt - q.T) * ky)), c1 = Math.min(q.c.height, Math.ceil((pb - q.T) * ky));
      if (b <= a || c1 <= c0) continue;
      for (let y = c0; y < c1; y++) { q.img.data.set(q.dark.subarray((y * W + a) * 4, (y * W + b) * 4), (y * W + a) * 4); q.shown.fill(1, y * W + a, y * W + b); }
      q.ctx.putImageData(q.img, 0, 0, a, c0, b - a, c1 - c0);
    }
  };
  const paint = (n, bright, x0, x1) => { if (x1 > x0) paintArt(x0, x1, n.y, n.y + n.h); };
  // swept in from the side its box came from
  const fill = (n, bright, back = false, ms = 0) => new Promise((res) => {
    if (!ms) { paint(n, bright, n.x, n.x + n.w); res(); return; }
    const t0 = performance.now(); let at = back ? n.x + n.w : n.x;
    const step = (now) => {
      const p = Math.min(1, (now - t0) / ms), to = Math.round(back ? n.x + n.w - p * n.w : n.x + p * n.w);
      if (back && to < at) { paint(n, bright, to, at); at = to; } else if (!back && to > at) { paint(n, bright, at, to); at = to; }
      if (p < 1) requestAnimationFrame(step); else res();
    };
    requestAnimationFrame(step);
  });
  const flash = (r) => {
    const f = document.createElement('i'); f.className = 'bz-cflash';
    Object.assign(f.style, { left: `${r.x}px`, top: `${r.y}px`, width: `${r.w}px`, height: `${r.h}px` });
    layer.appendChild(f);
    f.animate([{ opacity: 0.85 }, { opacity: 0 }], { duration: 260, easing: 'ease-out', fill: 'forwards' }).finished.then(() => f.remove());
  };
  const px = (n) => ({ x: n.x * s, y: zTop + n.y * s, w: n.w * s, h: n.h * s });
  // a rectangle trimmed to the pixels in it: its box hugs the shape
  const trim = (n) => {
    let { x, y, w, h } = n;
    while (h > 1 && !area(0, x, y, w, 1)) { y++; h--; }
    while (h > 1 && !area(0, x, y + h - 1, w, 1)) h--;
    while (w > 1 && !area(0, x, y, 1, h)) { x++; w--; }
    while (w > 1 && !area(0, x + w - 1, y, 1, h)) w--;
    return { x, y, w, h };
  };
  const tagOf = (n) => (k) => `${Math.round(n.w * k)} × ${Math.round(n.h * k)}`;
  // the opener: the whole lot, dragged out from the top left, its two guides spinning in
  const r0 = px(top), spinOf = () => (Math.random() < 0.5 ? -1 : 1);
  const b0 = await cityBox(r0, 360, false, tagOf(top));
  cityGuide('h', r0.y, 0, root.clientWidth, 90 * spinOf()); cityGuide('v', r0.x, r0.y - 200, r0.h + 400, 90 * spinOf());
  b0.classList.add('landed'); fade(b0, 500, 500);
  // THE WAVE: one sweep from the top left to the bottom right; each part of the city runs its whole course as the
  // wave reaches it, its big box, smaller and smaller ones, its shapes landing in colour, then ever smaller boxes
  // flickering on through the detail (the cuts' deepest levels, beyond the 80%), so the top left is finished while the
  // bottom right is still being boxed out. A box never starts before its parent has nearly landed; even levels drag
  // from the bottom right (the sweep "back")
  const WAVE = 2000, STEP = 140;                            // (wave length and per-level stagger, ms)
  const key = (n) => (n.x / CW + (n.y / CH) * 0.9) / 1.9;   // (where the wave meets its top left corner: 0 top left .. 1 bottom right)
  const deep = all.filter((n) => n.d > 6 && n.w * n.h >= 6).sort((p, q) => q.a - p.a).slice(0, innerWidth < 700 ? 140 : 260);
  const jobs = new Map();
  for (const n of [...[...boxed].filter((m) => m.d >= 1), ...deep].sort((p, q) => p.d - q.d)) {
    const ms = n.d <= 6 ? Math.max(130, 320 - n.d * 30) : Math.max(70, 170 - (n.d - 6) * 24);
    let at = key(n) * WAVE + (n.d - 1) * STEP;
    const up = jobs.get(n.up); if (up) at = Math.max(at, up.at + up.ms * 0.8);
    jobs.set(n, { at, ms });
  }
  // THE LIGHTS: part way through the wave the city starts powering up, a sweep from the left; each cluster of lights
  // (3 x 3 art px) blinks a time or three like a tube catching, then stays on, so the build reads as one fluid motion.
  // Where the city hasn't landed yet, its lights are simply on when it does; then the live city takes over (its signs,
  // screens and trains running)
  const SWEEP = 1500, cl = [], jit = (a, b) => { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v); };
  for (const t of twins) for (const q of t.parts) {
    const W = q.c.width, kx = q.Wp / W, ky = q.Hp / q.c.height, groups = new Map();
    for (const i of q.lit) {
      const x = i % W, y = (i / W) | 0, gx = Math.floor((q.L + (x + 0.5) * kx) / (3 * s)), gy = Math.floor((q.T + (y + 0.5) * ky - zTop) / (3 * s));
      const k = gx * 4096 + gy; let g = groups.get(k);
      if (!g) {
        const j = jit(gx, gy);
        g = { q, px: [], st: 0, on: (gx * 3 * s / root.clientWidth) * SWEEP + j * 180, blinks: 1 + Math.floor(jit(gy, gx) * 3) };
        groups.set(k, g); cl.push(g);
      }
      g.px.push(i);
    }
  }
  cl.sort((a, b) => a.on - b.on);
  // its pattern: on 45 ms, off 55, on again... `blinks` times, then on for good
  const lightAt = (g, e) => { if (e < 0) return 0; const k = Math.floor(e / 100); return k >= g.blinks ? 1 : e % 100 < 45 ? 1 : 0; };
  const runLights = () => new Promise((res) => {
    const tL = performance.now(); let next = 0; const live = new Set();
    const frame = (now) => {
      const e = now - tL, dirty = new Map();
      while (next < cl.length && cl[next].on <= e) live.add(cl[next++]);
      for (const g of live) {
        const st = lightAt(g, e - g.on), q = g.q, settled = st && e - g.on >= g.blinks * 100;
        if (st !== g.st || settled) {
          g.st = st;
          const src = st ? q.data : q.off, d = q.img.data, W = q.c.width;
          let [lo, hi] = dirty.get(q) ?? [1e9, -1];
          for (const i of g.px) {
            const o = i * 4;
            if (settled) { q.dark[o] = q.data[o]; q.dark[o + 1] = q.data[o + 1]; q.dark[o + 2] = q.data[o + 2]; }   // (landing later, it lands lit)
            if (!q.shown[i]) continue;
            d[o] = src[o]; d[o + 1] = src[o + 1]; d[o + 2] = src[o + 2];
            const y = (i / W) | 0; if (y < lo) lo = y; if (y > hi) hi = y;
          }
          if (hi >= lo) dirty.set(q, [lo, hi]);
        }
        if (settled) live.delete(g);
      }
      for (const [q, [lo, hi]] of dirty) q.ctx.putImageData(q.img, 0, 0, 0, lo, q.c.width, hi - lo + 1);
      if (next < cl.length || live.size) requestAnimationFrame(frame); else res();
    };
    requestAnimationFrame(frame);
  });
  const t0 = performance.now(), cutShown = new Set(), painted = new Set();
  const lastAt = Math.max(...[...jobs.values()].map((j) => j.at + j.ms));
  const lightsDone = sleep(lastAt * 0.55).then(runLights);
  const isPainted = (n) => { for (let m = n; m; m = m.up) if (painted.has(m)) return true; return false; };
  await Promise.all([...jobs].map(([n, j]) => sleep(j.at).then(async () => {
    const tn = trim(n), r = px(tn), parent = n.up, mini = n.d > 6, back = n.d % 2 === 0;
    if (parent?.cut && !cutShown.has(parent) && n.d <= 7) {  // the cut that made it, as a guideline, rotating in
      cutShown.add(parent);
      const pr = px(parent), c = parent.cut.c, spin = spinOf() * (n.d <= 3 ? 35 + Math.random() * 35 : n.d <= 5 ? 14 + Math.random() * 14 : 6);
      if (parent.cut.v) cityGuide('v', c * s, n.d <= 3 ? zTop + top.y * s - 60 : pr.y - pr.h * 0.3, n.d <= 3 ? top.h * s + 120 : pr.h * 1.6, spin);
      else cityGuide('h', zTop + c * s, n.d <= 3 ? 0 : pr.x - pr.w * 0.3, n.d <= 3 ? root.clientWidth : pr.w * 1.6, spin);
    }
    const b = await cityBox(r, j.ms, back, !mini && n.d <= 3 && r.w >= 56 ? tagOf(tn) : null, mini);
    b.classList.add('landed');
    if ((shapes.has(n) || mini) && !isPainted(n)) { painted.add(n); flash(r); fill(n, 1, back, mini ? 60 : 140); }
    fade(b, mini ? 40 : n.d <= 2 ? 360 : 200, mini ? 160 : 300);
  })));
  // the last 20%: everything still to land, swept in at once, then the real city takes over
  const rest = all.filter((n) => !n.kids.length).sort((p, q) => p.x + p.y - (q.x + q.y));
  rest.forEach((n, i) => setTimeout(() => fill(n, 1), (i / Math.max(1, rest.length - 1)) * 350));
  await sleep(450);
  await lightsDone;
  fill(top, 1);
  await sleep(250);
  done();
  requestAnimationFrame(() => twins.forEach((t) => t.tw.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: 'forwards' }).finished
    .then(() => { t.tw.remove(); syncing = false; })));
  window.mrzooBuild.city = { boxes: jobs.size, deep: deep.length, leaves: leaves.length, ms: Math.round(performance.now() - t0) };
}

// ---- when: each step after the one before; the demos and the headings when they're on screen too (a scroll check,
// not an observer), or once the page is scrolled past their tops (a quick scroll to the FAQ mustn't leave it waiting
// on a demo that's gone by). A step whose part is wholly above the screen by its turn just shows: no one's there to
// watch it build
function whenSeen(el, frac) {
  return new Promise((res) => {
    if (!el) { res(null); return; }
    const ok = () => { const r = el.getBoundingClientRect(); return r.top < 0 || Math.min(r.bottom, innerHeight) - Math.max(r.top, 0) >= Math.min(r.height, innerHeight) * frac; };
    if (ok()) { res(el); return; }
    const on = () => { if (ok()) { removeEventListener('scroll', on); removeEventListener('resize', on); res(el); } };
    addEventListener('scroll', on, { passive: true }); addEventListener('resize', on);
  });
}
const gone = (el) => !el || el.getBoundingClientRect().bottom <= 0;
// (a demo loop starts only if it's near the screen (inView: the pages' observer) and motion is allowed)
const now = (...els) => els.forEach((el) => { if (!el) return; shown(el); if (el.tagName === 'VIDEO' && el.inView !== false && !matchMedia('(prefers-reduced-motion: reduce)').matches) el.play().catch(() => {}); });
// anything goes wrong: everything it was holding back shows as it is
function bail(e) {
  console.error('[mrzoo build]', e);
  document.querySelectorAll('.headline, .top .brand .xx, .top .brand > span:last-child, .top .top-tag, #gate-top .gate-bar, #gate-top > .gate-go, #gate-top .gate-req, #gate-top-have .gate-have-q, #gate-top-have .gate-have-go, .hype-loop, .hype-cap, .hype-h, .hype-p, .gifs-loop, .gifs-cap, .faq-h, .faq-box')
    .forEach((el) => el.classList.add('bz-done'));
  document.documentElement.classList.remove('bz-city-wait');
  document.documentElement.classList.add('bz-ground');
  window.mrzooArrow?.settle();
  try { $('.bfd-hero')?.buildIn?.(300); window.mrzooBuild?.planet?.buildIn(300); window.mrzooBuild?.fish?.go(); } catch { /* (they show on their own) */ }
}
city().catch(bail);
// html.bz-city-only: the city's build alone, nothing above it (the portfolio's Mr. Zoo section runs the city in a
// frame, /embed/mrzoo-city). Without the class: the full page build
if (!document.documentElement.classList.contains('bz-city-only')) (async () => {
  window.mrzooBuild = Object.assign(window.mrzooBuild || {}, { step: 1 });
  const at = (n) => { window.mrzooBuild.step = n; };
  await space().firstScreen;
  // The same order, but each step starts while the one before is still going, not after it
  at(2); await planet();                                     // (the first thing to render after the background)
  at(3); const hl = headline();
  await nap(450);
  at(4); const em = email();
  await hl; window.mrzooArrow?.tour();                       // (the arrow draws in by the headline and steps down it)
  await em; window.mrzooArrow?.gate();
  at(5); const mn = menu();
  await nap(150);
  at(6); const sg = sign();
  await nap(450);
  at(7); await Promise.all([mn, sg, fish()]);
  at(8); const c = await whenSeen($('.hype-copy'), 0.3); await (gone(c) ? now($('.hype-h'), ...document.querySelectorAll('.hype-copy .hype-p')) : intro());
  at(9); const v = await whenSeen($('.hype-loop'), 0.15); if (v) await (gone(v) ? now(v, $('.hype-cap')) : demo(v));
  at(10); const gc = await whenSeen($('.gifs-copy'), 0.3); await (gone(gc) ? now($('.gifs-h'), $('.gifs-p')) : gifs());
  const g = await whenSeen($('.gifs-loop'), 0.15); if (g) await (gone(g) ? now(g, $('.gifs-cap')) : demo(g, WINDOWS2, $('.gifs-cap')));
  at(11); await whenSeen($('.faq-h'), 0.5); await faq();
  at(12);
})().catch(bail);
