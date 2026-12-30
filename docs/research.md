# Research: the mission-driving genre and Dr. Driving

Metro Drive Missions is an **original** game inspired by the *genre* of short,
mission-based city driving games. It copies no code, art, music, text, level
layouts, name or trademark from any existing game. This note records what the
public sources say about the best-known example of the genre, and how this
project differs and improves on the formula.

## The reference game (public facts)

- **Dr. Driving** by **SUD Inc.**, Google Play package `com.ansangha.drdriving`.
  Saif asked for it to be checked in the Play Store (2026-12-30). Public
  listings/guides checked that day report: free with ads and in-app purchases,
  500M+ downloads, around 4.2-4.3 stars, on the store since June 2013,
  version 1.73 updated 25 August 2025, roughly 15 MB, Android 6.0+.
- It is **not** a doctor/ambulance game despite the name: it is a city driving
  simulator built around short, score-based missions in live traffic, where
  careful driving earns more than raw speed and a small crash spoils a run.
- **Mission types** reported across sources: speed parking (reach and park in
  a marked bay), speed (finish line with turns), highway (straight, weave
  through traffic), drift (fill a meter sliding through corners), fuel
  efficiency (finish on a nearly empty tank by driving gently), VIP escort
  (smooth driving so the passenger stays comfortable), plus lane-change,
  broken-brake and truck missions.
- **Controls**: on-screen steering wheel (or tilt), accelerator/brake pedals,
  gear selector (drive/reverse), indicators and mirrors, multiple camera
  views; an overhead navigation arrow guides parking missions.
- **Progression**: coins (and rarer gold) from missions buy cars and upgrades;
  fuel/repair timers and ads gate repeated attempts in the free version;
  online multiplayer via a Google account sits alongside offline solo missions.

Sources checked 2026-12-30 (public web; ratings/installs change over time):
Google Play listing data as reported by
[gamesupdate.drdriving.in](https://gamesupdate.drdriving.in/dr-driving-game-guide/)
(Play India listing checked 21 Dec 2026: SUD Inc., free, 4.2, 500M+, ads/IAP),
[drdriving.com.co](https://drdriving.com.co/) (Play listing checked 8 Nov 2026:
v1.73, package `com.ansangha.drdriving`, mission list, controls),
[apkfilehub.net](https://apkfilehub.net/dr-driving/) (v1.73, ~14.71 MB,
mission descriptions), [mobilegames.fandom.com](https://mobilegames.fandom.com/wiki/Dr._Driving)
(VIP/speed-parking/speed/highway/drift/fuel rules),
[gamesindigo.com](https://www.gamesindigo.com/2026/12/dr-driving-android-guide-missions-cars.html)
(fines, damage bills, coins/gold, control layouts, camera views).

## What Metro Drive Missions keeps (the genre formula)

- Short missions, one clear win condition each, in a traffic-filled city.
- Six mission types in the same spirit: **Parking, Speed, Drift, Fuel Saver,
  Highway, VIP Smooth**.
- Wheel-and-pedals feel translated to keyboard + on-screen touch pedals,
  a D/R gear toggle, handbrake, guide arrow, coins, cars and upgrades.

## What it improves / does differently

- **No ads, no timers, no IAP, no account.** Retry instantly, forever, free —
  the whole game is MIT-licensed open source.
- **Runs anywhere**: one static page (Canvas 2D, zero dependencies), desktop
  and mobile browser, works from `file://` and offline; progress in
  localStorage, nothing uploaded.
- **A real mission map**: 15 missions with unlocks and a 1-3 star rating
  (finish / clean / fast) so replaying for perfection is the progression,
  not grinding currency.
- **Readable feedback**: minimap, distance guide arrow, live meter per mode
  (drift seconds, fuel %, passenger comfort %, parking alignment hints),
  damage bar, speedometer, toasts that explain *why* you failed.
- **Garage with meaning**: 4 distinct vehicles (hatch, sedan, drift coupe,
  cargo truck), paint colours, and engine/tyres/armour upgrades that change
  handling, not just looks.
- **Original everything**: name, city layout, art (drawn in code), sounds
  (synthesised with WebAudio), mission briefs and code are all new.

## Honest limits

Top-down 2D instead of a 3D cockpit, no online multiplayer, no tilt steering.
Those are deliberate scope choices for a dependency-free browser game; see the
README roadmap.
