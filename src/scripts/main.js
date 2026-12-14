// Vanilla, order-dependent script driving the hero's scroll-lock mechanic; it is kept as one tightly-coupled
// file on purpose. Case-study video lazy loading targets `.case-video[data-src]` generically, so adding a case
// study needs no JS change.

// THE FACE SWITCH (src/data/hero.js): FACE_HOME says which box the hero's emoji face lives in: 'hero' = the reveal
// window (#clipBoxInner, on-screen gate #heroSticky), 'doordash' = the DoorDash hero photo (#ddFaceFrame for both).
// It is a build-time constant: the bundler folds every `FACE_HOME === 'hero'` test below away.
import { FACE_HOME } from '../data/hero.js';

// ── HEADLINE: no hover effect

// ── REFS
const lionTopEl = document.getElementById('lionTop');
const lionBotEl = document.getElementById('lionBot');
const boxEl   = document.getElementById('clipBox');
const boxInnerEl = document.getElementById('clipBoxInner');

// ── MOBILE HERO ──────────
// Phones open on the rotated lion composite as an IN-FLOW 100svh cover (see MobileSplash.astro / the MOBILE HERO
// block in global.css) and scroll straight into the case studies. The desktop hero (#heroScroll) is display:none
// under splash-mode and its painter / reveal video / scroll driver / resize re-init all stay dormant, so phones
// never fetch the reveal video. The hero's one lion <video> (whose fetch the parser already started) is moved into
// the cover pane, costing no extra media bytes. The autoplay gesture-retry is splash-local (the shared retry would
// start covered videos' downloads).
// Phone portrait (narrow) or phone landscape (short), and only a real touch device: `(hover: none) and
// (pointer: coarse)` means the primary input is touch, so narrow laptop/desktop windows keep the full site. Must
// match the .mobile-splash display media query in global.css so the pre-JS paint and the pinned mode agree.
const isTouchDevice = window.matchMedia('(hover: none) and (pointer: coarse)').matches;
const splashMode = isTouchDevice &&
                   (window.matchMedia('(max-width: 768px)').matches ||
                    window.matchMedia('(max-height: 500px)').matches) &&
                   !!document.getElementById('splashPane');
if (splashMode) {
  document.documentElement.classList.add('splash-mode');
  const pane = document.getElementById('splashPane');
  // Lock the artwork to the GLASS: the composite's target is -90° in the
  // device's NATURAL (portrait) frame; the viewport is rotated clockwise
  // by screen.orientation.angle relative to that frame (90 = device turned
  // counter-clockwise), so rendering at (-90 − angle) keeps the physical
  // image identical however the phone is held. window.orientation is the
  // pre-16.4 iOS fallback (same convention once normalized).
  const cover = document.getElementById('mobileSplash');
  {
    // set on the COVER: every rotor layer (lion, DENMAN, labels) inherits it
    const rotHost = cover;
    const setRot = () => {
      let a = (screen.orientation && typeof screen.orientation.angle === 'number')
        ? screen.orientation.angle
        : (typeof window.orientation === 'number' ? window.orientation : 0);
      a = ((a % 360) + 360) % 360;
      rotHost.style.setProperty('--splash-rot', (-90 - a) + 'deg');
    };
    setRot();
    if (screen.orientation && screen.orientation.addEventListener) {
      screen.orientation.addEventListener('change', setRot);
    }
    window.addEventListener('orientationchange', setRot);
    window.addEventListener('resize', setRot);
  }
  const lead = document.querySelector('.lion-video');
  if (lead) {
    // Hero.astro's PHONE FAST PATH has normally moved it here already
    // (and put the mp4 first) before this module was even requested;
    // this is the fallback for an engine that skipped the inline script
    // — APPENDED, so it paints after the poster still.
    if (lead.parentElement !== pane) pane.appendChild(lead);
    if (lead.paused) lead.play().catch(() => {});
    // [CRITICAL PATH]'s gate: on desktop the painter resolves lionRunning
    // on the first painted frame; on phones the element itself is the
    // painter. Resolve it on 'playing' (or now, if the fast path already
    // has it running) — the resolver is assigned lower in this module,
    // synchronously, before any media event can fire.
    const lionUp = () => {
      const r = window.__lionIsRunning;
      if (r) { window.__lionIsRunning = null; r(); }
    };
    if (!lead.paused && lead.readyState >= 3) setTimeout(lionUp, 0);
    else lead.addEventListener('playing', lionUp, { once: true });
    // [LION KEEPALIVE] The walk must be moving whenever the cover is on screen (back up from the card, after a tab
    // switch, out of Low Power Mode). It rests while the cover is off screen (battery) and is kicked the moment the
    // cover returns; any engine-side pause while the cover is showing is re-kicked too, and every touch lift (plus
    // the first click, for a coarse pointer that is not a finger) is a gesture-backed retry for Low Power Mode, all
    // cover-gated so a tap far down the page never wakes the resting lion.
    let coverOn = true;
    const kick = () => { if (coverOn && !document.hidden && lead.paused) lead.play().catch(() => {}); };
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((entries) => {
        entries.forEach((en) => {
          coverOn = en.isIntersecting;
          if (coverOn) kick();
          else if (!lead.paused) lead.pause();
        });
      }, { threshold: 0 }).observe(cover);
    }
    lead.addEventListener('pause', () => { setTimeout(kick, 150); });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) kick(); });
    window.addEventListener('pageshow', kick);
    window.addEventListener('touchend', kick, { passive: true });
    window.addEventListener('click', kick, { once: true });
  }
  // [STAGGERED EXIT] As the cover scrolls away its layers leave in order: the corner labels first (3.6x the scroll,
  // gone by ~28% of the cover), then the DENMAN lettering (1.9x); the lion stays back at 0.4x as a parallax backdrop
  // the rising card slides over, and the paper ground goes with the cover at the scroll itself. Pure functions of
  // scrollY, so the return trip reassembles the cover the same way. Scroll-linked, rAF-throttled, transforms on the
  // screen axis outside the rotation.
  {
    const layerInfo = cover.querySelector('.splash-layer-info');
    const layerDenman = cover.querySelector('.splash-layer-denman');
    const layerLion = cover.querySelector('.splash-layer-lion');
    const exitReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (layerInfo && layerDenman && layerLion && !exitReduced) {
      let raf = 0;
      const paint = () => {
        raf = 0;
        const y = Math.max(0, window.scrollY);
        if (y > cover.offsetHeight + 60) return;   // cover gone: nothing to move
        layerInfo.style.transform = `translate3d(0, ${(-2.6 * y).toFixed(1)}px, 0)`;     // 3.6x
        layerDenman.style.transform = `translate3d(0, ${(-0.9 * y).toFixed(1)}px, 0)`;   // 1.9x
        // PARALLAX: the lion stays back, moving at 0.4x the scroll (+0.6y against the cover), so the rising black
        // card slides over it; the cover's overflow clips it at the seam, so the red always meets the black with
        // no paper between. The paper strip uncovered at the cover's top edge is always above the viewport.
        layerLion.style.transform = `translate3d(0, ${(0.6 * y).toFixed(1)}px, 0)`;      // 0.4x
      };
      window.addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(paint); }, { passive: true });
      window.addEventListener('resize', () => { if (!raf) raf = requestAnimationFrame(paint); });
      paint();
    }
  }
  // [BAR TINT] The band under the lion is Safari's own bottom bar, which tints itself from the page's theme-color
  // or, absent one, its own gray. Phones carry a live theme-color: the ground under the bar, i.e. the outermost
  // painted ancestor (below <body>) of the DOM-last block touching the viewport's bottom strip (the one that paints
  // on top). Safari then paints its bar the hero paper over the lion, the card's black, each section's ground after.
  // Boundary-driven: one IntersectionObserver whose root is the bottom 1% of the viewport (a percentage margin
  // re-evaluates itself when Safari's bar collapses) over the top-level blocks and each section's direct
  // children; the colour is re-derived only when a block enters or leaves that strip, and when [HERO PAPER SAMPLE]
  // lands its tone.
  {
    let meta = document.querySelector('meta[name="theme-color"]');
    if (!meta) {
      meta = document.createElement('meta');
      meta.name = 'theme-color';
      document.head.appendChild(meta);
    }
    const clear = (bg) => !bg || bg === 'transparent' || bg === 'rgba(0, 0, 0, 0)';
    const groundOf = (el) => {
      let n = el;
      let found = '';
      while (n && n !== document.body && n !== document.documentElement) {
        const bg = getComputedStyle(n).backgroundColor;
        if (!clear(bg)) found = bg;   // keep walking: outermost wins
        n = n.parentElement;
      }
      return found;
    };
    const blocks = [...document.querySelectorAll('#mobileSplash, #mobileCardScroller, section[id^="section-"], section[id^="section-"] > *')];
    const under = new Set();
    let last = '';
    const tint = () => {
      let c = '';
      for (const b of blocks) {
        if (!under.has(b)) continue;
        const g = groundOf(b);
        if (g) c = g;                 // DOM-last painted block wins
      }
      if (!c) c = getComputedStyle(document.documentElement).backgroundColor;
      if (c && c !== last) { last = c; meta.content = c; }
    };
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((entries) => {
        entries.forEach((en) => { if (en.isIntersecting && en.intersectionRect.height > 0) under.add(en.target); else under.delete(en.target); });
        tint();
      // -1px at the bottom: a block whose top sits exactly on the viewport's
      // bottom edge must NOT count as intersecting at load (a zero-height
      // touch reports isIntersecting and then never fires again as the
      // overlap grows); with the strip ending a pixel short it enters
      // the strip on the first real pixel of overlap instead
      }, { rootMargin: '-99% 0px -1px 0px', threshold: 0 });
      blocks.forEach((b) => io.observe(b));
    }
    if ('MutationObserver' in window) {
      // the paper sample writes --hero-paper onto <html style>
      new MutationObserver(tint).observe(document.documentElement, { attributes: true, attributeFilter: ['style'] });
    }
    tint();
  }
  // [HAPTIC] the one click a web page can raise on an iPhone: a hidden <input type=checkbox switch> toggled by
  // script gives the system detent haptic on iOS 17.4+ (Safari's switch trick); every other engine gets nothing,
  // silently. Shared by the card's reverse-out and the first-page speed bumps. The synthetic click must not
  // bubble: it reached the window's one-shot autoplay retry and re-played the resting lion, and any other click
  // listener (the menu's close-on-outside-click) would hear it.
  let haptic = () => {};
  if (document.documentElement.classList.contains('ua-ios')) {
    const label = document.createElement('label');
    label.setAttribute('aria-hidden', 'true');
    label.style.display = 'none';
    const sw = document.createElement('input');
    sw.type = 'checkbox';
    sw.setAttribute('switch', '');
    sw.tabIndex = -1;
    label.appendChild(sw);
    document.body.appendChild(label);
    label.addEventListener('click', (e) => e.stopPropagation());
    sw.addEventListener('click', (e) => e.stopPropagation());
    let last = 0;
    haptic = () => {
      const t = performance.now();
      if (t - last < 60) return;   // one click per detent, never a buzz
      last = t;
      try { label.click(); } catch (e) { /* no haptics here */ }
    };
  }
  // [WEBSITE TEMPO] The Broadway website loop's page-to-page transitions run 30% faster on phones. The loop is one
  // encoded file, so the rate does it; set as the default too, because load() resets the rate and
  // [IOS SOURCE ORDER] reloads these.
  document.querySelectorAll('.broadway-video').forEach((v) => { v.defaultPlaybackRate = 1.3; v.playbackRate = 1.3; });

  // [PHOTO SLIDES] The Doritos + Trump Machine photo rows run as a one-frame slideshow on phones: the next still
  // slides in from the left as the current one leaves to the right (mobile.css stacks the stills and owns the
  // motion; reduced motion swaps without the slide). Runs only while the row is on screen. The stills are
  // lazy-loaded and parked off-screen, so they are told to load a screen and a half early; a still that slides in
  // blank is worse than no slideshow. The choreography plays at 0.4x: a still every 2.5s and a 1.375s slide (in
  // mobile.css).
  document.querySelectorAll('#section-doritos .photo-row, #section-trump .photo-row').forEach((row) => {
    const imgs = [...row.querySelectorAll('img')];
    if (imgs.length < 2) return;
    let i = 0, timer = 0;
    row.classList.add('is-live');
    imgs[0].classList.add('slide-cur');
    const step = () => {
      const cur = imgs[i]; i = (i + 1) % imgs.length; const next = imgs[i];
      imgs.forEach((im) => { if (im !== cur) im.classList.remove('slide-out'); });
      void row.offsetWidth;   // commit the parked resets before the new motion starts
      cur.classList.remove('slide-cur'); cur.classList.add('slide-out');
      next.classList.add('slide-cur');
    };
    // cadence: --slides-step on :root (2500ms; a DialKit dial in dev), read
    // each time the row comes on screen
    const stepMs = () => { const v = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--slides-step')); return Number.isFinite(v) && v > 0 ? v : 2500; };
    new IntersectionObserver(([e]) => {
      if (timer) { clearInterval(timer); timer = 0; }
      if (e.isIntersecting) timer = setInterval(step, stepMs());
    }, { threshold: 0.2 }).observe(row);
    new IntersectionObserver(([e], io) => {
      if (!e.isIntersecting) return;
      imgs.forEach((im) => { im.loading = 'eager'; });
      io.disconnect();
    }, { rootMargin: '150% 0px' }).observe(row);
  });

  // [PGE LOCK] PG&E locks: the phone frame pins near the top of the glass and 65lvh of runway scrolls under it, so
  // nothing on screen moves, and the visitor's own scroll brings the pair up: the phone first, the film inside it
  // a beat behind, both fully there by 70% of the hold so the last third is a clean look before the page
  // releases. Scroll-driven, like the crowd sentence and the card: the scroll is the timeline, so no CSS
  // transition is involved.
  //
  // Armed from script (mobile.css keys both the pin and the hidden state off .lock-armed), so a script that never
  // runs leaves the frame in flow, fully visible, and reduced motion opts out of the pin as well as the fade.
  // reduced motion opts out of the pin as well as the fade.
  {
    const lock = document.querySelector('#section-pge .phone-lock');
    const frame = lock && lock.querySelector('.phone-frame');
    if (lock && frame && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      lock.classList.add('lock-armed');
      // One shot, as the phone arrives: mobile.css owns the motion from here. (Scroll-linked, a flick spent the
      // whole reveal in two frames on a real phone.) Watch the FRAME, not the wrappers: they are display: contents
      // and so have no box for an observer to report.
      new IntersectionObserver(([e], io) => {
        if (!e.isIntersecting) return;
        lock.classList.add('is-in');
        io.disconnect();
      }, { rootMargin: '0px 0px -15% 0px' }).observe(frame);
    }
  }

  // [FIRST PAGE STOP] Scroll-snap hunts, so this is a hard stop on momentum instead: while the finger is up and a
  // fling carries a listed section's top toward the top of the screen (into the last WIN px on the way down, or
  // back within WIN px on the way up) the page is set to that exact position in one frame (a programmatic scroll
  // ends iOS inertia dead; no glide, no seek) and the phone clicks. The next gesture scrolls on from there: the
  // rule only fires on an APPROACH from beyond the window, so leaving the first page in either direction is free.
  // Never while a finger is down (the drag would fight it) and never during the card's own cover slide. One rAF
  // per scroll frame, one rect read per section.
  {
    // every standard section; the whale + info closers stay free
    const STOP_SECTIONS = [
      'section-doordash', 'section-brandsites', 'section-infinity', 'section-broadway', 'section-microsoft',
      'section-pge', 'section-doritos', 'section-amazon', 'section-seamless', 'section-jello',
      'section-goodyear', 'section-trump', 'section-bookclub', 'section-metlife',
    ];
    const stops = STOP_SECTIONS.map((id) => document.getElementById(id)).filter(Boolean)
      .map((sec) => ({ sec, prev: null, last: 0 }));
    const cardEl = document.getElementById('mobileCard');
    if (stops.length && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const WIN = 60;
      let touching = false;
      let raf = 0;
      window.addEventListener('touchstart', () => { touching = true; }, { passive: true });
      window.addEventListener('touchend', () => { touching = false; }, { passive: true });
      window.addEventListener('touchcancel', () => { touching = false; }, { passive: true });
      const check = () => {
        raf = 0;
        const now = performance.now();
        const sliding = cardEl && cardEl.classList.contains('mcard-launch');
        for (const st of stops) {
          const top = st.sec.getBoundingClientRect().top;
          // a finger's fling moves well under 200px per frame; a menu jump
          // or the card's slide crossing this window moves far more —
          // those are not the visitor arriving, leave them alone
          const travel = st.prev === null ? 0 : Math.abs(top - st.prev);
          if (st.prev !== null && !touching && !sliding && travel <= 240 && now - st.last > 400) {
            const arrivingDown = st.prev > WIN && top <= WIN;      // fling down: first page arrives
            const arrivingUp = st.prev < -WIN && top >= -WIN;      // fling up: first page returns
            if (arrivingDown || arrivingUp) {
              st.last = now;
              window.scrollTo(0, Math.round(window.scrollY + top));   // lock: the page stops here
              haptic();
              st.prev = 0;
              continue;
            }
          }
          st.prev = top;
        }
      };
      window.addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(check); }, { passive: true });
      check();
    }
  }
  // [MOBILE CARD] The lion is a plain page that scrolls off under the thumb, and THE CARD (MobileSplash.astro:
  // lines, film, plunger) rides up underneath in flow. The card is sticky inside .mcard-scroller; once pinned, the
  // scroll lock (the runway) drives the choreography. Three jobs here:
  // (1) the film: armed (src + fetch) on the first touch/scroll or 1.8 s after load, never in the lion's first
  //     request wave, so it is running as the card rides up; played while the card is really on screen, paused off
  //     screen. data-mcard-src keeps it out of the shared .case-video[data-src] observer.
  // (2) the plunger + reverse-out: runway progress p (0 = just pinned, 1 = runway end) coils the arrow tail from
  //     full to COILED (--mcard-coil, continuous under the thumb) and reverses the lines out top to bottom (.is-rev,
  //     one per 1/14 of the runway), each a pop (.is-tick) and a click, the iOS haptic being Safari's switch trick
  //     (a hidden <input type=checkbox switch> toggled by script gives the system detent haptic on iOS 17.4+; every
  //     other engine gets the visual only, silently). Back up the runway un-reverses them.
  // (3) the launch: after the last line has reversed and been read (a hold), the page slides one screen at a steady
  //     pace (no pop, no acceleration): the next section (.mcard-next, pulled up a screen and layered above) rises
  //     OVER the pinned card and covers it, the tail snapping back to full. Never while a finger is down (fires on
  //     the lift); a touch or wheel during the shot cancels it; scrolling back below the last line re-arms it.
  //     Reduced motion: no shot, the rest is scroll-driven anyway.
  {
    const card = document.getElementById('mobileCard');
    const scroller = document.getElementById('mobileCardScroller');
    if (card && scroller) {
      const vid = card.querySelector('video[data-mcard-src]');
      const lines = [...card.querySelectorAll('.mcard-line')];
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (vid) {
        const arm = () => {
          if (vid.getAttribute('src')) return;
          vid.preload = 'auto';
          vid.src = vid.dataset.mcardSrc;   // the src setter starts the load
        };
        // Never in the lion's first wave (an edge-touching observer armed this 3.7 MB file in the same millisecond as
        // the lion's own bytes): only once the lion has its first frame, then the first touch or scroll arms it, or
        // 1.8 s after load.
        const lionReady = (lead && lead.readyState < 2)
          ? new Promise((r) => { lead.addEventListener('loadeddata', r, { once: true }); setTimeout(r, 4000); })
          : Promise.resolve();
        const armSoon = () => lionReady.then(() => setTimeout(arm, 300));
        window.addEventListener('touchstart', armSoon, { passive: true, once: true });
        window.addEventListener('scroll', armSoon, { passive: true, once: true });
        const armLate = () => lionReady.then(() => setTimeout(arm, 1800));
        if (document.readyState === 'complete') armLate();
        else window.addEventListener('load', armLate, { once: true });
        if ('IntersectionObserver' in window) {
          new IntersectionObserver((entries) => {
            entries.forEach((en) => {
              if (en.isIntersecting) { arm(); vid.play().catch(() => {}); }
              else vid.pause();
            });
          }, { threshold: 0.02 }).observe(card);   // really on screen, not edge-touching
        } else {
          arm();
          vid.play().catch(() => {});
        }
      }
      // FADE UP: each line rides in transparent and lifts into place as it enters the viewport under the lion
      // (.is-up, a quick CSS transition); leaving the viewport again (the lion coming back, or the card gone past)
      // drops it, so the next arrival fades up again.
      // ONE AT A TIME: a swipe brings several lines into view in the same frame, so the arrivals are queued: the
      // first holds LEAD ms, then they release one every STAGGER ms, each line's fade starting alone. Leaving is
      // immediate (and un-queues a line still waiting its turn).
      if ('IntersectionObserver' in window) {
        const LEAD = 420;      // ms the first arrival holds before the build starts
        const STAGGER = 200;   // ms between lines
        const queue = [];
        let draining = false;
        const drain = () => {
          const el = queue.shift();
          if (!el) { draining = false; return; }
          if (el.dataset.up === '1') el.classList.add('is-up');
          setTimeout(drain, STAGGER);
        };
        const io = new IntersectionObserver((entries) => {
          entries.forEach((en) => {
            const el = en.target;
            el.dataset.up = en.isIntersecting ? '1' : '0';
            if (en.isIntersecting) {
              if (!el.classList.contains('is-up') && !queue.includes(el)) queue.push(el);
              if (!draining) { draining = true; setTimeout(drain, LEAD); }
            } else {
              el.classList.remove('is-up');
              const i = queue.indexOf(el);
              if (i >= 0) queue.splice(i, 1);
            }
          });
        }, { threshold: 0, rootMargin: '0px 0px -6% 0px' });
        lines.forEach((el) => io.observe(el));
      } else {
        lines.forEach((el) => el.classList.add('is-up'));
      }
      // THE COVER: the first in-flow section after the runway is pulled up one screen and layered above, so the
      // launch slides it over the pinned card (CSS .mcard-next)
      {
        let n = scroller.nextElementSibling;
        while (n && (n.offsetHeight === 0 || getComputedStyle(n).position === 'fixed')) n = n.nextElementSibling;
        if (n) n.classList.add('mcard-next');
      }
      // the cover section's word cascade plays when the cover is COMPLETE (its title observer stands down for it,
      // see the SECTION-INTRO TITLES block): one-shot, on landing or on any scroll that reaches the runway's end
      let coverFired = false;
      const fireCover = () => {
        if (coverFired) return;
        coverFired = true;
        const nx = document.querySelector('.mcard-next');
        if (nx) nx.querySelectorAll('[data-animate-title]').forEach((el) => el.classList.add('animated'));
      };
      const COILED = 0.12;
      const LAST_LINE_HOLD = 1400;  // ms the last reversed line is read before the shot
      let launchTimer = 0;
      let rev = 0;           // lines reversed out so far
      let raf = 0;
      let touching = false;
      let pendingLaunch = false;
      let launching = false;
      let launched = false;
      lines.forEach((el) => el.addEventListener('animationend', () => el.classList.remove('is-tick')));
      const pop = (el) => {
        el.classList.remove('is-tick');
        void el.offsetWidth;               // restart the pop mid-fling
        el.classList.add('is-tick');
      };
      const launch = () => {
        if (launching || launched || reduced) { launched = true; return; }
        // The cover belongs to the visitor once a thumb has pushed more than 15% of a screen into it: otherwise
        // scrolling on during the hold still got the shot on the lift, and the tail sprang to full over a half-risen
        // cover. No shot, no release.
        if (window.scrollY - scroller.offsetTop > scroller.offsetHeight - card.offsetHeight * 1.85) { launched = true; pendingLaunch = false; return; }
        launching = true;
        launched = true;
        pendingLaunch = false;
        card.classList.add('mcard-launch');
        card.style.setProperty('--mcard-coil', '1');   // the release
        const from = window.scrollY;
        // the runway's end: the next section has fully covered the card
        const to = scroller.offsetTop + scroller.offsetHeight - card.offsetHeight;
        const t0 = performance.now();
        const DUR = 1000;
        const frame = (now) => {
          if (!launching) { card.classList.remove('mcard-launch'); return; }
          const t = Math.min(1, (now - t0) / DUR);
          const e = t;   // a steady SLIDE: no pop, no acceleration
          window.scrollTo(0, from + (to - from) * e);
          if (t < 1) requestAnimationFrame(frame);
          else { launching = false; card.classList.remove('mcard-launch'); fireCover(); }
        };
        requestAnimationFrame(frame);
      };
      // a touch or a wheel during the slide cancels it (one permanent listener each; per-shot once-listeners
      // would pile up on window)
      window.addEventListener('touchstart', () => { touching = true; launching = false; }, { passive: true });
      window.addEventListener('wheel', () => { launching = false; }, { passive: true });
      const lift = () => {
        touching = false;
        if (pendingLaunch) launch();
      };
      window.addEventListener('touchend', lift, { passive: true });
      window.addEventListener('touchcancel', lift, { passive: true });
      const update = () => {
        raf = 0;
        const runway = scroller.offsetHeight - card.offsetHeight;   // the whole pin
        const coilRunway = runway - card.offsetHeight;               // minus THE COVER's screen
        if (coilRunway <= 0) return;
        const local = window.scrollY - scroller.offsetTop;           // 0 = just pinned
        const p = Math.max(0, Math.min(1, local / coilRunway));
        if (local >= runway - 2) fireCover();   // cover complete by hand (reduced motion, a cancelled shot)
        // a thumb 15% of a screen into the cover owns it: stand the armed
        // shot down so the release never pops over a half-risen section
        if (!launching && local > coilRunway + card.offsetHeight * 0.15) { clearTimeout(launchTimer); pendingLaunch = false; launched = true; }
        if (!launching) card.style.setProperty('--mcard-coil', String(1 - (1 - COILED) * p));
        const want = local <= 0 ? 0 : Math.floor(p * lines.length + 1e-6);   // p ≤ 1
        if (want < lines.length) { launched = false; pendingLaunch = false; clearTimeout(launchTimer); }
        if (want === rev) return;
        if (want > rev) {
          for (let i = rev; i < want; i++) { lines[i].classList.add('is-rev'); pop(lines[i]); }
        } else {
          for (let i = rev - 1; i >= want; i--) lines[i].classList.remove('is-rev');
        }
        rev = want;
        haptic();
        if (want === lines.length && !launched) {
          // a BEAT first: the last line gets read before the next section fires; the shot is armed on a short
          // hold, cancelled if the visitor scrolls back up in the meantime
          clearTimeout(launchTimer);
          launchTimer = setTimeout(() => {
            if (rev < lines.length || launched) return;
            // only if still on the pinned card (a fling past the runway during the hold would otherwise be
            // slid BACK to the section top)
            const rw = scroller.offsetHeight - card.offsetHeight;
            const loc = window.scrollY - scroller.offsetTop;
            // ...and only while the cover has not been started by hand: past the coil's end + 15% of a screen
            // the scroll is the visitor's, with no shot and no release pop
            if (loc < rw - card.offsetHeight - 2 || loc > rw - card.offsetHeight * 0.85) return;
            if (touching) pendingLaunch = true;   // fire on the lift
            else launch();
          }, LAST_LINE_HOLD);
        }
      };
      window.addEventListener('scroll', () => {
        if (!raf) raf = requestAnimationFrame(update);
      }, { passive: true });
      window.addEventListener('resize', () => {
        if (!raf) raf = requestAnimationFrame(update);
      });
      update();
    }
  }
}

// [SPOT HIGHLIGHT]
// Top level, NOT inside the splashMode gate: it runs on every device. The Broadcast section pauses and the
// visitor's own scroll drags a highlighter across the subline, left to right, the type going black under it,
// selling the title as something you can tap for another commercial. An overlay clone of the subline (the credits
// left out) carries the yellow and the black ink; only its clip moves, so the real line never reflows and the glove
// icon rides along. Scroll-linked deliberately: the lock is what keeps the visitor there to spend the scroll on it.
// global.css arms the lock as a 50vh runway with the copy pinned at 12vh; the phone sheet keeps its own 78lvh / 20lvh.
//
// THE BOLD: the highlighted words go to a much heavier weight as the highlight moves across. The overlay and the
// line beneath MUST share glyph metrics (a heavier overlay alone is wider, and the character at the sweep edge
// prints twice), so the weight goes on per WORD, to both twins at once, the moment the sweep front passes a word's
// first third. Each word is wrapped in .spot-w before the clone is made, so the pairs line up by index; the line
// reflows a little as words fatten, but both layers reflow identically.
{
  const lock = document.querySelector('#section-bookclub .spot-lock');
  const stage = lock && lock.querySelector('.spot-lock-stage');
  const line = lock && lock.querySelector('.cs-feature-copy .cs-intro-copy');
  if (lock && stage && line && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    // words first (the hint's own text only; the credits and the glove icon are left as they are), then the clone
    // inherits the spans
    [...line.childNodes].forEach((n) => {
      if (n.nodeType !== 3 || !n.data.trim()) return;
      const frag = document.createDocumentFragment();
      n.data.split(/(\s+)/).forEach((tok) => {
        if (!tok) return;
        if (/^\s+$/.test(tok)) { frag.appendChild(document.createTextNode(tok)); return; }
        const w = document.createElement('span'); w.className = 'spot-w'; w.textContent = tok; frag.appendChild(w);
      });
      n.replaceWith(frag);
    });
    lock.classList.add('lock-armed');
    const hl = document.createElement('span');
    hl.className = 'spot-hl';
    hl.setAttribute('aria-hidden', 'true');
    [...line.childNodes].forEach((n) => {
      if (n.nodeType === 1 && n.classList && n.classList.contains('spot-credits')) return;
      hl.appendChild(n.cloneNode(true));
    });
    line.appendChild(hl);
    const baseWords = [...line.children].filter((el) => el.classList.contains('spot-w'));
    const hlWords = [...hl.querySelectorAll('.spot-w')];
    let raf = 0;
    const paint = () => {
      raf = 0;
      const travel = lock.offsetHeight - stage.offsetHeight;
      if (travel <= 0) return;
      const stick = parseFloat(getComputedStyle(stage).top) || 0;
      const p = Math.min(1, Math.max(0, (stick - lock.getBoundingClientRect().top) / travel));
      hl.style.setProperty('--sweep', (p * 100).toFixed(1) + '%');
      // the sweep front in the overlay's own pixels (the clip is a share of the overlay's width, which grows as
      // words go bold: the same share, so front and clip agree by construction)
      const front = p * hl.offsetWidth;
      hlWords.forEach((w, i) => {
        const on = front >= w.offsetLeft + w.offsetWidth * 0.33;
        w.classList.toggle('is-bold', on);
        if (baseWords[i]) baseWords[i].classList.toggle('is-bold', on);
      });
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(paint); };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    paint();
  }
}

