# Atlantic & Lunar

![The harbor, one hundred years from today](public/og.jpg)

A passenger rocket line that does not exist, set exactly one hundred years from whenever you open it. The page is one flight: scroll and you fly from New York harbor to a hotel on the Moon.

**Live:** https://lunar.evaakselrad.com

## What it does

- **Scroll is the timeline.** Every position on the page maps to a moment in the flight, so scrolling back un-launches the rocket, smoke included.
- **Launch** flies the whole trip for you in about a hundred seconds. Scroll, tap or press a key to take over.
- **The clock is real.** The headline is your next quarter hour, and the split-flap board runs off the same clock.
- **The ship opens up.** Five furnished decks, an elevator panel, and a robot called Walter.
- **The ticket is real too.** Passenger numbers come from one shared counter. Names never leave the browser.
- **The radio** is a small synthesised band: vibraphone, bass, brushes and a theremin.
- The menu is [Stage Menu](https://github.com/eva-akselrad/stage-menu).

Everything is geometry, shaders and Web Audio. There are no photographs, models, video or audio files.

## Run it

```
npm install
npm run dev        # the page, on http://127.0.0.1:5199 (tickets print as "Standby")
npm run preview    # the built site with the Worker, so numbers work
npm run deploy     # build and deploy to lunar.evaakselrad.com
```

`bench.html?t=9.3` in dev shows the scene alone at any point in the flight. Add `&q=low` to see what phones get.

## Where things are

| | |
|---|---|
| `src/scene/world.js` | The flight plan: camera, ship, light and lens keyframes on one timeline |
| `src/scene/core.js` | Palette, sky, haze, and `Kit`, which merges many small parts into one draw call |
| `src/scene/ship.js` | Hull paint, cutaway, the five decks, passengers, cars |
| `src/scene/city.js`, `space.js`, `sky.js`, `puffs.js` | Harbor, Earth and station and Moon, the skies, smoke and clouds |
| `src/ui/` | Departures board, ticket printer, radio |
| `src/worker.js` | `POST /api/passenger`, a rate-limited counter in a Durable Object |

To change the flight, edit the tracks at the top of `world.js`. To move a caption, change its `data-t` in `index.html`.

## Being considerate

Phones and integrated graphics get a lighter scene, and resolution drops automatically if frames run slow. With reduced motion switched on, the page cuts between still scenes. Without WebGL it falls back to a picture with readable captions.

## Credits

[three.js](https://threejs.org) (MIT). Science Gothic and Jost (SIL Open Font License, in `public/fonts`). Coastlines from Natural Earth via [world-atlas](https://github.com/topojson/world-atlas), public domain.
