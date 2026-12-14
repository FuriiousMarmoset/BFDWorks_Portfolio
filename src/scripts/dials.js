// [DIALS] DialKit's vanilla adapter, DEV ONLY. The whole file is dead code in a production build:
// Vite replaces import.meta.env.DEV with false there, so the dynamic imports below never ship. Each panel
// writes CSS custom properties on <html> that the stylesheets already consume with their default values, so a
// dial is a live override and the site is identical without it. Values persist in localStorage per panel; the
// panel's Copy button puts them on the clipboard. To add a dial: name a property in the config, set a custom
// property in subscribe(), and give the CSS a var() with the current value as the fallback.
if (import.meta.env.DEV) {
  Promise.all([import('dialkit/vanilla'), import('dialkit/vanilla/styles.css')]).then(([{ createDialKit, createDialRoot }]) => {
    const html = document.documentElement;
    const set = (k, v) => html.style.setProperty(k, v);
    const root = createDialRoot();
    // the Seamless phone film's placement (mobile.css: width / margin-top / aspect-ratio; global.css: the panel
    // pink). Phone-sheet rules, so the dials only show on a phone viewport (responsive design mode or a device).
    const seamless = createDialKit('Seamless (phone)', {
      width: [138, 90, 180, 1],
      lift: [118, 0, 220, 1],
      crop: [86.7, 60, 100, 0.1],
      pink: '#EA8BC0',
    }, { id: 'seamless-phone', persist: true });
    seamless.subscribe((v) => {
      set('--sm-w', v.width + 'vw');
      set('--sm-lift', v.lift + 'vw');
      set('--sm-ratio', `1080 / ${Math.round(19.2 * v.crop)}`);
      set('--sm-pink', v.pink);
    });
    // the Broadcast highlighter's bold under the sweep
    const highlighter = createDialKit('Highlighter', { weight: [600, 200, 900, 10] }, { id: 'highlighter', persist: true });
    highlighter.subscribe((v) => set('--hl-weight', String(v.weight)));
    // the Doritos / Trump slideshows: cadence + slide length
    const slides = createDialKit('Photo slides', { step: [2500, 600, 8000, 50], slide: [1375, 100, 4000, 25] }, { id: 'photo-slides', persist: true });
    slides.subscribe((v) => { set('--slides-step', String(v.step)); set('--slides-slide', v.slide + 'ms'); });
    window.__dials = { root, seamless, highlighter, slides };
  });
}