// [IOS SOURCE ORDER] Safari 17.4 gave iPhones WebM/VP9 playback in SOFTWARE (no VP9 hardware decoder on A-series),
// which burns battery and has open crash reports with several WebMs at once. The loop <source> lists put webm
// first for the engines that HW-decode it; on iOS, hoist each video's first non-webm source (mp4/mov) ahead of it.
// Runs at boot before any preload="none" element has picked a source. Clawd is already .mov-first and is untouched
// by the rule.
if (document.documentElement.classList.contains('ua-ios')) {
  document.querySelectorAll('video').forEach((v) => {
    const sources = [...v.querySelectorAll('source')];
    if (sources.length < 2) return;
    const first = sources[0];
    if (!/webm/i.test(first.type || first.src || '')) return;
    const better = sources.find((s) => !/webm/i.test(s.type || s.src || ''));
    if (!better) return;
    v.insertBefore(better, first);
    // preload=none videos haven't selected yet, so the reorder alone is enough. Anything else (the Broadway trio:
    // preload=metadata; the lion is mp4-first already on iOS via Hero.astro's fast path, so it returns above)
    // picked the webm AT PARSE, and moving sources never re-runs selection, so force it. load() restarts from the
    // new first source; autoplay videos get their play() chased. On phones the non-autoplay loops drop to
    // preload=none first: otherwise they probe the CDN twice during the lion's start for a section screens away;
    // their data-lazy-play observer fetches them when they near.
    if (v.preload !== 'none') {
      if (splashMode && !v.autoplay) v.preload = 'none';
      v.load();
      if (v.autoplay) v.play().catch(() => {});
    }
  });
}

// [PHONE SOURCE HOLD] The gif-style loops sit screens below the fold and are meant to fetch only when they near,
// but on a phone they download IN FULL during the lion's own first wave: measured 1.5MB (Broadway burst), 1.5MB (TIB)
// and 4.3MB (the Infiniti gif) on a cold load, against the one fetch [CRITICAL PATH] exists to protect.
//
// preload="none" does not stop it: WebKit downloads the media anyway, with no play() issued and load() called. The
// only thing that reliably holds a media element is having NO resolvable source, so their <source> children are
// parked in a data attribute and put back the moment something wants to play. This is the same shape as
// .case-video's data-src, which is why those films have never had the problem.
//
// Desktop pays this bill too: the same four loops download during the hero's own wave there, so the hold runs
// everywhere rather than only under splashMode. Broadway's rays band has data-lazy-play in the markup so it joins
// the same release path; without it the hold would park a source nothing ever handed back.
//
// The carousel's slides are left alone: they carry data-lazy-play too, but their own block warms them deliberately
// when the carousel nears.
//
// This pass runs after parse, so on a cold load the parser has already opened the four preload=metadata fetches
// before it can park them (measured up to 1.5MB leaked). Those four (Broadway's burst, rays and TIB bands and the
// Infiniti gif) ship with data-held-src written by the template and no <source> children at all; the loop below
// skips them (no children) and the release hands the sources back exactly as before.
const releaseHeldSrc = (v) => {
  if (!v || !v.dataset.heldSrc) return;
  v.insertAdjacentHTML('afterbegin', v.dataset.heldSrc);
  delete v.dataset.heldSrc;
  // The four heaviest loops park their sources IN THE TEMPLATE, so the parser never sees a source and there is
  // nothing to race, but that also means [IOS SOURCE ORDER], which reorders parsed children at boot, never met
  // them. Same hoist here: first non-webm source ahead of a leading webm, so an iPhone gets the mp4 it decodes in
  // hardware.
  if (document.documentElement.classList.contains('ua-ios')) {
    const sources = [...v.querySelectorAll('source')];
    const first = sources[0];
    if (sources.length > 1 && /webm/i.test(first.type || first.src || '')) {
      const better = sources.find((x) => !/webm/i.test(x.type || x.src || ''));
      if (better) v.insertBefore(better, first);
    }
  }
  v.load();
};
// load() is asynchronous, so a play() issued in the same tick is rejected (AbortError) and the loop would sit on
// frame 0 forever (Broadway's burst never started and the band fell through to its rays state). Ask once now and
// once more the moment there is data.
const playWhenReady = (v) => {
  if (!v) return;
  v.play().catch(() => {});
  if (v.readyState < 2) v.addEventListener('loadeddata', () => v.play().catch(() => {}), { once: true });
};
{
  document.querySelectorAll('video[data-lazy-play]:not([autoplay])').forEach((v) => {
    if (v.closest('[data-social-carousel]')) return;
    const srcs = [...v.querySelectorAll('source')];
    if (!srcs.length) return;
    v.dataset.heldSrc = srcs.map((s) => s.outerHTML).join('');
    srcs.forEach((s) => s.remove());
    v.load();   // aborts whatever the parser already had in flight
  });
}

// [HERO PAPER SAMPLE] The hero surrounds (#heroSticky, #heroScroll, .mobile-splash) fall back to #E6E2D8, the
// lion's border paper as Chromium decodes it. Engines land the decode a point or two apart, so once THIS browser
// holds a decodable frame the tone it actually produced is read: the median over the full-width TOP and BOTTOM
// border bands. Those are the pixels the surrounds actually abut (the corners run ~4/255 darker from the source
// vignette and would skew a corner-only sample), and the median shrugs off stray feather/ground pixels. Published
// as --hero-paper. Canvas readback reports the same sRGB values the compositor paints for a same-origin
// sRGB-tagged file, so CSS set to the sample lands pixel-equal to the video edge. Covers splash mode too (boot
// moves the same leader element into the splash pane). Any failure leaves the static fallback standing.
{
  const lion = document.querySelector('.lion-video');
  const samplePaper = () => {
    try {
      const w = lion.videoWidth;
      const h = lion.videoHeight;
      if (!w || !h) return;
      const B = 12;
      const c = document.createElement('canvas');
      c.width = w;
      c.height = B * 2;
      const g = c.getContext('2d', { willReadFrequently: true });
      g.drawImage(lion, 0, 0, w, B, 0, 0, w, B);
      g.drawImage(lion, 0, h - B, w, B, 0, B, w, B);
      const d = g.getImageData(0, 0, w, B * 2).data;
      // per-channel medians via 256-bin histograms (comparator sorts of ~30k elements would run on the first-frame
      // tick)
      const hist = [new Uint32Array(256), new Uint32Array(256), new Uint32Array(256)];
      let opaque = 0;
      for (let i = 0; i < d.length; i += 4) {
        if (d[i + 3] === 0) continue;   // a frame not yet presented reads back transparent
        opaque++;
        hist[0][d[i]]++; hist[1][d[i + 1]]++; hist[2][d[i + 2]]++;
      }
      if (!opaque) return;
      const median = (hh) => { let acc = 0; for (let v = 0; v < 256; v++) { acc += hh[v]; if (acc > opaque / 2) return v; } return 255; };
      const r = median(hist[0]), gr = median(hist[1]), b = median(hist[2]);
      // paper is light: never publish a black/dark readback (it would
      // also become Safari's bar tint on phones via [BAR TINT])
      if ((0.2126 * r + 0.7152 * gr + 0.0722 * b) < 150) return;
      document.documentElement.style.setProperty('--hero-paper', `rgb(${r} ${gr} ${b})`);
    } catch { /* decode/readback refused — the CSS fallback stands */ }
  };
  if (lion) {
    // phones: after the frame is on screen, not on the tick that puts it there (the border bands are static
    // paper, so any frame reads the same)
    const run = splashMode
      ? () => { if (lion.requestVideoFrameCallback) lion.requestVideoFrameCallback(samplePaper); else setTimeout(samplePaper, 0); }
      : samplePaper;
    if (lion.readyState >= 2) run();
    else lion.addEventListener('loadeddata', run, { once: true });
  }
}

// Resolves the moment the lion is actually on screen and moving; the [CRITICAL PATH] block below holds every
// non-essential fetch until then. Declared HERE, above the painter, because on a warm cache paint() runs
// synchronously while the painter is being installed, earlier than the consumer block further down. The timeout is
// a hard failsafe: splash mode never paints these canvases at all, and a decode failure must not strand the rest of
// the page's media.
const lionRunning = new Promise((resolve) => {
  window.__lionIsRunning = resolve;
  setTimeout(resolve, 2500);
});

// [LION PAINTER] Both curtain halves are canvases fed by ONE <video> (Hero.astro). They are drawn from the same
// decoded frame inside the same tick, so the halves cannot disagree about the seam by construction.
//
// Two separate <video> elements (a sourced leader plus a follower fed from a blob of the same file) would not work:
// media elements don't coalesce same-URL fetches the way <img> does, so the loop would download twice, and two
// independent decoders pick their frame against their own jittering clock. Measured, the halves painted DIFFERENT
// frames 92% of the time (mean 89ms, well over one 67ms frame), so the lion's linework stepped across the centre
// cut as it moved. A drift corrector steering currentTime cannot fix it (currentTime is the playback clock, not the
// frame on screen: the clocks read 18ms apart while the pixels were 72ms apart), and a phase servo locked to the
// presented frame only got to ~31%. One decoder is also less code, one download and one decode.
if (!splashMode) {
  const src = document.querySelector('.lion-video');
  const canvases = Array.from(document.querySelectorAll('.lion-canvas'));
  if (src && canvases.length) {
    // alpha: TRUE on purpose. An { alpha: false } canvas is initialised to OPAQUE BLACK, and #stage fades in as soon
    // as JS finishes sizing, which on a cold load happens BEFORE the first video frame decodes, so the hero would
    // flash black for its first paint. Transparent until the first drawImage lets the pane's poster show through
    // instead, which is the real artwork at the real framing. The drawn frame is opaque and covers the box, so
    // there is no per-frame blending cost to speak of.
    const ctxs = canvases.map((c) => c.getContext('2d'));
    // Backing store follows the element's CSS box, capped at the source's own resolution (drawing more pixels than
    // the file carries is pure waste). Re-checked each paint, so resizes need no separate handler.
    // ONE uniform factor: clamping width and height independently throws away the CSS box's aspect ratio the
    // moment the box is wider or taller than the source. The lion is 1286x680 (1.891) inside a 1440x810 box
    // (1.778), so the backing store would come out 1286x680 and the browser would stretch it to fill, rendering the
    // hero 6.4% out of proportion and leaving the cover math below nothing to crop (backing aspect == source
    // aspect). Scaling both axes by the same k keeps the box's shape and hands the crop back.
    const fit = (c) => {
      const cw = c.clientWidth, ch = c.clientHeight;
      const k = Math.min(window.devicePixelRatio || 1, src.videoWidth / cw, src.videoHeight / ch);
      const w = Math.max(1, Math.round(cw * k));
      const h = Math.max(1, Math.round(ch * k));
      if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    };
    const paint = () => {
      const sw = src.videoWidth, sh = src.videoHeight;
      if (!sw || !sh || src.readyState < 2) return;
      for (let i = 0; i < canvases.length; i++) {
        const c = canvases[i];
        if (!c.clientWidth || !c.clientHeight) continue;  // hidden — skip
        fit(c);
        // cover: fill the box, crop the overflow, centred (matches object-fit: cover on a <video>).
        const scale = Math.max(c.width / sw, c.height / sh);
        const w = sw * scale, h = sh * scale;
        ctxs[i].drawImage(src, (c.width - w) / 2, (c.height - h) / 2, w, h);
      }
      // The poster background STAYS under the canvas: setting canvas.width in fit() wipes the bitmap, so a resize
      // would otherwise flash empty for a frame, and if anything shows at the join it is the lion's own artwork at
      // the correct framing rather than a flat panel.
      // The lion is on screen and moving: release everything that was held off the critical path (see
      // [CRITICAL PATH] below).
      if (window.__lionIsRunning) { window.__lionIsRunning(); window.__lionIsRunning = null; }
    };
    // rVFC fires once per DECODED frame (~15fps here), so the halves repaint exactly when there is something new to
    // show, with no 60Hz busywork. rAF is the fallback for engines without it (Firefox).
    if ('requestVideoFrameCallback' in HTMLVideoElement.prototype) {
      const step = () => { paint(); src.requestVideoFrameCallback(step); };
      src.requestVideoFrameCallback(step);
    } else {
      const step = () => { paint(); requestAnimationFrame(step); };
      requestAnimationFrame(step);
    }
    // First frame may already be decodable (cache/bfcache): don't wait for the next callback to put the composite
    // on screen.
    if (src.readyState >= 2) paint();
    else src.addEventListener('loadeddata', paint, { once: true });
    // A paused element still presents its current frame; repaint on resize so the crop re-fits immediately even if
    // playback is stalled.
    window.addEventListener('resize', paint);

    // [HERO IDLE] Without a gate the lion loop and the reveal film decode for the whole visit, and the painter
    // repaints both curtain canvases at 15fps forever, 46,000px past the hero, for pixels nobody can see. Measured:
    // pausing the pair at the foot of the page cut main-thread JS by ~88% over a 6s window. The painter needs no
    // gate of its own; rVFC only fires on decoded frames, so pausing the source stops it and play() re-arms it.
    // Phones are excluded: the lion IS the page there.
    const runway = document.getElementById('heroScroll');
    if (runway && !splashMode && 'IntersectionObserver' in window) {
      const heroFilm = document.getElementById('heroVideo');
      new IntersectionObserver(([e]) => {
        const near = e.isIntersecting;
        [src, heroFilm].forEach((v) => {
          if (!v) return;
          if (near) { if (v.paused && (v.currentSrc || v.querySelector('source'))) v.play().catch(() => {}); }
          else if (!v.paused) v.pause();
        });
      }, { rootMargin: '50% 0px' }).observe(runway);
    }
  }
}

// ── HERO VIDEO (self-hosted) ────────────────────────────────────────────
// A local <video> element (webm + mp4 sources set in Hero.astro). Unlike a Vimeo iframe, this paints its own first
// frame, plus a poster, the instant it's laid out, so resizing the clip box can never expose a third-party black
// pre-play/buffer frame.
const heroVideoEl = document.getElementById('heroVideo');

// [CRITICAL PATH] Nothing below the fold may compete with the lion's own bytes. Measured cold on 12 Mbit: ~35
// poster images were requested at 87ms, BEFORE the lion loop was even asked for, and the lion only moved at
// ~600ms. A <video>'s poster is fetched eagerly no matter what `preload` says, so the posters below are held as
// data-poster and only promoted to real ones once the lion is running (or the failsafe fires, which also covers
// splash mode, reduced motion and any decode failure: nothing may depend on the lion to become visible).
lionRunning.then(() => {
  const setPoster = (el) => {
    if (!el.poster && el.dataset.poster) el.poster = el.dataset.poster;
  };
  const promoteWithin = (root) => root.querySelectorAll('video[data-poster]').forEach(setPoster);
  // Carousel slides sit in a horizontally translated track, so the off-screen ones never intersect the viewport on
  // their own and would keep their posters forever. Observe the CAROUSEL and promote its whole set at once.
  const carousels = [...document.querySelectorAll('[data-social-carousel]')];
  const loose = [...document.querySelectorAll('video[data-poster]')]
    .filter((v) => !v.closest('[data-social-carousel]'));
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        if (entry.target.tagName === 'VIDEO') setPoster(entry.target);
        else promoteWithin(entry.target);
        io.unobserve(entry.target);
      });
    }, { rootMargin: splashMode ? '150% 0px' : '250% 0px' });   // ahead of the film loader's 100% and the loops' 200% on desktop
    loose.forEach((el) => io.observe(el));
    carousels.forEach((el) => io.observe(el));
  } else {
    promoteWithin(document);
  }
});

