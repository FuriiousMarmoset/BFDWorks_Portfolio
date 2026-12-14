// decode.js: headlines come on the way asciigen.art's do: left to right, a magenta block cursor
// leads, a short run of cells just behind it flickers through shade blocks and type before landing on the real
// letter. The hero's runs on load; [data-decode] headings further down run when they come into view. Screen readers get
// the plain text; Reduce Motion (or no JS) shows the words at once.
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const NOISE = '%#@:+=*<>/\\';
const SHADES = '▓▒░';
const pickNoise = () => NOISE[(Math.random() * NOISE.length) | 0];

function build(el) {
  const tmp = el.cloneNode(true); tmp.querySelectorAll('br').forEach((b) => b.replaceWith(' '));
  const text = tmp.textContent.replace(/\s+/g, ' ').trim();   // (a <br> reads as a space)
  const cells = [];
  let row = 0, col = 0;                                      // each cell's line and column, for the shimmer's sweep
  const layer = document.createElement('span');
  layer.className = 'dc-layer'; layer.setAttribute('aria-hidden', 'true');
  const walk = (node, cls) => {
    for (const n of [...node.childNodes]) {
      if (n.nodeType === 3) {
        // (a no-break space is part of its word, so "Mr.&nbsp;Zoo" in a heading is one unbreakable word; it's drawn
        // as itself, never scrambled. Split at the other spaces only: an nbsp between two nowrap spans still broke)
        const parts = n.textContent.split(/([^\S\u00a0]+)/);
        for (const part of parts) {
          if (!part) continue;
          if (/^\s+$/.test(part) && !part.includes('\u00a0')) { layer.appendChild(document.createTextNode(' ')); col++; continue; }
          // (a word is cut after a hyphen between letters, the hyphen kept on the first half, so a line can break
          // there as plain text does: "deck- / building", "over- / complicating"; each half stays whole)
          part.split(/(?<=\p{L}-)(?=\p{L})/u).forEach((piece) => {
            const w = document.createElement('span'); w.className = 'dc-w';
            for (const ch of piece) {
              if (ch === '\u00a0') { w.appendChild(document.createTextNode('\u00a0')); col++; continue; }
              const c = document.createElement('span'); c.className = 'dc-c' + (cls ? ' ' + cls : ''); c.dataset.ch = ch; c.textContent = ' ';
              c.style.setProperty('--r', row); c.style.setProperty('--c', col++);
              w.appendChild(c); cells.push(c);
            }
            layer.appendChild(w);
          });
        }
      } else if (n.nodeName === 'BR') {
        const br = document.createElement('br'); if (n.className) br.className = n.className;   // (a class kept: .hype-br shows on wide screens only)
        layer.appendChild(br); row++; col = 0;
      } else if (n.nodeType === 1) {
        walk(n, n.className || 'dc-accent');
      }
    }
  };
  walk(el, '');
  const sr = document.createElement('span'); sr.className = 'sr'; sr.textContent = text;
  el.replaceChildren(sr, layer);
  el.classList.add('dc-ready');
  return cells;
}

function run(el, cells, { step, trail = 5, hold = 3 } = {}) {
  const n = cells.length, my = (el._run = (el._run || 0) + 1);   // a newer run of the same element wins
  step = step ?? Math.max(16, Math.min(38, 1300 / n));     // the whole line lands in ~1.3 s
  const t0 = performance.now();
  let cursor = null;
  const frame = (now) => {
    if (el._run !== my) return;
    const head = (now - t0) / step;                          // cells done so far (fraction)
    for (let i = 0; i < n; i++) {
      const c = cells[i];
      if (i < head - trail) { if (c.dataset.s !== 'done') { c.textContent = c.dataset.ch; c.dataset.s = 'done'; c.classList.remove('dc-n', 'dc-k'); } continue; }
      if (i < head) {                                        // the trail behind the cursor
        const d = head - i;                                  // 0 near the cursor .. trail far back
        c.textContent = d < 2 ? SHADES[Math.min(2, Math.floor(d))] : (Math.random() < 0.75 ? pickNoise() : c.dataset.ch);
        c.dataset.s = 'trail'; c.classList.add('dc-n'); c.classList.remove('dc-k');
      } else if (i < head + 1) {
        c.textContent = '█'; c.dataset.s = 'cursor'; c.classList.add('dc-k'); c.classList.remove('dc-n');
      } else if (c.dataset.s !== 'wait') { c.textContent = ' '; c.dataset.s = 'wait'; c.classList.remove('dc-n', 'dc-k'); }
    }
    if (head < n + trail) { requestAnimationFrame(frame); return; }
    for (const c of cells) { c.textContent = c.dataset.ch; c.classList.remove('dc-n', 'dc-k'); }
    // the cursor sits after the last letter and blinks a few times, then goes
    el.querySelectorAll('.dc-blink').forEach((b) => b.remove());
    cursor = document.createElement('span'); cursor.className = 'dc-c dc-k dc-blink'; cursor.textContent = '█';
    cells[n - 1].parentNode.after(cursor);
    setTimeout(() => cursor.remove(), hold * 1000);
  };
  requestAnimationFrame(frame);
}

// write a block on (build.js uses it): set it up blank, then write it
// on, again every time it's called; returns the ms until it has landed
export function prepWrite(el) { if (!reduce && !el._cells) el._cells = build(el); }
export function writeOn(el, { delay = 0, ...opts } = {}) {
  if (reduce) { el.classList.add('dc-ready', 'dc-still'); return 0; }
  prepWrite(el);
  const n = el._cells.length, step = opts.step ?? Math.max(16, Math.min(38, 1300 / n));
  el._cells.forEach((c) => { c.textContent = ' '; c.dataset.s = 'wait'; c.classList.remove('dc-n', 'dc-k'); });
  el._run = (el._run || 0) + 1;                              // cancels a run still going
  setTimeout(() => run(el, el._cells, { ...opts, step }), delay);
  return delay + (n + (opts.trail ?? 5)) * step;
}

export function decodeAll() {
  const els = [...document.querySelectorAll('[data-decode]')];
  const pending = [];
  for (const el of els) {
    if (reduce) { el.classList.add('dc-ready', 'dc-still'); continue; }
    const cells = build(el);
    if (el.dataset.decode === 'now') setTimeout(() => run(el, cells), +(el.dataset.delay || 250));
    else pending.push({ el, cells });
  }
  // the rest run when they're most of the way up the screen (a scroll check, not an observer)
  const check = () => {
    for (let i = pending.length - 1; i >= 0; i--) {
      const r = pending[i].el.getBoundingClientRect();
      if (r.top < innerHeight * 0.85 && r.bottom > 0) { run(pending[i].el, pending[i].cells); pending.splice(i, 1); }
    }
    if (!pending.length) removeEventListener('scroll', onScroll);
  };
  let tick = false;
  const onScroll = () => { if (!tick) { tick = true; requestAnimationFrame(() => { check(); tick = false; }); } };
  addEventListener('scroll', onScroll, { passive: true });
  check();
}

decodeAll();
