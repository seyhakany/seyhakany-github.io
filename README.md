# Seyhakany Chheng's portfolio

A single static page with a scroll-driven 3D scene. 600 tiles form a browser window, then
re-form for each section: a floor for the projects, four steps for the career, and a logo for
each framework.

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
| `src/content` | All text, links and project data |
| `src/components` | Page sections and controls, animated with Motion |
| `src/experience/stages.ts` | The stops along the journey, one per `data-stage` section |
| `src/experience/animation` | Camera poses and movement |
| `src/experience/formations` | The shapes the tiles take |
| `src/experience/materials` | Materials, shaders and studio reflections |
| `src/experience/interaction` | Pointer tracking and section visibility |
| `src/experience/quality` | Device tiers, frame rate guard and WebGL detection |
| `src/experience/scene` | Scene parts, each with its own cleanup |

To add a project, add it to `src/content/portfolio.ts`. The page, camera and scene follow.

## Deployment

Pushing to `main` publishes to GitHub Pages through `.github/workflows/nextjs.yml`.