// [EMOJI CROWD] Info section easter egg: linger on the About section and MINI HERO-FACES (the hero header's own
// SVG smiley, same art, same cursor-tracking pupils) DRIFT IN from off-screen, one after another, gathering into a
// huddle around the About photo. The longer you stay the bigger the crowd, topping out at 60. All faces one size.
// Once two exist they run an over-the-top script as speech bubbles (the bubble rides its drifting speaker). Their
// pupils are fixed on the sunglasses in the photo, except while a face is actively caught by the pointer, when it
// watches the cursor it's chasing. PHYSICS:
// the pointer coming near a face attracts it (it trails the cursor in a loose ring with the others it caught);
// when the pointer wanders too far from the photo they lose interest and drift back to the huddle, and out there
// the relationship flips: faces part around the pointer, scooting aside so the card can be read through the mob,
// oozing back when it moves on. A per-face idle wobble keeps the huddle breathing. After the script, engaged faces
// carry the rotating "call this guy." nag. aria-hidden decoration; reduced motion = faces appear in place, no
// physics, bubbles + swoons still run.
{
  const section = document.querySelector('#section-info');
  const about = section && section.querySelector('.info-about');
  const photo = section && section.querySelector('.info-about-photo');
  if (section && about && photo && 'IntersectionObserver' in window) {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // 60 is a mosh pit on a 402pt screen, so phones cap at 24.
    const MAX = matchMedia('(hover: none) and (pointer: coarse) and (max-width: 768px)').matches ? 24 : 60;
    // THE GARDEN switch: false = no sink, no bloom; a killed face stays buried at its line for the visit.
    // Flip to true to bring the flowers back; everything downstream (sink transition, transitionend bloom, bed
    // records) is intact.
    const FLOWERS = false;
    // One size for every face, THE HERO'S OWN (the top smiley and the bottom mob must match): read the hero face's
    // rendered width (it wears clamp(15px, 5.5vh, 57px), so it varies per window); fall back to 53 if the hero is
    // missing. `let`, not const: [BULLETPROOF RESIZE] below re-reads it live, so a resized window re-scales the
    // whole mob to match the hero.
    const heroEl = document.getElementById('heroFace');
    const heroW = heroEl ? heroEl.getBoundingClientRect().width : 0;
    // Mobile: the desktop hero (and its face) is display:none, so the hero-match reads 0; fall back to a designed
    // phone size instead of the desktop 53.
    const phoneCrowd = matchMedia('(hover: none) and (pointer: coarse) and (max-width: 768px)').matches;
    let SIZE = heroW > 14 ? Math.round(heroW) : (phoneCrowd ? 36 : 53);
    const ATTRACT_R = 130;     // pointer-to-face capture radius
    const INTEREST_R = 560;    // pointer farther than this from the photo = recruits lose interest
    const FACE_SVG = `<svg viewBox="0 0 100 100" aria-hidden="true">
      <circle cx="50" cy="50" r="48" fill="#FDCB58"/>
      <circle cx="33" cy="44" r="15" fill="#fff"/>
      <circle cx="67" cy="44" r="15" fill="#fff"/>
      <circle class="pupil" cx="33" cy="44" r="7" fill="#4a2c00"/>
      <circle class="pupil" cx="67" cy="44" r="7" fill="#4a2c00"/>
      <rect x="38" y="70" width="24" height="9" rx="4.5" fill="#4a2c00"/>
    </svg>`;
    // The script, verbatim: ONE list, played in order at a 4-9s cadence, recycling from the top forever.
    // Questions auto-reverse white-on-blue.
    const LINES = [
      'I loved how amazing his design skills are.',
      'Did you see his experiential work?',
      'Unbelievable.',
      'I bet he could do brand books.',
      'He also spent some time as a creative director.',
      'A hands on creative director? That\u2019s what my team needs.',
      'I wonder if he could scale my creative output through ai?',
      'The dude vibe coded this entire site.',
      'Superstar creative. World famous.',
      'What a Wildcat.',
      'I wish my creative team would learn new skills.',
      'I heard he can edit and run a camera too.',
      'The caliber of this work is crazy high.',
      'Can we hire him?',
      'Does he have an agent?',
      'Do you think he could make a tech billboard using Helvetica?',
      'Where are the banners?',
      'I have doubts about his low funnel chops.',
      'This dog can hunt!',
      'I bet he is super nice.',
      'The hustle in this book is unbelievable.',
      'bunny.net is a super advanced back end pipe.',
      '595 commits in 50 days. That is like twelve a day.',
      '188 hours of input. He typed at this thing for 188 HOURS.',
      '53,270 messages. I have not said that many words in my life.',
      'It says he self-hosts 54 videos on his OWN CDN.',
      'A year at Goodby AND eight at Crispin? Stacked.',
      'The freelance list has seventeen agencies. Seventeen.',
      'A finance degree AND art direction. He can kern AND do taxes.',
      'Vercel Experience Score 95. Out of 100. I checked.',
      'Have Friends. Have Awards. Will Travel. Poetry.',
      // The report card: ONE face asks, then SIX DIFFERENT faces fire the ratings back one right after the other.
      // An ARRAY entry is a pile-on chain: the driver plays it link by link on a short hold, excluding every face
      // that already spoke in it.
      'Can we be honest about this website?',
      [
        'Entertainment. 10/10.',
        'Design. 10/10.',
        'Originality. 10/10',
        'SPUNKINESS. 10/10.',
        'CRAFT. 10/10',
        'SOPHISTICATION 10/10',
      ],
    ];
    // THE PITCH: a face actively chasing the cursor stops gossiping and works the arrow instead: its own list, its
    // own ink (black strips, section-yellow type). While anyone is recruited the pitch outranks the script; the
    // gossip resumes where it left off once the cursor lets everyone go.
    const CURSOR_LINES = [
      'You should totally call him.',
      'If you need his email it is on the left.',
      'Should we hire him?',
      'Ask him what is day rate is.',
      'Is he single?',
      'let him run our creative department.',
      'I bet clients love him.',
    ];
    // Paired lines (responses that snap back fast): these INDICES get the 1-3s lead-in instead of the base 2-6s.
    // Inferred from the script's own call-and-response.
    const QUICK = new Set([
      2,   // 'Unbelievable.' after the experiential question
      5,   // 'A hands on creative director?...' after #5
      8, 9, // 'Superstar creative...' / 'What a Wildcat.' pile-on
      14,  // 'Does he have an agent?' after 'Can we hire him?'
      17, 18, // doubts -> 'This dog can hunt!' chain off 'Where are the banners?'
      32,  // the report card snaps back on 'Can we be honest...?'
    ]);
    const layer = document.createElement('div');
    layer.className = 'emoji-crowd';
    layer.setAttribute('aria-hidden', 'true');
    about.appendChild(layer);
    const agents = [];
    let visible = false;
    let crowdRaf = 0;
    let lingerTimer = null;
    let bubble = null;
    let bubbleAgent = null;
    let bubbleUntil = 0;
    let li = 0;
    let lastSpeaker = null;
    let mode = 'normal';       // 'scatter' | 'shock' | 'mourn' during a wake
    let modeUntil = 0;
    let mournT0 = 0;
    let regrouping = false;    // wake just ended; wait for re-staging
    let corpse = null;
    let deaths = 0;
    let lastMournLine = null;
    // One line per wake, at the graveside; past three kills the crowd turns on the cursor with the dark set.
    const MOURN_LINES = [
      'WTF.',
      'why did you do that?',
      'she had a family.',
      'you killed Spartacus.',
      'Why isn\u2019t he moving?',
      'will you cry with us?',
      'monster.',
      'lawyer up.',
      'you didn\u2019t even know her name!',
      'call the police.',
    ];
    const DARK_LINES = [
      'the cursor is a monster!',
      'stop the madness.',
      'Is someone recording this?',
      'this is getting a little dark.',
      'someone close the browser.',
    ];
    let mx = -9e4, my = -9e4;
    // TOUCH: a finger is not a cursor. On coarse pointers mx/my only track while HOLD COURT is active (below); free
    // pointermoves during scroll-drags would freeze at the last touch point forever and faces would court a
    // phantom.
    const coarse = matchMedia('(hover: none) and (pointer: coarse)').matches;
    let holdActive = false;
    window.addEventListener('pointermove', (e) => {
      if (coarse && !holdActive) return;
      mx = e.clientX; my = e.clientY;
    }, { passive: true });
    // Cursor loss: taking the arrow off the window mid-chase would snap mx to -90000 while recruits stayed engaged
    // for their whole ttl, spring-chasing a phantom point 90k px off-screen. Instead everyone lets go IMMEDIATELY
    // and glides calmly home on the normal springs, and a ~5s sulk keeps them from snapping back mid-retreat even
    // if the arrow returns. Fresh recruitment resumes after the sulk. window blur covers cmd-tab, which never
    // fires mouseleave.
    const cursorLost = () => {
      mx = -9e4; my = -9e4;
      const now = performance.now();
      agents.forEach((a) => {
        if (a.dead || !a.engaged) return;
        a.engaged = false;
        a.sulkUntil = now + 4500 + Math.random() * 1500;
      });
    };
    document.documentElement.addEventListener('mouseleave', cursorLost);
    window.addEventListener('blur', cursorLost);
    // HOLD COURT (the touch-native recruit): press and HOLD anywhere in the section (~300ms, stationary) and the
    // fingertip becomes the thing the mob courts; the existing engagement/orbit/pitch machinery runs on the held
    // point. Lift and everyone glides home (cursorLost sulk). A moving finger means scrolling: >12px of slop or
    // pointercancel disarms. The lift must never read as a kill, so the section click handler bails for 350ms
    // after a hold ends (holdEndedAt, checked in the kill listener).
    let holdEndedAt = 0;
    if (coarse) {
      let holdTimer = null, hx = 0, hy = 0;
      const disarm = () => { if (holdTimer) { clearTimeout(holdTimer); holdTimer = null; } };
      const endHold = () => {
        disarm();
        if (holdActive) {
          holdActive = false;
          holdEndedAt = performance.now();
          cursorLost();
        }
      };
      section.addEventListener('pointerdown', (e) => {
        if (e.pointerType !== 'touch') return;
        hx = e.clientX; hy = e.clientY;
        disarm();
        holdTimer = setTimeout(() => {
          holdTimer = null;
          holdActive = true;
          mx = hx; my = hy;
          // teach the gesture: one section-yellow ring at the point
          const ring = document.createElement('span');
          ring.className = 'crowd-hold-ring';
          ring.style.left = `${hx}px`;
          ring.style.top = `${hy}px`;
          document.body.appendChild(ring);
          setTimeout(() => ring.remove(), 600);
        }, 300);
      });
      section.addEventListener('pointermove', (e) => {
        if (e.pointerType !== 'touch') return;
        if (holdActive) { mx = e.clientX; my = e.clientY; return; }
        if (holdTimer && Math.hypot(e.clientX - hx, e.clientY - hy) > 12) disarm();
      });
      section.addEventListener('pointerup', endHold);
      section.addEventListener('pointercancel', endHold);
    }
    // Huddle slots: elliptical rings around the photo, golden-angle spacing with a little jitter, CLAMPED to the
    // section box along each slot's own ray (the photo sits right of centre, and unclamped rings would throw half
    // the circle off-screen; compressed on the tight side, the visible mob SURROUNDS the photo).
    const homeFor = (i) => {
      const lr = layer.getBoundingClientRect();
      const sr = section.getBoundingClientRect();
      const m = 24;
      const A = {
        x0: sr.left - lr.left + m, y0: sr.top - lr.top + m,
        x1: sr.right - lr.left - m - SIZE, y1: sr.bottom - lr.top - m - SIZE,
      };
      const cx = photo.offsetLeft + photo.offsetWidth / 2;
      const cy = photo.offsetTop + photo.offsetHeight / 2;
      const ring = Math.floor(i / 12);
      const a = i * 2.39996 + (i % 3) * 0.35;
      const rx = photo.offsetWidth * (0.72 + ring * 0.30) * (0.92 + (i % 5) * 0.04);
      const ry = photo.offsetHeight * (0.60 + ring * 0.24) * (0.92 + (i % 4) * 0.045);
      const dx = Math.cos(a) * rx, dy = Math.sin(a) * ry;
      let t = 1;
      if (dx) t = Math.min(t, Math.max(0, (dx > 0 ? A.x1 - cx : A.x0 - cx) / dx));
      if (dy) t = Math.min(t, Math.max(0, (dy > 0 ? A.y1 - cy : A.y0 - cy) / dy));
      t = Math.max(0.3, Math.min(1, t * 0.94));
      return { x: cx + dx * t - SIZE / 2, y: cy + dy * t - SIZE / 2 };
    };
    // Entry point: just outside the viewport on a random side, mapped into layer coordinates, so they drift IN like
    // joining a huddle.
    const entryFor = () => {
      const lr = layer.getBoundingClientRect();
      // Sides + top only: an entry from below the page bottom would briefly grow the scroll area.
      const side = Math.floor(Math.random() * 3);
      const vx = side === 0 ? -80 : side === 1 ? window.innerWidth + 80 : Math.random() * window.innerWidth;
      const vy = side === 2 ? -80 : Math.random() * window.innerHeight * 0.7;
      return { x: vx - lr.left, y: vy - lr.top };
    };
    const spawn = () => {
      if (agents.length >= MAX) return;
      const el = document.createElement('span');
      el.className = 'crowd-face';
      el.style.width = el.style.height = `${SIZE}px`;
      el.innerHTML = FACE_SVG;
      layer.appendChild(el);
      const home = homeFor(agents.length);
      const from = reduced ? home : entryFor();
      const agent = {
        el, home, x: from.x, y: from.y,
        vx: 0, vy: 0,
        spring: 0.0022 + Math.random() * 0.0018, // pull toward the target
        damp: 0.90 + Math.random() * 0.035,      // underdamped — they overshoot
        ring: 28 + Math.random() * 46,           // personal spot in the cursor huddle
        ringA: Math.random() * Math.PI * 2,
        orbit: (Math.random() < 0.5 ? -1 : 1) * (0.002 + Math.random() * 0.004),
        engaged: false,
        // two-wave wander: never fully at rest
        phase: Math.random() * Math.PI * 2,
        phase2: Math.random() * Math.PI * 2,
        wob: 5 + Math.random() * 7,
        wob2: 3 + Math.random() * 4,
        ws: 0.00045 + Math.random() * 0.0006,
        ws2: 0.0011 + Math.random() * 0.0009,
        ttl: 3800 + Math.random() * 2400,        // far-from-photo interest span
        sulkUntil: 0,
        engagedAt: 0,
        // Cursor grace: a face ignores the cursor for its whole flight in, plus 1.5s after landing, so spawning
        // across the pointer's path doesn't hijack the entry drift. Under reduced motion the face SPAWNS at home
        // (no flight, and no physics loop to ever flip this flag), so it is born arrived or the arrival-gated
        // dialogue would never start.
        arrived: reduced,
        graceUntil: reduced ? 0 : Infinity,
        dead: false,
        pupils: [...el.querySelectorAll('.pupil')],
      };
      el.style.transform = `translate(${agent.x}px, ${agent.y}px)`;
      agents.push(agent);
    };
    // Kill on click: hit-test at the SECTION level (the faces drift and orbit, so a per-element listener misses
    // moving targets); the click lands on whichever living face contains it.
    section.addEventListener('click', (e) => {
      if (mode !== 'normal') return;
      // lifting out of a HOLD COURT is a release, never a kill
      if (performance.now() - holdEndedAt < 350) return;
      // Forgiving hit: the faces drift, and a hand aims at where one WAS ~150ms ago, so take the nearest living
      // face if the click lands within ~1.2 face-widths of its center.
      let best = null, bestD = SIZE * 1.2;
      agents.forEach((a) => {
        if (a.dead) return;
        const r = a.el.getBoundingClientRect();
        const d = Math.hypot(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2));
        if (d < bestD) { best = a; bestD = d; }
      });
      if (best) { kill(best); return; }
      // TAP SCOOT (touch): an empty-ground tap ripples a gentle one-frame scoot through the mob.
      if (coarse) {
        const lr2 = layer.getBoundingClientRect();
        agents.forEach((o) => {
          if (o.dead) return;
          const dx = o.x + SIZE / 2 - (e.clientX - lr2.left), dy = o.y + SIZE / 2 - (e.clientY - lr2.top);
          const d = Math.hypot(dx, dy) || 1;
          if (d > 260) return;
          const imp = 4 * (1 - d / 260) + 1;
          o.vx += (dx / d) * imp;
          o.vy += (dy / d) * imp;
        });
      }
    });
    // Everything planted at the page's exact bottom edge lives in a registry and is painted by ONE function, so
    // bury() and the resize re-land share the math, and the graveyard rides the edge wherever the layout puts it,
    // at whatever size the hero wears.
    const garden = [];   // { kind: 'grave'|'line'|'bed', el, cx, ... }
    const plant = (g, clamp = false, lrIn = null, srIn = null) => {
      // callers replanting the WHOLE garden pass shared rects: one layout read for the batch instead of one per
      // grave
      const lr = lrIn || layer.getBoundingClientRect();
      const sr = srIn || section.getBoundingClientRect();
      const edgeY = sr.bottom - lr.top;
      // shrink-clamp, RESIZE RE-PLANTS ONLY (clamp=true): a plot dug near the old right wall gets pulled inside the
      // new one (g.cx keeps the true spot for a re-grow). The initial burial never clamps: the corpse rests exactly
      // where it fell, even at the wall, since a bury-time clamp would make wall kills hop ~38px inboard at the
      // thud.
      const cx = !clamp ? g.cx : Math.min(
        Math.max(g.cx, sr.left - lr.left + 24 + SIZE * 0.75),
        sr.right - lr.left - 24 - SIZE * 0.75
      );
      if (g.kind === 'grave') {
        g.el.style.cssText = `left:${(cx - SIZE * 0.75).toFixed(1)}px;top:${(edgeY - SIZE * 0.8).toFixed(1)}px;width:${(SIZE * 1.5).toFixed(1)}px;height:${(SIZE * 0.8).toFixed(1)}px;`;
        const c = g.agent;
        if (c.el.isConnected) {
          c.el.style.width = c.el.style.height = `${SIZE}px`;
          c.el.style.transform = `translate(${(SIZE * 0.25).toFixed(1)}px, ${(g.sunk ? SIZE * 0.85 : 0).toFixed(1)}px) rotate(16deg)`;
        }
        // keep the corpse's logical spot honest: mourn rings and the graveside gaze aim at these
        c.x = cx - SIZE / 2;
        c.y = edgeY - SIZE * 0.8;
      } else if (g.kind === 'line') {
        g.el.style.cssText = `left:${(cx - SIZE * 0.625).toFixed(1)}px;top:${(edgeY - 4).toFixed(1)}px;width:${(SIZE * 1.25).toFixed(1)}px;`;
      } else {
        const H = SIZE * g.hMul, W = H * g.ar;
        g.el.style.cssText = `left:${(cx - W / 2).toFixed(1)}px;top:${(edgeY - H).toFixed(1)}px;width:${W.toFixed(1)}px;height:${H.toFixed(1)}px;`;
      }
    };
    // DEATH (the hero's [EMOJI DEATH] recipe, per-face): X eyes for a frame, gravity fall (G=7000, progressive 16°
    // tip, one-frame thud) to the SECTION floor, where it stays for the visit, and the wake begins: scatter, shock,
    // mourn, back to staging.
    const kill = (a) => {
      if (a.dead || mode !== 'normal') return;
      a.dead = true;
      a.engaged = false;
      corpse = a;
      deaths += 1;
      // Body count: every kill logs a synthetic-path pageview, same free-quota mechanism as [DEPTH PINGS]. In the
      // analytics Pages panel, Visitors = how many people killed at least one, Page Views = the total body count.
      const killPing = ['pageview', { path: '/egg/emoji-kill' }];
      if (typeof window.va === 'function') window.va(...killPing);
      else (window.vaq = window.vaq || []).push(killPing);
      const svg = a.el.querySelector('svg');
      [...svg.querySelectorAll('circle')].slice(1).forEach((c) => { c.style.display = 'none'; });
      const NS = 'http://www.w3.org/2000/svg';
      const g = document.createElementNS(NS, 'g');
      g.setAttribute('stroke', '#4a2c00');
      g.setAttribute('stroke-width', '7');
      g.setAttribute('stroke-linecap', 'round');
      [[33, 44], [67, 44]].forEach(([ex, ey]) => {
        [[-1, -1, 1, 1], [-1, 1, 1, -1]].forEach(([q, w, e2, r2]) => {
          const l = document.createElementNS(NS, 'line');
          l.setAttribute('x1', ex + q * 7); l.setAttribute('y1', ey + w * 7);
          l.setAttribute('x2', ex + e2 * 7); l.setAttribute('y2', ey + r2 * 7);
          g.appendChild(l);
        });
      });
      svg.appendChild(g);
      a.el.classList.add('is-dead');
      if (bubble) { bubble.remove(); bubble = null; bubbleAgent = null; }
      // a kill cancels any pile-on mid-flight
      chain = null;
      chainUsed = null;
      const lr = layer.getBoundingClientRect();
      const sr = section.getBoundingClientRect();
      // The grave rides the EXACT bottom edge of the site, like Clawd's feet, with no overscroll: a buried 20%
      // hanging past the page bottom would make the browser grow the scroll area for it. Instead the corpse is
      // CLIPPED by a grave wrapper whose floor IS the section edge (the buried fifth simply doesn't exist below
      // it), and the #FDCB58 line sits fully inside the edge.
      const edgeY = sr.bottom - lr.top;
      const floorY = edgeY - SIZE * 0.8;   // fall target: cut edge on the floor
      const dySink = Math.max(0, floorY - a.y);
      const bury = () => {
        const grave = document.createElement('div');
        grave.className = 'crowd-grave';
        layer.appendChild(grave);
        grave.appendChild(a.el);
        // Registered + painted via plant(): the edge math runs at PAINT time, so a resize mid-fall still lands the
        // grave on the page's current bottom, and every later resize re-lands it (with the corpse and its scale)
        // wherever the edge goes.
        const g = { kind: 'grave', el: grave, agent: a, cx: a.x + SIZE / 2, sunk: false };
        garden.push(g);
        plant(g);
        const line = document.createElement('div');
        line.className = 'crowd-grave-line';
        layer.appendChild(line);
        const gl = { kind: 'line', el: line, cx: g.cx };
        garden.push(gl);
        plant(gl);
        // THE GARDEN: a medium while after the burial, the corpse sinks the rest of the way into the ground (the
        // grave wrapper clips it away) and a random flower (one of six pixel-stitch sprites) grows up out of the
        // spot. Gated by FLOWERS (off for now).
        if (!FLOWERS) return;
        setTimeout(() => {
          a.el.style.transition = reduced ? 'none' : 'transform 2.6s ease-in';
          g.sunk = true;
          plant(g);   // the sunken pose, eased by the transition above
          // Bloom on the sink's ACTUAL end, not a fixed clock: a SIZE-changing resize mid-sink makes plant()
          // retarget the transform, which restarts the full 2.6s transition, and a fixed timer would then remove a
          // half-sunk corpse in one visible pop. transitionend tracks the real completion through any number of
          // restarts; the long-stop timeout covers hidden tabs and lost events.
          let bloomed = false;
          const bloom = () => {
            if (bloomed) return;
            bloomed = true;
            a.el.remove();
            const L = 'ABCDEG'[Math.floor(Math.random() * 6)];
            const AR = { A: 0.5, B: 0.817, C: 0.586, D: 0.519, E: 0.733, G: 0.506 }[L];
            // RISE, don't stretch (a scale sprout reads as bending): the flower slides up out of a soil-clipped
            // bed, pure translation, so the art never deforms. Height is a stored SIZE-multiple (2.3-3.1) so a
            // resize re-scales the bloom with the mob.
            const bed = document.createElement('div');
            bed.className = 'crowd-flowerbed';
            const fl = document.createElement('img');
            fl.className = 'crowd-flower';
            fl.src = `/assets/FLOWER_${L}_.webp`;
            fl.alt = '';
            fl.style.setProperty('--lean', `${(Math.random() * 6 - 3).toFixed(1)}deg`);
            bed.appendChild(fl);
            layer.insertBefore(bed, line);   // the ground line stays on top
            const gb = { kind: 'bed', el: bed, cx: g.cx + (Math.random() * 10 - 5), hMul: 2.3 + Math.random() * 0.8, ar: AR };
            garden.push(gb);
            plant(gb);
            if (!reduced) requestAnimationFrame(() => requestAnimationFrame(() => fl.classList.add('is-grown')));
            else fl.classList.add('is-grown');
          };
          if (reduced) bloom();
          else {
            const onEnd = (ev) => {
              if (ev.target !== a.el || ev.propertyName !== 'transform') return;
              a.el.removeEventListener('transitionend', onEnd);
              bloom();
            };
            a.el.addEventListener('transitionend', onEnd);
            setTimeout(bloom, 12000);
          }
        }, 20000);
      };
      if (reduced) {
        bury();
        return;
      }
      // everyone else: burst away from the cursor, then the wake
      mode = 'scatter';
      modeUntil = performance.now() + 800;
      agents.forEach((o) => {
        if (o.dead) return;
        o.engaged = false;
        const dx = o.x + SIZE / 2 - (mx - lr.left), dy = o.y + SIZE / 2 - (my - lr.top);
        const d = Math.hypot(dx, dy) || 1;
        const imp = 16 + Math.random() * 8;
        o.vx += (dx / d) * imp;
        o.vy += (dy / d) * imp;
      });
      const G = 7000, TILT = 16;
      const y0 = a.y;
      let y = 0, v = 0, last = null;
      setTimeout(() => {   // the X paints one frame before gravity owns it
        const fall = (nowT) => {
          if (last === null) { last = nowT; requestAnimationFrame(fall); return; }
          const dt = Math.min(0.032, (nowT - last) / 1000);
          last = nowT;
          v += G * dt;
          y += v * dt;
          if (y >= dySink) {
            a.y = y0 + dySink + 2;
            a.el.style.transform = `translate(${a.x.toFixed(1)}px, ${a.y.toFixed(1)}px) rotate(${TILT}deg)`;
            setTimeout(bury, 36);   // thud frame, then the grave
            return;
          }
          a.y = y0 + y;
          a.el.style.transform = `translate(${a.x.toFixed(1)}px, ${a.y.toFixed(1)}px) rotate(${(TILT * y / dySink).toFixed(1)}deg)`;
          requestAnimationFrame(fall);
        };
        requestAnimationFrame(fall);
      }, 40);
    };
    // Placement rule: the text ALWAYS floats above its speaker's head, centered on it, allowed to slide up to 30% of
    // its own width either way (to stay on screen), NEVER below. Shared by the per-frame loop AND one placement at
    // creation: under reduced motion the loop never runs, and bubbles would otherwise sit at the layer origin.
    const placeBubble = (lrIn = null) => {
      if (!bubble || !bubbleAgent) return;
      const lr = lrIn || layer.getBoundingClientRect();
      const bw = bubble.offsetWidth, bh = bubble.offsetHeight;
      const headX = bubbleAgent.x + SIZE / 2;
      const headY = bubbleAgent.y;
      const centered = headX - bw / 2;
      const shift = bw * 0.3;
      const loV = -lr.left + 12;
      const hiV = -lr.left + window.innerWidth - 12 - bw;
      const lo = Math.max(loV, centered - shift);
      const hi = Math.min(hiV, centered + shift);
      const bx = Math.min(Math.max(centered, lo), Math.max(lo, hi));
      const by = headY - bh - 18;
      bubble.style.transform = `translate(${bx.toFixed(1)}px, ${by.toFixed(1)}px)`;
    };
    const sayLine = (line, opts = {}) => {
      const living = agents.filter((a) => !a.dead);
      if (living.length < 2) return;
      // prefer speakers already at their spots: a mid-flight speaker drags its line across the screen
      const settled = living.filter((a) => a.arrived);
      let pool2 = settled.length ? settled : living;
      if (opts.cursor) {
        // pitch lines belong to the recruited: only a face actively chasing the arrow may deliver one
        pool2 = living.filter((a) => a.engaged);
        if (!pool2.length) return;
      } else {
        // and the recruited never gossip about the owner: they're busy working the arrow
        const calm = pool2.filter((a) => !a.engaged);
        if (calm.length) pool2 = calm;
      }
      // pile-on etiquette: every line of a chain comes from a FRESH face, so exclude everyone who already spoke in
      // it (falling back to repeats only if the crowd is too small to supply seven mouths)
      if (opts.exclude && opts.exclude.size) {
        const fresh = pool2.filter((a) => !opts.exclude.has(a));
        if (fresh.length) pool2 = fresh;
      }
      let who;
      do { who = pool2[Math.floor(Math.random() * pool2.length)]; } while (who === lastSpeaker && pool2.length > 1);
      lastSpeaker = who;
      if (bubble) bubble.remove();
      bubble = document.createElement('div');
      bubble.className = 'crowd-say';
      const ink = document.createElement('span');
      ink.className = 'say-ink';
      ink.textContent = line;
      // Questions reverse out: white type on the blue, except pitch lines, which wear their own black/yellow ink
      // regardless of punctuation.
      if (opts.cursor) bubble.classList.add('say-cursor');
      else bubble.classList.toggle('say-q', /\?\s*$/.test(line));
      bubble.appendChild(ink);
      layer.appendChild(bubble);
      bubbleAgent = who;
      // chain links ride a short fixed hold (rapid fire); everything else reads at the length-scaled pace
      bubbleUntil = performance.now() + (opts.hold || 1900 + line.length * 45);
      // place NOW: reduced motion has no per-frame loop, and normal mode would otherwise flash the bubble at the
      // origin for the frame between append and the next step()
      placeBubble();
    };
    // Physics + pupil tracking, one rAF for the whole crowd.
    const pointerNearPhoto = () => {
      const pr = photo.getBoundingClientRect();
      return Math.hypot(mx - (pr.left + pr.width / 2), my - (pr.top + pr.height / 2)) < INTEREST_R;
    };
    const step = () => {
      if (visible && !reduced) {
        const lr = layer.getBoundingClientRect();
        const interested = pointerNearPhoto();
        const now = performance.now();
        // hard floor: no living face may dip past the page bottom (scatter bursts and wobble near the edge would
        // re-grow the scroll area)
        const floorMaxY = section.getBoundingClientRect().bottom - lr.top - SIZE;
        // Everyone watches the sunglasses (top-center of the photo) unless the cursor has personally caught them.
        const pr = photo.getBoundingClientRect();
        const gx = pr.left + pr.width * 0.52, gy = pr.top + pr.height * 0.14;

        // Wake progression: scatter, shock (frozen), mourn (ring around the fallen), then normal.
        if (mode === 'scatter' && now > modeUntil) {
          mode = 'shock';
          modeUntil = now + 1400;
          agents.forEach((o) => { if (!o.dead) { o.vx = 0; o.vy = 0; } });
        } else if (mode === 'shock' && now > modeUntil) {
          mode = 'mourn';
          mournT0 = now;
          modeUntil = now + 8800;
          agents.forEach((o, i) => {
            if (o.dead || !corpse) return;
            const ang2 = i * 2.39996;
            const rr = 80 + (i % 4) * 36;
            o.mournSpot = {
              x: corpse.x + Math.cos(ang2) * rr,
              y: corpse.y - 26 - Math.abs(Math.sin(ang2)) * rr,
            };
            o.glareUntil = 0;
            o.nextGlareAt = now + 3800 + Math.random() * 2500;  // glares only after the line
          });
          // The graveside line waits until everyone has gathered (~2.2s of travel) and held a
          // collective stare at the viewer (~1.2s); only then does someone speak.
          setTimeout(() => {
            if (mode !== 'mourn') return;
            const pool = deaths > 3 ? DARK_LINES : MOURN_LINES;
            let ml;
            do { ml = pool[Math.floor(Math.random() * pool.length)]; } while (ml === lastMournLine && pool.length > 1);
            lastMournLine = ml;
            sayLine(ml);
            bubbleUntil += 900;   // let it hang a beat longer over the grave
          }, 3400);
        } else if (mode === 'mourn' && now > modeUntil) {
          mode = 'normal';
          regrouping = true;   // no gossip until everyone is back at their spots
        }
        agents.forEach((a) => {
          if (a.dead) return;   // the fall rAF owns the corpse
          const fx = lr.left + a.x + SIZE / 2, fy = lr.top + a.y + SIZE / 2;
          if (!a.arrived && Math.hypot(a.x - a.home.x, a.y - a.home.y) < 40) {
            a.arrived = true;
            a.graceUntil = now + 1500;
          }
          if (mode === 'normal') {
            const nearFace = Math.hypot(mx - fx, my - fy) < ATTRACT_R;
            if (!a.engaged && nearFace && a.arrived && now > a.graceUntil && now > a.sulkUntil) { a.engaged = true; a.engagedAt = now; }
            if (a.engaged) {
              if (interested) a.engagedAt = now;                 // near the photo: interest holds
              else if (now - a.engagedAt > a.ttl) {              // far away: it expires
                a.engaged = false;
                a.sulkUntil = now + 6000;
              }
            }
          } else a.engaged = false;
          if (a.engaged) a.ringA += a.orbit;   // slow orbit around the cursor
          const wobX = Math.cos(now * a.ws + a.phase) * a.wob + Math.sin(now * a.ws2 + a.phase2) * a.wob2;
          const wobY = Math.sin(now * a.ws * 1.3 + a.phase) * a.wob + Math.cos(now * a.ws2 * 0.8 + a.phase2) * a.wob2;
          if (mode === 'shock') {
            // frozen mid-gasp — no motion at all
          } else if (mode === 'scatter') {
            a.vx *= 0.94; a.vy *= 0.94;
            a.x += a.vx; a.y += a.vy;
          } else {
            const t = mode === 'mourn' && a.mournSpot
              ? { x: a.mournSpot.x + wobX * 0.3, y: a.mournSpot.y + wobY * 0.3 }
              : a.engaged
                ? { x: mx - lr.left + Math.cos(a.ringA) * a.ring - SIZE / 2 + wobX * 0.4, y: my - lr.top + Math.sin(a.ringA) * a.ring - SIZE / 2 + wobY * 0.4 }
                : { x: a.home.x + wobX, y: a.home.y + wobY };
            // Underdamped spring + momentum: glide, overshoot, settle.
            a.vx = (a.vx + (t.x - a.x) * a.spring) * a.damp;
            a.vy = (a.vy + (t.y - a.y) * a.spring) * a.damp;
            a.x += a.vx;
            a.y += a.vy;
          }
          if (a.y > floorMaxY) { a.y = floorMaxY; if (a.vy > 0) a.vy = 0; }
          if (mode !== 'shock') a.el.style.transform = `translate(${a.x.toFixed(1)}px, ${a.y.toFixed(1)}px)`;
          // Gaze: scatter + shock = pupils dead center, staring at the viewer. Mourning = eyes on the
          // fallen friend, with occasional held glances straight back up at the viewer. Otherwise:
          // the cursor if engaged, the hero's sunglasses if not.
          let lx = gx, ly = gy, straight = false;
          if (mode === 'scatter' || mode === 'shock') {
            straight = true;
          } else if (mode === 'mourn' && corpse) {
            // the collective stare: gathered, everyone looks at YOU
            if (now > mournT0 + 2200 && now < mournT0 + 3400) straight = true;
            else if (now < a.glareUntil) straight = true;
            else if (now > a.nextGlareAt) {
              a.glareUntil = now + 700 + Math.random() * 900;
              a.nextGlareAt = a.glareUntil + 1800 + Math.random() * 3200;
              straight = true;
            } else {
              lx = lr.left + corpse.x + SIZE / 2;
              ly = lr.top + corpse.y + SIZE / 2;
            }
          } else if (a.engaged) { lx = mx; ly = my; }
          if (straight) {
            a.pupils.forEach((pu) => { pu.style.transform = 'translate(0px, 0px)'; });
          } else {
            const dx = lx - fx, dy = ly - fy;
            const d = Math.hypot(dx, dy) || 1;
            const off = Math.min(5, d / 40);
            const px2 = ((dx / d) * off).toFixed(2), py2 = ((dy / d) * off).toFixed(2);
            a.pupils.forEach((pu) => { pu.style.transform = `translate(${px2}px, ${py2}px)`; });
          }
        });
        // re-placed every frame since the speaker keeps drifting
        placeBubble(lr);
      }
      crowdRaf = visible ? requestAnimationFrame(step) : 0;
    };
    crowdRaf = requestAnimationFrame(step);
    // Dialogue driver: the 31-line script in order, base cadence 2-6s, paired responses (QUICK)
    // snap in 1-3s, recycling forever. The show doesn't start until the first face has landed
    // at its spot.
    let nextLineAt = 0;
    let nextPitchAt = 0;     // the recruited crew's own cadence clock
    let pi = 0;              // rotating pitch-line index
    let chain = null;        // remaining links of an active pile-on
    let chainUsed = null;    // faces that already spoke in it
    const playChainLink = (now) => {
      sayLine(chain.shift(), { exclude: chainUsed, hold: 1500 + Math.random() * 400 });
      if (lastSpeaker) chainUsed.add(lastSpeaker);
      if (!chain.length) {
        chain = null;
        chainUsed = null;
        // the pile-on ran past the cadence clock — re-arm it fresh
        // for whatever the script holds next
        nextLineAt = now + (QUICK.has(li % LINES.length)
          ? 1000 + Math.random() * 2000
          : 2000 + Math.random() * 4000);
      }
    };
    setInterval(() => {
      if (!visible || mode !== 'normal') return;
      const now = performance.now();
      if (now < bubbleUntil) return;
      if (bubble) { bubble.remove(); bubble = null; bubbleAgent = null; }
      if (agents.filter((a) => !a.dead).length < 2) return;
      if (!agents.some((a) => a.arrived)) return;
      if (regrouping) {
        // "Everyone back" means the mourners (faces that had already arrived). Newcomers still
        // flying in are exempt, or the gate never opens: the accelerating spawn cadence keeps
        // someone mid-flight almost continuously.
        // A mourner who has gone off to court the cursor is exempt too; otherwise one engaged
        // face could keep the crowd silent for the rest of the visit.
        const back = agents.every((a) => a.dead || !a.arrived || a.engaged
          || Math.hypot(a.x - a.home.x, a.y - a.home.y) < 60);
        if (!back) return;
        regrouping = false;
        nextLineAt = now + 1200;   // a settle beat before they speak again
        return;
      }
      // an active pile-on outranks the cadence clock — the next link
      // fires the moment the last bubble clears
      if (chain) { playChainLink(now); return; }
      // THE PITCH: while anyone is recruited, the recruited work the arrow (their own list,
      // their own cadence) and the main script holds its place
      if (agents.some((a) => !a.dead && a.engaged)) {
        if (now < nextPitchAt) return;
        sayLine(CURSOR_LINES[pi % CURSOR_LINES.length], { cursor: true });
        pi = (pi + 1) % CURSOR_LINES.length;
        nextPitchAt = now + 2000 + Math.random() * 2600;
        return;
      }
      if (now < nextLineAt) return;
      const entry = LINES[li % LINES.length];
      li = (li + 1) % LINES.length;
      if (Array.isArray(entry)) {
        chain = [...entry];
        chainUsed = new Set(lastSpeaker ? [lastSpeaker] : []);
        playChainLink(now);
        return;
      }
      sayLine(entry);
      const upcoming = li % LINES.length;
      nextLineAt = now + (QUICK.has(upcoming)
        ? 1000 + Math.random() * 2000
        : 2000 + Math.random() * 4000);
    }, 600);
    // Spawn cadence accelerates as the huddle grows (60 is a long
    // linger, not an hour): 4.5s early, 2.8s mid, 1.8s deep.
    let spawnAt = 0;
    setInterval(() => {
      if (!visible || mode !== 'normal' || agents.length >= MAX) return;
      const now = performance.now();
      const gap = agents.length < 12 ? 4500 : agents.length < 30 ? 2800 : 1800;
      if (now - spawnAt < gap) return;
      spawnAt = now;
      spawn();
    }, 400);
    // [BULLETPROOF RESIZE]: the crowd re-reads the hero face on window resize, debounced 200ms
    // behind the last event (the hero's own debounced re-height settles at ~150ms, so the clamp()
    // is final by then). SIZE re-reads the hero's rendered width, every living face re-sizes and
    // springs to a freshly computed home, the planted graves/lines/flowerbeds re-anchor to the
    // new page bottom at the new scale, and a mid-mourn ring re-forms around the re-anchored
    // corpse. Runs even while the section is off-screen: the graveyard is layout-anchored, not
    // visibility-gated. Under reduced motion the faces are placed directly (no physics loop
    // runs to glide them there).
    const relayout = () => {
      const hw = heroEl ? heroEl.getBoundingClientRect().width : 0;
      // phone fallback mirrors boot: the hero face is display:none on phones, so hw is 0
      // forever there and rotation would otherwise reset the mob to the desktop size
      SIZE = hw > 14 ? Math.round(hw) : (phoneCrowd ? 36 : 53);
      agents.forEach((a, i) => {
        if (a.dead) return;
        a.el.style.width = a.el.style.height = `${SIZE}px`;
        a.home = homeFor(i);
        if (reduced) {
          a.x = a.home.x;
          a.y = a.home.y;
          a.el.style.transform = `translate(${a.x}px, ${a.y}px)`;
        }
      });
      const lr = layer.getBoundingClientRect();
      const sr = section.getBoundingClientRect();
      garden.forEach((g) => plant(g, true, lr, sr));
      // reduced motion has no per-frame loop to carry the bubble to
      // its re-placed speaker (no-op in normal mode's next frame)
      placeBubble(lr);
      if (mode === 'mourn' && corpse) {
        agents.forEach((o, i) => {
          if (o.dead) return;
          const ang2 = i * 2.39996;
          const rr = 80 + (i % 4) * 36;
          o.mournSpot = {
            x: corpse.x + Math.cos(ang2) * rr,
            y: corpse.y - 26 - Math.abs(Math.sin(ang2)) * rr,
          };
        });
      }
    };
    let crowdSettle = null;
    // iOS fires resize on every toolbar collapse/expand mid-scroll: on touch devices only a
    // WIDTH change (rotation, split-view) re-lands the crowd. Height-only churn still re-pins
    // the garden (cheap, and the page bottom really does move) but skips the full relayout.
    let crowdLastW = window.innerWidth;
    window.addEventListener('resize', () => {
      // Pin the graveyard to the live edge on every event: behind the debounce, a shrink-drag
      // would leave graves at the old (lower) edge, growing the scroll area for up to 200ms.
      // Shared rects: one layout read per event.
      if (garden.length) {
        const lr = layer.getBoundingClientRect();
        const sr = section.getBoundingClientRect();
        garden.forEach((g) => plant(g, true, lr, sr));
      }
      if (matchMedia('(hover: none) and (pointer: coarse)').matches && window.innerWidth === crowdLastW) return;
      crowdLastW = window.innerWidth;
      clearTimeout(crowdSettle);
      crowdSettle = setTimeout(relayout, 200);
    });
    // The observer knows when the crowd is off screen and owns the loop too, so it doesn't
    // spin for the whole visit. Every state transition lives inside the `visible` branch, so a
    // suspended loop freezes nothing that was moving.
    const io = new IntersectionObserver((entries) => {
      visible = entries.some((en) => en.isIntersecting);
      if (visible && !crowdRaf) crowdRaf = requestAnimationFrame(step);
    }, { threshold: 0.25 });
    io.observe(section);
  }
}

