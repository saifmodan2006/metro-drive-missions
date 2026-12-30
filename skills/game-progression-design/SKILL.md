---
name: game-progression-design
description: Use when designing retention for a small game — chapters, stars, XP levels, achievements, daily challenges and best-time records without a server.
---

# Game Progression Design (Local-First)

No backend, no accounts: everything derives from localStorage + the date.

## Layers that stack
1. **Mission stars (1-3)**: finish / clean / fast. Replay value comes from
   the gap between earned and possible — show both on the map card.
2. **Chapters**: group levels (8 per chapter) with per-chapter star totals
   so progress feels like a journey, not a list.
3. **Coins -> garage**: cars, paint, upgrades. Price the first unlock
   within ~3 missions; the flagship is a long-term goal.
4. **Driver XP/level**: XP from every finish (even Free Roam), level curve
   `need = 100 * level`, profile bar on home. Levels never gate content —
   they only celebrate.
5. **Achievements (12)**: mix skill (3-star, clean sheet), collection
   (own 3 cars), exploration (roam 2 km) and habit (daily). Toast on
   unlock, list on results, grid screen with locked/unlocked states.
6. **Daily challenge**: hash the date string (FNV) into a seeded RNG, pick
   a level + modifier (night/rain/dusk/storm) + bonus. Same for everyone
   that day, zero server, bonus paid once per date.
7. **Best times**: per-level record shown on map + briefing; "New best
   time!" on results turns replays into time trials.

## Rules
- Never punish: red-light violations cost seconds and cap stars, they do
  not fail the run. Free Roam repairs instead of wrecking.
- Migrate saves forward: merge defaults over stored JSON so new fields
  never wipe old progress.
- Every reward is visible before it is earned (locked cards, prices,
  achievement descriptions) — goals you can see are goals you chase.
