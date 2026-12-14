// world.js: the animated background world from the Mr. Zoo page: deep space at the top, the Miami strip at the
// bottom, one continuous descent.
// Every element is its own layer (config.js), placed against the page's sections in art pixels, each scrolling at its
// own rate. Canvas layers animate only while on screen, stepped (12 fps; the road 30), and hold still for Reduce
// Motion. ?tune (dev hosts only) opens a panel to move, hide, fade and re-speed layers and copy the numbers back into
// config.js.
import CONFIG from './config.js';
import { hex, bayer, rng, pixelCanvas, loadImage, loopVideo } from './paint.js';
import { makePlanet } from './planet.js';
import { makeSkyline, makeHaze, makeSmoke, makeCraft, makeTrain } from './city.js';
import { makeScreen } from './billboards.js';
import { makeSign } from './sign.js';
import { makeLionSit } from './lionsit.js';

const FULL = 384;
const CITY = { skyline: makeSkyline, haze: makeHaze, smoke: makeSmoke, craft: makeCraft, train: makeTrain };
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
// The dev switches (?tune, ?look) work only on a dev host: localhost, a .local name, a Vercel preview
const DEV = /^(localhost|127\.0\.0\.1|\[::1\])$|\.local$|\.vercel\.app$/.test(location.hostname);