// [DEPTH PINGS]: scroll depth is logged as synthetic pageview paths through the analytics
// script's own va('pageview', {path}) command, which sets the beacon path and fires with no
// history writes and no URL change (the 'event' command is a paid-plan feature, 'pageview'
// is not). One ping per milestone per page load; the dashboard's Paths panel then reads as a
// depth funnel, /depth/hero-cleared down to /depth/bottom, which answers whether visitors
// bounce off the top of a one-page site (where bounce rate is 100% by construction).
// About 6 extra events per full scroll-through.
{
  const MILESTONES = [
    // Numbered so the dashboard's alphabetical sort reads in scroll order.
    ['doordash', '1-hero-cleared'],
    ['pge', '2-quarter'],
    ['goodyear', '3-halfway'],
    ['bookclub', '4-broadcast'],
    ['whale', '5-the-end'],
    ['info', '6-bottom'],
  ];
  if ('IntersectionObserver' in window) {
    MILESTONES.forEach(([id, name]) => {
      const el = document.getElementById(`section-${id}`);
      if (!el) return;
      const io = new IntersectionObserver((entries) => {
        if (!entries.some((en) => en.isIntersecting)) return;
        io.disconnect();
        const ping = ['pageview', { path: `/depth/${name}` }];
        if (typeof window.va === 'function') window.va(...ping);
        else (window.vaq = window.vaq || []).push(ping);
      }, { threshold: 0.1 });
      io.observe(el);
    });
  }
}

// [SPINNER FLOAT]: the info card's blue asterisk floats centered in the yellow band between the
// section's top edge and the photo below it, with equal air both ways and never poking onto
// The Deep's white above. The band height doesn't scale uniformly with the card font (the
// aside's offset mixes vh padding, line boxes, and margins), so it's measured, not modeled:
// placed at load, font-settle, and debounced resize. Mobile (<=900px) keeps its own CSS
// anchor, so the inline top is cleared there.
// keeps its own CSS anchor — the inline top is cleared there.
{
  const ast = document.querySelector('.info-asterisk');
  const aside = document.querySelector('.info-about');
  const sec = document.querySelector('#section-info');
  const first = document.querySelector('.info-first');
  if (ast && aside && sec && first) {
    const mq = window.matchMedia('(max-width: 900px)');
    const place = () => {
      if (mq.matches) { ast.style.top = ''; first.style.transform = ''; return; }
      const off = aside.getBoundingClientRect().top - sec.getBoundingClientRect().top;
      const size = ast.getBoundingClientRect().width;
      ast.style.top = `${(-(off + size) / 2).toFixed(1)}px`;
      // The two statements ride middle-aligned with the spinner: a visual translate, so the
      // column below never reflows and keeps its air.
      first.style.transform = '';
      const ar = ast.getBoundingClientRect();
      const fr = first.getBoundingClientRect();
      const d = (ar.top + ar.height / 2) - (fr.top + fr.height / 2);
      first.style.transform = `translateY(${d.toFixed(1)}px)`;
    };
    place();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(place);
    let settle = null;
    let lastW = window.innerWidth;
    window.addEventListener('resize', () => {
      // touch devices: ignore iOS toolbar-collapse (height-only) churn
      if (matchMedia('(hover: none) and (pointer: coarse)').matches && window.innerWidth === lastW) return;
      lastW = window.innerWidth;
      clearTimeout(settle);
      settle = setTimeout(place, 200);
    });
  }
}

// [WHALE DEPTH]: the whale + squid engraving after MetLife drifts with scroll. It rises slowly
// as the visitor sinks past it (+-6vh across the section's viewport traversal), the relative
// motion of descending. Static under reduced motion.
{
  const art = document.querySelector('#section-whale .whale-art');
  if (art && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    let ticking = false;
    const update = () => {
      ticking = false;
      const r = art.parentElement.getBoundingClientRect();
      const vh = window.innerHeight;
      const p = Math.min(1, Math.max(0, (vh - r.top) / (vh + r.height)));
      art.style.transform = `translateY(${((0.5 - p) * 12).toFixed(2)}vh)`;
    };
    const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    update();
  }
}

// [WARP TITLE]: hovering the title runs it through a liquid-glass warp (ambient undulation, a
// cursor lens that bends and magnifies, a soft ripple, a whisper of RGB split) written as a
// ~40-line raw WebGL shader, no library. The DOM text never changes: on hover the title's ink
// goes transparent and a canvas overlay shows the same glyphs rasterized in the title's own
// computed font (per cell, read live every frame, so a mid-scramble hover warps the scramble
// too). Once engaged the canvas is permanent: on leave the distortion eases to zero and the
// loop idles on an undistorted frame, never swapping back to DOM text, whose different
// antialiasing would read as a jump. The DOM cells stay underneath as the cascade/click/a11y/
// scramble substrate; a MutationObserver re-rasters the idle canvas when the scramble changes
// them. pointer-events: none throughout, so the click-to-recast still lands on the h2.
// Skipped on reduced-motion or no WebGL; touch devices get a one-shot pulse instead of hover.
{
  const title = document.querySelector('#section-bookclub .cs-intro-title');
  // Touch: no hover lens on phones. Instead the tap that recasts the film also detonates a
  // one-shot warp pulse from the fingertip (wired below).
  const warpTouch = window.matchMedia('(hover: none) and (pointer: coarse)').matches;
  // phones: the WebGL context, shader compile and warm-up frame run when the section comes
  // within a viewport of view, not at boot, since the effect is a tap away from the screen
  const setup = () => {
    const cv = document.createElement('canvas');
    cv.className = 'warp-canvas';
    cv.setAttribute('aria-hidden', 'true');
    // iOS evicts WebGL contexts on backgrounding/memory pressure far more readily than
    // desktop, and post-pulse the DOM ink is transparent under the canvas, so on loss hand
    // back to DOM text.
    cv.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      title.classList.remove('is-warping');
    });
    const gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true });
    if (gl) {
      title.appendChild(cv);
      const VERT = `attribute vec2 aPos; varying vec2 vUv;
        void main(){ vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }`;
      const FRAG = `precision mediump float;
        uniform sampler2D uTex; uniform float uTime, uHover, uAspect; uniform vec2 uPtr;
        varying vec2 vUv;
        /* All displacement math runs in ASPECT-CORRECTED space (x in
           units of canvas height) and converts back through asp at
           sample time — the canvas is ~7:1, so raw-UV offsets would be
           7x stronger horizontally, enough to smear the glyphs into blobs. */
        void main(){
          vec2 asp = vec2(uAspect, 1.0);
          vec2 q = vUv * asp;
          float t = uTime * 0.55;
          /* ambient glass cells (warpScale 1.7, warpStrength 0.08) */
          vec2 p = q * 1.7 * 6.2831;
          vec2 amb = vec2(
            sin(p.x + t) * sin(p.y * 0.9 - t * 0.7) + 0.5 * sin(p.x * 2.3 - t * 1.3) * sin(p.y * 2.1 + t),
            sin(p.y + t * 0.8) * sin(p.x * 0.8 + t) + 0.5 * sin(p.y * 1.9 + t * 1.1) * sin(p.x * 1.7 - t * 0.9));
          vec2 disp = amb * 0.08 * 0.22 * uHover;
          /* cursor lens (pointerInfluence 0.42, pointerStrength 0.38) */
          vec2 d = q - uPtr * asp;
          float dist = length(d);
          vec2 dir = d / max(dist, 1e-4);
          float lens = exp(-dist * dist / (0.42 * 0.42)) * uHover;
          disp -= dir * lens * 0.38 * 0.12;
          /* soft ripple riding the lens */
          disp += dir * sin(dist * 26.0 - uTime * 3.4) * 0.006 * lens;
          vec2 uv = (q + disp) / asp;
          /* refraction: RGB split at the glass edge (0.018) */
          vec2 ro = dir * 0.018 * lens / asp;
          float a = texture2D(uTex, uv).a;
          gl_FragColor = vec4(texture2D(uTex, uv + ro).r,
                              texture2D(uTex, uv).g,
                              texture2D(uTex, uv - ro).b, a);
        }`;
      const sh = (type, src) => {
        const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s;
      };
      const prog = gl.createProgram();
      gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
      gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
      gl.linkProgram(prog); gl.useProgram(prog);
      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const aPos = gl.getAttribLocation(prog, 'aPos');
      gl.enableVertexAttribArray(aPos);
      gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
      const U = (n) => gl.getUniformLocation(prog, n);
      const uTime = U('uTime'), uHover = U('uHover'), uAspect = U('uAspect'), uPtr = U('uPtr');
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
       [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]
        .forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D, k, v));
      const scratch = document.createElement('canvas');
      const tctx = scratch.getContext('2d');
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      let hoverT = 0, target = 0, ptr = [0.5, 0.5], raf = 0;
      const t0 = performance.now();
      const frame = () => {
        const r = title.getBoundingClientRect();
        const cs = getComputedStyle(title);
        const pad = parseFloat(cs.fontSize) * 0.25;
        const w = Math.max(2, Math.ceil((r.width + pad * 2) * dpr));
        const h = Math.max(2, Math.ceil((r.height + pad * 2) * dpr));
        if (scratch.width !== w || scratch.height !== h) { scratch.width = w; scratch.height = h; }
        if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; gl.viewport(0, 0, w, h); }
        // rasterize the live DOM glyphs, cell by cell, in the computed font
        tctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        tctx.clearRect(0, 0, w, h);
        tctx.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
        tctx.fillStyle = '#F8F9FB';
        tctx.textBaseline = 'alphabetic';
        const m = tctx.measureText('Hg');
        const asc = m.fontBoundingBoxAscent || parseFloat(cs.fontSize) * 0.8;
        const desc = m.fontBoundingBoxDescent || parseFloat(cs.fontSize) * 0.2;
        title.querySelectorAll('.sf-cell').forEach((cell) => {
          const cr = cell.getBoundingClientRect();
          const gw = tctx.measureText(cell.textContent).width;
          const x = cr.left - r.left + pad + (cr.width - gw) / 2;
          const y = cr.top - r.top + pad + (cr.height - (asc + desc)) / 2 + asc;
          tctx.fillText(cell.textContent, x, y);
        });
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, scratch);
        hoverT += (target - hoverT) * 0.09;
        gl.uniform1f(uTime, (performance.now() - t0) / 1000);
        gl.uniform1f(uHover, hoverT);
        gl.uniform1f(uAspect, w / h);
        gl.uniform2f(uPtr, ptr[0], ptr[1]);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        if (target === 0 && hoverT < 0.01) {
          // Fully eased out. Keep the canvas rather than handing back to DOM text (the swap
          // reads as a jump: canvas AA differs from DOM text AA). The loop idles on this
          // undistorted frame; the MutationObserver below re-rasters it whenever the letters
          // change.
          hoverT = 0;
          raf = 0;
          return;
        }
        raf = requestAnimationFrame(frame);
      };
      // Re-raster the idle canvas when the title's letters change
      // (the click-scramble runs on the DOM cells underneath) or the
      // viewport resizes; while the hover loop is live it already
      // reads the DOM every frame, so this only matters at idle.
      const redraw = () => {
        if (!raf && title.classList.contains('is-warping')) raf = requestAnimationFrame(frame);
      };
      new MutationObserver(redraw).observe(title, { subtree: true, characterData: true, childList: true });
      window.addEventListener('resize', redraw);
      // Warm-up: one hidden frame at boot (font raster, texture upload, first draw) so the
      // first real hover swaps to an already-correct canvas instead of a blank one.
      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(() => requestAnimationFrame(() => { if (!raf) frame(); }));
      }
      title.addEventListener('mouseenter', () => {
        target = 1;
        if (!raf) frame();                  // draw FIRST (undistorted, pixel-aligned)…
        title.classList.add('is-warping');  // …then swap visibility atomically
      });
      title.addEventListener('mouseleave', () => { target = 0; });
      title.addEventListener('mousemove', (e) => {
        const r = cv.getBoundingClientRect();
        ptr = [(e.clientX - r.left) / r.width, 1 - (e.clientY - r.top) / r.height];
      });
      // TAP PULSE: the recast tap fires a ~900ms warp shockwave from the touch point. Attack
      // goes through the existing hoverT easing, release when target drops at 260ms, and the
      // rAF parks itself through the idle-stop branch. After the first pulse the title stays
      // canvas-rendered, exactly like desktop post-hover.
      if (warpTouch) {
        let pulseT = null;
        title.addEventListener('click', (e) => {
          const r = cv.getBoundingClientRect();
          if (r.width > 0 && Number.isFinite(e.clientX)) {
            ptr = [(e.clientX - r.left) / r.width, 1 - (e.clientY - r.top) / r.height];
          }
          target = 1;
          if (!raf) frame();
          title.classList.add('is-warping');
          clearTimeout(pulseT);
          pulseT = setTimeout(() => { target = 0; }, 260);
        });
      }
    }
  };
  if (title && (window.matchMedia('(hover: hover)').matches || warpTouch) &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    // Both input types wait for the section: compiling the shaders and rasterizing the
    // warm-up frame at boot would run ~40,000px before the title is on screen. The 100%
    // margin still lands setup a full viewport early, long before a hover is possible.
    if (!('IntersectionObserver' in window)) setup();
    else {
      new IntersectionObserver((entries, io) => {
        if (entries.some((en) => en.isIntersecting)) { io.disconnect(); setup(); }
      }, { rootMargin: '100% 0px' }).observe(title.closest('#section-bookclub') || title);
    }
  }
}

// The broadcast recast hint reads "click above" in the shared data file; swap the verb to
// "tap" for touch visitors at boot (JS-driven copy swap, no fork of the data file).
if (matchMedia('(hover: none) and (pointer: coarse)').matches) {
  const hint = document.querySelector('#section-bookclub .cs-feature .cs-intro-copy');
  if (hint) {
    const walker = document.createTreeWalker(hint, NodeFilter.SHOW_TEXT);
    let tn;
    while ((tn = walker.nextNode())) {
      if (tn.nodeValue.includes('click')) tn.nodeValue = tn.nodeValue.replace('click', 'tap');
    }
  }
}

// [SLOT TITLE]: clicking the title deals the next film in the spot rotation into the frame
// ([SPOT ROTATION] below) and scrambles the title. No split, no 3D: each letter swaps in
// place through random same-case alphabet letters (A-Z/a-z only), with hard cuts and no
// fade. The scramble starts left to right as a wave: cell i begins after i x STAGGER_MS and
// runs a fixed BASE_MS, so it also commits left to right (~1.3s first, ~2.6s last). Cell
// widths are frozen at their rest glyph for the roll's duration (released on commit, a
// no-op since the target is the rest glyph), so the line never jitters while narrow/wide
// intermediates pass through. Reduced motion: the film still swaps, no scramble.
{
  const title = document.querySelector('#section-bookclub .cs-intro-title');
  const vid = document.querySelector('#section-bookclub video[data-spot-pool]');
  if (title && vid) {
    const UPPER = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const LOWER = 'abcdefghijklmnopqrstuvwxyz';
    const SWAP_MS = 140;    // one letterform's dwell
    const BASE_MS = 1300;   // each letter's scramble length
    const STAGGER_MS = 70;  // start offset per letter — the wave runs left to right
    const rand = (setStr, not) => {
      if (setStr.length === 1) return setStr[0];
      let ch;
      do { ch = setStr[Math.floor(Math.random() * setStr.length)]; } while (ch === not);
      return ch;
    };
    // WIDTH-MATCHED intermediates: each position only scrambles through letters whose advance
    // width, measured in the title's exact computed font, is within ~3.5% of its own letter's,
    // so nothing collides or stretches the line. Width beats variety: a letter with no close
    // partners (m, i...) rotates between just its single nearest twin and itself (m<->w,
    // i<->l, near-identical pairs), never a far-width letter. The target is in every pool, so
    // even a two-glyph rotation always has a next step. Measured per spin: the vw-clamped
    // font-size changes with the viewport, and 52 measureText calls are free.
    const buildPools = () => {
      const cs = getComputedStyle(title);
      const ctx = document.createElement('canvas').getContext('2d');
      ctx.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
      const w = {};
      for (const ch of UPPER + LOWER) w[ch] = ctx.measureText(ch).width;
      return targets.map((target) => {
        const setStr = target === target.toUpperCase() ? UPPER : LOWER;
        const tw = w[target];
        const byDist = [...setStr].filter((ch) => ch !== target)
          .sort((a, b2) => Math.abs(w[a] - tw) - Math.abs(w[b2] - tw));
        const tol = tw * 0.035 + 0.4;
        const close = byDist.filter((ch) => Math.abs(w[ch] - tw) <= tol);
        // Loner fallback must never pick a wider letter (wider can collide; narrower just
        // adds a little air in the frozen cell), e.g. B<->S, m<->w.
        const fallback = byDist.find((ch) => w[ch] <= tw + tol);
        return (close.length ? close : fallback ? [fallback] : []).join('') + target;
      });
    };
    // Build the cells once (plain per-letter spans). The .word spans
    // are untouched, so the intro cascade keeps working.
    const cells = [];
    title.querySelectorAll('.word').forEach((w) => {
      const frag = document.createDocumentFragment();
      for (const ch of w.textContent) {
        if (/\s/.test(ch)) { frag.appendChild(document.createTextNode(ch)); continue; }
        const cell = document.createElement('span');
        cell.className = 'sf-cell';
        cell.textContent = ch;
        frag.appendChild(cell);
        cells.push(cell);
      }
      w.textContent = '';
      w.appendChild(frag);
    });
    const targets = cells.map((c) => c.textContent);
    let rolling = false;
    // [SPOT ROTATION]: the pool is an ordered sequence (Captain Obvious, Book Club, Subway,
    // Triscuit, Goose Island) and every click advances one step, wrapping. The first load
    // shows the authored videoSrc, which is the pool's first entry.
    const dealNewSpot = () => {
      try {
        const pool = JSON.parse(vid.dataset.spotPool);
        const now = filmCanonical(vid.src || vid.dataset.src || '');
        const idx = pool.findIndex((p) => now.endsWith(p.src.split('/').pop()));
        const pick = pool[(idx + 1) % pool.length];
        if (!pick) return;
        vid.poster = pick.poster;
        if (vid.src) { vid.src = filmTierSrc(pick.src); vid.play().catch(() => {}); }
        else { vid.dataset.src = pick.src; vid.dataset.poster = pick.poster; }
        // Per-spot credits swap with the deal: AGENCY | CLIENT beside the recast hint.
        const cred = document.querySelector('#section-bookclub [data-spot-credits]');
        if (cred && pick.agency) {
          cred.textContent = '';
          const part = (t) => {
            const s = document.createElement('span');
            s.className = 'spot-credit-part';   // unbreakable half — mobile wraps at the divider only
            s.textContent = t;
            return s;
          };
          const sep = document.createElement('span');
          sep.className = 'spot-credits-sep';
          sep.setAttribute('aria-hidden', 'true');
          sep.textContent = '|';
          cred.append(part(`AGENCY: ${pick.agency}`), sep, part(`CLIENT: ${pick.client}`));
        }
      } catch { /* malformed pool — leave the current film */ }
    };
    let done = 0;
    const runCell = (cell, i, pools) => {
      const target = targets[i];
      const setStr = pools[i];
      const until = performance.now() + BASE_MS;
      cell.style.width = `${cell.getBoundingClientRect().width}px`;
      cell.classList.add('is-scrambling');
      const tick = () => {
        if (performance.now() >= until) {
          cell.textContent = target;               // this cell COMMITS — left first
          cell.classList.remove('is-scrambling');
          cell.style.width = '';
          if (++done === cells.length) rolling = false;
          return;
        }
        cell.textContent = rand(setStr, cell.textContent);
        setTimeout(tick, SWAP_MS);
      };
      tick();
    };
    const spin = () => {
      // Every click deals the next film: clicks landing mid-roll must not be swallowed, or
      // they read as "same video". Only the scramble itself declines to restart while
      // it's already rolling.
      dealNewSpot();
      if (rolling) return;
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !cells.length) return;
      rolling = true;
      done = 0;
      const pools = buildPools();
      cells.forEach((cell, i) => setTimeout(() => runCell(cell, i, pools), i * STAGGER_MS));
      // Failsafe: never leave the title stuck if a timer dies.
      const total = (cells.length - 1) * STAGGER_MS + BASE_MS;
      setTimeout(() => {
        rolling = false;
        cells.forEach((c, i) => {
          if (!c.classList.contains('is-scrambling')) return;
          c.classList.remove('is-scrambling');
          c.textContent = targets[i];
          c.style.width = '';
        });
      }, total + 800);
    };
    title.addEventListener('click', spin);
    title.setAttribute('role', 'button');
    title.setAttribute('tabindex', '0');
    title.setAttribute('aria-label', 'Load another broadcast spot');
    title.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); spin(); }
    });
  }
}

// Case films (self-hosted <video>) load lazily: each film's download starts only once its
// section is within a viewport's height of the screen. Loading all of them at page load
// competes with the hero video for bandwidth during the hero lock. rootMargin gives a full
// viewport of head start, so a film is loaded and autoplaying (muted) before it's visible.
// [MOBILE FILM TIER]: phones get 720p encodes, HEVC (hvc1, hardware-decoded on every
// iPhone) when the engine can play it, H.264 720p otherwise. The SSR markup keeps the 1080p
// URLs; this rewrites them at assignment time only on phone-mode devices, so desktop/iPad
// are untouched. Only names with encoded tiers are rewritten (book-club/mctv sources are
// already sub-720).
const M720 = new Set(['broadway-230', 'microsoft-not-us', 'infiniti-ncaa',
  'trump-machine', 'goodyear-blimp', 'metlife-food-truck', 'infiniti-vr',
  'amazon-climate', 'pge-tinman', 'broadway-30', 'doordash-overwhelming',
  'jello-pudding-drop', 'broadway-15', 'cant-hide', 'goose-attack',
  'used-car', 'space', 'doritos-test-x']);
// splashMode is this predicate (plus a #splashPane check); spelling it out separately would
// let a landscape phone pull 1080p masters while the rest of the build treats it as a phone.
const phoneFilmTier = splashMode;
const HEVC_OK = document.createElement('video')
  .canPlayType('video/mp4; codecs="hvc1.1.6.L93.B0"') !== '';
const filmTierSrc = (src) => {
  if (!phoneFilmTier || !src) return src;
  const m = src.match(/^(https:\/\/bfdworks-media\.b-cdn\.net\/)([a-z0-9-]+)\.mp4$/);
  if (!m || !M720.has(m[2])) return src;
  return m[1] + m[2] + (HEVC_OK ? '_720h' : '_720') + '.mp4';
};
// strip a tier suffix so rotation/index matching sees canonical names
const filmCanonical = (src) => src.replace(/_720h?\.mp4(\?|$)/, '.mp4$1');

{
  const caseVideos = document.querySelectorAll('.case-video[data-src]');
  const loadCaseVideo = (el) => {
    if (el.src) return;
    el.src = filmTierSrc(el.dataset.src);
    el.play().catch(() => {});
  };
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        loadCaseVideo(entry.target);
        io.unobserve(entry.target);
      });
      // Mobile keeps a tighter head start (35% vs a full viewport): the films are 6-94MB
      // 1080p masters, and a phone walk-through with the desktop margin queues hundreds of
      // MB on cellular.
    }, { rootMargin: splashMode ? '35% 0px' : '100% 0px' });
    caseVideos.forEach((el) => io.observe(el));
  } else {
    caseVideos.forEach(loadCaseVideo);
  }
}

// Self-hosted "gif-style" loop videos (data-lazy-play) hold at
// preload="metadata" and only start playing — which triggers the real
// download — as they near the viewport; they pause again once scrolled
// well away, so off-screen loops don't burn CPU/battery for the whole
// session.
{
  const lazyVids = document.querySelectorAll('video[data-lazy-play]');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          releaseHeldSrc(entry.target);   // phones park these until now
          playWhenReady(entry.target);
        } else entry.target.pause();
      });
    // LOOKAHEAD: a loop released only half a screen out can show its first frame seconds
    // after the section enters the viewport on a cold desktop load (measured in Chromium at
    // 10Mbps: 3.5s late, then stalls, because it shared the pipe with other loops released
    // the same way). Desktop starts loops two screens out; phones keep the half-screen
    // margin that the byte budget was built on.
    }, { rootMargin: splashMode ? '50% 0px' : '200% 0px' });
    lazyVids.forEach((v) => io.observe(v));
  } else {
    lazyVids.forEach((v) => v.play().catch(() => {}));
  }
}

// Custom centred sound toggle for the case films: the big "Unmute" CTA, driving the <video>
// element directly (scrub/pause/fullscreen live in the [FILM HUD] below). Films start muted
// (required for autoplay); clicking unmutes and mutes the other films so audio never stacks.
//
// The pill's visibility is a pure reflection of the element's real mute state: it listens
// for the native 'volumechange' event and shows the pill only while the film is muted. This
// lets the pill reappear when the viewer re-mutes via the HUD's own mute button, not just
// via the pill.
const soundToggles = Array.from(document.querySelectorAll('[data-sound-toggle]'));
const videoOfBtn = (btn) => btn.parentElement.querySelector('.case-video');
// Pill is shown only while muted; is-on (unmuted) hides it via CSS.
function syncPill(btn, muted) {
  btn.classList.toggle('is-on', !muted);
  btn.setAttribute('aria-pressed', String(!muted));
  btn.setAttribute('aria-label', muted ? 'Unmute video' : 'Mute video');
}
soundToggles.forEach((btn) => {
  const vid = videoOfBtn(btn);
  if (!vid) return;
  vid.addEventListener('volumechange', () => syncPill(btn, vid.muted));
  btn.addEventListener('click', () => {
    // Only issue the audio commands here; the resulting volumechange events
    // update every pill's visibility (single source of truth).
    soundToggles.forEach((other) => {
      const ov = videoOfBtn(other);
      if (!ov) return;
      if (other === btn) {
        ov.muted = false;
        ov.volume = 1;
        // Chase the unmute with a play() in the SAME click gesture: Safari
        // treats programmatic unmute as an autoplay-with-sound request and
        // will re-mute/pause it unless it's tied to an active user gesture.
        // Harmless in Chrome/Firefox (already playing). volume is
        // additionally a no-op on iOS, where system volume rules — the play
        // keeps the film rolling regardless.
        ov.play().catch(() => {});
      }
      else ov.muted = true;
    });
  });
});

// [FAR MUTE]: sound follows presence. A film the viewer unmuted goes back to muted once
// they've scrolled well away (fully outside the viewport plus ~60% of a screen of grace),
// so audio never keeps playing from somewhere off-screen. A plain muted = true:
// volumechange re-shows the pill and flips the HUD icon (the same single source of truth as
// every other mute path). Coming back does not auto-unmute; sound stays a deliberate click.
if ('IntersectionObserver' in window) {
  const farMuteIO = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting && !en.target.muted) en.target.muted = true;
    });
  }, { rootMargin: '60% 0px' });
  soundToggles.forEach((btn) => {
    const vid = videoOfBtn(btn);
    if (vid) farMuteIO.observe(vid);
  });
}

// [SECTION MUTE]: a video can't have sound on while you are in another section (the hero
// film would otherwise keep talking well into DoorDash, because FAR MUTE waits until it is
// off screen plus 60% of a screen). You are in the section that owns the middle of the
// screen: of the regions whose top has passed the midline, the one that passed it last
// (order-free, so THE COVER pulled up over the phone card counts the moment its top
// crosses). When that changes, every film with sound that does not live in the new section
// goes muted, with the same plain muted = true as every other path (pill + HUD icon follow
// volumechange). Only on a change: unmuting a film that peeks in from the next section
// keeps its sound while you scroll into it. FAR MUTE stays as the backstop for a long
// section scrolled far past its film. Regions: the desktop hero runway, the phone card
// runway, every .section (display:none ones have no box and are skipped). Never during
// fullscreen.
{
  const films = soundToggles.map(videoOfBtn).filter(Boolean);
  const regions = [...document.querySelectorAll('#heroScroll, #mobileCardScroller, section.section')];
  if (films.length && regions.length) {
    const home = new Map(films.map((v) => [v, regions.filter((r) => r.contains(v)).pop() || null]));
    const current = () => {
      const mid = window.innerHeight / 2;
      let cur = null;
      let best = -Infinity;
      for (const r of regions) {
        const b = r.getBoundingClientRect();
        if (b.height > 0 && b.top <= mid && b.top >= best) { best = b.top; cur = r; }
      }
      return cur;
    };
    const fullscreen = () => document.fullscreenElement || document.webkitFullscreenElement;
    let last = null;   // the section you were in, tracked only while a film has sound
    films.forEach((v) => v.addEventListener('volumechange', () => {
      if (!v.muted) last = current();
    }));
    let raf = 0;
    const check = () => {
      raf = 0;
      if (fullscreen()) return;
      const loud = films.filter((v) => !v.muted);
      if (!loud.length) { last = null; return; }
      const cur = current();
      if (last && cur !== last) loud.forEach((v) => { if (home.get(v) !== cur) v.muted = true; });
      last = cur;
    };
    const queue = () => { if (!raf) raf = requestAnimationFrame(check); };
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue, { passive: true });
  }
}

