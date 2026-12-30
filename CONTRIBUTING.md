# Contributing to Metro Drive Missions

Thanks for helping make a free browser driving game with no ads or accounts.

## Ground rules
- **Original work only.** No code, art, music, text, names or level layouts
  copied from Dr. Driving or any other game. Genre inspiration is fine;
  imitation is not.
- **Dependency-free.** Vanilla HTML/CSS/JS, Canvas 2D, no build step, no CDN,
  no external assets or fonts. If it needs `npm install`, it doesn't belong.
- **Local-first.** No accounts, servers, analytics or trackers. Saves stay in
  localStorage.
- **Logic in `js/core.js`, rendering in `js/game.js`.** Pure rules (physics,
  scoring, modes) go in core so they stay testable in Node.

## Workflow
1. Fork, branch, make your change.
2. Run `node tests/core.test.js` and `node --check js/game.js`.
3. Play it: open `index.html`, finish one mission of the mode you touched,
   on keyboard and (if you can) touch.
4. Open a PR describing what changed and how you tested it.

## Good first issues
Try an authored parking bay, a new landmark, or an accessibility improvement.
See the [development roadmap](docs/roadmap.md) for the larger work.
