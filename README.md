# bfdworks.com

Source for [bfdworks.com](https://bfdworks.com), the portfolio of art director Bryan Denman: a single scrolling
page of case studies, with a scroll-driven hero, custom film controls and small easter eggs along the way.

Built with [Astro](https://astro.build) and [Claude Code](https://claude.com/claude-code), hosted on
[Vercel](https://vercel.com), with films and loops streamed from [Bunny CDN](https://bunny.net).

## Run it

```sh
npm install
npm run dev      # http://localhost:4321
npm run build    # static site in dist/
```

Requires Node 26. Films and ambient loops stream from the CDN, so the page needs a network connection to play
them; posters and images are in the repo.

## Layout

| Path | What it is |
|---|---|
| `src/pages/index.astro` | The homepage: renders every visible section in order |
| `src/data/sections.js` | Section registry: order, visibility, nav labels and short links |
| `src/data/caseStudies.js` | Copy, credits and media for each case study |
| `src/data/hero.js`, `src/data/media.js` | Hero settings and CDN film URLs |
| `src/components/` | `CaseStudy`, `Hero`, `Broadway`, `InfoSection`, `SiteNav` and friends |
| `src/scripts/main.js` | Page behaviour: hero reveal, film controls, nav, lazy media, the emoji crowd |
| `src/scripts/fairy.js` | The fairy animation on the DoorDash section |
| `src/styles/global.css` | Site styles; `mobile.css` is the phone layout, `img-dims.css` reserves image boxes |
| `src/pages/[link].astro` | Short links per section, e.g. `/doordash`, each with its own link preview |
| `src/pages/embed/`, `public/mrzoo/` | The pixel-art Mr. Zoo scenes shown in the Mr. Zoo section |
| `astro.config.mjs` | Astro config, plus a build step that minifies `public/mrzoo` |

This repository holds the homepage and what it needs. Other pages on bfdworks.com aren't included.

## License

The code is MIT licensed (see [LICENSE](LICENSE)). Images, films, copy and brand names are not: the client work
shown belongs to its respective owners, and everything else is © Bryan Denman, all rights reserved.