// [FILM HUD] One control bar for every case film, built here so all engines paint the same
// thing (only Chromium exposes its native bar to CSS, Safari's tree is closed, and Firefox
// paints an opaque strip). Films opt in via data-hud in the templates; the silent Broadway
// square stays bare. Play/pause, mono time, hairline scrubber (pointer-captured drag +
// arrow keys), mute, fullscreen on the frame so the bar rides along. Unmuting routes
// through the sound pill's own click so audio exclusivity and the Safari in-gesture play()
// chase stay in one place; re-muting is a straight muted=true (volumechange then brings
// the pill back, single source of truth, as above).
{
  const fmt = (t) => {
    if (!Number.isFinite(t) || t < 0) return '0:00';
    return Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
  };
  const ICON = {
    play: '<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M3 1.5 12 7 3 12.5Z"/></svg>',
    pause: '<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M3 1.5h3v11H3zM8.5 1.5h3v11h-3z"/></svg>',
    // Speaker glyph: a squarer cone on a 16-grid with two thin concentric arcs; muted is the
    // same cone struck through by one diagonal.
    sndOn: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M1 6h3.2L8 2.6v10.8L4.2 10H1z"/><path d="M10.2 6.1a2.6 2.6 0 0 1 0 3.8M12.3 4.2a5.2 5.2 0 0 1 0 7.6" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round"/></svg>',
    sndOff: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M1 6h3.2L8 2.6v10.8L4.2 10H1z"/><path d="M14.2 5.1 10.1 10.9" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round"/></svg>',
    full: '<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M1 5V1h4M9 1h4v4M13 9v4H9M5 13H1V9" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
    unfull: '<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M5 1v4H1M13 5H9V1M9 13V9h4M1 9h4v4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
  };
const fullscreenSyncers = [];
  document.querySelectorAll('.case-video[data-hud]').forEach((vid) => {
    const frame = vid.parentElement;
    const pill = frame.querySelector('[data-sound-toggle]');
    const hud = document.createElement('div');
    hud.className = 'film-hud';
    hud.innerHTML =
      `<button class="hud-btn hud-play" type="button" aria-label="Pause">${ICON.pause}</button>` +
      '<span class="hud-time">0:00 / 0:00</span>' +
      '<div class="hud-scrub" role="slider" tabindex="0" aria-label="Seek"' +
      ' aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><div class="hud-fill"></div></div>' +
      `<button class="hud-btn hud-mute" type="button" aria-label="Unmute">${ICON.sndOff}</button>` +
      `<button class="hud-btn hud-full" type="button" aria-label="Enter fullscreen">${ICON.full}</button>`;
    frame.appendChild(hud);
    const playBtn = hud.querySelector('.hud-play');
    const timeEl = hud.querySelector('.hud-time');
    const scrub = hud.querySelector('.hud-scrub');
    const fill = hud.querySelector('.hud-fill');
    const muteBtn = hud.querySelector('.hud-mute');
    const fullBtn = hud.querySelector('.hud-full');

    const syncPlay = () => {
      playBtn.innerHTML = vid.paused ? ICON.play : ICON.pause;
      playBtn.setAttribute('aria-label', vid.paused ? 'Play' : 'Pause');
    };
    vid.addEventListener('play', syncPlay);
    vid.addEventListener('pause', syncPlay);
    playBtn.addEventListener('click', () => {
      if (vid.paused) vid.play().catch(() => {});
      else vid.pause();
    });

    const paint = () => {
      timeEl.textContent = fmt(vid.currentTime) + ' / ' + fmt(vid.duration);
      const pct = vid.duration ? (vid.currentTime / vid.duration) * 100 : 0;
      fill.style.width = pct + '%';
      scrub.setAttribute('aria-valuenow', String(Math.round(pct)));
    };
    vid.addEventListener('timeupdate', paint);
    vid.addEventListener('durationchange', paint);

    const seekTo = (clientX) => {
      if (!vid.duration) return;
      const r = scrub.getBoundingClientRect();
      const pct = Math.min(1, Math.max(0, (clientX - r.left) / r.width));
      vid.currentTime = pct * vid.duration;
      paint(); // don't wait for timeupdate — the fill tracks the pointer
    };
    scrub.addEventListener('pointerdown', (e) => {
      scrub.setPointerCapture(e.pointerId);
      hud.classList.add('is-scrubbing');
      seekTo(e.clientX);
      e.preventDefault();
    });
    scrub.addEventListener('pointermove', (e) => {
      if (hud.classList.contains('is-scrubbing')) seekTo(e.clientX);
    });
    const endScrub = () => hud.classList.remove('is-scrubbing');
    scrub.addEventListener('pointerup', endScrub);
    scrub.addEventListener('pointercancel', endScrub);
    scrub.addEventListener('keydown', (e) => {
      if (!vid.duration) return;
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        const step = e.key === 'ArrowRight' ? 5 : -5;
        vid.currentTime = Math.min(vid.duration, Math.max(0, vid.currentTime + step));
        paint();
        e.preventDefault();
      }
    });

    const syncMute = () => {
      muteBtn.innerHTML = vid.muted ? ICON.sndOff : ICON.sndOn;
      muteBtn.setAttribute('aria-label', vid.muted ? 'Unmute' : 'Mute');
    };
    vid.addEventListener('volumechange', syncMute);
    muteBtn.addEventListener('click', () => {
      if (vid.muted && pill) pill.click();
      else vid.muted = !vid.muted;
    });

    const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement;
    fullBtn.addEventListener('click', () => {
      if (fsEl() === frame) {
        (document.exitFullscreen || document.webkitExitFullscreen).call(document);
      } else {
        const req = frame.requestFullscreen || frame.webkitRequestFullscreen;
        if (req) req.call(frame);
        // iPhone Safari has no element fullscreen for a div; fall back to the native
        // video player.
        else if (vid.webkitEnterFullscreen) vid.webkitEnterFullscreen();
      }
    });
    const syncFull = () => {
      const on = fsEl() === frame;
      fullBtn.innerHTML = on ? ICON.unfull : ICON.full;
      fullBtn.setAttribute('aria-label', on ? 'Exit fullscreen' : 'Enter fullscreen');
    };
    // One pair of document listeners for the whole page: this block runs once per film, so
    // per-film listeners would all fire on every fullscreen change and sync HUDs that did
    // not move. The shared handler below fans out to whichever HUDs registered.
    fullscreenSyncers.push(syncFull);
    if (fullscreenSyncers.length === 1) {
      const fanOut = () => fullscreenSyncers.forEach((fn) => fn());
      document.addEventListener('fullscreenchange', fanOut);
      document.addEventListener('webkitfullscreenchange', fanOut);
    }

    syncPlay();
    syncMute();
    paint();
  });
}

// [CLAWD] The footer crab's transparent loop. Not on the shared data-lazy-play observer
// because reduced-motion needs a different resting state than "never fetched": the CSS
// version froze visible, so here the file loads but never plays and the browser paints the
// idle first frame. Otherwise the standard IO recipe: play near the viewport, pause well
// away.
{
  const clawd = document.querySelector('.claude-dancer video');
  if (clawd) {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      clawd.preload = 'auto';
      clawd.load();
    } else {
      // REST BETWEEN CYCLES: the clip is one 3.6s performance (idle, blink, out comes the
      // laptop, typing, put away), and on `loop` the laptop was out almost permanently. The
      // element doesn't loop (see InfoSection.astro); it plays once, 'ended' leaves the last
      // frame painted (the idle pose, laptop stowed), and it holds that for REST_MS before
      // going again. One number to tune.
      const REST_MS = 6000;
      let restTimer = null;
      const cancelRest = () => { clearTimeout(restTimer); restTimer = null; };
      const restThenReplay = () => {
        cancelRest();
        restTimer = setTimeout(() => {
          restTimer = null;
          clawd.currentTime = 0;
          clawd.play().catch(() => {});
        }, REST_MS);
      };
      clawd.addEventListener('ended', restThenReplay);
      if ('IntersectionObserver' in window) {
        new IntersectionObserver((entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              // Resting off-screen shouldn't burn the rest silently: start the
              // pause when there's someone to see it.
              if (clawd.ended) { if (!restTimer) restThenReplay(); }
              else clawd.play().catch(() => {});
            } else {
              clawd.pause();
              cancelRest();
            }
          });
        }, { rootMargin: '50% 0px' }).observe(clawd);
      } else {
        clawd.play().catch(() => {});
      }
    }
  }
}

// Track when the hero video is actually playing real frames, so the scroll
// state machine can hold at state 0 until there's motion to reveal (rather
// than revealing a frozen poster). With a self-hosted <video> + poster there
// is no black frame to guard against, so no mandatory post-play pause is
// needed — we just wait for the element's own 'playing' signal.
let heroVideoPlaying = false;
let heroPlayingSince = 0;
const HERO_MIN_PLAY_MS = 0;
// loadeddata fires at readyState 2 (first frame decodable), the earliest moment the scroll
// driver's black-screen guard can honestly release, so the kick should come no later.
const HERO_PLAY_EVENTS = ['playing', 'timeupdate', 'canplay', 'loadeddata'];
function markHeroPlaying() {
  if (heroVideoPlaying) return;
  heroVideoPlaying = true;
  heroPlayingSince = performance.now();
  // One-shot: drop the listeners (timeupdate in particular fires ~4×/sec
  // for the whole session otherwise).
  HERO_PLAY_EVENTS.forEach((ev) => heroVideoEl.removeEventListener(ev, markHeroPlaying));
  // The scroll driver may be holding the reveal at state 0 (black-screen
  // guard) — catch the box up to the runway position right away.
  heroScrollUpdate();
}
HERO_PLAY_EVENTS.forEach((ev) => {
  heroVideoEl.addEventListener(ev, markHeroPlaying);
});
// Poster fallback for the same guard: HERO_poster.webp in hand means the
// slit can never open onto the #111 backstop even if playback is slow to
// start (autoplay blocked, cold cache) — the reveal shows the poster and
// the film fades in the moment frames arrive.
let heroPosterReady = false;
if (!splashMode) {   // the desktop reveal's poster probe (it would re-stamp a hidden video's poster on phones)
  const im = new Image();
  im.onload = () => {
    heroPosterReady = true;
    // If the element's own poster fetch failed earlier (flaky cold
    // network), it never retries on its own — re-stamping the attribute
    // makes it re-pull from the now-warm cache, so probe and element
    // can't disagree about whether the poster is showable.
    if (!heroVideoPlaying) {
      const u = heroVideoEl.getAttribute('poster');
      heroVideoEl.removeAttribute('poster');
      heroVideoEl.setAttribute('poster', u);
    }
    heroScrollUpdate();
  };
  // A flaky first fetch gets a few more chances (2.5s/5s/7.5s backoff) —
  // without this an aborted cold-start request would close the poster
  // path for the whole visit.
  let posterTries = 0;
  im.onerror = () => {
    if (++posterTries > 3) return;
    setTimeout(() => { const s = im.src; im.src = ''; im.src = s; }, 2500 * posterTries);
  };
  im.src = '/assets/HERO_poster.webp';
}
// The reveal video is invisible until the first 0->1 tick (the clip box is 0x0 at state 0),
// but preload="auto" + autoplay would make its 3.9-6.1 MB fetch race the lion composite (the
// thing actually on screen) at page open. It ships preload="metadata" without autoplay, and
// playback (which triggers the real download) starts at the first of: the lion leader fully
// buffered (bandwidth is free), the first scroll/touch intent (reveal is imminent), or a 2.5s
// failsafe. A pre-playback reveal shows the video's own HERO_poster.webp, never a dead frame,
// so nothing needs to hold.
let heroVideoStarted = false;
function startHeroVideo() {
  if (heroVideoStarted) return;
  heroVideoStarted = true;
  heroVideoEl.play().catch(() => {});
  window.removeEventListener('wheel', startHeroVideo);
  window.removeEventListener('touchstart', startHeroVideo);
}
if (!splashMode) {
  const lionLead = document.querySelector('.lion-video');
  if (lionLead) lionLead.addEventListener('canplaythrough', startHeroVideo, { once: true });
  window.addEventListener('wheel', startHeroVideo, { passive: true });
  window.addEventListener('touchstart', startHeroVideo, { passive: true });
  // Native scrollytelling: scrollbar drags and keyboard scrolling reach the reveal without
  // ever firing wheel/touch.
  window.addEventListener('scroll', startHeroVideo, { passive: true, once: true });
  setTimeout(startHeroVideo, 2500);
}
// Never let the state machine get stuck waiting on a missed event.
if (!splashMode) setTimeout(markHeroPlaying, 4000);

// iOS Low Power Mode (and stricter autoplay setups) block muted autoplay
// entirely, so the hero would unlock onto a frozen poster and every loop
// stays a still. A play() call inside a real user gesture is always allowed,
// so retry once on the first tap/click — the hero plus any on-screen
// data-lazy-play loop. One-shot; removes its own listeners.
let autoplayRetried = false;
function retryAutoplay() {
  if (autoplayRetried) return;
  autoplayRetried = true;
  heroVideoEl.play().catch(() => {});
  document.querySelectorAll('video[data-lazy-play]').forEach((v) => {
    const r = v.getBoundingClientRect();
    if (r.top < window.innerHeight && r.bottom > 0) v.play().catch(() => {});
  });
  window.removeEventListener('touchend', retryAutoplay);
  window.removeEventListener('click', retryAutoplay);
}
// Splash mode has its own scoped retry — this shared one would start the
// covered hero/loop videos' downloads on the first tap.
if (!splashMode) {
  window.addEventListener('touchend', retryAutoplay, { passive: true });
  window.addEventListener('click', retryAutoplay);
} else {
  // Phones: Low Power Mode refuses muted play() outside a gesture and nothing else retries
  // the page's loops. Every touch lift is a gesture, so re-kick any paused loop within half
  // a screen of the viewport. Cheap (a rect read per loop per lift), and a no-op once things
  // are playing.
  const LOOPS = '.broadway-video, video[data-lazy-play], .block-broadway-b video, .mcard-film, .bwi-b-rays';
  window.addEventListener('touchend', () => {
    const H = window.innerHeight;
    document.querySelectorAll(LOOPS).forEach((v) => {
      // Geometry first, always. A zero-size rect means display:none: the two hidden Broadway
      // columns sit at 0x0 right where the maths says "near the viewport", so the first tap
      // anywhere would start ~12MB of video nobody can see. Releasing a held source before
      // this test would also hand back everything [PHONE SOURCE HOLD] just parked.
      const r = v.getBoundingClientRect();
      if (!r.width || !r.height) return;
      if (!(r.bottom > -H * 0.5 && r.top < H * 1.5)) return;
      releaseHeldSrc(v);   // near and visible: it may have no source yet
      if (!v.paused || !(v.currentSrc || v.querySelector('source'))) return;
      playWhenReady(v);
    });
  }, { passive: true });
}

// Scroll reset on load, gated. `load` waits for every subresource, and this page ends with
// the Typekit stylesheet and several videos: measured cold on a 12 Mbit connection, it fired
// at 19.6 seconds. An unconditional scrollTo(0,0) there would yank anyone who started
// reading during those ~20s back to the top. The guard it was written for barely applies:
// <head> sets history.scrollRestoration = 'manual', so the browser already declines to
// restore a mid-page offset. So reset only if the visitor has not taken the scroll
// themselves and there is no #hash to honour. Any scroll away from the top before `load`
// can only be the visitor: nothing in this file scrolls the page on its own until the nav
// is used (or a #hash is honoured, see [DEEP LINK]), and those paths call jumpToSection
// explicitly.
{
  let visitorScrolled = false;
  const noteScroll = () => { if (window.scrollY > 0) visitorScrolled = true; };
  window.addEventListener('scroll', noteScroll, { passive: true });
  const resetIfUntouched = () => {
    if (!visitorScrolled && !location.hash) window.scrollTo(0, 0);
  };
  // Do it early too, so the correcting jump (when still wanted) happens while the page is
  // fresh rather than seconds later.
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', resetIfUntouched, { once: true });
  } else {
    resetIfUntouched();
  }
  window.addEventListener('load', () => {
    resetIfUntouched();
    window.removeEventListener('scroll', noteScroll);
  });
}

// Size the hero <video> to COVER a box of width w / height h (16:9, no bars).
function sizeVideoToCover(videoEl, w, h) {
  const videoAR = 16 / 9;
  const boxAR = w / h;
  let iw, ih;
  if (boxAR > videoAR) {
    iw = w; ih = w / videoAR;
  } else {
    ih = h; iw = h * videoAR;
  }
  videoEl.style.width  = iw + 'px';
  videoEl.style.height = ih + 'px';
}
function coverVideo(w, h) { sizeVideoToCover(heroVideoEl, w, h); }
// Give the video an initial size immediately so it doesn't collapse to 0.
heroVideoEl.style.width = '640px';
heroVideoEl.style.height = '360px';
const stageEl = document.getElementById('stage');
const scrollEl= document.getElementById('heroScroll');
const debugEl = document.getElementById('debug');

let fStageH = 0;
let fStageW = 0;
let boxGapCenter = 0;
let ready = false;

function init() {
  // Use clientWidth/clientHeight (visible viewport, scrollbar excluded)
  // instead of window.innerWidth/innerHeight (which include the scrollbar's
  // width on platforms with non-overlay scrollbars). #heroSticky/#stage are
  // only ever as wide as clientWidth, so sizing against innerWidth made the
  // stage wider than its own clipping container — clipping the right edge
  // of DEN/MAN whenever a scrollbar was present.
  const vw = document.documentElement.clientWidth;
  const vh = document.documentElement.clientHeight;

  // Remove transition classes so (re)sizing applies instantly, not animated.
  lionTopEl.classList.remove('animate');
  lionBotEl.classList.remove('animate');
  boxEl.classList.remove('animate');

  // ── 16:9 STAGE ──────────────────────────────────────────────────────
  // The lion composite lives in a 16:9 frame sized to fill the window as
  // much as possible while staying 16:9. On wide windows it's limited by
  // height; on tall windows by width. Centered in the viewport.
  const stageTopOffset = 8;            // #stage's fixed top offset (must match CSS #stage's top)
  const maxStageH = Math.max(160, vh - stageTopOffset);

  // Lay out the stage + clip box. The lion curtains and their inner panes are %-sized
  // against #stage in CSS, so sizing the stage is the entire layout; the split line (and the
  // clip box's vertical anchor) is the stage's exact geometric center.
  const stageH = Math.min(vw * 9 / 16, maxStageH);
  const stageW = stageH * 16 / 9;
  stageEl.style.width  = stageW + 'px';
  stageEl.style.height = stageH + 'px';
  fStageH = stageH;
  fStageW = stageW;

  // clipBoxInner fills the clip box; the video content is stage-sized
  boxInnerEl.style.height = '100%';
  const gapCenter = stageTopOffset + stageH / 2; // sticky-frame px
  boxGapCenter = gapCenter;
  boxEl.style.top = gapCenter + 'px';
  boxEl.style.transform = 'translate(-50%, -50%)';
  boxEl.style.width = stageW + 'px';

  // Size heroSticky to hug the stage content exactly. With the split line
  // at the stage's exact center, gapCenter + stageH/2 is simply
  // stageTopOffset + stageH — which makes the CSS #heroSticky height calc
  // (min(56.25vw, 100vh - 8px) + 8px) EXACT, so first paint already
  // matches and this assignment is a no-op except after resize.
  // This is the hero's one fixed footprint, used whether locked or not, so
  // the next section always sits immediately after it (see the SCROLL
  // DRIVER comment in <style> above).
  const HERO_GAP_PX = 0;               // the next section sits flush against the
                                       // video's bottom edge
  const heroContentBottom = gapCenter + stageH / 2; // clip box bottom at state 3
  document.getElementById('heroSticky').style.height =
    (heroContentBottom + HERO_GAP_PX) + 'px';
  // Runway for the native scroll driver: sticky footprint + travel (see
  // the SCROLL DRIVER block below; CSS first-paint calc uses 160vh —
  // this exact re-set keeps the beats honest after any resize).
  scrollEl.style.height =
    (heroContentBottom + HERO_GAP_PX + Math.round(vh * HERO_TRAVEL_VH)) + 'px';

  boxEl.style.height = '0px';
  // Pre-size the reveal video to its settled cover size (the cover math
  // yields stage dimensions for every state-1..3 box shape), so the first
  // 0→1 reveal doesn't lerp it up from the 640×360 bootstrap — that lerp
  // lagged the box opening and exposed the box background at the sides.
  // Also correct after a resize, before applyState re-lands the old state.
  coverVideo(stageW, Math.max(60, stageH * 0.16));
  ready = true;
  stageEl.classList.add('ready');
  // Enable transitions only AFTER the initial sizing is painted, so the first
  // transform/size application doesn't animate (which looked like a load stretch).
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      lionTopEl.classList.add('animate');
      lionBotEl.classList.add('animate');
      boxEl.classList.add('animate');
    });
  });
}

// CSS cubic-bezier(x1,y1,x2,y2) as a JS easing function — lets the reveal
// tween reproduce the authored curves exactly. Newton-Raphson on x with a
// bisection fallback (the standard WebKit approach).
function cubicBezier(x1, y1, x2, y2) {
  const A = (a, b) => 1 - 3 * b + 3 * a;
  const B = (a, b) => 3 * b - 6 * a;
  const C = (a) => 3 * a;
  const calc = (t, a, b) => ((A(a, b) * t + B(a, b)) * t + C(a)) * t;
  const slope = (t, a, b) => 3 * A(a, b) * t * t + 2 * B(a, b) * t + C(a);
  return (x) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let t = x;
    for (let i = 0; i < 5; i++) {
      const d = slope(t, x1, x2);
      if (d === 0) break;
      t -= (calc(t, x1, x2) - x) / d;
    }
    if (t < 0 || t > 1) {          // Newton wandered — bisect instead
      let lo = 0, hi = 1;
      t = x;
      for (let i = 0; i < 20; i++) {
        const v = calc(t, x1, x2);
        if (Math.abs(v - x) < 1e-5) break;
        if (v < x) lo = t; else hi = t;
        t = (lo + hi) / 2;
      }
    }
    return calc(t, y1, y2);
  };
}

// ── STATE MACHINE
let lastState = 0;
let animTimer = null;

// ── REVEAL TWEEN ─────────────────────────────────────────────────────
// Animating the curtains and the clip box with two CSS transitions of identical curves and
// durations looks correct on paper and drifts in practice: `transform` animates on the
// compositor while `height` animates on the main thread, so mid-move the two pipelines
// drift and the curtain edge outruns the box edge. Measured with the backstop temporarily
// painted magenta: a band up to ~27 CSS px tall opened at DPR 2, and it vanished completely
// with the transitions disabled.
//
// So one rAF tween owns the whole reveal: it interpolates the box height (and, on the 3<->4
// snap, its width) and derives the curtain push from the height it just wrote, in the same
// frame. push is a pure function of the current height, so the curtain edge cannot drift
// from the box edge no matter how the frame budget lands, the same by-construction fix the
// lion halves use. Curves and durations are the authored CSS ones, verbatim.
const EASE_H = cubicBezier(0.76, 0, 0.24, 1);   // the height/transform curve
const EASE_W = cubicBezier(0.16, 1, 0.3, 1);    // the 3↔4 width pop
const DUR_H = 450, DUR_W = 300;                 // ms
let twRaf = null, twFrom = null, twTo = null, twStart = 0;

// Write one frame of the reveal: everything downstream of the box height
// is computed from THIS height, so nothing can lag anything else.
function paintReveal(boxH, boxW) {
  boxEl.style.width = boxW + 'px';
  boxEl.style.height = boxH + 'px';
  boxEl.style.top = boxGapCenter + 'px';
  if (boxH > 0) coverVideo(boxW, boxH);
  // The curtains' inner edges ride 6px INSIDE the box edge (the box is
  // z-index 5, painted above), so the join is always covered.
  const push = boxH > 0 ? Math.max(0, boxH / 2 - 6) : 0;
  // shut (no box): the top curtain shows the whole stage, so no split shows at any zoom (global.css, CLOSED = ONE PIECE)
  stageEl.classList.toggle('lion-open', boxH > 0);
  lionTopEl.style.transform = `translateY(${-push}px)`;
  lionBotEl.style.transform = `translateY(${push}px)`;
}

function tweenTo(boxH, boxW) {
  const animated = boxEl.classList.contains('animate');
  const cur = twFrom && twRaf
    ? { h: parseFloat(boxEl.style.height) || 0, w: parseFloat(boxEl.style.width) || boxW }
    : { h: parseFloat(boxEl.style.height) || 0, w: parseFloat(boxEl.style.width) || boxW };
  if (twRaf) { cancelAnimationFrame(twRaf); twRaf = null; }
  // Before the reveal is armed (first sizing, and every resize re-land) states apply
  // instantly, same as the .animate gate.
  if (!animated) { paintReveal(boxH, boxW); return; }
  twFrom = cur;
  twTo = { h: boxH, w: boxW };
  twStart = performance.now();
  const step = (now) => {
    const t = now - twStart;
    const ph = Math.min(1, t / DUR_H);
    const pw = Math.min(1, t / DUR_W);
    const h = twFrom.h + (twTo.h - twFrom.h) * EASE_H(ph);
    const w = twFrom.w + (twTo.w - twFrom.w) * EASE_W(pw);
    paintReveal(h, w);
    if (ph < 1 || pw < 1) twRaf = requestAnimationFrame(step);
    else { twRaf = null; paintReveal(twTo.h, twTo.w); }
  };
  twRaf = requestAnimationFrame(step);
}

function applyState(s) {
  if (!ready) return;
  lastState = s;

  // Clip box dimensions per state:
  //   1: slim   2: half stage height   3: full 16:9 stage
  //   4: full-viewport width (height unchanged — a horizontal-only snap;
  //      the box's vertical footprint, curtain push and #heroSticky height
  //      all stay exactly as at state 3)
  let boxW, boxH;
  boxW = fStageW;
  if      (s === 1) boxH = Math.max(60, fStageH * 0.16);
  else if (s === 2) boxH = fStageH * 0.5;
  else if (s >= 3)  boxH = fStageH;
  else              boxH = 0;
  // Fresh clientWidth read (not cached) so a resize + applyState(wasState)
  // re-lands the wide box on the current viewport.
  if (s === 4) boxW = document.documentElement.clientWidth;
  tweenTo(boxH, boxW);

  debugEl.textContent = `state: ${s}`;
}

// ── SCROLL DRIVER (native scrollytelling) ────────────────────────────────
// The hero rides native scroll like the film and crowd scrollies: #heroScroll is a runway
// (sticky footprint + HERO_TRAVEL_VH viewport-heights of travel, sized in init()), #heroSticky
// pins via position:sticky, and progress through the runway lands the applyState(0..4) beats
// at fixed thresholds. Every curtain/box transition keeps its 0.45s eased motion. Momentum,
// scrollbar drags and keyboard all just work; a strong swipe carries several beats, and
// scrolling back up reverses them.
// There is no state-0 "wait for playback" gate: #heroVideo carries HERO_poster.webp, so a
// pre-playback reveal shows the poster, never a dead black frame, and startHeroVideo also
// arms on the first scroll.
// html.hero-locked is a pure phase flag for the nav/counter CSS: on while the reveal is
// short of its final beat, off past it. The overflow lock lives on html.splash-mode
// (global.css); lockHero/unlockHero keep their names for existing callers.
const heroSticky = document.getElementById('heroSticky');
const HERO_TRAVEL_VH = 2.0;  // runway travel beyond the sticky footprint --
                             // keep in step with #heroScroll's 200vh calc
let heroActive = true;       // phase flag: true until the final beat

function lockHero() {
  document.body.classList.add('hero-locked');
  document.documentElement.classList.add('hero-locked');
  heroActive = true;
}
function unlockHero() {
  document.body.classList.remove('hero-locked');
  document.documentElement.classList.remove('hero-locked');
  heroActive = false;
}

// Beat thresholds as fractions of the runway travel. The stretch past the last beat
// (0.76 -> 1) is the post-reveal "hold": the settled stage rides the final quarter of the
// runway before the page carries on. State 4 (full-viewport-width snap) still collapses
// into 3 on width-bound viewports where it would be pixel-identical.
const HERO_BEATS = [0.10, 0.32, 0.54, 0.76];
const heroFinalState = () =>
  fStageW >= document.documentElement.clientWidth - 1 ? 3 : 4;

let heroRaf = null;
let heroMediaWasReady = false;  // media (frame or poster) has been seen ready
let heroSkippedReveal = false;  // media came too late — reveal sits this pass out
function heroScrollUpdate() {
  heroRaf = null;
  if (!ready) return;
  const travel = Math.max(1, scrollEl.offsetHeight - heroSticky.offsetHeight);
  const p = Math.min(1, window.scrollY / travel);
  const FINAL = heroFinalState();
  let s = 0;
  for (let i = 0; i < HERO_BEATS.length; i++) if (p >= HERO_BEATS[i]) s = i + 1;
  s = Math.min(s, FINAL);
  // BLACK-SCREEN GUARD: hold the reveal closed until there is something real to show, a
  // decodable video frame (readyState >= 2, asked of the element directly) or the loaded
  // poster, so the slit can never open onto the #111 backstop. Not the play-event flag:
  // play() on a video whose sources failed still flips paused/fires timeupdate with zero
  // frames (the event heuristic opened the box onto black with the network cut). Only the
  // state holds; the page keeps scrolling free, so nobody can get stuck. The poster is
  // head-preloaded (Layout.astro), so on real networks this gate is settled before the
  // first beat.
  const mediaReady = heroVideoEl.readyState >= 2 || heroPosterReady;
  // LATE-MEDIA ETIQUETTE: if media lands only once the visitor is already deep in the
  // runway, don't pop the box open behind their scroll: mark the pass skipped, stay
  // closed, and let the page read as normal scrolling...
  if (mediaReady && !heroMediaWasReady) {
    heroMediaWasReady = true;
    if (p > 0.7) heroSkippedReveal = true;
  }
  // ...until they rewind into the beats, which re-arms the reveal (it then plays backward
  // from state 3 like any rewind). The 0.55/0.7 split is hysteresis so the boundary can't
  // flap.
  if (heroSkippedReveal && p < 0.55) heroSkippedReveal = false;
  if (!mediaReady || heroSkippedReveal) s = 0;
  if (s !== lastState) applyState(s);
  // Phase flag: nav/counter appear when the final beat lands, or when the runway is simply
  // over (p >= 1), so a gated/skipped pass still hands the visitor the nav; they hide again
  // on a rewind into the reveal.
  const heroDone = s >= FINAL || p >= 1;
  if (heroDone && heroActive) unlockHero();
  else if (!heroDone && !heroActive) lockHero();
}
if (!splashMode) window.addEventListener('scroll', () => {
  if (!heroRaf) heroRaf = requestAnimationFrame(heroScrollUpdate);
}, { passive: true });

