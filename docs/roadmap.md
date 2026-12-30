# Development roadmap

Metro Drive Missions has a complete arcade campaign, local progression and a photo-led menu. The biggest opportunity is to make each drive easier to read and each car feel different. Keep the current 2D city as the playable baseline for that work.

## What the audit found

| Area | Current state | Next improvement |
| --- | --- | --- |
| Handling | Vehicle stats change acceleration, speed and grip. Most cars use the same turning and collision rules. | Test weight transfer and progressive grip loss on two contrasting cars before tuning the whole garage. |
| Cars and animation | Six top-down silhouettes, steerable wheels, brake lights and a garage paint preview. | Build on the new lean and pitch animations with articulated suspension and moving contact shadows. |
| City and traffic | Procedural grid, scripted traffic routes, signals and street lights. | Build a signature district and give traffic explicit lanes, following distance and turn paths. |
| Missions | 24 routes with varied objectives. Some types still share the same checkpoint mechanic. | Make deliveries require a stop at the curb and move slalom gates across the lane. Give parking missions dedicated bays outside through lanes. |
| Presentation | Licensed photos in menus and Canvas cars in gameplay. HUD and touch controls share a crowded screen. | Refine small-screen priorities with captures from real touch devices and add an in-mission tutorial. |
| Architecture | Pure logic is testable in Core. Rendering, input, audio, saves and menus share a single browser script. | Split modules as features touch them. Add repeatable browser checks for a complete mission, mobile input, and upgrades. |

## Priority 1 · Make the first drive feel good

- [x] Different car silhouettes and an in-game paint preview.
- [x] Minimap routes, full-car parking checks, and weather that changes braking.
- [x] Keep the touch accelerator and brake on screen in portrait.
- [x] Use a fixed simulation step and a session clock so handling and signals repeat on retry.
- [x] Give traffic following distance and visible brake lights.
- [ ] Use oriented vehicle contact shapes for car-to-car and building collisions. Verify bumper and side impacts separately.
- [ ] Start First Park in a quiet practice area and teach braking, reversing and parking with on-screen prompts.
- [ ] Record frame time on a low-end phone in dense night rain before raising the graphical detail.

## Priority 2 · Give the city and the garage character

- [x] Add a full-city route picker and a Volt EV tour with charging and landmark discoveries.
- [ ] Build one authored waterfront or market district with turns, landmarks and parking bays a player can recognize from the minimap.
- [ ] Prototype body roll, suspension movement, tyre marks and wet-road reflections in that district.
- [ ] Give hatch, coupe and truck distinct low-speed turning, braking distances and grip recovery.
- [ ] Turn Delivery and Slalom into distinct driving tasks with curb stops and offset gates.
- [ ] Add a local best-run ghost tied to mission, conditions, vehicle and physics version.

## Priority 3 · Make releases and local progress easier to manage

- [ ] Add a save export and import flow with validation and compatibility tests.
- [ ] Add an installable web app and verify that offline updates pick up the new build.
- [ ] Capture matching desktop and mobile footage for the README and release notes.
- [ ] Prototype one 3D city block before considering a renderer change. Compare cockpit visibility, touch controls, frame time and asset production effort with the 2D game.

## What to learn from players

- **First drive:** Can players complete First Park without opening the help screen? Ask where they looked when trying to reverse or line up.
- **Return visits:** Ask players what they chose next after a first win. Short missions, collecting stars, and Daily Challenges give them different reasons to return.
- **Exploration:** Ask which landmarks they remember and whether they could reach a charger without help. Use that feedback to choose the first district to rebuild.

The game stays local-first. Gather optional playtest feedback in GitHub Issues and record the device, controls, and mission when diagnosing a problem.
