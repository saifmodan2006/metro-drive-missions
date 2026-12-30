# Metro Drive Missions

**A top-down city driving game you can play in your browser.** Park in tight bays,
drift around corners, and learn the fastest route through traffic. Play 24 missions
across three chapters, try the Daily Challenge, or explore the city in Free Roam.

[Play the live game](https://saifmodan2006.github.io/metro-drive-missions/) · [Development roadmap](docs/roadmap.md) · [Changelog](CHANGELOG.md) · [Share playtest feedback](https://github.com/saifmodan2006/metro-drive-missions/issues/new?template=playtest.md)

![First Park with the new overhead City Hatch and live keyboard feedback](docs/gameplay-v4.3.1.jpg)

## What's new in v4.3.1

- **Reliable controls.** WASD and arrow keys can overlap without cancelling each other. Braking takes priority over acceleration, and pausing clears held controls. On phones, keep the accelerator pressed while dragging the wheel.
- **New cars in gameplay.** All six models have original, photoreal-style overhead sprites. The same art appears in the garage paint preview, with working brake lights, reverse lights, and headlight glow in play.
- **A closer driving view.** The camera starts closer to the car. Press **C** to cycle through three distances. Use **G** or the dashboard gear button to switch between drive and reverse.

## What's new in v4.3.0

- **Electric Tour.** Borrow the Volt EV from your first visit. Brake to recover some energy, park at charging stops, and earn coins by discovering West Market, Metro Gardens, and East Overlook.
- **Full-city navigation.** Open the city map in Electric Tour or Free Roam, choose a destination, and follow the route on your minimap.
- **More consistent traffic.** Cars brake for traffic ahead in their lane. Signal timing repeats on retry, and a fixed simulation step keeps handling consistent across typical refresh rates.
- **Campaign shortcut.** Jump to your next unfinished mission from Home. Daily performances keep their own rewards and stay out of campaign best times.

![Electric Tour city map showing three landmark pins, three chargers, and the route to Central Depot](docs/city-map.jpg)

The garage pairs licensed real-car photographs with six original top-down sprites. Preview your paint on the driving model and watch the body lean into turns. Rain extends braking distance, and reduced-motion settings tone down camera motion.

## Drive

| Action | Keyboard |
| --- | --- |
| Accelerate, brake, and steer | WASD or arrow keys |
| Change between Drive and Reverse | G |
| Handbrake and nitro | Space and Shift |
| Horn and camera zoom | H and C |
| City map in Free Roam and Electric Tour | M or the map button |
| Pause and retry | P or Esc, and R |

On mobile, use the pedals with steering buttons or choose the drag wheel in Settings.

| Mission | Objective |
| --- | --- |
| Parking | Stop fully inside the bay, aligned with the markings |
| Speed and Highway | Clear each checkpoint before time runs out |
| Drift | Build the drift meter and reach the finish |
| Fuel Saver | Coast between checkpoints to conserve fuel |
| VIP Smooth | Keep your passenger comfortable |
| Slalom | Pass through every gate in order |
| Delivery | Reach every drop-off |
| Free Roam and Daily | Explore at your own pace or try a date-seeded challenge |
| Electric Tour | Manage your charge and discover three city landmarks |

Earn stars, coins, XP and achievements. Spend coins on cars and upgrades. Your
progress and settings save in your browser. There are no accounts or ads.

## Run locally

Clone this repository and open `index.html`. The game has no runtime dependencies
or build step. To serve it over HTTP, run `python -m http.server 8000` and open
[localhost:8000](http://localhost:8000).

Run the core tests with `node tests/core.test.js`. [GitHub Actions](https://github.com/saifmodan2006/metro-drive-missions/actions/workflows/checks.yml) runs the same tests on pushes and pull requests.

| File | Role |
| --- | --- |
| `index.html` and `css/style.css` | Menus, dashboard, and responsive controls |
| `js/core.js` | Driving, traffic, routing, mission data, and scoring |
| `js/game.js` | Drawing, input, audio, saves, and screen wiring |
| `js/car-art.js` and `js/photos.js` | Road textures, colour grading, and licensed menu photography |
| `js/vehicle-sprites.js` | Embedded overhead vehicle art for offline play |
| `tests/core.test.js` | Game logic and release checks |

See the [contributing guide](CONTRIBUTING.md), [project skills](skills/), and
[design notes](docs/design-notes.md). When releasing, update the version in
`js/core.js` and `index.html`, including every CSS and JS cache-busting query.

The code and original artwork are [MIT licensed](LICENSE). The menu photographs
carry separate Creative Commons licences. See [photo credits](docs/credits.md).