// Debounced: re-laying-out on every resize event (they fire continuously during a window
// drag) is wasted churn, so settle for 150ms, then re-layout once. The film-carousel driver's
// settled re-measure is tuned to fire after this 150ms window; keep them in step.
// splash-mode skips it whole: the desktop hero is display:none there.
let resizeTimer = null;
if (!splashMode) window.addEventListener('resize', () => {
  ready = false;          // hold state changes until the re-layout below
  if (animTimer) { clearTimeout(animTimer); animTimer = null; }
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    const wasState = lastState;
    init();
    applyState(wasState); // keep whatever state we were in…
    heroScrollUpdate();   // …then re-land it from the actual scroll position
    // The re-height moves every section on the page, but only this driver re-measures; the
    // rest would hold pre-resize geometry until the visitor scrolls. They are all
    // rAF-throttled scroll listeners, so one synthetic event re-lands the lot for a frame.
    window.dispatchEvent(new Event('scroll'));
  }, 150);
});

// The lion-composite hero has no font-dependent measurement, so lay out immediately: the
// stage geometry is pure math and the curtain contents are %-sized media.
// MOBILE HERO: under splash-mode the desktop hero is display:none, so skip its layout/state
// machinery entirely (rects are all zero and the state beats would misfire) and just unlock:
// phones scroll natively from the cover, and hero-locked must not hide the nav chrome
// forever.
if (splashMode) {
  unlockHero();          // already clears hero-locked from both elements
} else {
  init(); applyState(0); lockHero();
  heroScrollUpdate(); // land the phase/state for any restored scroll position
}

// ── SOCIAL CAROUSEL (auto-advancing looping clips, e.g. DoorDash social posts)
// The track holds the real slides plus one clone of slide 0 appended at the
// end, so every advance — including the wrap — slides forward (left) and we
// snap back to the real slide 0 once the slide to the clone finishes.
//
// .social-track's own rendered width is exactly one slide (CSS sets it to
// 100% of the carousel, and its flex children overflow that box rather than
// expanding it), so translateX(-N%) steps by a full 100% per slide.
//
// Slides are muted looping <video>s. Hidden slides sit paused, so each incoming slide is
// out of phase with the interval clock; we restart the incoming clip from 0 as it slides in
// so it plays from the start.
const SOCIAL_SLIDE_MS = 700;
document.querySelectorAll('[data-social-carousel]').forEach((carousel) => {
  const track = carousel.querySelector('.social-track');
  const slides = Array.from(track.children);
  const realSlideCount = slides.length - 1; // exclude the trailing clone
  const intervalMs = Number(carousel.dataset.interval) || 6330;
  let index = 0;

  // The slides ship holding at preload="metadata". Warm them (full fetch) and start the
  // advance clock when the carousel is within a viewport of the screen (falling back to
  // immediately without IO), so slides are buffered before their first reveal. Only slide 0
  // plays; the rest stay paused on their first frame until their slide-in restarts them.
  // The advance clock only runs while the carousel is near the screen: a one-shot boot
  // observer would leave a 6.33s interval and four decoders running for the rest of the
  // visit, restarting videos twenty screens away, which is what the off-screen pause blocks
  // elsewhere exist to prevent.
  let live = false;
  let started = false;
  function start() {
    if (started) return;
    started = true;
    // The trailing clone is a second copy of slide 0 and is not needed until the third
    // advance (~19s away), so it warms off slide 0 instead of racing it (the pair would
    // download the same film twice at once).
    const clone = slides[realSlideCount];
    slides.forEach((video) => {
      if (video === clone) return;
      video.preload = 'auto';
      video.load();
    });
    if (clone) {
      const warmClone = () => { clone.preload = 'auto'; clone.load(); };
      if (slides[0].readyState >= 4) warmClone();
      else {
        slides[0].addEventListener('canplaythrough', warmClone, { once: true });
        setTimeout(warmClone, 8000);
      }
    }
    // load() resets playback, and the data-lazy-play observer that normally
    // (re)starts on-screen loops has already fired for slide 0 — play it
    // explicitly so it doesn't sit paused on its poster.
    restartVideo(slides[0]);
    startAdvancing();
  }
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      live = entries.some((e) => e.isIntersecting);
      if (live) start();
    }, { rootMargin: '100% 0px' });
    io.observe(carousel);
  } else {
    live = true;
    start();
  }

  function goTo(i, animate) {
    track.style.transition = animate
      ? `transform ${SOCIAL_SLIDE_MS}ms cubic-bezier(0.76,0,0.24,1)`
      : 'none';
    track.style.transform = `translateX(-${i * 100}%)`;
  }

  // Replay a slide's clip from its first frame. play() also resumes slides
  // the data-lazy-play observer paused while they were hidden off-track.
  function restartVideo(video) {
    if (!video) return;
    try { video.currentTime = 0; } catch (e) { /* metadata not ready yet */ }
    video.play().catch(() => {});
  }

  function startAdvancing() {
    setInterval(() => {
      if (!live) return;          // off screen: hold the slide and the clock
      index += 1;
      goTo(index, true);

      if (index === realSlideCount) {
        // Sliding onto the clone of slide 0. Restart the clone and the real
        // slide 0 in lockstep now, so when we snap clone → slide 0 after the
        // slide finishes their playback phase matches and the swap is unseen.
        restartVideo(slides[realSlideCount]);
        restartVideo(slides[0]);
        setTimeout(() => {
          goTo(0, false);
          index = 0;
        }, SOCIAL_SLIDE_MS);
      } else {
        restartVideo(slides[index]);
      }
    }, intervalMs);
  }
});

// ── BROADWAY GRID (staggered video columns) ─────────────────────────────────
// Three columns share one video file. We offset each column's start time by a
// third of the loop so they're permanently out of phase — each still loops on
// its own timeline, so once offset they stay offset. currentTime can only be
// set once the video knows its duration, so we wait for metadata.
document.querySelectorAll('[data-broadway-grid]').forEach((grid) => {
  const cols = Array.from(grid.querySelectorAll('.broadway-video'));
  // Keyframe-aligned starts (Broadway.astro STARTS): per format, since the webm and mp4 keyframes differ.
  // The format comes from the playing file's extension, or data-fmt on the Safari shared-blob path (blob: URLs have none).
  let starts = {};
  try { starts = JSON.parse(grid.dataset.starts || '{}'); } catch (e) {}
  const fmtOf = (v) => v.dataset.fmt || ((/\.(webm|mp4)(?:[?#]|$)/.exec(v.currentSrc || '') || [])[1] || '');
  cols.forEach((video, i) => {
    const offsetFor = () => {
      const dur = video.duration;
      if (!(dur && isFinite(dur))) return 0;
      const k = starts[fmtOf(video)];
      if (k && typeof k[i] === 'number' && k[i] < dur) return k[i];
      return (dur * i) / cols.length; // 0, ⅓, ⅔ (no table for this format)
    };
    const applyOffset = () => {
      const offset = offsetFor();
      if (!offset) return;
      try { video.currentTime = offset; } catch (e) { /* not seekable yet */ }
    };
    if (video.readyState >= 1) applyOffset();
    else video.addEventListener('loadedmetadata', applyOffset, { once: true });
    // WebKit can silently drop a currentTime seek issued at loadedmetadata,
    // before the media is buffered/seekable (documented on some Safari
    // versions) — which would collapse the 3-column phase stagger into three
    // in-sync columns. Re-assert the offset once playback has actually begun
    // if it didn't stick. A no-op when the original seek worked (the column
    // is already at/past its offset), so it can't disturb the good case.
    video.addEventListener('playing', () => {
      const offset = offsetFor();
      if (offset && video.currentTime < offset - 0.5) {
        try { video.currentTime = offset; } catch (e) {}
      }
    }, { once: true });
  });
  // Playback (and with it the full video download, since the elements hold at
  // preload="metadata") starts when the grid is within two screens of the viewport, ahead of
  // the fade-in trigger below, so frames are already rolling by the time the columns reveal.
  // The paused columns are staggered at 0, 1/3 and 2/3 already, so starting them together
  // keeps them out of phase, and since each column holds its own currentTime while paused,
  // the pause/resume cycling as the grid leaves and re-enters the viewport (browsers also
  // suspend far-off-screen muted video on their own) preserves the phase offsets too.
  // Only the columns that are actually laid out: the phone sheet hides two of the three, and
  // display:none does not stop a media element loading (WebKit fetched the same file three
  // times, ~12MB, to render one copy). Tested at play time, not collection time, so a
  // rotation that changes how many columns show re-decides on its own.
  // ONE FILE, THREE COLUMNS on Safari. WebKit fetches a media file once per <video>
  // element, so the three columns cost three copies of one 5.9MB loop (17.7MB over three
  // requests). Instead the file is fetched once, as a blob, in the format the element itself
  // would have selected (first <source> whose type canPlayType() accepts, the spec's own
  // order), and all three columns play it from one object URL. The phase offsets are
  // untouched: attaching the blob fires loadedmetadata, which is where each column's
  // third-of-the-loop seek is applied. If the fetch fails for any reason the columns play
  // their own sources. The columns start together once the file is down rather than the lead
  // streaming ahead: on broadband, with the root margin's two-screen lead-in, that is before
  // the grid is on screen.
  //
  // Chromium and Firefox keep the three-stream path: they already serve the second and third
  // element from the first one's cache entry (one download), and a separate fetch there
  // queued behind the lead's stream, leaving columns on their posters for 10-17s. Phones
  // show one column, so they stream it as before and never reach the shared path.
  const SAFARI = document.documentElement.classList.contains('ua-safari');   // the head sniffer's call
  let near = false;
  let shared = null;        // the one fetch, started once
  let sharedUrl = '';
  let sharedFmt = '';       // 'webm' | 'mp4', from the picked <source>'s type
  const rendered = (v) => v.offsetParent !== null;
  const playOwn = () => cols.forEach((v) => { if (rendered(v) && near) v.play().catch(() => {}); });
  const attachShared = () => cols.forEach((v) => {
    if (!rendered(v)) return;
    if (!v.dataset.shared) {
      v.querySelectorAll('source').forEach((x) => x.remove());
      v.src = sharedUrl;
      v.dataset.shared = '1';
      if (sharedFmt) v.dataset.fmt = sharedFmt;
      v.load();
    }
    if (near) v.play().catch(() => {});
  });
  const startShared = () => {
    if (shared) return;
    const probe = cols[0];
    const pick = [...probe.querySelectorAll('source')].find((x) => probe.canPlayType(x.type || ''));
    if (!pick) { playOwn(); return; }
    sharedFmt = (/(webm|mp4)/.exec(pick.type || '') || [])[1] || '';
    shared = fetch(pick.src, { mode: 'cors' })
      .then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.blob(); })
      .then((blob) => { sharedUrl = URL.createObjectURL(blob); attachShared(); })
      .catch(() => { shared = null; playOwn(); });
  };
  const startPlayback = () => {
    near = true;
    if (!SAFARI || cols.filter(rendered).length < 2) { playOwn(); return; }
    if (sharedUrl) attachShared();
    else startShared();
  };

  if ('IntersectionObserver' in window) {
    const playIo = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) startPlayback();
        else { near = false; cols.forEach((v) => v.pause()); }
      });
    }, { rootMargin: '200% 0px' });
    // Lead-in: two screens. At half a screen a normal scroll arrives before the file is down
    // on anything slower than broadband; two screens ahead, the columns are usually rolling
    // by the time they come into view.
    playIo.observe(grid);
  } else {
    startPlayback();
  }

  // Scroll trigger: once the grid scrolls into view, add .is-visible so the
  // columns fade in. The stagger order (right → left → middle) lives in CSS
  // via per-column transition-delay. Fires once.
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries, obs) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        grid.classList.add('is-visible');
        obs.disconnect();
      });
    }, { threshold: 0, rootMargin: '0px 0px -40% 0px' });
    io.observe(grid);
  } else {
    grid.classList.add('is-visible');
  }
});

// ── BROADWAY "B" GRID (play on scroll into view) ────────────────────────────
// The B-grid loop starts from its first (black) frame and only begins playing
// once it scrolls into view, so the B's animate in as the user reaches them
// rather than looping unseen. It pauses when scrolled away and resumes on
// return, always picking up where it left off.
document.querySelectorAll('[data-broadway-b]').forEach((video) => {
  if (!('IntersectionObserver' in window)) { video.play().catch(() => {}); return; }
  // Phones: the desktop gate holds the grid until it is 40% up the glass, which on a phone
  // means a screen of black before the Bs light, so it starts as soon as it shows and the
  // loop runs at 1.5x. defaultPlaybackRate too, because [IOS SOURCE ORDER] reloads these and
  // load() resets the rate.
  if (splashMode) { video.defaultPlaybackRate = 1.5; video.playbackRate = 1.5; }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) video.play().catch(() => {});
      else video.pause();
    });
  }, { threshold: 0, rootMargin: splashMode ? '0px 0px -5% 0px' : '0px 0px -40% 0px' });
  io.observe(video);
});

// Crowd scrollytelling — reveal the words one at a time as the viewer scrolls
// through the (taller-than-viewport) .crowd-scrolly spacer while its inner
// .crowd-sticky is pinned. We map scroll progress through the spacer to how
// many words are shown; once shown a word stays (we only ever add
// .is-visible, never remove within a pass, but we do sync on scroll-back so
// reversing hides them again symmetrically).
document.querySelectorAll('[data-crowd-scrolly]').forEach((scrolly) => {
  const words = [...scrolly.querySelectorAll('.crowd-word')];
  if (!words.length) return;
  const n = words.length;
  // Portion of the scroll reserved before the first word (lead-in) and the
  // window over which all words reveal; the remainder holds every word on
  // screen before the section scrolls away.
  const START = 0.06;
  const END = 0.85;
  let shown = -1;
  let ticking = false;

  const update = () => {
    ticking = false;
    const travel = scrolly.offsetHeight - window.innerHeight;
    if (travel <= 0) return;
    const progress = Math.min(1, Math.max(0, -scrolly.getBoundingClientRect().top / travel));
    const t = Math.min(1, Math.max(0, (progress - START) / (END - START)));
    const count = Math.min(n, Math.floor(t * n));
    if (count === shown) return;
    shown = count;
    words.forEach((w, i) => w.classList.toggle('is-visible', i < count));
    // (phones run the same reveal on a vertical canvas; the phone sources are picked by
    // <picture> in Broadway.astro)
  };

  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(update);
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  update();
});

// Scroll-locked film carousel (Broadway interstitial films): the same sticky-scrolljack pattern as the crowd
// scrollytelling above. The stage pins (position: sticky) while the page scrolls through the tall
// [data-film-scrolly] spacer, and scroll progress drives the track's translateX. Progress is split into hold zones
// (film pinned) and transition zones (film slides left, the next slides in), eased with smoothstep. Native
// scrolling is never hijacked, so wheel/touch/keyboard/scrollbar all work and scrolling back up reverses the slides.
document.querySelectorAll('[data-film-scrolly]').forEach((scrolly) => {
  // phones: no carousel; the :30 is a plain hero film (mobile.css) run by the shared .case-video observer
  if (splashMode) return;
  const sticky = scrolly.querySelector('.film-sticky');
  const track = scrolly.querySelector('[data-film-track]');
  const frames = track ? [...track.children] : [];
  if (!sticky || frames.length < 2) return;
  // Transition windows in scroll progress (0..1 through the spacer's
  // travel); between/around them the current film holds pinned.
  // hold 0–.15 → slide 1→2 → hold .425–.575 → slide 2→3 → hold .85–1.
  const SEGS = [[0.15, 0.425], [0.575, 0.85]];
  const smooth = (t) => t * t * (3 - 2 * t);
  let hydrated = false;
  let parked = true;
  let active = 0;
  let ticking = false;

  const update = () => {
    ticking = false;
    // The stage is exactly the film's height and pins at a centered `top`
    // offset (see .film-sticky), so the pinned travel is the spacer height
    // minus the stage height, and the pin starts once the spacer's top has
    // scrolled up to that offset.
    const travel = scrolly.offsetHeight - sticky.offsetHeight;
    if (travel <= 0) return;
    const top = scrolly.getBoundingClientRect().top;
    const nearby = top < window.innerHeight * 1.5
      && top > -(scrolly.offsetHeight + window.innerHeight * 0.5);

    // Boot all the carousel's films just before the pin starts.
    // The generic .case-video observer only catches the first film — the
    // others sit translated outside the viewport, so left to it they would
    // boot mid-slide and reveal an empty frame.
    if (!hydrated && nearby) {
      hydrated = true;
      track.querySelectorAll('.case-video[data-src]').forEach((el) => {
        if (!el.src) { el.src = filmTierSrc(el.dataset.src); el.play().catch(() => {}); }
      });
    }
    // Park the films while the carousel is well off-screen and resume on
    // approach — without this all three would decode muted for the rest of
    // the session (the same reason the data-lazy-play <video>s pause
    // off-screen).
    if (hydrated && nearby === parked) {
      parked = !nearby;
      track.querySelectorAll('.case-video').forEach((v) => {
        if (!v.src) return;
        if (nearby) v.play().catch(() => {}); else v.pause();
      });
    }
    if (top > window.innerHeight || top < -scrolly.offsetHeight) return;

    // Focusing an off-slide frame (Tab, or find-in-page matching a hidden
    // Unmute button) makes the browser side-scroll the overflow:hidden
    // stage to reveal it; undo that or every later hold/slide position is
    // offset by a full step.
    if (sticky.scrollLeft) sticky.scrollLeft = 0;

    const pinOffset = parseFloat(getComputedStyle(sticky).top) || 0;
    const progress = Math.min(1, Math.max(0, (pinOffset - top) / travel));
    let slide = 0;
    for (let i = 0; i < SEGS.length; i++) {
      const [a, b] = SEGS[i];
      if (progress >= b) { slide = i + 1; }
      else if (progress > a) { slide = i + smooth((progress - a) / (b - a)); break; }
      else break;
    }
    // Step between slides measured from layout (frame width + gap), so
    // resize just works — transforms don't affect offsetLeft.
    const step = frames[1].offsetLeft - frames[0].offsetLeft;
    track.style.transform = `translate3d(${-slide * step}px, 0, 0)`;

    // Time-code overlay: pop the active film's spot-length numeral on only
    // while it's locked in a hold (pinned AND not mid-slide); it pops off
    // the moment the film starts moving — including at pin entry/exit,
    // where progress sits clamped at exactly 0 or 1.
    const settled = progress > 0.0005 && progress < 0.9995
      && Math.abs(slide - Math.round(slide)) < 0.001;
    frames.forEach((f, i) => {
      f.classList.toggle('tc-on', settled && i === Math.round(slide));
    });

    // When the viewer commits to a new slide (crosses a transition's
    // midpoint), mute the films sliding away so unmuted audio doesn't keep
    // playing off-screen; the volumechange listener restores their pills.
    const now = Math.round(slide);
    if (now !== active) {
      active = now;
      frames.forEach((f, i) => {
        if (i === now) return;
        const v = f.querySelector('.case-video');
        if (v && v.src) v.muted = true;
      });
    }
  };

  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(update);
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  // The hero's debounced resize handler re-heights #heroSticky ~150ms after
  // the last resize event, shifting this section's document position with
  // no further scroll/resize event — so take a second, settled measurement
  // after it has run.
  let resizeSettle;
  window.addEventListener('resize', () => {
    onScroll();
    clearTimeout(resizeSettle);
    resizeSettle = setTimeout(onScroll, 250);
  }, { passive: true });
  // Instantly undo any browser-initiated side-scroll of the clipped stage
  // (focus reveal can happen without a page scroll event).
  sticky.addEventListener('scroll', () => { sticky.scrollLeft = 0; }, { passive: true });
  update();
});

// ── SECTION JUMP (the nav pills + [DEEP LINK]) ──────────────────────────
// Jump to a section instantly (behavior auto), then keep re-anchoring while lazy media loads and shifts the
// document; corrections are instant, so they are imperceptible. Instant beats smooth: a smooth scroll flies
// through every section en route and scroll-driven sequences (film scrolly) animate wildly the whole way. If the
// hero still holds the scroll lock, release it first so the jump can skip the reveal. Re-anchoring runs until the
// target has been stable for 500ms (or `maxMs`); any real user scroll gesture cancels it. `untilLoad` (a cold deep
// link) also holds the anchor until the page's `load`, since fonts and late media are still landing above it.
let settlePoll = null;
function jumpToSection(target, { maxMs = 2500, untilLoad = false } = {}) {
  if (heroActive) unlockHero();
  const aim = () => window.scrollTo({
    top: target.getBoundingClientRect().top + window.scrollY,
    behavior: 'auto',
  });
  aim();
  clearInterval(settlePoll);
  let stable = 0, elapsed = 0;
  // Wheel, touch, keyboard and pointer input all cancel the re-anchor.
  const CANCEL_ON = ['wheel', 'touchstart', 'keydown', 'pointerdown'];
  const cancel = () => {
    clearInterval(settlePoll);
    CANCEL_ON.forEach((ev) => window.removeEventListener(ev, cancel));
  };
  CANCEL_ON.forEach((ev) => window.addEventListener(ev, cancel, { passive: true }));
  settlePoll = setInterval(() => {
    elapsed += 100;
    // the last section can't reach the top of the glass: its anchor is
    // the bottom of the page, not a top that never arrives
    const maxY = document.documentElement.scrollHeight - window.innerHeight;
    const top = target.getBoundingClientRect().top;
    if (Math.abs(top) > 2 && !(top > 0 && window.scrollY >= maxY - 1)) { aim(); stable = 0; }
    else stable += 1;
    const settled = stable >= 5 && (!untilLoad || document.readyState === 'complete');
    if (settled || elapsed >= maxMs) cancel();
  }, 100);
  // A jump can land a section with its title/copy in the cascade observers' dead zone (visible but below the -30%
  // trigger line), leaving the section wordless. Navigation is intent: force the target's text on, shortly into
  // the ride so late arrivals still catch some of the rise.
  setTimeout(() => {
    target.querySelectorAll('[data-animate-title]').forEach((el) => el.classList.add('animated'));
    const chorus = target.querySelector('.block-chorus');
    if (chorus) chorus.classList.add('chorus-in');
  }, 350);
}

// ── SITE NAV (top-left hamburger + project pills) ───────────────────────
// Feature-flagged in index.astro (SHOW_SITE_NAV) — without the markup this
// entire block no-ops. Show/hide rides the html.hero-locked class in CSS;
// this driver only handles open/close and the scroll-to-section clicks.
{
  const nav = document.querySelector('[data-site-nav]');
  if (nav) {
    const toggle = nav.querySelector('[data-nav-toggle]');
    let openScrollY = 0;
    const isOpen = () => nav.classList.contains('is-open');
    const setOpen = (open) => {
      nav.classList.toggle('is-open', open);
      toggle.classList.toggle('is-active', open);
      toggle.setAttribute('aria-expanded', String(open));
      if (open) openScrollY = window.scrollY;
    };
    toggle.addEventListener('click', () => setOpen(!isOpen()));

    nav.querySelectorAll('[data-nav-link]').forEach((a) => {
      a.addEventListener('click', (e) => {
        e.preventDefault();
        const target = document.getElementById(a.getAttribute('href').slice(1));
        if (!target) return;
        setOpen(false);
        jumpToSection(target);
      });
    });

    // Close on Escape, on any click outside the nav, or once the viewer
    // scrolls meaningfully away from where the menu was opened (this also
    // quietly resets the menu when scrolling back up into the hero re-lock,
    // without touching any hero code).
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && isOpen()) setOpen(false);
    });
    document.addEventListener('click', (e) => {
      if (isOpen() && !nav.contains(e.target)) setOpen(false);
    });
    window.addEventListener('scroll', () => {
      if (isOpen() && Math.abs(window.scrollY - openScrollY) > 80) setOpen(false);
    }, { passive: true });

    // [NAV ON DARK]: over a black section the pills reverse out (cream slab, dark type) so the index reads, except
    // the last (Info), which keeps its yellow card identity. The ground is detected live: whichever section sits
    // under the pill column's midpoint reports its computed background, and luminance < 0.15 = black (bookclub
    // #06080F ≈ 0.03, DoorDash red ≈ 0.27, cream ≈ 0.87), so any future dark section inherits the treatment.
    const navSections = [...document.querySelectorAll('section[id^="section-"]')];
    const groundIsDark = () => {
      const x = Math.max(8, window.innerWidth * 0.05);
      const y = 300;   // mid pill-column (pills run ~57px to ~500px)
      for (const s of navSections) {
        const r = s.getBoundingClientRect();
        if (r.top <= y && r.bottom >= y && r.left <= x && r.right >= x) {
          const m = getComputedStyle(s).backgroundColor.match(/rgba?\(([^)]+)\)/);
          if (!m) return false;
          const [rr, gg, bb, aa = 1] = m[1].split(',').map(parseFloat);
          if (aa === 0) return false;   // transparent section = site cream shows through
          return (0.2126 * rr + 0.7152 * gg + 0.0722 * bb) / 255 < 0.15;
        }
      }
      return false;
    };
    let groundTick = false;
    const groundCheck = () => {
      groundTick = false;
      document.documentElement.classList.toggle('nav-on-dark', groundIsDark());
    };
    const kickGround = () => { if (!groundTick) { groundTick = true; requestAnimationFrame(groundCheck); } };
    if (splashMode) {
      // phones: the pill column is only visible while the menu is open, so the ground is read when it opens
      // (the tap that toggles it) and on resize, not on every scroll frame
      const toggle = nav.querySelector('[data-nav-toggle]');
      if (toggle) toggle.addEventListener('click', kickGround);
    } else {
      window.addEventListener('scroll', kickGround, { passive: true });
    }
    window.addEventListener('resize', kickGround, { passive: true });
    groundCheck();
  }
}

// [DEEP LINK] ([SECTION LINKS] in sections.js): a visit that arrives on a section's hash (bfdworks.com/#section-pge,
// the short /#pge or /#trump-machine (a pill's data-link), or forwarded from the short link bfdworks.com/pge)
// lands that section the way its menu pill does: the hero released, the anchor held while the page above it
// settles (fonts, lazy media), its title cascade on. The browser's own anchor jump covers only the full id, and
// only roughly. In-page hash changes land the same way. One /link/<id> pageview per cold landing (the
// [DEPTH PINGS] mechanism) shows in the dashboard's Pages panel which links got opened.
{
  const resolve = () => {
    let h = '';
    try { h = decodeURIComponent(location.hash.slice(1)).trim().toLowerCase(); } catch { return null; }
    if (!h) return null;
    const pill = document.querySelector(`[data-nav-link][data-link="${CSS.escape(h)}"]`);
    const el = document.getElementById(pill ? pill.getAttribute('href').slice(1)
      : h.startsWith('section-') ? h : `section-${h}`);
    return el && el.matches('section[id^="section-"]') ? el : null;
  };
  const target = resolve();
  if (target) {
    jumpToSection(target, { maxMs: 10000, untilLoad: true });
    const ping = ['pageview', { path: `/link/${target.id.replace(/^section-/, '')}` }];
    if (typeof window.va === 'function') window.va(...ping);
    else (window.vaq = window.vaq || []).push(ping);
  }
  window.addEventListener('hashchange', () => {
    const t = resolve();
    if (t) jumpToSection(t);
  });
}

