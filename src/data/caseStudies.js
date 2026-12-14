// Case study content. Each entry is passed as props to CaseStudy.astro.
// Adding a new case study should mean adding an entry here (plus dropping
// asset files in public/assets/), not hand-copying HTML/CSS.
import { filmSrc, filmPoster, LOOP_BASE } from './media.js';
import { HYPE, LOOP, LOOP2 } from './mrzoo';   // (the Mr. Zoo hype film + its two demo loops, shared with the app page)

const MICROSOFT_LOGO_SVG = `
  <svg class="mark" viewBox="0 0 23 23" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <rect width="10" height="10" x="1"  y="1"  fill="#F25022"/>
    <rect width="10" height="10" x="12" y="1"  fill="#7FBA00"/>
    <rect width="10" height="10" x="1"  y="12" fill="#00A4EF"/>
    <rect width="10" height="10" x="12" y="12" fill="#FFB900"/>
  </svg>`;

export const caseStudies = {
  pge: {
    id: 'section-pge',
    blocks: ['intro'],
    // 'social' intro variant: title + copy on the left, a vertical
    // (9:16) Vimeo social clip floating inside the line-art phone frame
    // on the right; stacks (video under copy) below 900px. The source
    // video is truly vertical, so the 9:16 embed shows it full-bleed —
    // no cropping. Sound via the films' Unmute pill (starts muted).
    intro: {
      variant: 'social',
      // Plain gold panel: PG&E bug above the title (the Seamless brandlogo slot), no band, no full-bleed photo, no
      // fact grid; phone + video keep the right.
      logoImg: { src: '/assets/PGE_LOGO_.png', alt: 'PG&E' },
      // Map: the composed board (REF_, shown verbatim at rest) + a pixel-registered colored linework layer (OVERLAY_)
      // that [MAP BEADS] samples to run tiny lights down the lines from the cursor. Both 1920x1080 = the panel's
      // exact 16:9.
      mapFx: { ref: '/assets/PGE_MAP_REF_.webp', overlay: '/assets/PGE_MAP_OVR_.webp' },
      // Frame bake matching the section inks (#AE760C in DISPLAY P3; the ICC profile is embedded so browsers render
      // the design-app color, not the duller sRGB reading; see the P3 note on the ink rules in global.css).
      phoneArt: '/assets/PHONE_ART_14.webp',
      title: 'PG&E\ngets social',
      copy: 'In support of PG&E’s main brand campaign, we introduced a social component highlighting the unique people of PG&E and the everyday work they do that makes this utility company so special. I created a high-vis branding component to visually underscore PG&E’s look out in the field vs. the corporate office colors they normally sport.',
      phoneSrc: filmSrc('pge-tinman'),
      phonePoster: filmPoster('pge-tinman'),
    },
    wordmark: 'PG&E',
  },
  infinity: {
    id: 'section-infinity',
    // The logo asset is a full lockup (emblem + "INFINITI" wordmark baked in),
    // so wordmark is left empty to avoid rendering the brand name twice.
    // Goldfront-style section intro (as on DoorDash); the cover bg lives in the intro's black frame.
    blocks: ['intro', 'video', 'photos', 'gifvideo', 'feature', 'videopair'],
    // Two moments from the NCAA dealership spot (compressed), side by side under the feature film.
    videoPair: [
      { webm: `${LOOP_BASE}/FIN_NCAA_A_.webm`, mp4: `${LOOP_BASE}/FIN_NCAA_A_.mp4`, poster: '/assets/FIN_NCAA_A_poster.jpg', alt: 'Infiniti NCAA spot, dealership wide shot' },
      { webm: `${LOOP_BASE}/FIN_NCAA_B_.webm`, mp4: `${LOOP_BASE}/FIN_NCAA_B_.mp4`, poster: '/assets/FIN_NCAA_B_poster.jpg', alt: 'Infiniti NCAA spot, confetti moment' },
    ],
    // 'feature' closer: intro-style title + copy in black on the light
    // background, then a standard 80vw film frame.
    feature: {
      title: 'Infiniti NCAA Partnership',
      copy: 'Every year Infiniti participates with the NCAA in a major cancer funding campaign. One of the spots featured here went viral becoming a rallying cry for the North Carolina tar heels.',
      videoSrc: filmSrc('infiniti-ncaa'),
      videoPoster: filmPoster('infiniti-ncaa'),
      videoLabel: 'Infiniti NCAA spot',
    },
    intro: {
      // FIN_BG_III_ = the pavilion plate (new filename per the CDN cache rule).
      image: '/assets/FIN_BG_III_.webp',
      imageAlt: 'Infiniti pavilion at dusk, cypress trees and coastline',
      // Crop focal point (CSS object-position). Bottom-anchored: the source
      // has a tall band of empty sky, and the pavilion should ride the top
      // of the band.
      focus: '50% 100%',
      title: 'Infiniti\nShows Off',
      copy: 'Infiniti had a new, complex engine that needed explaining. So we built an immersive VR experience where the car assembled itself from a single bolt. The smart part was translating something this technical into a clear, tangible benefit for the driver. It launched alongside the car’s debut at the Pebble Beach Concours d’Elegance.',
      // Fact-grid intro. The grid's ink on the peach section rides the same rule as the title/copy (#section-infinity
      // ... .cs-intro-grid in global.css).
      meta: { client: 'Infiniti', agency: 'Crispin Porter + Bogusky' },
    },
    wordmark: '',
    // Radar + user-experience stills, side by side at hero-video width.
    photoRow: [
      { src: '/assets/FIN_RADAR_.webp', alt: 'Infiniti radar interface' },
      { src: '/assets/FIN_USER_.webp', alt: 'Infiniti user experience' },
    ],
    gifVideo: `${LOOP_BASE}/FIN_GIF_.mp4`,
    gifVideoAv1: `${LOOP_BASE}/FIN_GIF_AV1_.mp4`,
    logoWidth: '150px',
    logoHeight: 'auto',
    imgAlt: 'Infiniti campaign still',
    contentTop: '10%',
    hlColor: '#000',
    copy: 'Infinity had a new, complex engine that needed explaining. So we built an immersive VR experience where the car assembled itself from a single bolt. The smarts of this experience was translating something overly complex into a clear end-user benefit.',
    videoSrc: filmSrc('infiniti-vr'),
    videoPoster: filmPoster('infiniti-vr'),
    videoLabel: 'Infiniti film',
  },
  microsoft: {
    id: 'section-microsoft',
    // Standard section intro (photo in the frame, then title + copy, the case film as a normal 'video' block below;
    // same shape as DoorDash and Amazon).
    blocks: ['intro', 'video'],
    intro: {
      image: '/assets/MS_BG_II_.webp',
      imageAlt: 'Microsoft campaign still, reading beneath an old tree',
      // Bias the 21/9 crop upward: a centered crop clips the subject's
      // head; the foreground plants absorb the trim instead.
      focus: '50% 30%',
      // White lockup over the greenery (left ~10.5% of the photo, vertically centered, ~28.7% wide).
      overlayLogo: { src: '/assets/MS_LOGO_LOCKUP_.png', alt: 'Microsoft', left: '10.5%', top: '50%', width: '28.7%' },
      title: 'Microsoft is full\nof TED Talks',
      copy: 'Microsoft wanted a competitive push for enterprise customers as well as a siren song for potential talent. Played before keynote events like TED Talks and in other forums, this film along with the broader campaign helped shape the brand narrative and build awareness. I liked how lightweight the creative felt in such a long format.',
      // Fact-grid intro. The grid's ink rides the same dusty-rose rule as the title/copy in global.css.
      meta: { client: 'Microsoft', agency: 'Crispin Porter + Bogusky' },
    },
    wordmark: 'Microsoft',
    logo: { type: 'svg', markup: MICROSOFT_LOGO_SVG },
    bgPosition: '72% 55%',
    imgAlt: 'Microsoft campaign still',
    contentTop: '44%',
    hlColor: '#000',
    copy: 'Microsoft wanted a competitive push for enterprise customers as well as a siren song for potential talent. Played before keynote events like TED Talks and in other forums, this film along with the broader campaign helped shape the brand narrative and build awareness. I liked how lightweight the creative felt in such a long format.',
    videoSrc: filmSrc('microsoft-not-us'),
    videoPoster: filmPoster('microsoft-not-us'),
    videoLabel: 'Microsoft film',
  },
  doritos: {
    id: 'section-doritos',
    // AI NATIVE (ALMOST): a prompt-to-video experiment (Doritos as a spec brief). Amazon pattern: the Gen-3 goop-
    // explosion render as the framed intro loop (cut to 4s), then the 30s "Doritos Test x" film. Site cream + black
    // ink (#section-doritos in global.css). No fact grid.
    blocks: ['intro', 'video', 'photos'],
    // Four stills (native ~1556px PNGs re-encoded to webp), laid out as Trump's 2×2 grid (#section-doritos .photo-row
    // in global.css; 1-up on phones via mobile.css).
    photoRow: [
      { src: '/assets/DORITOS_01_.webp', alt: 'AI render: a fire-breathing dragon over burning temples, a Doritos chip hovering in the flames' },
      { src: '/assets/DORITOS_CHIP_.webp', alt: 'AI render: a single Doritos chip floating inside a neon pink triangle above a glowing sea at dusk' },
      { src: '/assets/DORITOS_03_.webp', alt: 'AI render: a glittering blue creature gazing at a floating Doritos chip against a starfield' },
      { src: '/assets/DORITOS_04_.webp', alt: 'AI render: a small white robot erupting in a rainbow of liquid color' },
    ],
    intro: {
      loop: { webm: `${LOOP_BASE}/DORITOS_LOOP_.webm`, mp4: `${LOOP_BASE}/DORITOS_LOOP_.mp4`, poster: '/assets/DORITOS_LOOP_poster.jpg' },
      imageAlt: 'Gen-3 AI render: a small white robot erupting in rainbow goop',
      title: 'Ai Native (almost)',
      copy: 'This is the [[first prompt to video AI experiment I made in Jan 2025.]] Using Doritos as a spec brief. Although Ai has bled into my everyday everything I thought it was important for me to remember my roots, as the programs and workflows begin to change daily.',
      // The fact grid switches on with meta; agency credited the way Trump/Goodyear credit it.
      meta: { client: 'Me', agency: 'BFD Works' },
    },
    wordmark: 'Doritos',
    videoSrc: filmSrc('doritos-test-x'),
    videoPoster: filmPoster('doritos-test-x'),
    videoLabel: 'Doritos Test X — AI film experiment',
  },
  zoo: {
    id: 'section-zoo',
    // PROFICIENT IN ARTIFICIAL INTELLIGENCE: Mr. Zoo, a free Mac app (bfdworks.com/mrzoo). The hero is that page's
    // own top, LIVE (the lion + fish swimming by, the turning BFD sign, the ASCII planet), composed to a 16:7 crop at
    // /embed/mrzoo-hero (src/pages/embed/mrzoo-hero.astro). Below it, no fact grid: title + copy (half measure) + two
    // demo loops side by side on the left, the hype film on the right at the title's top (sideFilm + loops: HYPE /
    // LOOP / LOOP2, src/data/mrzoo.ts; a new cut there shows here too). (\u00a0 in "it hands" keeps an "it" that
    // ended a line riding down with "hands" at any width; "It pulls and encodes" is held together so line 2 ends on
    // "Code." and the highlight opens line 3.)
    blocks: ['intro'],
    intro: {
      embed: { src: '/embed/mrzoo-hero', title: 'Mr. Zoo, live: hover or tap the lion and fish as they swim by', w: 1680, h: 735 },
      title: 'Proficient\nin Artificial\nIntelligence.',
      copy: 'Mr.\u00a0Zoo is an app I designed and built.\n[[It pulls|and encodes ref from YouTube, Vimeo\u00a0& Instagram,|and captures GIFs from anywhere on demand.]]|Supercharged for creative department workflows,|Mr.\u00a0Zoo hands you the best possible source files for|immediate editing\u00a0consideration.',   // ('|' = a desktop line break, CaseStudy.astro; '\n' = the phones' own)
      sideFilm: HYPE ? { src: HYPE.src, poster: HYPE.poster, label: 'Mr. Zoo hype film', aspect: '4 / 5' } : undefined,
      loops: [
        // (win: each loop's windows in its 1920 x 1476 frame, as ZooMain.astro crops them; cap: its /mrzoo caption,
        // centred where ZooMain centres it, 16 px under the YouTube window's foot)
        { ...LOOP, label: 'Mr. Zoo taking a YouTube link to a ProRes file', frame: [1920, 1476], win: [52, 40, 1800, 1176],
          cap: { text: 'video encoding', at: [487, 966] } },
        { ...LOOP2, label: "Mr. Zoo's lion dropped on a YouTube video, the GIF made and pasted into Google Slides", frame: [1920, 1476], win: [40, 84, 1818, 1432],
          cap: { text: 'GIF capture', at: [255, 752], phoneLeft: 40 } },   // (phoneLeft: on phones its left edge aligns with the YouTube window's, frame x 40)
      ],
      stars: true,
      city: { src: '/embed/mrzoo-city', title: 'Mr. Zoo’s city, building itself' },
      cta: { text: 'Meet Mr. Zoo', arrow: '->', href: 'https://bfdworks.com/mrzoo' },
    },
    wordmark: 'Mr. Zoo',
  },
  amazon: {
    id: 'section-amazon',
    // Standard section (DoorDash pattern): intro with the Climate Pledge animation loop as the framed hero media,
    // then the case film as a normal 'video' block underneath.
    blocks: ['intro', 'video'],
    intro: {
      loop: { webm: `${LOOP_BASE}/AMZ_LOOP_.webm`, mp4: `${LOOP_BASE}/AMZ_LOOP_.mp4`, poster: '/assets/AMZ_LOOP_poster.jpg' },
      imageAlt: 'Amazon Climate Pledge animation, stacked boxes and moon',
      title: 'Moving Logistics\nat Amazon',   // explicit break: the phone wrapped "at" onto line one; desktop already broke here on its own
      copy: 'In 2019, Amazon co-founded The Climate Pledge, a commitment to net zero carbon by 2040, 10 years ahead of the Paris Agreement. They wanted content that educated both consumers and internal stakeholders on the steps they were taking. These videos and IP still live on across Amazon’s green initiatives. Most notably, the adorable corgi.',
      meta: { client: 'Amazon', agency: 'Revery' },
    },
    wordmark: 'Amazon',
    videoSrc: filmSrc('amazon-climate'),
    videoPoster: filmPoster('amazon-climate'),
    videoLabel: 'Amazon film',
  },
  seamless: {
    id: 'section-seamless',
    // Pink world = red ink, composed against the v3 field.
    skin: 'pink',
    // PG&E-pattern 16:9 social panel, but with a full-bleed looping BG VIDEO (smoke plume) and no phone clip: just
    // the title + copy over the video.
    blocks: ['intro'],
    intro: {
      variant: 'social',
      title: 'Seamless\nRoulette',
      // '\n' = phone-only line breaks: "high-stakes" opens the paragraph's second line, "a random" the third, "In 48
      // hours" its own line, "Most…" the quote's second.
      copy: 'To make the office lunch hour more\nhigh-stakes, we built an app that ordered you\na random Seamless meal in NYC. It went viral instantly, racking up [[30 Mil+ in earned media impressions]] and taking over New York Twitter.\nIn 48 hours we processed 631 orders, before the suits shut down the joint. Made with [Mike Lacher](https://www.mikelacher.com/).',
      // DESKTOP loop: a seamless-loop cut of the horizontal master (960×540, 24fps): the tail's last half-second of
      // smoke dissolves into the head's opening smoke, and the file is rotated to open on the izakaya standing so its
      // last and first frames are consecutive originals. 418 frames, 17.4s, sRGB-tagged so every engine paints the
      // pink the same. Poster = frame 0.
      bgVideo: { webm: `${LOOP_BASE}/SEAMLESS_BG_4.webm`, mp4: `${LOOP_BASE}/SEAMLESS_BG_4.mp4`, poster: '/assets/SEAMLESS_BG_4_poster.jpg' },
      // PHONE cut: a vertical (1080×1920, 24fps) restaurant-roulette render, the in-flow block under the copy on
      // phones; the horizontal loop above stays the desktop's full-bleed. Built as a seamless loop the same way (tail
      // dissolves into the head's opening smoke, rotated to open on the izakaya standing), 418 frames, 17.4s. Encoded
      // with the sRGB-transfer tag so every engine paints the pink field the same and the panel (global.css) matches
      // it. The poster is frame 0, so the poster→film handoff is invisible. Sources ride data-held-src
      // (CaseStudy.astro): the parser never sees them.
      bgVideoPhone: { webm: `${LOOP_BASE}/SEAMLESS_BG_V3_.webm`, mp4: `${LOOP_BASE}/SEAMLESS_BG_V3_.mp4`, poster: '/assets/SEAMLESS_BG_V3_poster.jpg' },
      logoImg: { src: '/assets/SEAMLESS_LOGO_.webp', alt: 'Seamless' },
      quote: { text: 'Seamless Roulette is the Best,\nMost Terrifying Thing to Happen to Lunch', source: 'Gizmodo' },
    },
    wordmark: 'Seamless',
  },
  jello: {
    id: 'section-jello',
    // Standard section (Amazon pattern): the pudding-drop loop in the
    // framed intro slot, then the case film below. [[...]] in the copy
    // renders PLAIN BOLD here (the pill styling is zeroed for this
    // section in global.css — Seamless keeps the reversed pill).
    blocks: ['intro', 'video'],
    intro: {
      // Straight encode of the full clip (no boomerang).
      loop: { webm: `${LOOP_BASE}/JELLO_LOOP_.webm`, mp4: `${LOOP_BASE}/JELLO_LOOP_.mp4`, poster: '/assets/JELLO_LOOP_poster.jpg' },
      imageAlt: 'Jell-O Pudding Drop hero loop',
      title: 'Jell-O Pudding\nDrop',
      // Glitter sticker pinned over the copy's right side, straddling the seam into the film block below (the art is
      // flat; rotation happens in CSS).
      sticker: { src: '/assets/JELLO_STICKER_.webp', right: '3.5vw', bottom: '-3.4vw', width: '39vw', rotate: '-17deg' },
      copy: 'CPB convinced Jell-O that its **Fun Things Up** campaign could crash almost any major cultural event. To prove it, we went after the biggest one on the calendar: the Super Bowl. Jell-O pledged to cheer up the losing city with 30,000 cups of pudding. The campaign generated [[37M+ social impressions and 108M+ earned media impressions]]. Proof that a little cup of pudding can make any situation feel better.',
      // Agency per the copy's own "CPB convinced Jell-O" (styling as in the Infiniti cell).
      meta: { client: 'Jell-O', agency: 'Crispin Porter + Bogusky' },
    },
    wordmark: 'Jell-O',
    videoSrc: filmSrc('jello-pudding-drop'),
    videoPoster: filmPoster('jello-pudding-drop'),
    videoLabel: 'Jell-O Pudding Drop film',
  },
  metlife: {
    id: 'section-metlife',
    // Goodyear-shaped section on the default dark skin: framed truck photo intro, the case film, then the two
    // activation stills side by side. Both photo-row stills are PRE-CROPPED to the row's 16:9 cells (the default
    // center crop clipped heads / the sign copy); recrop if the row geometry changes.
    blocks: ['intro', 'video', 'photos'],
    intro: {
      image: '/assets/METLIFE_HERO_.webp',
      imageAlt: 'The After Food truck parked outside an office park, operator in the doorway',
      // 3:2 source in the 16:7 band — bias low so the operator's feet
      // survive the crop; only sky and blank wall give way up top.
      focus: '50% 88%',
      title: 'The After\nFood Truck',
      // Official lockup rides INSIDE the title after "Truck", bottom on the baseline (alpha-trimmed; its black
      // wordmark is why the section runs the white skin).
      titleLogo: { src: '/assets/METLIFE_LOGO_.png', alt: 'MetLife' },
      copy: 'To remind people that MetLife offers dental insurance, we created an “After Food” food truck that parked alongside the usual lunchtime options at office parks. We targeted large corporations already carrying MetLife coverage, then made it easy for employees to sign up right at work. Dental sign-ups jumped 22% during the campaign — crazy numbers for such a sleepy category.',
      // First adopter of the fact grid's METRICS cell: the stat splits the OVERVIEW row, copy left, the number right.
      meta: {
        client: 'MetLife',
        agency: 'Crispin Porter + Bogusky',
        metrics: [{ name: '22%', detail: 'Jump in dental sign-ups' }],
        // Snoopy + Woodstock under the stat (white-trimmed; the art's white ground melts into the section's white
        // skin).
        metricsArt: { src: '/assets/METLIFE_SNOOPY_.webp', alt: 'Snoopy and Woodstock in sunglasses' },
      },
    },
    wordmark: 'MetLife',
    videoSrc: filmSrc('metlife-food-truck'),
    videoPoster: filmPoster('metlife-food-truck'),
    videoLabel: 'The After Food Truck film',
    photoRow: [
      { src: '/assets/METLIFE_DESIGN_.webp', alt: 'After Food Truck crew flanking the dental insurance sign-up board' },
      { src: '/assets/METLIFE_TRASHCAN_.webp', alt: 'MetLife Snoopy dental posters on a city trash can' },
    ],
  },
  goodyear: {
    id: 'section-goodyear',
    // Standard section: blimp/Ice Cube photo intro (crop biased up so
    // the GOODYEAR lettering never clips), the case film, then the
    // blimp + check stills side by side (photoRow: combined width =
    // the film frame's 80vw) and the full-bleed drawing under them
    // ('radar' block = edge-to-edge img).
    blocks: ['intro', 'video', 'photos', 'radar'],
    photoRow: [
      { src: '/assets/GY_BLIMP_.webp', alt: 'Ice Cube aboard the Goodyear blimp' },
      { src: '/assets/GY_CHECK_.webp', alt: 'The team presenting the $25,000 check under the blimp' },
    ],
    radarImg: '/assets/GY_DRAWING_.webp',
    intro: {
      image: '/assets/GOODYEAR_BG_.webp',
      imageAlt: 'Ice Cube and crew in front of the Goodyear blimp',
      focus: '50% 8%',
      title: 'Goodyear Blimp Project',
      copy: 'Webby Award winner for Experiential & Innovation. This corporate extortion campaign landed on CNN, TIME, BuzzFeed, and Jimmy Fallon, racking up [[250M+ earned media impressions in a matter of weeks. Today, Ice Cube is still involved with A Place Called Home]], the nonprofit this campaign introduced him to. Made with [Andy Dao](https://radvertisements.com/), [Jon Barco](https://jonbar.co/) and [Mike Lopez](https://www.omgitsmikelopez.com/home).',
      // Agency credited as "BFD Works": the blimp extortion was independent work.
      meta: { client: 'Goodyear', agency: 'BFD Works' },
    },
    wordmark: 'Goodyear',
    videoSrc: filmSrc('goodyear-blimp'),
    videoPoster: filmPoster('goodyear-blimp'),
    videoLabel: 'Goodyear Blimp Project film',
    // Parallax cloud deck: 1 large / 2 medium / 3 small / 2 tiny, two watercolor textures (A/B) flipped for variety.
    // ALL speeds positive: every cloud floats UP as you scroll, at different rates for depth. The hero photo is
    // PROTECTED: it sits above the back tier (#section-goodyear .cs-intro-img z-lift in global.css), so overlapping
    // clouds tuck under it and only break its edges. Only the film-corner tiny still flies in FRONT. y percentages
    // are of the FULL section, so the deck spans the whole descent.
    clouds: [
      // Negative base y = the cloud straddles the section seam, half in Jell-O's tan band, exactly while that seam is
      // on screen; it exits upward with the scroll.
      { src: '/assets/ICE_CLOUD_B_.webp', x: '52%', y: '-8%', w: '44vw', speed: 0.1, o: 0.9 },               // large — breaking INTO the Jell-O section
      { src: '/assets/ICE_CLOUD_A_.webp', x: '-6%', y: '1%', w: '24vw', speed: 0.2 },                        // medium — breaks the hero's left edge, tucked under
      { src: '/assets/ICE_CLOUD_A_.webp', x: '3%', y: '10%', w: '15vw', speed: 0.26, front: true },          // small FRONT — crosses OVER the hero's bottom-left corner
      { src: '/assets/ICE_CLOUD_B_.webp', x: '-4%', y: '15.5%', w: '25vw', speed: 0.1, flip: true, o: 0.9 }, // medium, title zone — covers PROJECT, ducks under the big title
      { src: '/assets/ICE_CLOUD_A_.webp', x: '85%', y: '21%', w: '14vw', speed: 0.13, o: 0.92 },             // small, over the grid's open right end
      { src: '/assets/ICE_CLOUD_B_.webp', x: '88%', y: '45%', w: '13vw', speed: 0.08, o: 0.9 },              // small, right margin beside the film
      { src: '/assets/ICE_CLOUD_A_.webp', x: '1%', y: '60%', w: '12vw', speed: 0.14, flip: true, o: 0.92 },  // small, left margin below the film
      { src: '/assets/ICE_CLOUD_A_.webp', x: '76%', y: '38%', w: '7vw', speed: 0.38, front: true },          // tiny, OVER the film's corner
      { src: '/assets/ICE_CLOUD_B_.webp', x: '-8%', y: '55%', w: '22vw', speed: 0.12, flip: true, o: 0.9 },  // medium — breaks the left photo's corner (photo-row phase)
      { src: '/assets/ICE_CLOUD_A_.webp', x: '84%', y: '66%', w: '20vw', speed: 0.16, o: 0.9 },              // medium — breaks the right photo's lower edge
      { src: '/assets/ICE_CLOUD_B_.webp', x: '4%', y: '77%', w: '7vw', speed: 0.06, o: 0.88 },               // tiny — rides the drawing's illustrated SKY while it's on screen
    ],
  },
  trump: {
    id: 'section-trump',
    // Goodyear-shaped section on the site's own ground (#EEEDE9 + black ink): framed machine close-up, then the case
    // film (ALL SEEING TRUMP / SP), served from the films zone as trump-machine.mp4. Hero art is the 4896×3264 camera
    // original of the shot, served at 2560w (_II filename per the stale-cache rule).
    blocks: ['intro', 'video', 'photos', 'radar'],
    intro: {
      image: '/assets/TRUMP_HERO_II_.webp',
      imageAlt: 'The All Seeing Trump machine: animatronic Trump with glowing red eyes, eagle in a MAGA hat behind',
      // 3:2 source in the 16:7 band — bias up so the crop holds the
      // eyes-to-mouth band of the face.
      focus: '50% 40%',
      title: 'The Trump\nMachine',
      // THE LION off the end of "Machine": the Flame Lion running all ten of his actions back to back at 1.5x, as a
      // transparent video pair on Bunny loops/; src = the poster still. LION_TITLE_3_ has the .mov PREMULTIPLIED:
      // Safari composites HEVC alpha that way, and straight colour under clear pixels showed blocky white/grey halos
      // on iPhone. He rides the MetLife titleLogo slot, placed by the #section-trump .cs-title-logo rules in
      // global.css (and mobile.css).
      titleLogo: {
        src: '/assets/LION_TITLE_poster.webp', alt: '',
        video: { mov: `${LOOP_BASE}/LION_TITLE_3_.mov`, webm: `${LOOP_BASE}/LION_TITLE_3_.webm` },
      },
      copy: 'The All Seeing Trump went from street-corner spectacle to national story, racking up a conservative [[26–30 million earned media impressions, more than 2 million views on viral YouTube clips, and coverage from every major news organization at home and abroad.]] In 2018 the machine crossed the Atlantic to be featured as an exhibit at London’s Design Museum. Today it sits in the back corner of a popular taco shop in Brooklyn. Made with [Andy Dao](https://radvertisements.com/), [Nathaniel Lawlor](https://nathaniellawlor.com/) and [Jon Barco](https://jonbar.co/).',
      // Fact grid: "Client: America" is styled like every other CLIENT cell.
      meta: { client: 'America', agency: 'BFD Works' },
    },
    wordmark: 'The Trump Machine',
    videoSrc: filmSrc('trump-machine'),
    videoPoster: filmPoster('trump-machine'),
    videoLabel: 'The All Seeing Trump film',
    // Goodyear-shaped tail: four photos as TWO ROWS OF TWO (one photoRow of 4; #section-trump .photo-row wraps it in
    // global.css, Goodyear-scale cells), then the IFC crowd full-bleed ('radar' block). Gaps are 1vw both axes,
    // 3vh+3vh seams. Cells center-crop to 16:9. TRUMP_03_'s source pixels are UPSIDE DOWN (its EXIF Orientation=3 is
    // correct), so the webp is re-derived with the 180° applied; it carries no EXIF.
    photoRow: [
      { src: '/assets/TRUMP_03_.webp', alt: 'Profile of the animatronic Trump head, the MAGA-hatted eagle perched at his shoulder' },
      { src: '/assets/TRUMP_04_.webp', alt: 'A fortune ticket from the machine held up on the street' },
      { src: '/assets/TRUMP_05_II_.webp', alt: 'One of the makers reflected in the glass, placing the TRUMP lettering' },
      { src: '/assets/TRUMP_07_.webp', alt: 'The cabinet’s painted side lettering: Mysterious! Terrifying! Barely coherent!' },
    ],
    radarImg: '/assets/TRUMP_06_WIDE_.webp',
  },
  bookclub: {
    id: 'section-bookclub',
    // Mini-section under Trump: no grid, just "Favorite Broadcast Spot" + the film, on the site's own ground. Rides
    // the Infiniti 'feature' closer block standalone (title + copy + 80vw frame, near-black ink on the page's
    // #EEEDE9); a small CSS shim restores its top padding since nothing precedes it here. The film is a 640×360 copy
    // of BOOK CLUB :30 / KRAFT on the films zone; hot-swap the Bunny file for a better master, no code change needed.
    blocks: ['feature'],
    wordmark: 'Broadcast',
    feature: {
      title: 'Random Broadcast Spots',
      // The recast hint: plain copy slot, left-justified at paragraph size under the title. A glove hand rides the
      // ![alt](src) copy-icon marker at emoji size, replacing the 👆.
      copy: '{ click above ![pointing up](/assets/HAND_POINT_.webp) to reload new commercial }',
      videoSrc: filmSrc('cant-hide'),
      videoPoster: filmPoster('cant-hide'),
      videoLabel: 'Random broadcast spot',
      // [SPOT ROTATION]: a FIXED ORDER, wrapping. Captain Obvious first (the Can't Hide end card carries the Captain
      // Obvious trademark line; CHALLENGE is the other H.com spot, now benched along with HewYeah, both still on the
      // films zone). videoSrc above = slot 1, so load #1 and no-JS agree with the rotation. Resolutions: 1080p except
      // used-car (720p), space (720p), book-club and mctv (both 640×360, the only copies available). Per-spot
      // credits: AGENCY | CLIENT rides beside the recast hint and swaps with each deal ([SPOT ROTATION] updates
      // [data-spot-credits] from these).
      spotPool: [
        { src: filmSrc('cant-hide'), poster: filmPoster('cant-hide'), agency: 'CP+B', client: 'HOTELS.COM' },     // 1. CAN'T HIDE :30 — Captain Obvious (120709953)
        { src: filmSrc('book-club'), poster: filmPoster('book-club'), agency: 'CP+B', client: 'KRAFT' }, // 2. BOOK CLUB :30 (41332608)
        { src: filmSrc('used-car'), poster: filmPoster('used-car'), agency: 'BBDO NY', client: 'SUBWAY' },        // 3. USED CAR SALES :30 (168699177)
        { src: filmSrc('space'), poster: filmPoster('space'), agency: 'CP+B', client: 'TRISCUIT' },               // 4. SPACE :15 (60910502)
        { src: filmSrc('goose-attack'), poster: filmPoster('goose-attack'), agency: 'CP+B', client: 'GOOSE ISLAND' }, // 5. GOOSE ATTACK (1) :15 (332909204)
        { src: filmSrc('mctv'), poster: filmPoster('mctv'), agency: 'CP+B', client: 'KRAFT' }, // 6. MCTV :34 (1097063430)
      ],
    },
  },
  // BESPOKE BRAND SITES: a 16:9 re-render of the N-Power LinkedIn film (browser on the right, text animation on the
  // left) as a whole-section background video, no hero photo; its top 300 of 1080 px is bare ink under the fact grid.
  // Phones get the original 4:5 cut.
  brandsites: {
    id: 'section-brandsites',
    blocks: ['intro'],
    intro: {
      title: 'On-Demand\nBrand Design',   // two lines everywhere, [BRAND SITES] in global.css
      copy: "I've started crafting web experiences for startups and brands, often creating or expanding the brand design system while working out the motion and mechanics in parallel. The end result is a nimble brand touch point that feels fresh, for a fraction of the\u00A0cost\u00A0&\u00A0time\u00A0of\u00A0an\u00A0agency\u00A0overhaul.",  // (non-breaking: the last line always carries the whole phrase, never "overhaul." or "agency overhaul." alone)
      meta: { client: 'Various', agency: 'BFDWorks' },
      stage: {
        desk: { webm: `${LOOP_BASE}/BRAND_SITES_v2.webm`, mp4: `${LOOP_BASE}/BRAND_SITES_v2.mp4`, poster: '/assets/BRAND_SITES_v1_poster.jpg' },
        band: 300 / 1080,
        phone: { webm: `${LOOP_BASE}/BRAND_SITES_PHONE_v2.webm`, mp4: `${LOOP_BASE}/BRAND_SITES_PHONE_v2.mp4`, poster: '/assets/BRAND_SITES_PHONE_v1_poster.jpg' },
        // The ending is the lion alone on the ink; posters unchanged.
        label: 'A bespoke brand site, N-Power Medicine, building in a terminal and playing in a browser',
      },
    },
    wordmark: 'On-Demand Brand Design',
  },
  doordash: {
    id: 'section-doordash',
    // Section intro: billboard in a #080808 frame + big animated title + copy; the 'beach' slot (a generic centered
    // 80vw image) shows the pre-war cover photo directly under the posters loop.
    blocks: ['intro', 'video', 'posters', 'beach', 'phones', 'social', 'loop'],
    intro: {
      image: '/assets/DD_BEACH_.webp',
      imageAlt: 'DoorDash beach billboard',
      // Crop focal point: the SIGN FACE spans 30.7-67.6% of the image (center ~49%), so 47% keeps the billboard dead-
      // centered in the band at the 14" MacBook target and nearby viewports.
      focus: '50% 47%',
      title: 'DoorDash Overdelivers',
      copy: 'Data showed that most people had no idea DoorDash delivered more than food.\nThis proposed rebrand, recast the narrative, positioning DoorDash as the overdelivery company. Visually we developed a look and feel that evoked the plucky neighborhood bodega that sells everything 24/7.',
      // Fact-grid intro: title + copy re-seat into a ruled PROJECT | CLIENT/AGENCY | OVERVIEW grid (.cs-intro-grid in
      // global.css). Remove `meta` to fall back to the plain stacked intro.
      meta: { client: 'DoorDash', agency: 'Gut Los Angeles' },
    },
    wordmark: 'DoorDash',
    logoGap: '8px',
    logoRadius: '8px',
    bgImage: '/assets/DD_PREWAR_5.webp',
    bgPosition: '50% 50%',
    imgAlt: 'DoorDash campaign still',
    contentBottom: '5%',
    hlColor: '#FF3008',
    copy: 'Data showed that most people had no idea DoorDash delivered more than food. This proposed rebrand, recast the narrative, positioning DoorDash as the overdelivery company. Visually we developed a look and feel that evoked the plucky neighborhood bodega that sells everything 24/7.',
    videoSrc: filmSrc('doordash-overwhelming'),
    videoPoster: filmPoster('doordash-overwhelming'),
    videoLabel: 'DoorDash film',
    postersLoop: {
      webm: `${LOOP_BASE}/DD_POSTERS_.webm`,
      mp4: `${LOOP_BASE}/DD_POSTERS_.mp4`,
      poster: '/assets/DD_POSTERS_poster.jpg',
    },
    phonesImg: '/assets/DD_PHONES_.webp',
    // Each clip loops in 6.33s (socialInterval matches).
    socialVideos: [1, 2, 3].map((n) => ({
      webm: `${LOOP_BASE}/DD_SOCIAL_${n}.webm`,
      mp4: `${LOOP_BASE}/DD_SOCIAL_${n}.mp4`,
      poster: `/assets/DD_SOCIAL_${n}_poster.jpg`,
    })),
    socialInterval: 6330,
    beachImg: '/assets/DD_PREWAR_5.webp',
    perchImg: '/assets/VIBES_.png',
    loop: {
      webm: `${LOOP_BASE}/DD_DASH.webm`,
      mp4: `${LOOP_BASE}/DD_DASH.mp4`,
      poster: '/assets/DD_DASH_poster.jpg',
    },
  },
};
