# Seyhakany Chheng's portfolio

The home page is the new version. The classic design lives at `/classic/`, and a switch at the
bottom of each opens the other behind a wall of 3D metal blades. `/new/`, where the new version
used to live, forwards to the home page.

The new version is a static page with a scroll-driven 3D scene. 600 tiles form a browser window, then
re-form for each section: a floor for the projects, five steps for the career, a logo for
each framework, and finally the SK mark.

Built with Next.js (static export), React, Three.js through React Three Fiber, and Motion.

## Run it

Node.js 22.12 or later and Yarn 1 are required.

```bash
yarn install
yarn dev          # http://localhost:3000
yarn build        # static site in out/, with a Content Security Policy in every page
yarn preview      # serves out/
```

## Check it

```bash
yarn typecheck
yarn lint
yarn test         # unit tests
yarn build && yarn test:e2e
```

The browser tests need `yarn playwright install chromium` once. Set `CHROMIUM_PATH` to use an
installed Chromium instead.

## Where things are

| Path | Contents |
| --- | --- |
| `src/classic` | The classic version, built with MUI and Emotion |
| `src/components/switch` | The Classic / New switch and its 3D animation |
| `src/content` | All text, links and project data |
| `src/components` | Page sections and controls, animated with Motion |
| `src/experience/stages.ts` | The stops along the journey, one per `data-stage` section |
| `src/experience/animation` | Camera poses and movement |
| `src/experience/formations` | The shapes the tiles take |
| `src/experience/materials` | Materials, shaders and studio reflections |
| `src/experience/interaction` | Pointer tracking and section visibility |
| `src/experience/quality` | Device tiers, frame rate guard and WebGL detection |
| `src/experience/scene` | Scene parts, each with its own cleanup |

The Classic / New switch flies through pictures of both versions. After changing how the top of
either page looks, run `yarn build && yarn switch-pictures` to take them again.

To add a project, add it to `src/content/portfolio.ts`. The page, camera and scene follow.

## Résumé

Edit `scripts/resume/resume.html`, then run `yarn resume` to rebuild `public/resume.pdf`.

## Name card

`/card/` shows the name card, saves the contact and prints eight cards on an A4 sheet. Its details
come from `person` in `src/content/portfolio.ts` and `src/content/card.ts`. After changing them, run
`yarn build && yarn card` to rebuild the print shop PDFs and the link preview in `public/brand/card`.
The QR code holds the page's address, so printed cards stop working if the address changes.

`name-card-nfc.pdf` is for cards with an NFC chip. Write the address of `/card/` to the chip as a URL
record, and a phone that touches the card opens the page.

## Brand

The SK mark is 21 points in `src/components/brand/geometry.json`. Every logo file, icon and 3D
model comes from them, so change the points and run `yarn brand` (Node.js 22.18 or later) to
rebuild `public/brand`, icons included. The renders in `public/brand/images` and
`public/brand/images/social.png` are made separately and need replacing by hand.

- `BrandMark` is the flat logo, and the one to use by default.
- `BrandLogo3D` is the animated logo. It loads Three.js on demand and falls back to `BrandMark`.
- `BrandIntro` is the loading animation, shown once per session and never with reduced motion.
- `/identity/` is the guidelines page, with downloads.

## Deployment

Pushing to `main` publishes to GitHub Pages through `.github/workflows/nextjs.yml`.