// ── HERO FACE — a happy face dead center on the hero reveal video, pupils tracking the cursor (5px max
// offset). The rAF loop only runs while the hero is on screen.
//
// Easter egg: CLICKING the face floats a little heart from its head up to
// the top of the video window (the heart lives inside #clipBoxInner, so it
// clips at the window's edges), and the face "falls in love" with the
// cursor — it eases after it, holding a short standoff, but ONLY while the
// cursor is inside the video window; when the cursor leaves, it glides
// home to center. Its travel is clamped to the window bounds at every
// state (the clip box is re-measured each frame, so the state-3→4 width
// snap and resizes are handled for free).
//
// FACE_HOME = 'doordash' (src/data/hero.js): the same face, the same code,
// in the DoorDash hero photo — #ddFaceFrame is both its window (chase
// bounds, heart, the "cursor inside" test) and its on-screen gate, and its
// home is its CSS anchor (FACE_SPOT, in the sky left of the billboard)
// rather than the window's centre.
(() => {
  const face = document.getElementById('heroFace');
  const sticky = document.getElementById(FACE_HOME === 'hero' ? 'heroSticky' : 'ddFaceFrame');
  const boxInner = document.getElementById(FACE_HOME === 'hero' ? 'clipBoxInner' : 'ddFaceFrame');
  if (!face || !sticky || !boxInner) return;
  if (splashMode) return;   // the desktop hero is display:none on phones — no pointer listeners for it
  const pupils = Array.from(face.querySelectorAll('.pupil'));
  if (!pupils.length) return;
  const MAX_OFFSET = 5;     // pupil travel, px
  const STANDOFF = 64;      // "short distance" the smitten face keeps, px
  const CHASE = 0.09;       // per-frame easing toward the target
  const EDGE = 6;           // face-to-window-edge margin, px
  let mouseX = window.innerWidth / 2, mouseY = window.innerHeight / 2;
  let raf = null;
  let inLove = false;
  let fx = 0, fy = 0;       // face offset from the window's center, px
  // pointermove (not mousemove) so touch drags drive the chase too.
  window.addEventListener('pointermove', (e) => { mouseX = e.clientX; mouseY = e.clientY; }, { passive: true });
  // When the pointer leaves the page entirely no more moves fire — park the
  // coords far outside so the smitten face heads home instead of freezing
  // mid-chase on its last stale reading.
  document.documentElement.addEventListener('mouseleave', () => { mouseX = -9e4; mouseY = -9e4; });
  // Touch lifts never fire mouseleave, so park on finger-up too; otherwise the smitten face chases the last stale
  // touch point forever (iPad).
  const parkTouch = (e) => { if (e.pointerType === 'touch') { mouseX = -9e4; mouseY = -9e4; } };
  window.addEventListener('pointerup', parkTouch, { passive: true });
  window.addEventListener('pointercancel', parkTouch, { passive: true });

  function chase() {
    const r = boxInner.getBoundingClientRect();
    if (r.width < 40 || r.height < 40) return; // window effectively closed
    const inside = mouseX >= r.left && mouseX <= r.right && mouseY >= r.top && mouseY <= r.bottom;
    // home: the window's centre ('doordash': the face's CSS anchor in the
    // photo — offsetLeft/Top ignore the transform the chase writes)
    const cx = FACE_HOME === 'hero' ? r.width / 2 : face.offsetLeft, cy = FACE_HOME === 'hero' ? r.height / 2 : face.offsetTop;
    // Chase the cursor while it's in the window (keeping the standoff);
    // otherwise head home to the window's center.
    const tx = inside ? mouseX - r.left : cx;
    const ty = inside ? mouseY - r.top : cy;
    const standoff = inside ? STANDOFF : 0;
    let px = cx + fx, py = cy + fy;
    const dx = tx - px, dy = ty - py;
    const d = Math.hypot(dx, dy);
    const step = Math.max(0, d - standoff) * CHASE;
    if (d > 0.5 && step > 0) { px += (dx / d) * step; py += (dy / d) * step; }
    // Never leave the video window.
    const m = face.offsetWidth / 2 + EDGE;
    px = Math.min(r.width - m, Math.max(m, px));
    py = Math.min(r.height - m, Math.max(m, py));
    // skip the write when the face has effectively settled — a string
    // style write every frame invalidates for no visible motion
    if (Math.abs(px - cx - fx) < 0.05 && Math.abs(py - cy - fy) < 0.05 && chase.__wrote) return;
    chase.__wrote = true;
    fx = px - cx; fy = py - cy;
    face.style.transform = `translate(-50%, -50%) translate(${fx.toFixed(1)}px, ${fy.toFixed(1)}px)`;
  }

  // Static eye centers in the svg's 100×100 viewBox. Aiming from each
  // pupil's own getBoundingClientRect fed the pupil's current offset
  // back into the next frame's aim — a feedback loop that visibly
  // jittered whenever the cursor sat near an eye — and cost two svg
  // layout reads per frame over a playing video. Aim from the fixed
  // eye sockets instead, and skip the style write when nothing moved.
  const EYES = [[33, 44], [67, 44]];
  function tick() {
    // dead faces don't chase and don't blink — the [SHUFFLE REVEAL]
    // death scene owns the transform while .is-dead is on; the loop
    // stays alive so everything resumes if ESCAPE revives the site.
    if (face.classList.contains('is-dead')) { raf = requestAnimationFrame(tick); return; }
    const fr = face.getBoundingClientRect();
    if (fr.width > 0) {
      const s = fr.width / 100;
      EYES.forEach(([ex, ey], i) => {
        const dx = mouseX - (fr.left + ex * s);
        const dy = mouseY - (fr.top + ey * s);
        const dist = Math.hypot(dx, dy) || 1;
        const tx = (dx / dist) * MAX_OFFSET, ty = (dy / dist) * MAX_OFFSET;
        const pu = pupils[i];
        if (pu && (Math.abs(tx - (pu.__tx || 0)) > 0.1 || Math.abs(ty - (pu.__ty || 0)) > 0.1)) {
          pu.__tx = tx; pu.__ty = ty;
          pu.style.transform = `translate(${tx.toFixed(1)}px, ${ty.toFixed(1)}px)`;
        }
      });
    }
    if (inLove) chase();
    raf = requestAnimationFrame(tick);
  }

  // A click pops a heart from the face's head that rises to the top of the
  // video window, and (first click) switches the chase on. SECOND click
  // (already smitten) kills it — see the [EMOJI DEATH] block.
  face.addEventListener('click', (e) => {
    if (inLove) {
      document.dispatchEvent(new CustomEvent('tv:die', { detail: { x: e.clientX, y: e.clientY } }));
      return;
    }
    inLove = true;
    const r = boxInner.getBoundingClientRect();
    const f = face.getBoundingClientRect();
    const heart = document.createElement('span');
    heart.className = 'hero-heart';
    heart.style.left = (f.left - r.left + f.width / 2) + 'px';
    heart.style.top = (f.top - r.top) + 'px';
    // Rise exactly from the head to the window's top edge.
    heart.style.setProperty('--rise', Math.max(24, f.top - r.top) + 'px');
    heart.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7.6-5-10.1-9.3C.3 8 2 4.6 5.4 4.1 7.4 3.9 9.2 4.9 12 7.6c2.8-2.7 4.6-3.7 6.6-3.5 3.4.5 5.1 3.9 3.5 7.6C19.6 16 12 21 12 21z" fill="#FF3B30"/></svg>';
    boxInner.appendChild(heart);
    heart.addEventListener('animationend', () => heart.remove());
  });

  if ('IntersectionObserver' in window) {
    new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) { if (!raf) raf = requestAnimationFrame(tick); }
        else if (raf) { cancelAnimationFrame(raf); raf = null; }
      });
    }).observe(sticky);
  } else {
    raf = requestAnimationFrame(tick);
  }
})();

// ── SECTION-INTRO TITLES — goldfront-style word cascade: the title's words rise/straighten in once the title
// scrolls into view (one-shot; the per-word timing lives in .cs-intro-title CSS). The cascade is quick (~0.5s
// total), so it must not fire the moment the title peeks over the fold: the negative bottom rootMargin ignores
// the viewport's bottom portion, so the title has to rise well into view before the words play. Firing at
// first peek would spend the whole animation below the fold.
document.querySelectorAll('[data-animate-title]').forEach((el) => {
  if (!('IntersectionObserver' in window)) { el.classList.add('animated'); return; }
  // THE COVER's section (phones, .mcard-next): its title would fire mid-slide as it rises over the card and be
  // spent before it lands; [MOBILE CARD] fires it the moment the cover is complete instead.
  if (el.closest('.mcard-next')) return;
  // 'eager' profile (data-animate-title="eager"): centered titles in 16:9 social panels sit low; when such a
  // panel ends the page, a standard trigger line is unreachable at max scroll (measured on the Seamless section),
  // so the cascade would never fire.
  const eager = el.getAttribute('data-animate-title') === 'eager';
  const io = new IntersectionObserver((entries) => {
    if (!entries.some((en) => en.isIntersecting)) return;
    el.classList.add('animated');
    io.disconnect();
  // Triggers sit early: the cascade fires as soon as the title is ~a quarter visible above the bottom
  // eighth; eager is near-instant at first peek.
  }, eager ? { rootMargin: '0px 0px 0px 0px', threshold: 0.05 }
           : { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
  io.observe(el);
});

// ── BROADWAY INTRO PAIR — the alternating B (burst 8s / rays 8s) and the TIB text BOOMERANG (8.96s file: just the
// source's ACTION window, t=0-4.48, since the rest of the export is a frozen hold; played forward + reversed).
// A WALL-CLOCK master drives everything: grand period = 4 B cycles = 32s = exactly 5 TIB boomerangs (6.4s wall
// each, rate = duration/6.4 ≈ 1.4) and 2 burst/rays alternation pairs, so every stream is continuous at the 32s
// wrap. Videos are corrected toward the clock each frame; off-screen the rAF (and the lazy-play observer) pause
// the videos while the clock runs on, so a return re-pins mid-phase. Cadence dial: TIB_PERIOD.
{
  const band = document.querySelector('[data-broadway-pair]');
  if (band) {
    const wrap = band.querySelector('.bwi-b-wrap');
    const burst = band.querySelector('.bwi-b-burst');
    const rays = band.querySelector('.bwi-b-rays');
    const tV = band.querySelector('.bwi-tib');
    const TIB_PERIOD = 6.4;   // wall seconds per boomerang
    const t0 = performance.now();
    const lock = () => { if (tV.duration) tV.playbackRate = tV.duration / TIB_PERIOD; };
    tV.addEventListener('loadedmetadata', lock);
    lock();
    let raf = null;
    const step = () => {
      raf = requestAnimationFrame(step);
      const bd = burst.duration, td = tV.duration;
      if (!bd || !td) return;
      const phase = ((performance.now() - t0) / 1000) % (4 * bd);
      const raysTurn = Math.floor(phase / bd) % 2 === 1;
      wrap.classList.toggle('is-rays', raysTurn);
      const active = raysTurn ? rays : burst;
      const idle = raysTurn ? burst : rays;
      if (!tV.paused) {
        const tibExpected = ((phase % TIB_PERIOD) / TIB_PERIOD) * td;
        let d = tV.currentTime - tibExpected;
        if (d > td / 2) d -= td; else if (d < -td / 2) d += td;
        if (Math.abs(d) > 0.1) tV.currentTime = tibExpected;
        if (active.paused) active.play().catch(() => {});
      }
      if (!active.paused) {
        const bExpected = phase % bd;
        let d = active.currentTime - bExpected;
        if (d > bd / 2) d -= bd; else if (d < -bd / 2) d += bd;
        if (Math.abs(d) > 0.08) active.currentTime = bExpected;
      }
      if (!idle.paused) idle.pause();
      if (idle.currentTime > 0.2) idle.currentTime = 0;  // parked at its start
    };
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) { if (!raf) raf = requestAnimationFrame(step); }
          else if (raf) { cancelAnimationFrame(raf); raf = null; }
        });
      }, { rootMargin: '50% 0px' }).observe(band);
    } else {
      raf = requestAnimationFrame(step);
    }
  }
}

// ── BROADWAY OOH POSTER WALL — four FIXED frames whose content shifts (digital out-of-home style): each frame's
// reel slides one card width per step, hold ~4s, ~1s eased slide. Step sequence s: 0 (home) → +1 (content
// right-to-left) → 0 → -1 (left-to-right) → …; window j rests on reel card j+1, and the B4/B1 end clones make
// both directions seamless. The slides are STAGGERED: the rightmost frame leads and each frame leftward trails
// by STAG ms (transition-delay), so the wall settles right-to-left, never as one sheet. The first shift fires
// shortly after the wall enters view (it should read as a living element immediately), then the normal cadence
// takes over. Only runs on screen; reduced-motion sits at home (CSS rest transforms).
{
  const win = document.querySelector('[data-bposters]');
  // Phones: three windows across, same shuffle; the pitch is the CARD width in vw, read off mobile.css's
  // 29.33vw frames (desktop: 18.62vw). The hidden fourth window's reel rides along.
  const bpMobile = matchMedia('(hover: none) and (pointer: coarse) and (max-width: 768px)').matches;
  const PITCH = bpMobile ? 29.33 : 18.62;
  if (win && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    // only the frames this surface shows (desktop hides 5-6)
    const reels = [...win.querySelectorAll('[data-bp-reel]')].filter((r) => r.closest('.bp-frame').offsetParent !== null);
    // phones: two rows of three; the bottom row runs three steps out of phase, so the rows never move as one
    const COLS = bpMobile ? 3 : reels.length;
    const colOf = (j) => j % COLS;
    const rowOf = (j) => Math.floor(j / COLS);
    // HOLD = the freeze between slides; SLIDE/STAG tune the move itself.
    const HOLD = 1200, SLIDE = 950, STAG = 140;
    const spread = (COLS - 1) * STAG;
    // Right frame leads: delay grows leftward (per row).
    reels.forEach((reel, j) => {
      reel.style.transitionDelay = `${(COLS - 1 - colOf(j)) * STAG}ms`;
    });
    // Three steps one direction, then three back; reels are 7 cards so s=3 still has content in every window.
    const seq = [0, 1, 2, 3, 2, 1];
    let i = 0, timer = null, started = false;
    const apply = () => {
      reels.forEach((reel, j) => {
        const s = rowOf(j) ? seq[(i + 3) % seq.length] : seq[i];
        reel.style.transform = `translateX(${(-(colOf(j) + s) * PITCH).toFixed(2)}vw)`;
      });
    };
    const tick = () => {
      started = true;
      i = (i + 1) % seq.length;
      apply();
      timer = setTimeout(tick, HOLD + SLIDE + spread);
    };
    // First shift after arrival is quick (150ms); with the wide rootMargin below, the wall is already
    // mid-shuffle before it reaches the fold.
    const start = () => { if (!timer) timer = setTimeout(tick, started ? HOLD + SLIDE + spread : 150); };
    const stop = () => { if (timer) { clearTimeout(timer); timer = null; } };
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((entries) => {
        entries.forEach((en) => { if (en.isIntersecting) start(); else stop(); });
        // A full viewport of lead-in, so the wall is mid-shuffle well before it reaches the fold instead of
        // starting on arrival.
      }, { rootMargin: '100% 0px' }).observe(win);
    } else {
      start();
    }
  }
}

// ── BROADWAY CHORUS-LINE FADE-UP — the chorus photo builds in (fade + rise, CSS .chorus-in transition) once the
// viewer scrolls the intro PARAGRAPH's TOP up to the viewport top. The -100% bottom rootMargin collapses the
// observation area to a line at the viewport top, so the copy only intersects while it straddles that line. A
// second observer on the chorus block itself is the fling net: a fast scroll can hop the paragraph past the line
// between IO samples. One-shot either way.
{
  const copy = document.querySelector('#section-broadway .cs-intro .cs-intro-copy');
  const chorus = document.querySelector('.block-chorus');
  if (copy && chorus) {
    if (!('IntersectionObserver' in window)) {
      chorus.classList.add('chorus-in');
    } else {
      const reveal = () => chorus.classList.add('chorus-in');
      const net = new IntersectionObserver((entries) => {
        if (!entries.some((en) => en.isIntersecting)) return;
        reveal();
        net.disconnect(); io.disconnect();
      }, { rootMargin: '0px 0px -60% 0px' });
      const io = new IntersectionObserver((entries) => {
        if (!entries.some((en) => en.isIntersecting)) return;
        reveal();
        io.disconnect(); net.disconnect();
      }, { rootMargin: '0px 0px -100% 0px' });
      net.observe(chorus);
      io.observe(copy);
    }
  }
}

// ── PG&E BACKGROUND SWAP — the social intro's full-bleed photo
// advances to the next one each time the section LEAVES the viewport
// (after having been seen), so every pass across the section lands on
// a different background and the swap itself is never watched. The CSS
// crossfade (1.6s) covers any partially-visible edge case. Without IO
// the first photo just stays.
// querySelectorAll: the page can carry several [data-bg-swap] hosts (PG&E's framed band + Seamless's bg video
// wrap); each with >1 child gets its own observer, single-child wraps no-op.
if ('IntersectionObserver' in window) {
  document.querySelectorAll('[data-bg-swap]').forEach((wrap) => {
    const imgs = [...wrap.children];
    if (imgs.length > 1) {
      let idx = 0, seen = false;
      new IntersectionObserver((entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) { seen = true; return; }
          if (!seen) return;
          seen = false;
          imgs[idx].classList.remove('is-active');
          idx = (idx + 1) % imgs.length;
          imgs[idx].classList.add('is-active');
        });
      }, { threshold: 0 }).observe(wrap);
    }
  });
}

// ── [MAP BEADS] PG&E MAP — tiny lights that run down the map's linework, radiating from the cursor. At rest the
// section shows the composed REF board verbatim (plain <img>); this engine only adds light. It samples the
// pixel-registered OVERLAY (fetched lazily on first hover): alpha says where lines are. One warm-WHITE sprite for
// every bead; only the nucleus is hotter. Spawn near the pointer, snap to the line direction pointing AWAY from
// the cursor, then follow the curve in ~1.2px steps (straightest valid heading wins, plus a whisper of gravity
// so water reads as flowing downhill), leaving additive comet trails (destination-out decay). Fine pointers
// only; skipped under prefers-reduced-motion; mobile has no canvas.
document.querySelectorAll('canvas[data-map-beads]').forEach((canvas) => {
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const panel = canvas.closest('.cs-intro');
  const wrap = canvas.closest('.cs-mapfx');
  if (!panel || !wrap) return;

  const ctx = canvas.getContext('2d');
  let mask = null, mw = 1920, mh = 1080;   // overlay bytes + dims
  let m = 1;                               // overlay px → display px
  let cw = 0, ch = 0;

  const fit = () => {
    const r = panel.getBoundingClientRect();
    // 1.5 cap: the per-frame cost is two full-canvas composite fills; at dpr 2 that's 4.7Mpx/frame on a 1440
    // panel and shows as hiccups. A soft glow doesn't need retina, and 1.5 nearly halves the fill.
    const dpr = Math.min(devicePixelRatio || 1, 1.5);
    cw = r.width; ch = r.height;
    canvas.width = Math.round(cw * dpr);
    canvas.height = Math.round(ch * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // touch the backing store now: some engines allocate the GPU surface on first draw, which would
    // otherwise land on first hover
    ctx.clearRect(0, 0, cw, ch);
    m = cw / mw;
  };
  fit();
  // coalesced: fit() reallocates a multi-megapixel backing store, and a drag-resize fires this dozens of times
  // a second
  let fitRaf = 0;
  addEventListener('resize', () => {
    if (fitRaf) return;
    fitRaf = requestAnimationFrame(() => { fitRaf = 0; fit(); });
  }, { passive: true });

  let loading = false;
  const finishMask = (data, w2, h2) => { mask = data; mw = w2; mh = h2; m = cw / mw; };
  // Fallback path: decode + readback on the main thread (pre-16.4
  // Safari, or a worker error).
  const mainThreadLoad = () => {
    const img = new Image();
    img.onload = () => {
      const off = document.createElement('canvas');
      off.width = img.naturalWidth; off.height = img.naturalHeight;
      const octx = off.getContext('2d', { willReadFrequently: true });
      octx.drawImage(img, 0, 0);
      finishMask(octx.getImageData(0, 0, off.width, off.height).data, off.width, off.height);
    };
    img.src = canvas.dataset.overlay;
  };
  const loadOverlay = () => {
    if (mask || loading) return;
    loading = true;
    // Even IO-warmed, the 1920x1080 getImageData (~8MB readback) would run synchronously in onload and could
    // land right as the visitor reaches the section. A worker does the fetch, decode and readback off-thread and
    // transfers the buffer back.
    if (window.Worker && window.OffscreenCanvas) {
      const src = `self.onmessage = async (e) => {
        const blob = await (await fetch(e.data)).blob();
        const bmp = await createImageBitmap(blob);
        const c = new OffscreenCanvas(bmp.width, bmp.height);
        const x = c.getContext('2d', { willReadFrequently: true });
        x.drawImage(bmp, 0, 0);
        const d = x.getImageData(0, 0, bmp.width, bmp.height);
        self.postMessage({ w: bmp.width, h: bmp.height, buf: d.data.buffer }, [d.data.buffer]);
      };`;
      const w = new Worker(URL.createObjectURL(new Blob([src], { type: 'text/javascript' })));
      w.onmessage = (e) => { finishMask(new Uint8ClampedArray(e.data.buf), e.data.w, e.data.h); w.terminate(); };
      w.onerror = () => { w.terminate(); mainThreadLoad(); };
      w.postMessage(new URL(canvas.dataset.overlay, location.href).href);
    } else {
      mainThreadLoad();
    }
  };

  const alphaAt = (x, y) => {
    if (x < 0 || y < 0 || x >= mw || y >= mh) return 0;
    return mask[((y | 0) * mw + (x | 0)) * 4 + 3];
  };
  // Snap a wished heading to one the line actually supports at (x,y) —
  // straightest candidate first, so beads hug the curve instead of
  // zigzagging.
  const TURNS = [0, 0.18, -0.18, 0.36, -0.36, 0.55, -0.55, 0.8, -0.8, 1.1, -1.1];
  const lineDir = (x, y, wish) => {
    for (const dturn of TURNS) {
      const a = wish + dturn;
      if (alphaAt(x + Math.cos(a) * 2, y + Math.sin(a) * 2) > 80) return a;
    }
    return null;
  };

  // The sprite (feathered warm white), with a hotter pure-white nucleus.
  const SPR = 64;
  const sprite = document.createElement('canvas');
  sprite.width = sprite.height = SPR;
  {
    const s = sprite.getContext('2d');
    const g = s.createRadialGradient(SPR / 2, SPR / 2, 0, SPR / 2, SPR / 2, SPR / 2);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.14, 'rgba(255,248,224,0.95)');
    g.addColorStop(0.3, 'rgba(255,240,200,0.55)');
    g.addColorStop(0.6, 'rgba(255,232,178,0.16)');
    g.addColorStop(1, 'rgba(255,232,178,0)');
    s.fillStyle = g;
    s.fillRect(0, 0, SPR, SPR);
  }

  const beads = [];
  const MAX = 1100;   // cap on live beads
  const spawn = (dx, dy, n) => {
    if (!mask) return;
    const ox = dx / m, oy = dy / m;
    for (let i = 0; i < n && beads.length < MAX; i++) {
      for (let t = 0; t < 20; t++) {
        const a = Math.random() * Math.PI * 2;
        // quadratic falloff: births cluster AT the cursor, so the outward travel reads as radiating from it.
        // Attempts 12+ widen to a ~220px reach: in sparse-linework zones the tight ring mostly misses and
        // hovering would feel dead; the wide pass lights the nearest lines instead of fizzling.
        const d = t < 12
          ? (6 + 90 * Math.random() * Math.random()) / m
          : (40 + 180 * Math.random()) / m;
        const x = ox + Math.cos(a) * d, y = oy + Math.sin(a) * d;
        if (alphaAt(x, y) < 100) continue;
        const dir = lineDir(x, y, a);        // outward radial, snapped
        if (dir === null) continue;
        beads.push({
          x, y, dir,
          spd: 70 + Math.random() * 90,      // overlay px / s
          age: 0, life: 2.0 + Math.random() * 2.2,
          ph: Math.random() * 6.28,
          // skewed spread: mostly specks, the odd brighter mote
          sz: 0.2 + 0.7 * Math.random() ** 1.6,
        });
        break;
      }
    }
  };

  let live = false, raf = 0, last = 0, trickle = 0;
  let px = 0, py = 0;

  const tick = (now) => {
    const dt = Math.min((now - last) / 1000, 0.05); last = now;
    // decay the previous frame into comet tails
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = 'rgba(0,0,0,0.085)';
    ctx.fillRect(0, 0, cw, ch);
    ctx.globalCompositeOperation = 'lighter';

    if (live && mask) {
      trickle -= dt;
      if (trickle <= 0) { spawn(px, py, 6); trickle = 0.11; }
    }

    for (let i = beads.length - 1; i >= 0; i--) {
      const b = beads[i];
      b.age += dt;
      if (b.age > b.life) { beads.splice(i, 1); continue; }

      let travel = b.spd * dt, dead = false;
      while (travel > 0) {
        const step = Math.min(travel, 1.2); travel -= step;
        const wish = Math.atan2(Math.sin(b.dir) + 0.045, Math.cos(b.dir));
        const a2 = lineDir(b.x, b.y, wish);
        if (a2 === null) { dead = true; break; }
        b.dir = a2;
        b.x += Math.cos(a2) * step; b.y += Math.sin(a2) * step;
        if (b.x < 0 || b.y < 0 || b.x > mw || b.y > mh) { dead = true; break; }
      }
      if (dead) { beads.splice(i, 1); continue; }

      const t = b.age / b.life;
      const env = Math.min(1, b.age * 6) * (1 - t * t);      // pop in, ease out
      const fl = 0.78 + 0.22 * Math.sin(now / 90 + b.ph);    // the live shimmer
      const X = b.x * m, Y = b.y * m;
      const d = b.sz * 11 * (0.8 + 0.4 * m);                 // sprite draw size
      ctx.globalAlpha = 0.62 * env * fl;
      ctx.drawImage(sprite, X - d / 2, Y - d / 2, d, d);
    }
    ctx.globalAlpha = 1;   // or next frame's fade rect inherits the last bead's alpha

    if (live || beads.length) raf = requestAnimationFrame(tick);
    else { raf = 0; ctx.clearRect(0, 0, cw, ch); }
  };

  const aim = (e) => {
    const r = panel.getBoundingClientRect();
    px = e.clientX - r.left; py = e.clientY - r.top;
  };
  // Warm the overlay BEFORE the first hover: fetching 412KB + a 1920x1080 getImageData on pointerenter would
  // hitch the first interaction. IO with a generous margin moves that work to scroll-approach; pointerenter keeps
  // loadOverlay as a fallback.
  if ('IntersectionObserver' in window) {
    const warm = new IntersectionObserver((entries) => {
      if (entries.some((en) => en.isIntersecting)) { loadOverlay(); warm.disconnect(); }
    }, { rootMargin: '1200px' });
    warm.observe(panel);
  }
  panel.addEventListener('pointerenter', (e) => {
    loadOverlay(); aim(e);
    live = true; wrap.classList.add('is-live');
    if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
  });
  panel.addEventListener('pointermove', (e) => {
    aim(e);
    if (mask && Math.random() < 0.4) spawn(px, py, 6);   // movement feeds the radiance
  });
  panel.addEventListener('pointerleave', () => {
    live = false; wrap.classList.remove('is-live');
  });
});

