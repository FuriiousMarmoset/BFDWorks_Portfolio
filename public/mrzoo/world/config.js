// config.js: where every world layer sits. Units are ART PIXELS (1/384 of the page width).
//   anchor  'top' | 'bottom' | a CSS selector (its top edge) | 'selector@bottom' (its bottom edge)
//   x, y    the layer's left/top relative to the anchor (planet + holo: x is the centre)
//   p       parallax: 0 rides the page, 1 is pinned to the screen (far things are higher)
//   z       stacking order; o = opacity; on = shown
// Tune live with ?tune on the page (dev hosts only); "Copy config" there gives the numbers to paste back here.
const A = '/mrzoo/world/art/';
export default {
  artWidth: 384, phoneArtWidth: 200, phoneBelow: 700,
  panelAlpha: 0.84,
  footBg: '#07062F',   // the footer is the darkest colour of the city's bridge
  // deep space down past the windows, then behind the towers the night thickens to indigo and a violet fog low over
  // the city
  sky: [
    // Deep space all the way down: the clouds' glow band is off with the clouds (its stops were tied to the
    // zero-height #deep marker and sorted into the hero and the stage as a blue dither and stripes).
    ['top', '#07061A'],
    // the city lives in its own zone under the last window (the footer's top 300 art px); deep space down into it,
    // thickening toward a low violet horizon behind the street
    ['.foot', '#07061A', 40], ['.foot', '#0B0828', 100], ['.foot', '#120C34', 150],
    ['.foot', '#1F1550', 205], ['.foot', '#2E1F62', 245], ['.foot', '#3A2670', 300], ['bottom', '#07061A', 0],
  ],
  layers: [
    { id: 'stars', type: 'stars', anchor: 'top', y: 0, to: 'bottom', p: 0.5, z: 1, on: true, density: 0.12, twinkle: true },   // spans the whole page (muted, it lags into the city's sky); sparse, twinkling, changing colour
    { id: 'nebula', type: 'image', src: A + 'nebula.png', anchor: 'top', y: 128, p: 0.4, z: 2, on: true, o: 0.8,
      filter: 'saturate(0.55) brightness(0.5)' },   // quiet nebula, so the ASCII planet reads
    { id: 'nebula-2', type: 'image', src: A + 'nebula_2.png', anchor: '#deep', y: -250, p: 0.32, z: 2, on: false, o: 0.7,
      filter: 'saturate(0.55) brightness(0.5)' },   // more deep space above the clouds (off with the clouds)
    // the hero's nebula again, just above the city, behind the stage's last screen and the skyline tops
    { id: 'nebula-city', type: 'image', src: A + 'nebula.png', anchor: '.foot', y: -150, p: 0.2, z: 2, on: true, o: 0.8,
      filter: 'saturate(0.55) brightness(0.5)' },
    { id: 'planet', type: 'planet', map: A + 'planet_map.png', anchor: 'top', x: 372, y: 58, r: 92, p: 0.3, z: 3, on: true, speed: 0.35, tilt: -16,
      render: 'glyph', cell: 5 },   // the ASCII planet; ?look=pixel shows the pixel one
    { id: 'ship', type: 'ship', srcs: [A + 'ship_0.png', A + 'ship_1.png', A + 'ship_2.png', A + 'ship_3.png'], pick: 3,
      anchor: 'top', y: 196, p: 0.25, z: 4, on: false, speed: 18 },   // off
    // clouds are off so the city and footer meet right under the floating stage
    { id: 'clouds-far', type: 'image', src: A + 'clouds_1.png', anchor: '#deep', y: -40, p: 0.15, z: 5, on: false, drift: 1 },
    { id: 'clouds-near', type: 'image', src: A + 'clouds_0.png', anchor: '#deep', y: 10, p: 0.08, z: 6, on: false, drift: 2.5 },
    { id: 'skyline-far', type: 'image', src: A + 'city_neon_far.png', glow: A + 'city_neon_far_glow.webp', glowO: 0.7, anchor: '.foot', y: -170, p: 0.06, z: 7, on: false },   // the neon megacity, far; replaced by the composed city scene
    { id: 'traffic', type: 'traffic', anchor: '#deep@bottom', y: -221, h: 110, p: 0.1, z: 8, on: true, count: 9 },
    { id: 'holo', type: 'holo', video: '/mrzoo/world/holo', key: A + 'holo_key.png', anchor: '.why', x: 262, y: -24, size: 152,
      follow: 'skyline-near', waterline: 0.86, reflection: 0.12, p: 0, z: 11, on: false, mode: 'holo', o: 0.92 },   // off while the city is dialled in (?tune shows her); y = where she meets the water, the skyline's waterline
    { id: 'skyline-mid', type: 'image', src: A + 'city_neon_mid.png', glow: A + 'city_neon_mid_glow.webp', glowO: 0.8, anchor: '.foot', y: -120, p: 0.03, z: 9, on: false },   // its blue towers + highway
    { id: 'skyline-near', type: 'image', src: A + 'city_neon_near.png', glow: A + 'city_neon_near_glow.webp', glowO: 0.85, anchor: '.why', y: -165, p: 0, z: 10, on: false },   // the noodle deck, replaced by the street
    // ---- the city: far planes drawn in code by city.js, darker the farther they are; haze, smoke, craft and a train
    // run at different speeds between them; the animated street in front. y is from the footer's top (the city zone,
    // 300 art px). Parallax composes at the page bottom and is clamped to the last screen, so the city never climbs
    // behind the windows.
    { id: 'sky-l1', type: 'skyline', anchor: '.foot', y: 0, h: 270, heights: [70, 185], skew: 1.25, tall: 0.2, tallExtra: 60,
      widths: [8, 22], gap: 0.35, gapW: 7, body: '#100C30', lit: 0.13, winBright: 0.32, win: [2, 3, 1, 1], spire: 28, setback: 8,
      beaconA: 0.75, flicker: 0.02, seed: 101, p: 0.09, pZero: 'bottom', z: 7, on: true },
    { id: 'haze-1', type: 'haze', anchor: '.foot', y: 140, h: 100, color: '#2A1D5E', density: 0.55, speed: 1.4, alpha: 210, seed: 1,
      p: 0.08, pZero: 'bottom', z: 7.3, on: true, fps: 8 },
    { id: 'smoke', type: 'smoke', anchor: '.foot', y: 30, h: 210, sources: [[64, 150], [178, 128], [292, 156], [352, 140]],
      color: '#3A2C70', density: 0.6, wind: 1.3, seed: 9, p: 0.075, pZero: 'bottom', z: 7.6, on: true },
    { id: 'craft-far', type: 'craft', size: 'far', anchor: '.foot', y: 34, h: 150, count: 9, speed: [4, 10], hull: '#1A1648', dim: 0.7,
      seed: 31, p: 0.08, pZero: 'bottom', z: 7.8, on: true },
    { id: 'sky-l2', type: 'skyline', anchor: '.foot', y: 50, h: 240, heights: [48, 150], skew: 1.35, tall: 0.15, tallExtra: 46,
      widths: [9, 26], gap: 0.3, body: '#171240', lit: 0.2, winBright: 0.5, win: [2, 3, 1, 1], unlit: 0.02, neon: 0.12, neonBright: 0.5,
      tanks: 0.2, flicker: 0.03, seed: 202, p: 0.065, pZero: 'bottom', z: 8, on: true },
    { id: 'haze-2', type: 'haze', anchor: '.foot', y: 196, h: 80, color: '#352470', density: 0.55, speed: -2.4, alpha: 210, seed: 2,
      p: 0.055, pZero: 'bottom', z: 8.3, on: true, fps: 8 },
    { id: 'craft-mid', type: 'craft', size: 'mid', anchor: '.foot', y: 96, h: 130, count: 6, speed: [10, 26], dim: 0.95,
      seed: 37, p: 0.05, pZero: 'bottom', z: 8.6, on: true },
    { id: 'sky-l3', type: 'skyline', anchor: '.foot', y: 116, h: 184, heights: [40, 118], skew: 1.3, tall: 0.12, tallExtra: 38,
      widths: [12, 30], gap: 0.25, body: '#201A50', rim: '#FF6FD2', rimK: 0.3, rimP: 0.4, lit: 0.26, winBright: 0.72, win: [3, 4, 2, 2],
      unlit: 0.04, neon: 0.32, neonBright: 0.92, tanks: 0.35, flicker: 0.04, seed: 303, p: 0.04, pZero: 'bottom', z: 9, on: true },
    { id: 'train', type: 'train', anchor: '.foot', y: 196, h: 104, track: 30, cars: 4, speed: 26, seed: 4,
      p: 0.04, pZero: 'bottom', z: 9.3, on: true },
    // a skyway train high across the midground, in front of the second skyline, crossing the whole scene; it rides
    // level with the hologram woman's bangs in the billboard (her fringe sits at scene row ~162 = zone 174), in front
    // of the third skyline, behind the street
    { id: 'train-high', type: 'train', anchor: '.foot', y: 143, h: 157, track: 34, cars: 6, carW: 16, carH: 5, speed: 30, wait: [3, 8], first: 1,
      body: '#2A2458', top: '#5148A0', beam: '#18143E', beamHi: '#33296E', pillars: 52, seed: 8, p: 0.04, pZero: 'bottom', z: 9.45, on: true },
    { id: 'haze-3', type: 'haze', anchor: '.foot', y: 214, h: 86, color: '#45297E', density: 0.6, speed: 3, alpha: 210, seed: 3,
      p: 0.02, pZero: 'bottom', z: 9.6, on: true, fps: 8 },
    // the foreground: the animated street, cut on its own roofline; its bridge reflects into the footer
    // a pink glowing "Be Brave" rooftop sign (pale faces, the neon traced inside each letter, outline, 3D depth, a
    // star) on scaffolding, in the street's open centre, its feet behind the bridge rail; it lights itself (sign.js)
    { id: 'sign', type: 'sign', src: A + 'sign_bebrave.png', off: A + 'sign_bebrave_off.png', order: A + 'sign_bebrave_order.png',
      glow: A + 'sign_bebrave_glow.png', meta: A + 'sign_bebrave.json', res: 2, anchor: '.foot', x: 135, y: 166, p: 0, z: 11, on: true },
    // the lion sits on the crest of the sign's "B" of Brave, smoking, swinging his legs now and then (lionsit.js);
    // x/y put his seat on the B's top
    { id: 'lionsit', type: 'lionsit', sheet: A + 'lionsit_sheet.webp', light: A + 'lionsit_light.webp', day: A + 'lionsit_day.webp', hot: A + 'lionsit_hot.webp', meta: A + 'lionsit.json', anchor: '.foot', x: 185.5, y: 153.5,
      p: 0, z: 11.2, on: true },
    { id: 'street', type: 'street', video: '/mrzoo/world/city_scene', still: A + 'city_scene_still.png', crop: [72, 216], matte: A + 'ep_fore_matte.png',
      // laid over the film, in the scene's art px: the van over the right-hand car, and ads in its billboards
      overlays: [
        { src: A + 'street_van.png', x: 303, y: 209 },
        { kind: 'holo', video: '/mrzoo/world/holo', key: A + 'holo_key.png', x: 35, y: 148, w: 49, h: 47, scale: 2, pixel: true, seed: 3 },   // the 1:1 billboard (2x + the pixel filter)
        { kind: 'denman', art: A + 'bill_denman_hi.png', x: 335, y: 150, w: 34, h: 68, scale: 2, pixel: true, fill: 0.85, seed: 5, tilt: 14, copies: [-3, 2], after: 'pixels', dArt: A + 'denman_D_hi.png' },   // the tall one (2x + filter, 85% tall), the word tilted 14 deg in its upright box; multiplies into 6 parallel copies; after: 'pixels' = they level into a stack, dissolve, and reform as one giant D that resolves home ('laser' = a laser traces it; 'snug' = straight home)
        { kind: 'bfd', x: 295, y: 172, w: 16, h: 48, seed: 7 },                                                       // the red vertical sign
      ],
      anchor: '.foot', y: 84, h: 216, reflect: 48, ground: true, p: 0, z: 12, on: true },
    { id: 'craft-near', type: 'craft', size: 'near', anchor: '.foot', y: 16, h: 96, count: 2, speed: [26, 46], seed: 41, p: 0, z: 13, on: true },
    { id: 'motes', type: 'motes', anchor: '.foot', y: -200, h: 250, p: 0.02, z: 11, on: false, count: 40 },   // drifting lights
    { id: 'oceandrive', type: 'image', src: A + 'oceandrive_0.png', anchor: '.know', y: -40, p: 0.02, z: 12, on: false },   // Ocean Drive cut
    { id: 'road', type: 'road', car: A + 'lioncar_1.png', palms: [A + 'palm_0.png', A + 'palm_1.png', A + 'palm_2.png', A + 'palm_3.png'],
      anchor: '.foot', y: 0, h: 176, p: 0, z: 13, on: false, speed: 26 },   // the lion's road cut
  ],
};
