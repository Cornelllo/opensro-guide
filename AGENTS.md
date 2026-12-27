# AGENTS.md

Instructions for AI agents that work in this repository. [README.md](README.md) explains what it is and how it works, so read that first.

## Start here

**At the start of a conversation, run `npm run guide:status`** (after `npm ci`). It says whether OpenSRO has changed so much that the guide may be wrong. If it prints `REVIEW DUE`, ask the user whether you should review the guide against the OpenSRO code. [docs/guide-review.md](docs/guide-review.md) says how to ask, and what to check after a yes.

## Rules

- Never edit `content/ARCHITECTURE.md`. The daily job overwrites it. Change the text in OpenSRO, at `docs/architecture/ARCHITECTURE.md`.
- The text comes from another repository, so `build/render.ts` must keep raw HTML, scripts, inline styles and outside pictures in it out of the page. Unit tests check this.
- The page must work on any web host and in any folder: use no addresses that start at the root, except those that Vite rewrites in `index.html`, and no server code. It may load nothing from other sites. Its Content Security Policy is in `build/page.ts`, and the development server does not apply it.
- `index.html` starts in the state that `src/map.ts` would give it, so that nothing moves while the script loads. Keep the two the same.
- The look is a Silk Road desert by day and an oasis by night. The colours are in `src/styles/base.css`, the picture in `src/scene.svg`. Its front dune has the colour of the page, so that they join. Don't use art from the game.
- Files that `scripts/` or `vite.config.ts` import need the `.ts` ending in their own imports, because Node runs them directly.
- Before you finish, run `npm run check`, then `npm run build && npm run test:e2e`.
- Commit, push and publish only when the user asks.