// ── MENU DELIVERY — the hamburger nav is withheld until the DoorDash pre-war OOH is seen; then the MENU_MAKER_
// sprite (cloud courier with the menu dangling from its fishing rod) enters frame right, arcs CLOCKWISE
// down/around to set its dangling menu exactly on the real hamburger's center, holds a beat while the real nav
// pops in beneath, and exits frame left. One-shot per load. The dangle point sits at (14.8%, 26.3%) of the
// sprite art; a 0x0 fixed wrapper rides the offset-path while the img is offset so that point IS the wrapper
// origin. Falls back to a plain reveal without IO/offset-path/motion.
//
// Switched off with MENU_DELIVERY = false: the nav is never withheld. Desktop shows it the moment html.hero-locked
// lifts (the hero's final beat), phones the moment the lion cover has scrolled away ([MENU FROM THE HERO ON]
// below). Set it to true to bring the courier back (the phone check then stands down).
const MENU_DELIVERY = false;
{
  const root = document.documentElement;
  const nav = document.querySelector('[data-site-nav]');
  const prewar = document.querySelector('img[src*="DD_PREWAR"]');
  const motionOK = 'IntersectionObserver' in window &&
    !matchMedia('(prefers-reduced-motion: reduce)').matches &&
    window.CSS && CSS.supports('offset-path', "path('M 0 0 L 1 1')");
  if (MENU_DELIVERY && nav && prewar) {
    root.classList.add('nav-undelivered');
    const reveal = () => root.classList.remove('nav-undelivered');
    const fly = () => {
      const burger = nav.querySelector('.hamburger') || nav;
      const hb = burger.getBoundingClientRect();
      const hx = hb.left + hb.width / 2, hy = hb.top + hb.height / 2;
      const vw = window.innerWidth, vh = window.innerHeight;
      const wrap = document.createElement('div');
      wrap.className = 'menu-maker';
      const img = document.createElement('img');
      img.src = '/assets/MENU_MAKER_.webp';
      img.alt = '';
      wrap.appendChild(img);
      // Blink overlays: both riders (the cloud and the goggled turtle) blink independently, 1-3 times each per
      // ride. Transparent full-canvas patches carry ONLY the closed-eye regions (relaxed lid arcs, fill sampled
      // around each eye). Patches composite OVER the open frame, so both can blink at once and the sprite itself
      // can never vanish. ~1.6KB each.
      const mkOverlay = (src) => {
        const o = document.createElement('img');
        o.src = src;
        o.alt = '';
        o.style.position = 'absolute';
        o.style.left = '0';
        o.style.top = '0';
        o.style.visibility = 'hidden';
        wrap.appendChild(o);
        return o;
      };
      const cloudBlink = mkOverlay('/assets/MENU_MAKER_BLINK_.webp');
      const turtleBlink = mkOverlay('/assets/MENU_MAKER_BLINK_T_.webp');
      // NOT appended yet: the wrapper only enters the DOM at the end of go(), after the img is sized and the
      // offset-path is applied; appending earlier paints one frame of the art at natural size in the viewport
      // corner.
      const go = () => {
        // Size the sprite so its DANGLED menu glyph (17.13% of the art's width, measured from the alpha) renders
        // at exactly the real hamburger's bar width, so the placed menu and the dangled one read as the same
        // object.
        const inner = burger.querySelector('.hamburger-inner');
        const barW = inner ? inner.getBoundingClientRect().width : 32;
        // phones: the courier flies 36% smaller (two 20% cuts), same discriminator as mobile.css, desktop
        // untouched. 0.8: the phone hamburger is itself scaled 0.8 (mobile.css) and the bar width read below
        // already carries that, so 0.8 x 0.8 keeps the courier at 0.64 of its desktop size
        const PHONE = window.matchMedia('(hover: none) and (pointer: coarse) and (max-width: 768px)').matches ? 0.8 : 1;
        const W = (barW / 0.1713) * PHONE;
        const H = W * (2032 / 1576);
        img.style.height = H.toFixed(1) + 'px';
        // dangle point of the art → wrapper origin
        img.style.transform = `translate(${(-0.1507 * W).toFixed(1)}px, ${(-0.2624 * H).toFixed(1)}px)`;
        // the blink patches ride in perfect register with the open art
        for (const o of [cloudBlink, turtleBlink]) {
          o.style.height = img.style.height;
          o.style.transform = img.style.transform;
        }
        const seg1 = `M ${vw + W} ${(vh * 0.16).toFixed(0)} ` +
          `C ${(vw * 0.82).toFixed(0)} ${(vh * 0.52).toFixed(0)}, ${(vw * 0.48).toFixed(0)} ${(vh * 0.80).toFixed(0)}, ${(vw * 0.26).toFixed(0)} ${(vh * 0.55).toFixed(0)} ` +
          `S ${(hx - 60).toFixed(0)} ${(hy + vh * 0.16).toFixed(0)}, ${hx.toFixed(1)} ${hy.toFixed(1)}`;
        const seg2 = ` C ${(hx - vw * 0.06).toFixed(0)} ${(hy - 40).toFixed(0)}, ${(-W * 0.8).toFixed(0)} ${(hy + 30).toFixed(0)}, ${(-W * 1.6).toFixed(0)} ${(hy + 60).toFixed(0)}`;
        // measure the placement point's fraction of the full path
        const NS = 'http://www.w3.org/2000/svg';
        const svg = document.createElementNS(NS, 'svg');
        svg.setAttribute('style', 'position:absolute;width:0;height:0;overflow:hidden');
        const p1 = document.createElementNS(NS, 'path');
        const pT = document.createElementNS(NS, 'path');
        p1.setAttribute('d', seg1); pT.setAttribute('d', seg1 + seg2);
        svg.appendChild(p1); svg.appendChild(pT);
        document.body.appendChild(svg);
        const frac = p1.getTotalLength() / pT.getTotalLength();
        svg.remove();
        wrap.style.offsetPath = `path('${seg1 + seg2}')`;
        wrap.style.offsetDistance = '0%';   // parked off-frame right
        document.body.appendChild(wrap);    // enters the DOM fully configured
        const fr = (frac * 100).toFixed(2) + '%';
        const D = 10200, HOLD_IN = 0.50, HOLD_OUT = 0.66;
        root.classList.add('nav-delivering');
        const anim = wrap.animate([
          { offsetDistance: '0%', easing: 'cubic-bezier(0.30, 0, 0.22, 1)' },
          { offsetDistance: fr, offset: HOLD_IN },
          { offsetDistance: fr, offset: HOLD_OUT, easing: 'cubic-bezier(0.55, 0, 0.85, 0.55)' },
          { offsetDistance: '100%' },
        ], { duration: D, fill: 'forwards' });
        // the "place" beat: real menu pops in under the dangled one
        setTimeout(() => {
          reveal();
          requestAnimationFrame(() => root.classList.remove('nav-delivering'));
        }, D * HOLD_IN);
        // Organic blinks: 1-3 per rider per ride, each rider with its own count and its own moments in the
        // WATCHED window: the final approach into the hamburger and the hold while the menu pops in (arrive
        // D*HOLD_IN=5.1s, depart 6.7s). A blink = its patch visible ~240ms (at flight scale the eyes are 3-6px, so
        // shorter closures are imperceptible), and half the events are DOUBLE blinks (close-open-close). Skipped
        // silently if the patch hasn't decoded.
        const blinkOnce = (overlay, ms) => {
          overlay.style.visibility = 'visible';
          setTimeout(() => { overlay.style.visibility = 'hidden'; }, ms);
        };
        const scheduleBlinks = (overlay) => {
          const n = 1 + Math.floor(Math.random() * 3);
          let tB = D * HOLD_IN - 700 + Math.random() * 700;
          for (let i = 0; i < n && tB < D * HOLD_OUT + 200; i++) {
            setTimeout(() => {
              if (!overlay.complete || !overlay.naturalWidth || !wrap.isConnected) return;
              blinkOnce(overlay, 240);
              if (Math.random() < 0.5) setTimeout(() => blinkOnce(overlay, 170), 340);
            }, tB);
            tB += 700 + Math.random() * 700;
          }
        };
        scheduleBlinks(cloudBlink);
        scheduleBlinks(turtleBlink);
        anim.finished.then(() => wrap.remove()).catch(() => wrap.remove());
      };
      (img.decode ? img.decode().catch(() => {}) : Promise.resolve()).then(go);
    };
    // Shared one-shot state: the flight, the plain reveal, or the
    // fail-safe — whichever engages first wins.
    let engaged = false;
    const engage = (fn) => { if (engaged) return; engaged = true; fn(); };
    if (!motionOK) {
      if ('IntersectionObserver' in window) {
        const io = new IntersectionObserver((entries) => {
          if (!entries.some((en) => en.isIntersecting)) return;
          io.disconnect();
          engage(reveal);
        }, { threshold: 0.2 });
        io.observe(prewar);
      } else {
        engage(reveal);
      }
    } else {
      const io = new IntersectionObserver((entries) => {
        if (!entries.some((en) => en.isIntersecting)) return;
        io.disconnect();
        engage(fly);
      }, { threshold: 0.35 });
      io.observe(prewar);
    }
    // FAIL-SAFE: a fast scroll can cross the pre-war block between IO callbacks without the threshold ever
    // being observed, and a hash jump can land below it entirely; either way the delivery never starts. If the
    // visitor is PAST the block (its bottom above the viewport) and nothing has engaged, reveal the nav without
    // the sprite: the delivery pop's own language, longer and softer (nav-failsafe extends the transition;
    // reduced motion gets the plain reveal).
    if (!engaged) {
      const check = () => {
        if (engaged) { window.removeEventListener('scroll', check); return; }
        if (prewar.getBoundingClientRect().bottom >= 0) return;
        window.removeEventListener('scroll', check);
        engage(() => {
          if (!motionOK) { reveal(); return; }
          root.classList.add('nav-failsafe');
          root.classList.add('nav-delivering');   // start scaled + hidden
          void root.offsetHeight;
          root.classList.remove('nav-undelivered');
          root.classList.remove('nav-delivering'); // ease up over 0.9s
          setTimeout(() => root.classList.remove('nav-failsafe'), 1000);
        });
      };
      window.addEventListener('scroll', check, { passive: true });
      check();
    }
  }
}

// [MENU FROM THE HERO ON] (with MENU_DELIVERY off): phones have no hero-locked phase (splash-mode unlocks at
// boot), so without this the burger would sit on the lion cover. The nav waits while any of the cover
// (#mobileSplash) is on screen and comes up the moment it has scrolled away; back into the cover it hides again,
// as desktop's hero-locked does. Plain scroll check, not IO (a hash jump or a fast fling lands right either way).
if (!MENU_DELIVERY && splashMode) {
  const cover = document.getElementById('mobileSplash');
  if (cover) {
    const root = document.documentElement;
    const check = () => root.classList.toggle('nav-in-hero', cover.getBoundingClientRect().bottom > 1);
    window.addEventListener('scroll', check, { passive: true });
    window.addEventListener('resize', check);
    check();
  }
}

// ── CASE-FILM OFFSCREEN PAUSE — the page carries ~10 case films, and left alone a booted film would decode its
// muted loop FOREVER, so by the mid-page sections every earlier film was still downloading and the later ones
// starved. Any booted film that is still MUTED pauses when it drifts more than a viewport away and resumes as it
// comes back. Films the viewer has unmuted are never touched (pausing engaged audio would be rude, and
// programmatic audible play can be blocked anyway).
{
  if ('IntersectionObserver' in window) {
    const hosts = [...document.querySelectorAll('.video-frame, .phone-screen, .cs-intro-media')]
      .filter((f) => f.querySelector('video.case-video'));
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        const v = en.target.querySelector('video.case-video');
        if (!v || !v.src || !v.muted) return;
        if (en.isIntersecting) v.play().catch(() => {}); else v.pause();
      });
    }, { rootMargin: '100% 0px' });
    hosts.forEach((f) => io.observe(f));
  }
}

// ── TAB EMOJI FAVICON — the browser-tab icon alternates ⚡ / 🔥 every 1.2s. Swaps the #emojiIcon link's SVG
// data-URI; keeps flipping in background tabs (browsers throttle the timer to ~1/min after a few idle minutes,
// which just slows the blink). Safari ignores SVG favicons + runtime swaps and stays on the static PNG. TO KILL:
// delete this block + the #emojiIcon link in Layout.astro.
{
  const link = document.getElementById('emojiIcon');
  if (link) {
    const svg = (emoji) => 'data:image/svg+xml,' + encodeURIComponent(
      `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>${emoji}</text></svg>`);
    const EMOJI = ['⚡', '🔥'];
    const icons = EMOJI.map(svg);
    let i = 0;
    const apply = () => { link.href = icons[i]; };
    apply();
    // WebKit ignores runtime favicon swaps, so on iOS the timer is dead work, and on phones generally it is a
    // tab icon nobody is looking at, ticking for the whole visit. The static PNG and the first apply() still
    // stamp the glyph everywhere.
    if (!document.documentElement.classList.contains('ua-ios') && !splashMode) {
      setInterval(() => { i = 1 - i; apply(); }, 1200);
    }
  }
}

// ── LIVE CHAT — the phone number wakes only while the site owner is Online in the Chatwoot app; clicking it
// unfolds an on-page thread talking straight to Chatwoot's client API + websocket, so replies from the owner's
// phone appear live. Presence rides the same socket via a baked-in probe token (no server, no secrets) and
// arms/disarms the number in real time. Away or unconfigured → inert text. A visitor who already has the box open
// when the owner steps away keeps it (messages still land in the inbox). Threads are PER PAGE LIFE: no
// localStorage, a refresh starts clean. ?chat=mock / ?chat=mockaway drive the whole UI on a stub (no network)
// for tests. TO KILL: delete this block, the .chat-box markup in InfoSection.astro, and the LIVE CHAT css block.
{
  const numEl = document.querySelector('[data-chat-number]');
  const box = document.querySelector('[data-chat-box]');
  if (numEl && box) {
    const CW = 'https://app.chatwoot.com';
    // Both values are public-by-design (the identifier is what any
    // widget embeds; the probe token belongs to a conversation-less
    // contact and can only hear account presence). If the probe ever
    // dies (e.g. contact purged), the number just stays inert — re-mint:
    // curl -X POST https://app.chatwoot.com/public/api/v1/inboxes/<INBOX>/contacts
    //   -H 'Content-Type: application/json' -d '{"name":"presence-probe"}'
    const INBOX = '2shmLbp9W8iSLYzLnjWxqxQG';  // Chatwoot API-inbox identifier
    const PROBE = '6hyC9VKEQZBrHsPrXvWe6rRu';  // presence-probe pubsub_token
    const mockParam = new URLSearchParams(location.search).get('chat');
    const MOCK = mockParam === 'mock';          // stubbed, agent "online"
    const MOCKAWAY = mockParam === 'mockaway';  // stubbed, agent "away"
    const STUB = MOCK || MOCKAWAY;              // either stub: no network
    const thread = box.querySelector('[data-chat-thread]');
    const text = box.querySelector('[data-chat-text]');
    const send = box.querySelector('[data-chat-send]');
    const status = box.querySelector('[data-chat-status]');
    let session = null;  // per page life only — refresh = clean slate
    try { localStorage.removeItem('bfd_chat'); } catch {}  // scrub legacy persisted sessions
    let online = false, ws = null, wsDelay = 3000;

    const setStatus = (t) => { status.textContent = t; };
    const bubble = (who, txt) => {
      // trim so the bubble hugs the message — agent replies can arrive
      // with trailing newlines (signatures etc.) that pre-wrap would
      // faithfully render as blank lines; skip empty payloads outright.
      const t = String(txt).trim();
      if (!t) return;
      const d = document.createElement('div');
      d.className = 'chat-msg ' + who;
      d.textContent = t;
      thread.appendChild(d);
      thread.scrollTop = thread.scrollHeight;
    };

    const api = (path, payload) =>
      fetch(`${CW}/public/api/v1/inboxes/${INBOX}${path}`, payload ? {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      } : undefined).then((r) => {
        if (!r.ok) throw new Error('chatwoot ' + r.status);
        return r.json();
      });

    const ensureSession = async () => {
      if (STUB) { session = session || { sid: 'mock', tok: 'mock', conv: 1 }; return; }
      if (!session?.sid) {
        const c = await api('/contacts', { name: 'Site visitor' });
        session = { sid: c.source_id, tok: c.pubsub_token, conv: null };
      }
      if (!session.conv) {
        const conv = await api(`/contacts/${session.sid}/conversations`, {});
        session.conv = conv.id;
      }
    };

    // One ActionCable socket, two multiplexed subscriptions: the baked
    // probe token (account presence broadcasts) and, once a chat
    // session exists, the visitor's own token (their message events).
    // Only the agent's messages (message_type 1) for this conversation get
    // rendered. Presence: arm while any agent reads "online"; a
    // watchdog disarms if the signal goes stale (missed ~3 broadcast
    // cycles) or the socket drops.
    const ident = (tok) => JSON.stringify({ channel: 'RoomChannel', pubsub_token: tok });
    let lastOnline = 0, nudger = null, watchdog = null;
    const subscribe = (tok) => {
      if (ws?.readyState === 1 && tok) ws.send(JSON.stringify({ command: 'subscribe', identifier: ident(tok) }));
    };
    const connect = () => {
      if (STUB || ws || !PROBE) return;
      ws = new WebSocket('wss://app.chatwoot.com/cable');
      ws.onopen = () => {
        wsDelay = 3000;
        subscribe(PROBE);
        subscribe(session?.tok);
        // documented keep-alive: nudge every 25s so presence stays fresh
        clearInterval(nudger);
        nudger = setInterval(() => {
          if (ws?.readyState === 1 && !document.hidden)
            ws.send(JSON.stringify({ command: 'message', identifier: ident(PROBE), data: JSON.stringify({ action: 'update_presence' }) }));
        }, 25000);
      };
      ws.onmessage = (e) => {
        let d; try { d = JSON.parse(e.data); } catch { return; }
        const ev = d.message?.event, data = d.message?.data;
        if (!ev || !data) return;
        if (ev === 'presence.update') {
          const agentsOnline = Object.values(data.users || {}).some((s) => s === 'online');
          if (agentsOnline) lastOnline = Date.now();
          setOnline(agentsOnline);
        } else if (ev === 'message.created' && data.message_type === 1 &&
            data.conversation_id === session?.conv && !data.private) {
          bubble('bryan', data.content || '');
          refreshStatus();
        } else if (ev === 'conversation.typing_on') setStatus('Bryan is typing…');
        else if (ev === 'conversation.typing_off') refreshStatus();
      };
      ws.onclose = () => {
        ws = null;
        clearInterval(nudger);
        setOnline(false);
        setTimeout(connect, wsDelay);
        wsDelay = Math.min(wsDelay * 2, 30000);
      };
      clearInterval(watchdog);
      watchdog = setInterval(() => {
        if (lastOnline && Date.now() - lastOnline > 95000) { lastOnline = 0; setOnline(false); }
      }, 10000);
    };

    const sendMsg = async () => {
      const val = text.value.trim();
      if (!val) return;
      send.disabled = true;
      try {
        await ensureSession();
        if (!STUB) await api(`/contacts/${session.sid}/conversations/${session.conv}/messages`, { content: val });
        bubble('me', val);
        text.value = '';
        refreshStatus();
        ensureSocket();
        if (MOCK) setTimeout(() => bubble('bryan', 'Got it — mock reply.'), 900);
      } catch (err) {
        // loud failure: ad-blockers/content blockers sometimes axe the
        // chat POSTs while letting the page load fine — say so, offer
        // the email escape hatch, keep the composed text in the box.
        console.error('[chat] send failed:', err);
        const d = document.createElement('div');
        d.className = 'chat-msg err';
        d.append('⚠ Didn’t reach Bryan — something in this browser is blocking the chat (often an ad-blocker). Email instead: ');
        const a = document.createElement('a');
        a.href = 'mailto:Bryan@BFDWorks.com';
        a.textContent = 'Bryan@BFDWorks.com';
        d.append(a);
        thread.appendChild(d);
        thread.scrollTop = thread.scrollHeight;
        refreshStatus();
      }
      send.disabled = false;
      text.focus();
    };

    // Late-subscribe the visitor's own token once it exists (connect()
    // no-ops when the socket is already up).
    const ensureSocket = () => {
      if (STUB) return;
      if (ws?.readyState === 1) subscribe(session?.tok);
      else connect();
    };
    const open = () => {
      box.hidden = false;
      text.focus();
      refreshStatus();
      ensureSocket();
    };
    // A visitor mid-chat when the agent drops off keeps the box (messages still land in the inbox); everyone else
    // just sees inert text.
    const refreshStatus = () => {
      setStatus(!box.hidden && !online ? 'Bryan stepped away — he still gets this on his phone.' : '');
    };
    const setOnline = (on) => {
      online = on;
      numEl.classList.toggle('tel-live', on);
      if (on) {
        numEl.setAttribute('role', 'button');
        numEl.setAttribute('tabindex', '0');
        numEl.setAttribute('aria-label', 'Bryan is around — open live chat');
      } else {
        numEl.removeAttribute('role');
        numEl.removeAttribute('tabindex');
        numEl.removeAttribute('aria-label');
      }
      refreshStatus();
    };

    numEl.addEventListener('click', () => { if (online) box.hidden ? open() : (box.hidden = true); });
    numEl.addEventListener('keydown', (e) => {
      if (online && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); box.hidden ? open() : (box.hidden = true); }
    });
    text.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMsg(); }
    });
    send.addEventListener('click', sendMsg);
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !box.hidden) box.hidden = true;
    });

    if (STUB) setOnline(MOCK);
        // The socket to a third origin waits behind the lion on every device: lionRunning resolves on the first painted
        // frame (2.5s failsafe), and presence still lands seconds before anyone can reach the phone number at the foot
        // of the page.
        else if (INBOX && PROBE) lionRunning.then(connect);
  }
}
// ── PROJECT COUNTER ── NN/NN chrome in the right gutter (SiteNav .proj-counter): which case-study section owns
// the viewport midline. Blank (faded via .is-off) in the hero, on the info card, and any non-project scroll.
// Total is computed from the sections actually present, so parking a section re-numbers automatically.
{
  const el = document.querySelector('[data-proj-counter]');
  if (el) {
    // Read the page rather than re-listing it: every case-study section (and Broadway) stamps data-project in its
    // markup, so adding or parking one renumbers on its own.
    const secs = [...document.querySelectorAll('section[data-project]')];
    const total = String(secs.length).padStart(2, '0');
    let raf = null;
    let last = '';
    const update = () => {
      raf = null;
      const mid = window.innerHeight * 0.5;
      let cur = -1;
      // sections are in DOM order and never overlap, so the first hit is
            // the answer — stop there instead of measuring every section
      for (let i = 0; i < secs.length; i++) {
        const r = secs[i].getBoundingClientRect();
        if (r.top <= mid && r.bottom > mid) { cur = i; break; }
        if (r.top > mid) break;
      }
      const txt = cur >= 0 ? `${String(cur + 1).padStart(2, '0')}/${total}` : '';
      if (txt !== last) {
        last = txt;
        // keep the outgoing number during the .is-off fade (empty text
        // would snap the box to zero width mid-transition)
        el.textContent = txt || el.textContent;
        el.classList.toggle('is-off', !txt);
      }
    };
    const kick = () => { if (!raf) raf = requestAnimationFrame(update); };
    window.addEventListener('scroll', kick, { passive: true });
    window.addEventListener('resize', kick, { passive: true });
    update();
  }
}

// ── DOORDASH RED FADE ── DoorDash's intro rests on the page cream (so the sliver of it that peeks below the
// locked hero on tall viewports stays quiet through the lion ritual) and fades to brand red only once the ENTIRE
// intro photo has cleared the fold: its bottom edge rises into view and the world turns red. Reversible on
// purpose: scrolling back toward the hero restores the cream. CSS side lives on #section-doordash .cs-intro in
// global.css.
if (!splashMode) {   // phones: DoorDash starts red (mobile.css) — nothing to fade
  const sec = document.getElementById('section-doordash');
  if (sec) {
    const img = sec.querySelector('.cs-intro-img');
    let raf = null;
    const update = () => {
      raf = null;
      let on;
      if (img) {
        const r = img.getBoundingClientRect();
        on = r.height > 0 && window.innerHeight - r.top >= r.height;
      } else {
        on = window.scrollY > 40; // photo missing: any-scroll trigger
      }
      sec.classList.toggle('is-red', on);
    };
    const kick = () => { if (!raf) raf = requestAnimationFrame(update); };
    window.addEventListener('scroll', kick, { passive: true });
    window.addEventListener('resize', kick, { passive: true });
    update();
  }
}

// ── EMOJI DEATH ── The hero face easter egg's dark second act: first click = crush mode (heart, chase; the face
// block above), SECOND click kills it. X eyes for a frame, then a real gravity fall (rAF integrator, progressive
// 16° tip, one-frame thud) to the bottom of the video frame, where it stays buried ~20% below the stage floor
// behind a little ground line for the rest of the visit. The site's mechanics are otherwise untouched
// (scroll/unlock as before the death). ESCAPE revives it (dev hatch). ?tv=dev: first click anywhere kills
// (testing). TO KILL: this block + the second-click dispatch in the face block.
{
  const DEV = new URLSearchParams(location.search).get('tv') === 'dev';
  let fired = false, cleanupFns = [];

  const teardown = () => {
    cleanupFns.forEach((f) => f()); cleanupFns = [];
    fired = false;
  };
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && fired) teardown(); });

  const run = () => {
    if (fired) return;
    fired = true;
    const face = document.getElementById('heroFace');
        // the box it dies in: the hero window, or the DoorDash hero photo (FACE_HOME in src/data/hero.js); it lands on
        // ITS floor and the re-anchor below keeps it there as the photo scrolls and resizes
    const boxInner = document.getElementById(FACE_HOME === 'hero' ? 'clipBoxInner' : 'ddFaceFrame');
    const fr0 = face && face.getBoundingClientRect();
    const br = boxInner && boxInner.getBoundingClientRect();
    if (!face || !fr0 || !br || fr0.width < 20) { fired = false; return; }
    const SINK = 0.2, TILT = 16, G = 7000;
    const fh = fr0.height, fw = fr0.width;
    const dySink = Math.max(0, br.bottom - fr0.bottom) + fh * SINK;
    const svg = face.querySelector('svg');
    face.classList.add('is-dead');
    const hiddenEyes = [...svg.querySelectorAll('circle')].slice(1);
    hiddenEyes.forEach((c) => { c.style.display = 'none'; });
    const NS = 'http://www.w3.org/2000/svg';
    const g = document.createElementNS(NS, 'g');
    g.setAttribute('stroke', '#4a2c00');
    g.setAttribute('stroke-width', '7');
    g.setAttribute('stroke-linecap', 'round');
    [[33, 44], [67, 44]].forEach(([cx, cy]) => {
      [[-1, -1, 1, 1], [-1, 1, 1, -1]].forEach(([a, b, c2, d2]) => {
        const l = document.createElementNS(NS, 'line');
        l.setAttribute('x1', cx + a * 7); l.setAttribute('y1', cy + b * 7);
        l.setAttribute('x2', cx + c2 * 7); l.setAttribute('y2', cy + d2 * 7);
        g.appendChild(l);
      });
    });
    svg.appendChild(g);
    cleanupFns.push(() => {   // ESCAPE fully revives it
      g.remove();
      hiddenEyes.forEach((c) => { c.style.display = ''; });
      face.classList.remove('is-dead');
      face.style.transition = '';
      face.style.top = ''; face.style.bottom = ''; face.style.left = '';
      face.style.transform = 'translate(-50%, -50%)';
    });
    const tA = setTimeout(() => {   // X paints one frame, gravity owns the next
      const baseT = face.style.transform || 'translate(-50%, -50%)';
      face.style.transition = 'none';
      let y = 0, v = 0, last = null, fallRaf;
      const land = () => {
        face.style.transform = baseT + ` translate(0px, ${dySink + 2}px) rotate(${TILT}deg)`;
        const tThud = setTimeout(() => {
          // re-anchor the corpse to the box FLOOR (bottom + % left) so hero state resizes carry the grave
          // correctly: the box can grow or shrink and it stays buried at its edge. This keeps the state
          // machine stock post-death.
          const pct = ((fr0.left + fw / 2 - br.left) / br.width) * 100;
          face.style.top = 'auto';
          face.style.bottom = `${-fh * SINK}px`;
          face.style.left = `${pct}%`;
          face.style.transform = `translate(-50%, 0) rotate(${TILT}deg)`;
          const line = document.createElement('div');
          line.style.cssText = `position:absolute;left:calc(${pct}% - ${fw * 0.625}px);bottom:0;width:${fw * 1.25}px;height:4px;background:#FDCB58;border-radius:2px;z-index:7;pointer-events:none;`;
          boxInner.appendChild(line);
          cleanupFns.push(() => line.remove());
        }, 36);
        cleanupFns.push(() => clearTimeout(tThud));
      };
      const step = (now) => {
        if (last === null) { last = now; fallRaf = requestAnimationFrame(step); return; }
        const dt = Math.min(0.032, (now - last) / 1000);
        last = now;
        v += G * dt;
        y += v * dt;
        if (y >= dySink) { land(); return; }
        face.style.transform = baseT + ` translate(0px, ${y}px) rotate(${TILT * (y / dySink)}deg)`;
        fallRaf = requestAnimationFrame(step);
      };
      fallRaf = requestAnimationFrame(step);
      cleanupFns.push(() => cancelAnimationFrame(fallRaf));
    }, 40);
    cleanupFns.push(() => clearTimeout(tA));
  };

  document.addEventListener('tv:die', run);
  if (DEV) document.addEventListener('click', () => { if (!fired) run(); }, { capture: true });
}

// ── ELLERY TITLE GATE ── The Adobe Fonts kit (mnk4smn, Layout.astro) loads async and declares font-display:auto,
// which would blank the titles (FOIT) for up to 3s on cold loads if the family were swapped in blind. Instead
// the titles stay on the self-hosted Playfair until the Ellery face is REALLY loaded, then <html> gets
// .ellery-up and the global.css rule flips the family: paint-now, swap-when-ready, regardless of kit settings.
// Polls because the async kit CSS may land after this script runs; gives up after ~10s and leaves Playfair (the
// intended fallback).
{
  let tries = 0;
  const arm = () => {
    document.fonts.load('400 1em ellery').then((faces) => {
      if (faces.length) document.documentElement.classList.add('ellery-up');
      else if (++tries < 40) setTimeout(arm, 250);
    }).catch(() => {});
  };
  // phones: the title face is first used screens below the cover, so its download waits for the lion's first
  // frame
  if (document.fonts && document.fonts.load) (splashMode ? lionRunning.then(arm) : arm());
}

// ── CLOUD PARALLAX ── (Goodyear deck)
// Each .cs-cloud carries data-cloud-speed: positive rides AHEAD of the scroll (foreground rushing past the
// camera), negative lags it (far sky). Progress runs -0.5 → 0.5 across the section's whole viewport transit, so a
// cloud travels |speed| × section-height over the pass. Scroll-driven (no rAF loop at rest), transform-only,
// skipped entirely under reduced motion (clouds sit static).
{
  const layers = [...document.querySelectorAll('.cs-clouds')].map((layer) => ({
    sec: layer.closest('.section'),
    clouds: [...layer.querySelectorAll('[data-cloud-speed]')].map((el) => ({ el, spd: parseFloat(el.dataset.cloudSpeed) || 0 })),
  })).filter((l) => l.sec && l.clouds.length);
    // ≤900px hides .cs-clouds in CSS, so skip writing transforms to invisible imgs there (checked live inside
    // update(): a desktop window resized across 900 must not freeze the deck for the session). Phones are the
    // exception (the deck runs there too), so the gate mirrors the two media queries exactly: hidden below 900
    // UNLESS the phone sheet's own query matches.
  const cloudsNarrow = matchMedia('(max-width: 900px)');
  const cloudsPhone = matchMedia('(hover: none) and (pointer: coarse) and (max-width: 768px)');
  if (layers.length && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    let raf = 0;
    const update = () => {
      raf = 0;
      if (cloudsNarrow.matches && !cloudsPhone.matches) return;
      for (const l of layers) {
        const r = l.sec.getBoundingClientRect();
        if (r.bottom < -300 || r.top > innerHeight + 300) continue;
        const p = (innerHeight - r.top) / (r.height + innerHeight) - 0.5;
        for (const c of l.clouds) {
          c.el.style.transform = `translate3d(0, ${(-p * c.spd * r.height).toFixed(1)}px, 0) scaleX(var(--cflip, 1))`;
        }
      }
    };
    addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(update); }, { passive: true });
    addEventListener('resize', () => { if (!raf) raf = requestAnimationFrame(update); }, { passive: true });
    update();
  }
}

// [DD FAIRY]: the fairy who flies into DoorDash, writes the job-hunt line on the page with her wand, hovers
// mid-screen until DoorDash's halfway point, then takes off; her eyes blink and follow the cursor. Everything
// lives in src/scripts/fairy.js, fetched (with her ~0.6 MB hover loop) once DoorDash is a screen and a half away,
// so the rest of the page never pays for her.
{
  const sec = document.getElementById('section-doordash');
  if (sec && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver((es) => {
      if (!es.some((e) => e.isIntersecting)) return;
      io.disconnect();
      import('./fairy.js').then((m) => m.initFairy(sec, { phone: splashMode })).catch(() => {});
    }, { rootMargin: '150% 0px' });
    io.observe(sec);
  }
}