export async function startWorld(root) {
  const cfg = structuredClone(CONFIG);
  applyOverrides(cfg);
  const look = (DEV && new URLSearchParams(location.search).get('look')) || cfg.look || '';   // '' = config.js as written
  for (const d of cfg.layers) {
    // the deep space goes quieter in both test looks, so the planet can carry the top
    if (d.id === 'nebula' && (look === 'muted' || look === 'glyph')) { d.filter = look === 'glyph' ? 'saturate(0.55) brightness(0.5)' : 'saturate(0.6) brightness(0.72)'; }
    if (d.id !== 'planet' && d.id !== 'ship') continue;
    if (look === 'muted') d.filter = 'saturate(0.5) brightness(0.88)';
    if (look === 'glyph' && d.id === 'planet') { d.render = 'glyph'; d.cell = 5; }   // (the ship stays pixel art)
    if (look === 'pixel' || look === 'muted') delete d.render;
  }
  const L = cfg.layers.map((d) => ({ d, el: null, inst: null, last: 0, acc: 0 }));
  let s = 1, artW = FULL, frameX = 0, docH = 0, vh = innerHeight;

  // ---- layout ---------------------------------------------------------------------------------------------------
  const yOf = (anchor) => {
    if (anchor === 'top') return 0;
    if (anchor === 'bottom') return docH;
    // 'a|b': the first of them on the page (e.g. '#gif|#deep': a window or its stand-in while it's out)
    if (anchor.includes('|')) { const alt = anchor.split('|').find((x) => document.querySelector(x.split('@')[0])); if (alt) anchor = alt; }
    const [sel, edge] = anchor.split('@');
    const el = document.querySelector(sel);
    if (!el) return 0;
    const r = el.getBoundingClientRect();
    return r.top + scrollY + (edge === 'bottom' ? r.height : 0);
  };
  function measure() {
    vh = innerHeight;
    artW = innerWidth < cfg.phoneBelow ? cfg.phoneArtWidth : cfg.artWidth;
    frameX = (FULL - artW) / 2;
    s = root.clientWidth / artW;
    document.documentElement.style.setProperty('--world-s', s);
    // the footer starts below whatever ground layer ends the page (the street now; the old road before it)
    const road = cfg.layers.find((d) => (d.ground || d.type === 'road') && d.on !== false);
    document.documentElement.style.setProperty('--world-road', road ? `${((road.y ?? 0) + (road.h ?? 176)) * s}px` : '0px');
    document.documentElement.style.setProperty('--panel-a', cfg.panelAlpha);
    if (cfg.footBg) document.documentElement.style.setProperty('--foot-bg', cfg.footBg);
    // #world is absolute and its old height counts in scrollHeight, so the page could grow but never
    // shrink (a dead band under the footer after a resize): the page is read with #world at 0 (it clips its own
    // layers), and after the footer has taken this width's --world-road and its reflection this width's size (on a
    // wide screen the reflection reaches past the footer's words), so docH is the page as it now stands
    for (const l of L) sizeReflection(l);
    root.style.height = '0px';
    docH = Math.max(document.documentElement.scrollHeight, document.body.scrollHeight);
    root.style.height = docH + 'px';
  }

  // the bridge's reflection (the street's): the full mirror, centred in a page-wide window onto it
  function sizeReflection(l) {
    const r = l.inst?.reflection; if (!r) return;
    r.style.width = FULL * s + 'px';
    l.inst.reflectWrap.style.width = root.clientWidth + 'px'; l.inst.reflectWrap.style.height = l.inst.reflectRows * s + 'px';
  }

  function place(l) {
    const { d, el } = l; if (!el) return;
    el.dataset.layer = d.id;
    sizeReflection(l);
    el.style.display = d.on === false ? 'none' : '';
    el.style.zIndex = Math.round((d.z ?? 1) * 10);   // (z-index takes whole numbers: config z 7.3 → 73)
    el.style.opacity = d.o ?? 1;
    el.style.filter = d.filter || '';
    const w = (l.w ?? FULL), h = l.h ?? 0;
    const cx = d.type === 'planet' || d.type === 'holo';
    const left = ((d.x ?? 0) - (cx ? w / 2 : 0) - frameX) * s;
    // a hologram's y is where she meets the water (its `wl` row); a planet's is its centre
    l.top = yOf(d.anchor) + (d.y ?? 0) * s - (d.type === 'holo' ? (l.wl ?? h / 2) * s : cx ? h / 2 * s : 0);
    el.style.left = left + 'px';
    el.style.top = l.top + 'px';
    el.style.width = w * s + 'px';
    el.style.height = h * s + 'px';
    l.hCss = h * s;
  }

  // Where the browser can run CSS scroll-driven animations (Chrome, Safari 26), each moving layer's offset is
  // keyframed as a function of the scroll position itself (keyframes where its slope changes: the city planes'
  // range) and runs with the scroll, smooth rather than stepped by art pixels; JS only keeps l.dy for its own checks.
  // Moving each layer back by its parallax from JS a frame later made the sky go up with the page, then snap back
  // down: a shake on every fast scroll. Elsewhere that JS path is used.
  const SDA = !!(window.CSS && CSS.supports && CSS.supports('animation-timeline: scroll()'));
  const sdaSheet = SDA ? document.head.appendChild(document.createElement('style')) : null;
  const scrollMax = () => { const e = document.scrollingElement || document.documentElement; return Math.max(1, e.scrollHeight - e.clientHeight); };
  // a layer's offset at scroll position sy, exactly (the old path rounds it to art pixels)
  function dyAt(l, sy) {
    const d = l.d, p = d.p || 0, maxS = Math.max(0, docH - vh);
    let dy = d.pZero === 'bottom' ? Math.max(sy - maxS, -(d.pRange ?? 1) * vh) * p : (sy + vh / 2 - (l.top + l.hCss / 2)) * p;
    return dy;
  }
  // (use new names on every rebuild: Chromium keeps a running animation's first keyframes when the rule is rewritten)
  let gen = 0;
  function animate() {
    if (!SDA) return;
    const R = scrollMax(), css = [], at = (sy) => Math.min(R, Math.max(0, sy)), g = ++gen;
    for (const l of L) {
      if (!l.el) continue;
      const src = l.d.follow ? L.find((x) => x.d.id === l.d.follow) : l;
      if (!src?.el || !src.d.p) { l.el.style.animationName = ''; continue; }
      const name = `wpar${g}-` + src.d.id.replace(/[^\w-]/g, '_');
      if (src === l) {
        const pts = new Set([0, R]);
        if (l.d.pZero === 'bottom') { const m = Math.max(0, docH - vh); pts.add(at(m - (l.d.pRange ?? 1) * vh)); pts.add(at(m)); }
        css.push(`@keyframes ${name} { ${[...pts].sort((a, b) => a - b).map((sy) => `${((sy / R) * 100).toFixed(5)}% { translate: 0 ${dyAt(l, sy).toFixed(2)}px; }`).join(' ')} }`);
      }
      Object.assign(l.el.style, { transform: '', animationName: name, animationDuration: 'auto', animationTimingFunction: 'linear', animationFillMode: 'both', animationTimeline: 'scroll(root block)' });
    }
    sdaSheet.textContent = css.join('\n');
  }
  function scroll() {
    if (SDA) {                                                // (the compositor moves them; this is only bookkeeping)
      for (const l of L) if (l.el && !l.d.follow) l.dy = l.d.p ? dyAt(l, scrollY) : 0;
      for (const l of L) if (l.el && l.d.follow) l.dy = L.find((x) => x.d.id === l.d.follow)?.dy || 0;
      return;
    }
    for (const l of L) {
      if (l.d.follow) continue;                              // (moved with the layer it follows, below)
      if (!l.el || !l.d.p) { if (l.el) l.el.style.transform = ''; l.dy = 0; continue; }
      const mid = scrollY + vh / 2, c = l.top + l.hCss / 2;
      // whole art pixels only, so a layer never sits between pixels. pZero 'bottom': the planes line up as designed
      // when the page is scrolled to its end (the city), and drift apart as you scroll back up
      const maxS = Math.max(0, docH - vh);
      // (clamped to the last `pRange` screens, so far planes never climb up behind the windows above the city)
      let dy = l.d.pZero === 'bottom' ? Math.round((Math.max(scrollY - maxS, -(l.d.pRange ?? 1) * vh) * l.d.p) / s) * s : Math.round(((mid - c) * l.d.p) / s) * s;
      l.el.style.transform = `translate3d(0,${dy}px,0)`;
      l.dy = dy;
    }
    // follow: a layer that rides exactly with another (the hologram stands in the skyline's water)
    for (const l of L) {
      if (!l.d.follow || !l.el) continue;
      const f = L.find((x) => x.d.id === l.d.follow);
      l.dy = f?.dy || 0;
      l.el.style.transform = `translate3d(0,${l.dy}px,0)`;
    }
  }

  // (a quarter screen of slack, so a layer is already moving as it comes in; the planet, the costliest by far, only
  // when it's really on screen)
  const visible = (l, sy = scrollY) => {
    if (!l.el || l.d.on === false) return false;
    const top = l.top + (l.dy || 0) - sy, m = l.d.type === 'planet' ? 0 : vh * 0.25;
    return top < vh + m && top + l.hCss > -m;
  };

  // ---- the layers -----------------------------------------------------------------------------------------------
  const mk = (tag, cls) => { const e = document.createElement(tag); e.className = 'w-layer ' + (cls || ''); root.appendChild(e); return e; };

  async function build(l) {
    const d = l.d;
    l.inst?.setActive?.(false); l.warm = false;   // (a rebuild from ?tune: the old film rests, the new one warms up)
    if (d.type === 'image') {
      const img = await loadImage(d.src);
      // a drifting layer spans the whole frame and repeats its tile (the seamless clouds are narrower than it)
      // `res`: the image is drawn at res x the art grid (the Be Brave sign, 2x so the line work inside its letters holds)
      const res = d.res ?? 1;
      l.tw = img.naturalWidth / res; l.w = d.drift ? Math.max(FULL, l.tw) : l.tw; l.h = img.naturalHeight / res;
      const el = mk('div', 'w-img');
      el.style.backgroundImage = `url(${d.src})`;
      el.style.backgroundSize = `${l.tw * s}px ${l.h * s}px`;
      l.el = el; l.img = img;
      // bloom: a soft, screen-blended glow of the layer's neon over it
      if (d.glow) {
        const g = document.createElement('div');
        g.style.cssText = `position:absolute;inset:0;background:url(${d.glow}) 0 0/100% 100% repeat-x;image-rendering:auto;mix-blend-mode:screen;opacity:${d.glowO ?? 0.9}`;
        el.appendChild(g); el.style.isolation = 'isolate';
      }
      if (d.drift) { l.fps = 12; l.off = 0; l.inst = { tick: (dt) => { l.off = (l.off + d.drift * dt) % l.tw; el.style.backgroundPositionX = `${Math.round(l.off) * s}px`; } }; }
    } else if (d.type === 'stars') {
      l.inst = makeStars(d); l.w = FULL; l.h = l.inst.h; l.el = mk('canvas'); swap(l, l.inst.canvas); l.fps = 6;
    } else if (d.type === 'planet') {
      l.inst = await makePlanet({ ...d, r: d.r, scale: s }); l.w = l.inst.w; l.h = l.inst.h; swap(l, l.inst.canvas); l.fps = 12;
    } else if (d.type === 'ship') {
      l.inst = await makeShip(d); l.w = FULL; l.h = l.inst.h; swap(l, l.inst.canvas); l.fps = 12;
    } else if (d.type === 'sign') {   // the Be Brave rooftop sign, lighting itself (sign.js)
      l.inst = await makeSign(d); l.w = l.inst.w; l.h = l.inst.h; swap(l, l.inst.canvas); l.fps = d.fps ?? 24;
    } else if (d.type === 'lionsit') {   // the lion on the Be Brave sign (lionsit.js)
      l.inst = await makeLionSit(d); l.w = l.inst.w; l.h = l.inst.h; swap(l, l.inst.canvas); l.fps = 24;
    } else if (d.type === 'street') {
      l.inst = await makeStreet(d); l.w = FULL; l.h = l.inst.h; swap(l, l.inst.canvas); l.fps = 12;
    } else if (CITY[d.type]) {
      l.inst = CITY[d.type](d, FULL); l.w = FULL; l.h = l.inst.h; swap(l, l.inst.canvas); l.fps = d.fps ?? 12;
    } else if (d.type === 'motes') {
      l.inst = makeMotes(d); l.w = FULL; l.h = d.h; swap(l, l.inst.canvas); l.fps = 12;
    } else if (d.type === 'traffic') {
      l.inst = makeTraffic(d); l.w = FULL; l.h = d.h; swap(l, l.inst.canvas); l.fps = 12;
    } else if (d.type === 'holo') {
      const { makeHolo } = await import('./holo.js');   // (the off layers' modules load only when built)
      l.inst = await makeHolo(d); l.w = l.inst.w; l.h = l.inst.h; l.wl = l.inst.wl; swap(l, l.inst.canvas); l.fps = 12;
      if (d.blend) l.el.style.mixBlendMode = d.blend;
    } else if (d.type === 'road') {
      const { makeRoad } = await import('./road.js');
      l.inst = await makeRoad({ ...d, w: FULL }); l.w = FULL; l.h = l.inst.h; swap(l, l.inst.canvas); l.fps = 30;
    }
    place(l);
  }
  function swap(l, canvas) {
    if (l.el && l.el.parentNode) l.el.remove();
    canvas.className = 'w-layer w-canvas';
    root.appendChild(canvas); l.el = canvas;
  }

  function makeStars(d) {
    const top = yOf(d.anchor), bottom = yOf(d.to);
    const h = Math.max(40, Math.round((bottom - top) / s));
    const { c, ctx } = pixelCanvas(FULL, h);
    const r = rng(11), n = Math.round(FULL * h / 90 * (d.density ?? 1));
    const tones = ['#E9E4EC', '#9DF6FF', '#FFB3EA', '#FDD864', '#B6AFB8'].map((x) => `rgb(${hex(x).join(',')})`);
    const stars = [];
    for (let i = 0; i < n; i++) {
      const y = Math.pow(r(), d.still ? 1.15 : 1.6) * h;   // thicker at the top, thinning as the air arrives
      const calm = d.still || d.twinkle;   // the sparse sky: small stars, a rare cross
      stars.push({ x: r() * FULL | 0, y: y | 0, c: tones[(r() * tones.length) | 0], ci: (r() * tones.length) | 0, cs: 0.12 + r() * 0.35,
        big: r() < (calm ? 0.02 : 0.05), ph: d.still ? 0.52 : r() * 6.28, sp: d.still ? 0 : 0.7 + r() * 2.2 });
    }
    let t = 0;
    function draw(dt) {
      t += dt; ctx.clearRect(0, 0, FULL, h);
      for (const st of stars) {
        const tw = c._lit?.has(st) ? 1 : Math.sin(t * st.sp + st.ph);   // (?build: a star under its guides stays lit)
        if (tw < (d.twinkle ? -0.55 : -0.75)) continue;
        // twinkle: each star drifts through the tones at its own pace and dims between flashes
        ctx.globalAlpha = d.twinkle ? (tw < 0 ? 0.45 : 0.75 + 0.25 * tw) : 1;
        ctx.fillStyle = d.twinkle ? tones[(st.ci + Math.floor(t * st.cs)) % tones.length] : st.c;
        ctx.fillRect(st.x, st.y, 1, 1);
        if (st.big && tw > 0.2) { ctx.fillRect(st.x - 1, st.y, 3, 1); ctx.fillRect(st.x, st.y - 1, 1, 3); if (tw > 0.8) { ctx.fillRect(st.x - 2, st.y, 5, 1); ctx.fillRect(st.x, st.y - 2, 1, 5); } }
      }
    }
    draw(0);
    ctx.globalAlpha = 1;
    c._stars = stars;                                        // (for build.js's guides, ?build)
    return { canvas: c, h, tick: d.still ? null : (dt) => { draw(dt); ctx.globalAlpha = 1; } };
  }

  async function makeShip(d) {
    const imgs = await Promise.all(d.srcs.map(loadImage));
    const H = 64, { c, ctx } = pixelCanvas(FULL, H);
    let x = -80, t = 0, pick = d.pick ?? 0;
    const flameCols = ['#FDD864', '#FDAD30', '#FA7D4D', '#CB3B18'].map((x) => `rgb(${hex(x).join(',')})`);
    const r = rng(5);
    function draw(dt) {
      const img = imgs[pick % imgs.length];
      t += dt; x += (d.speed ?? 18) * dt;
      if (x > FULL + 40) x = -img.width - 140;        // off the right, a beat, back from the left
      ctx.clearRect(0, 0, FULL, H);
      const bob = Math.round(Math.sin(t * 2.1) * 2), sx = Math.round(x), sy = Math.round(H / 2 - img.height / 2 + bob);
      ctx.drawImage(img, sx, sy);
      // the exhaust flickers: a few embers trail off the mane-flame each frame
      for (let i = 0; i < 6; i++) {
        ctx.fillStyle = flameCols[(r() * flameCols.length) | 0];
        ctx.fillRect(sx - 2 - (r() * 14 | 0), sy + img.height / 2 - 4 + (r() * 8 | 0), 1 + (r() < 0.3 ? 1 : 0), 1);
      }
    }
    draw(0);
    return { canvas: c, h: H, tick: draw, set pick(v) { pick = v; } };
  }

  // the animated foreground street: an idle film made into pixel art (a 2x video); drawn back down to art size
  // each tick, its top rows dissolving in the house checker into the city behind it
  async function makeStreet(d) {
    const still = await loadImage(d.still);
    const [cy0, cyh] = d.crop || [0, still.height];          // art rows of the scene this layer is
    const W = still.width, H = cyh;
    // The reflection reads this canvas's bottom rows back 12 times a second, so it is made
    // read-friendly from the start; asked for later, the browser ignores the option and the reads stall the GPU
    const { c, ctx } = pixelCanvas(W, H, !!d.reflect);
    const matte = d.matte ? await loadImage(d.matte) : null;
    // sprites laid over the film (the two parked cars were the same car: one becomes a van)
    const overlays = await Promise.all((d.overlays ?? []).map(async (o) => o.kind
      ? { ...o, screen: await makeScreen(o) } : { ...o, img: await loadImage(o.src) }));
    const mask = pixelCanvas(W, H), mx = mask.ctx.createImageData(W, H), fade = Math.max(1, d.fade ?? 40);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const k = Math.min(1, y / fade), j = (y * W + x) * 4;
      mx.data[j + 3] = bayer(x, y) < k ? 255 : 0;
    }
    mask.ctx.putImageData(mx, 0, 0);
    // the film neither fetches nor plays at build; the frame loop wakes it near the screen
    // (setActive, below) and the still stands in until it has a frame
    const { vid, setActive: vidActive } = loopVideo(d.video);
    // the bridge's lights reflected down into the footer: its bottom rows mirrored, only the lit
    // pixels, every other row a water line, rippling and fading with depth
    const R = d.reflect ?? 0;
    let refl = null, wrap = null, rx = null, rimg = null, t = 0;
    const src = R ? c.getContext('2d', { willReadFrequently: true }) : null;
    if (R) {
      // the mirror is the full art width (on a phone ~2x the screen), so it sits centred inside a
      // page-wide window that clips it (place() sizes both); bare in the footer, it would widen phones
      wrap = document.createElement('div'); wrap.className = 'w-reflect'; wrap.setAttribute('aria-hidden', 'true');
      wrap.style.overflow = 'hidden';
      refl = document.createElement('canvas'); refl.width = W; refl.height = R;
      refl.style.cssText = 'position:absolute;left:50%;top:0;transform:translateX(-50%);height:100%;image-rendering:pixelated';
      rx = refl.getContext('2d'); rimg = rx.createImageData(W, R);
      wrap.appendChild(refl);
      (document.querySelector('.foot') || document.body).appendChild(wrap);
    }
    function reflect(dt) {
      t += dt;
      const rows = src.getImageData(0, H - R, W, R).data, o = rimg.data; o.fill(0);
      for (let i = 0; i < R; i++) {
        // stretched (the mirror runs at half speed, so each light becomes a long streak), rippling sideways, fading
        const sy = R - 1 - Math.min(R - 1, Math.floor(i * 0.8));
        const fade = 0.62 * Math.pow(1 - i / R, 1.4) * (i & 1 ? 0.5 : 1);   // odd rows dimmer: the water's lines
        const wob = Math.round(Math.sin(i * 0.22 + t * 1.5) * (0.4 + i * 0.035) + Math.sin(i * 0.07 - t * 0.6) * 0.6);
        for (let x = 0; x < W; x++) {
          const sx = x + wob; if (sx < 0 || sx >= W) continue;
          const j = (sy * W + sx) * 4, lum = rows[j] * 0.3 + rows[j + 1] * 0.55 + rows[j + 2] * 0.15;
          if (lum < 55) continue;
          const k = (i * W + x) * 4, g = Math.min(1, (lum - 55) / 90) * fade;
          o[k] = rows[j]; o[k + 1] = rows[j + 1]; o[k + 2] = rows[j + 2]; o[k + 3] = 255 * g;
        }
      }
      rx.putImageData(rimg, 0, 0);
    }
    function draw(dt = 0) {
      ctx.globalCompositeOperation = 'source-over';
      ctx.clearRect(0, 0, W, H);
      if (vid.readyState >= 2) { const k = vid.videoWidth / W; ctx.drawImage(vid, 0, cy0 * k, vid.videoWidth, cyh * k, 0, 0, W, H); }
      else ctx.drawImage(still, 0, cy0, W, cyh, 0, 0, W, H);
      if (matte) { ctx.globalCompositeOperation = 'destination-in'; ctx.drawImage(matte, 0, 0, W, H); }
      else if (d.fade) { ctx.globalCompositeOperation = 'destination-in'; ctx.drawImage(mask.c, 0, 0); }
      ctx.globalCompositeOperation = 'source-over';
      for (const o of overlays) {
        if (o.screen) { o.screen.tick(dt); if (!o.screen.hires) ctx.drawImage(o.screen.canvas, o.x, o.y - cy0); }
        else ctx.drawImage(o.img, o.x, o.y - cy0);
      }
      if (R) reflect(dt);
    }
    draw();
    // hi-res screens (billboards with more fidelity) sit over the street as their own canvases, in % of it
    const hi = overlays.filter((o) => o.screen?.hires);
    let el = c;
    if (hi.length) {
      el = document.createElement('div');
      c.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;image-rendering:pixelated';
      el.appendChild(c);
      for (const o of hi) {
        const sc = o.screen.canvas;
        const bxx = o.screen.box ?? { x: 0, y: 0, w: o.w, h: o.h };   // a screen may be bigger than its billboard (the hologram)
        sc.style.cssText = `position:absolute;left:${((o.x + bxx.x) / W) * 100}%;top:${((o.y + bxx.y - cy0) / H) * 100}%;width:${(bxx.w / W) * 100}%;height:${(bxx.h / H) * 100}%;image-rendering:auto`;
        el.appendChild(sc);
      }
    }
    // (the hologram billboard's own film wakes and rests with the street's)
    const setActive = (on) => { vidActive(on); for (const o of overlays) o.screen?.setActive?.(on); };
    return { canvas: el, h: H, tick: draw, setActive, reflection: refl, reflectWrap: wrap, reflectRows: R };
  }

  // drifting points of light over the city: warm and pink motes rising slow, swaying,
  // twinkling, each a pixel with a dim cross of four around it
  function makeMotes(d) {
    const { c, ctx } = pixelCanvas(FULL, d.h);
    const r = rng(41), cols = ['#FDD864', '#FDAD30', '#F297EB', '#FFB3EA', '#E9E4EC'].map((x) => hex(x));
    const ms = [];
    for (let i = 0; i < (d.count ?? 40); i++) ms.push({ x: r() * FULL, y: r() * d.h, v: 1.2 + r() * 2.6, sw: 4 + r() * 10, ph: r() * 6.28, tw: 0.8 + r() * 2, c: cols[(r() * cols.length) | 0] });
    let t = 0;
    function draw(dt) {
      t += dt; ctx.clearRect(0, 0, FULL, d.h);
      for (const m of ms) {
        m.y -= m.v * dt; if (m.y < -4) { m.y = d.h + 4; m.x = r() * FULL; }
        const x = Math.round(m.x + Math.sin(t * 0.5 + m.ph) * m.sw), y = Math.round(m.y);
        const a = 0.45 + 0.55 * Math.max(0, Math.sin(t * m.tw + m.ph));
        ctx.fillStyle = `rgba(${m.c[0]},${m.c[1]},${m.c[2]},${a})`; ctx.fillRect(x, y, 1, 1);
        ctx.fillStyle = `rgba(${m.c[0]},${m.c[1]},${m.c[2]},${a * 0.35})`;
        ctx.fillRect(x - 1, y, 1, 1); ctx.fillRect(x + 1, y, 1, 1); ctx.fillRect(x, y - 1, 1, 1); ctx.fillRect(x, y + 1, 1, 1);
      }
    }
    draw(0);
    return { canvas: c, tick: draw };
  }

  function makeTraffic(d) {
    const { c, ctx } = pixelCanvas(FULL, d.h);
    const r = rng(23), cars = [];
    const lanes = [18, 34, 52, 70, 88];
    for (let i = 0; i < (d.count ?? 8); i++) cars.push({ x: r() * FULL, lane: lanes[i % lanes.length], v: (12 + r() * 30) * (i % 2 ? 1 : -1), c: r() < 0.5 ? '#FF6FD2' : '#00E8FF' });
    function draw(dt) {
      ctx.clearRect(0, 0, FULL, d.h);
      for (const k of cars) {
        k.x += k.v * dt; if (k.x > FULL + 20) k.x = -20; if (k.x < -20) k.x = FULL + 20;
        const x = Math.round(k.x), y = k.lane, dir = Math.sign(k.v);
        ctx.fillStyle = `rgb(${hex('#151B45').join(',')})`; ctx.fillRect(x - 3, y, 7, 2);
        ctx.fillStyle = `rgb(${hex(k.c).join(',')})`; ctx.fillRect(x + (dir > 0 ? 3 : -4), y, 1, 1);
        // the light trail behind it, dithered out
        for (let j = 1; j < 10; j++) if (bayer(j, y) < 1 - j / 10) ctx.fillRect(x - dir * (3 + j), y + 1, 1, 1);
      }
    }
    draw(0);
    return { canvas: c, tick: draw };
  }

  // ---- sky: one tall dithered gradient behind everything ----------------------------------------------------------
  let skyEl = null, skyKey = '';   // (skyKey: the page height and scale it was painted for)
  function paintSky() {
    const h = Math.round(docH / s);
    const { c, ctx } = pixelCanvas(FULL, h);
    const stops = cfg.sky.map(([a, col, dy]) => [(yOf(a) + (dy ?? 0) * s) / s, hex(col)]).sort((a, b) => a[0] - b[0]);
    const img = ctx.createImageData(FULL, h);
    for (let y = 0; y < h; y++) {
      let i = 0; while (i < stops.length - 2 && stops[i + 1][0] < y) i++;
      const [y0, c0] = stops[i], [y1, c1] = stops[i + 1];
      const t = y1 > y0 ? Math.min(1, Math.max(0, (y - y0) / (y1 - y0))) : 1;
      for (let x = 0; x < FULL; x++) {
        const p = t > bayer(x, y) ? c1 : c0, o = (y * FULL + x) * 4;
        img.data[o] = p[0]; img.data[o + 1] = p[1]; img.data[o + 2] = p[2]; img.data[o + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    c.className = 'w-layer w-canvas w-sky';
    if (skyEl) skyEl.remove();
    root.prepend(c); skyEl = c;
    c.style.left = (-frameX * s) + 'px'; c.style.top = '0px'; c.style.width = FULL * s + 'px'; c.style.height = h * s + 'px';
  }

  // ---- go ---------------------------------------------------------------------------------------------------------
  measure();
  paintSky(); skyKey = `${docH}|${s}`;
  // a layer that's off isn't built at all (no element, no art, no film); ?tune builds it when it's
  // switched on
  await Promise.all(L.filter((l) => l.d.on !== false).map((l) => build(l).catch((e) => console.warn('world layer', l.d.id, e))));
  animate(); scroll();
  root.classList.add('on');

  // the films (the street's scene + its hologram billboard, the hologram) fetch and decode only
  // near the screen: a layer warms within a screen of the viewport and cools only past a screen and a half (no
  // flapping at the edge); setActive hears only the changes. (Under Reduce Motion this loop never runs: no films)
  const warm = (l, sy) => {
    if (!l.el || l.d.on === false) return false;
    const top = l.top + (l.dy || 0) - sy, m = vh * (l.warm ? 1.5 : 1);
    return top < vh + m && top + l.hCss > -m;
  };

  // (the planet also holds still while the page is being scrolled, and picks up again a moment after: redrawing it
  // takes the main thread long enough to hitch a scroll, and at a third of a turn a minute nobody sees it pause)
  let raf = 0, prev = performance.now(), lastScroll = -1e9;
  function frame(now) {
    const dt = Math.min(0.1, (now - prev) / 1000); prev = now;
    const scrolling = now - lastScroll < 220, sy = scrollY;           // (read once: the ticks below touch styles)
    for (const l of L) {
      if (l.inst?.setActive) { const w = warm(l, sy); if (w !== !!l.warm) { l.warm = w; l.inst.setActive(w); } }
      if (!l.inst?.tick || !visible(l, sy)) continue;
      if (scrolling && l.d.type === 'planet') continue;
      l.acc += dt;
      const step = 1 / (l.fps || 12);
      if (l.acc >= step) { l.inst.tick(l.acc); l.acc = 0; }
    }
    raf = reduce.matches ? 0 : requestAnimationFrame(frame);
  }
  if (!reduce.matches) raf = requestAnimationFrame(frame);
  document.addEventListener('visibilitychange', () => {
    for (const l of L) if (l.warm) l.inst?.setActive?.(!document.hidden);   // (the warm films rest with the tab)
    if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } else if (!raf && !reduce.matches) { prev = performance.now(); raf = requestAnimationFrame(frame); }
  });

  let ticking = false;
  addEventListener('scroll', () => { lastScroll = performance.now(); if (!ticking) { ticking = true; requestAnimationFrame(() => { scroll(); ticking = false; }); } }, { passive: true });
  let rz = 0, lastW = innerWidth, lastH = innerHeight;
  // a phone fires resize every time its toolbar shows or hides during a scroll, and each one
  // would rebuild the whole background, the page-tall sky included. A height-only change under 160 px is that
  // toolbar: nothing here depends on it. The sky is repainted only when the page's height or scale has changed.
  const relayout = (e) => {
    if (e?.type === 'resize') {
      if (innerWidth === lastW && Math.abs(innerHeight - lastH) < 160) return;
      lastW = innerWidth; lastH = innerHeight;
    }
    clearTimeout(rz);
    rz = setTimeout(async () => {
      const oldS = s; measure();
      const k = `${docH}|${s}`; if (k !== skyKey) { skyKey = k; paintSky(); }
      for (const l of L) {
        if (l.d.type === 'image' && l.el) l.el.style.backgroundSize = `${(l.tw ?? l.w) * s}px ${l.h * s}px`;
        if (l.d.type === 'stars' && l.el && Math.abs(oldS - s) > 1e-6) { l.inst = makeStars(l.d); l.h = l.inst.h; swap(l, l.inst.canvas); }
        place(l);
      }
      animate(); scroll();
    }, 120);
  };
  addEventListener('resize', relayout);
  addEventListener('mrzoo:layout', relayout);   // foot.js says when it has moved the city's margin (layout changed)
  new ResizeObserver(relayout).observe(document.body);

  if (DEV && new URLSearchParams(location.search).has('tune')) tunePanel(cfg, L, { place, scroll: () => { animate(); scroll(); }, build, paintSky, measure, relayout });
}

// ---- overrides from ?tune (kept per browser while tuning; dev hosts only) ------------------------------------------
const KEY = 'mrzoo-world-tune';
function applyOverrides(cfg) {
  if (!DEV || !new URLSearchParams(location.search).has('tune')) return;
  try {
    const o = JSON.parse(localStorage.getItem(KEY) || '{}');
    for (const l of cfg.layers) if (o[l.id]) Object.assign(l, o[l.id]);
    if (o._panelAlpha !== undefined) cfg.panelAlpha = o._panelAlpha;
  } catch { /* storage blocked: tune without memory */ }
}

function tunePanel(cfg, L, api) {
  const box = document.createElement('div');
  box.className = 'w-tune';
  const fields = [['on', 'checkbox'], ['x', 1], ['y', 1], ['p', 0.01], ['o', 0.01], ['z', 1], ['speed', 0.1], ['drift', 0.1], ['pick', 1], ['mode', 'text'], ['size', 1], ['r', 1]];
  const save = () => {
    const o = {};
    for (const l of L) o[l.d.id] = Object.fromEntries(fields.map(([k]) => [k, l.d[k]]).filter(([, v]) => v !== undefined));
    o._panelAlpha = cfg.panelAlpha;
    try { localStorage.setItem(KEY, JSON.stringify(o)); } catch { /* fine */ }
    return o;
  };
  const rows = L.map((l) => {
    const d = l.d;
    const inputs = fields.filter(([k]) => d[k] !== undefined || k === 'on').map(([k, step]) => {
      const v = d[k] ?? (k === 'on' ? true : '');
      return step === 'checkbox'
        ? `<label><input type="checkbox" data-id="${d.id}" data-k="on" ${v !== false ? 'checked' : ''}> show</label>`
        : `<label>${k}<input data-id="${d.id}" data-k="${k}" ${step === 'text' ? 'type="text" size="5"' : `type="number" step="${step}"`} value="${v}"></label>`;
    }).join('');
    return `<details><summary>${d.id}</summary><div class="w-tune-f">${inputs}</div></details>`;
  }).join('');
  box.innerHTML = `<p class="w-tune-h">World layers <button data-act="copy">Copy config</button> <button data-act="reset">Reset</button></p>
    <label class="w-tune-row">panels <input type="range" min="0" max="1" step="0.01" value="${cfg.panelAlpha}" data-act="panel"></label>${rows}`;
  document.body.appendChild(box);
  box.addEventListener('input', async (e) => {
    const t = e.target;
    if (t.dataset.act === 'panel') { cfg.panelAlpha = +t.value; document.documentElement.style.setProperty('--panel-a', cfg.panelAlpha); save(); return; }
    const l = L.find((x) => x.d.id === t.dataset.id); if (!l) return;
    const k = t.dataset.k;
    l.d[k] = t.type === 'checkbox' ? t.checked : t.type === 'number' ? +t.value : t.value;
    if (k === 'pick' && l.inst) l.inst.pick = l.d.pick;
    if (k === 'mode' && l.inst?.setMode) l.inst.setMode(l.d.mode);
    // (a layer that was off from the start was never built: switched on, it's built now)
    if (k === 'r' || k === 'size' || (k === 'on' && l.d.on !== false && !l.el)) await api.build(l);
    api.place(l); api.scroll(); save();
  });
  box.addEventListener('click', async (e) => {
    const act = e.target.dataset?.act;
    if (act === 'copy') {
      const text = JSON.stringify(save(), null, 1);
      try { await navigator.clipboard.writeText(text); e.target.textContent = 'Copied'; } catch { console.log(text); e.target.textContent = 'In console'; }
      setTimeout(() => (e.target.textContent = 'Copy config'), 1500);
    }
    if (act === 'reset') { try { localStorage.removeItem(KEY); } catch { /* fine */ } location.reload(); }
  });
}
