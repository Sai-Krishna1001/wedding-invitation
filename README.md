# Vikram & Nila — An Andhra wedding in 3D

A cinematic, scroll-driven wedding invitation built as one continuous journey through a procedural Andhra Pradesh wedding world. A single persistent WebGL canvas carries the guest from a white-and-gold gopuram framed by two grand plantain trees and greeting elephants, through a pillared hall and flower-lined courtyard, to a kalyana mandapam, a flower-dressed feast table, a lamp-lit reply shrine and a temple tank under monsoon lightning, then out to a sangeet stage where seated guests watch the dancers and a live sannai melam.

![The white-and-gold gopuram between two plantain trees, with greeting elephants.](screenshots/andhra-gopuram.png)

## Run the prototype

There is no build step. Serve the folder with any static server:

```sh
python3 -m http.server 4173
```

Then open [http://localhost:4173](http://localhost:4173). Scroll to move the camera, or use the chapter rail on the right. Press `Ctrl+C` in the terminal to stop the server.

## What makes it modern

**Fourteen cinematic camera stops.** The hero and thirteen chapters each have their own eye, look-target, field of view and roll. Scroll position maps to a continuous camera path with damped easing, so the movement feels like a camera operator rather than a slideshow. Low angles, diagonal dolly moves, an aerial crane over the venue and a high descent to the tank keep the framing varied.

**A living Andhra world.** Everything is generated in code: the tiered gopuram and gateway, two grand plantain trees and a pair of caparisoned greeting elephants, a heart-shaped flock of birds wheeling overhead, carved pillar hall, gold-bordered invitation card, family scrolls, flower columns and processional petal paths, floral arches, marigold and jasmine garlands, hanging brass lamps, muggulu, scattered petals and lotus blossoms, the mandapam with its sacred fire, the flower-dressed feast table, the reply shrine and the temple tank with its lotuses. The wedding party is peopled too: a low-poly bride in wine-and-gold silk, a groom in an ivory sherwani and turban, guests along the hall, courtyard and feast, a seated sangeet audience, dancers moving continuously across the stage, and a sannai melam of nadaswaram and thavil players. The palette is white granite, gold, wine silk, marigold, turmeric and deep green.

**Weather and light.** The scene moves from a warm late afternoon to a blue monsoon night. Nine point lights — seven warm shrine lights and two animated sangeet lights — flicker over lamps and fires, while a glowing dance floor and colour-cycling LEDs turn the finale into a sangeet. A CSS lightning overlay and a matching scene-wide flash punctuate the dark, the sky gains stars and the stage gradient shifts as the guest descends, and the DJ booth's video wall and moving beams wake at the finale.

**Sound on by default.** A low, veena-like phrase and a soft courtyard drone accompany the journey from the first chapter, and the browser-built sangeet mix joins at the finale. Browsers hold audio until the first tap, click or key press, so the invitation shows sound as on and starts the music on that first gesture; the wave toggle mutes everything again at any point.

**A modern invitation shell.** A minimal interaction dock holds only the controls for the current moment, so the 3D world stays visible on every chapter. A slim chapter rail, a live progress bar, the stage label and Fraunces / Manrope / Gurajada typography keep the page readable without covering the world. On phones the dock becomes a bottom sheet and the rail moves under the header as a compact row of ticks. Very short landscape screens hide the rail and compact the sheet.

### Interactive moments

- **Muggulu** — add dots to the rice-flour pattern at the threshold.
- **Deepams** — light the five wishes at the muhurtham chapter.
- **Event cards** — flip Haldi, Sangeet and Muhurtham cards.
- **Story frames** — open a brass-framed gallery from the courtyard.
- **Venue mandapam** — rotate the little model left or right.
- **Feast** — dress the table with jasmine, marigold, rose, lotus, kanakambaram and tulasi.
- **Reply** — submit a sample RSVP (demo only, nothing leaves the browser).
- **Blessings** — add a wish and watch another lamp appear by the tank.
- **Sangeet** — at the finale, play the browser-built sangeet mix and watch the booth lights pulse in time.
- **Finale** — light the first lamp and start a wave across the courtyard, then let the DJ carry the night beyond the tank.

### Accessibility and performance

- Native buttons, links, form controls and dialog semantics with visible focus styles.
- A skip link, live status region and descriptive labels for the canvas and gallery.
- `prefers-reduced-motion` removes camera drift, lightning and long transitions.
- Device pixel ratio is capped and the canvas resizes with the viewport.
- A WebGL failure adds a readable fallback note instead of hiding the invitation.

## Screenshots

### The Gopuram

![A white-and-gold gopuram between two plantain trees, with greeting elephants and birds overhead.](screenshots/andhra-gopuram.png)

### The Kalyana Mandapam

![The mandapam with marigold garlands and the sacred fire.](screenshots/andhra-mandapam.png)

### The Temple Tank and the Sangeet

![The temple tank with lotuses, a seated audience on the ghat steps and the sangeet stage glowing beyond the water.](screenshots/andhra-tank.png)

## Project files

| File | Purpose |
| --- | --- |
| `index.html` | Page shell: hero, sticky stage, scene dock, rail, gallery dialog and footer. |
| `styles.css` | Modern Andhra visual system, interaction dock, lightning overlay, responsive layout. |
| `app.js` | Chapter copy, scroll-to-camera mapping, interactions, lightning scheduler, ambience and the sangeet audio engine. |
| `scene3d.js` | Raw WebGL renderer, procedural world, textured invitation panels and camera path. |
| `screenshots/` | Gallery frames captured from the current 3D scene. |

## Prototype notes

- The couple, families, menu and venue are sample content for a design prototype. Replace them with approved details before sharing.
- RSVP and blessings are browser-only demos; wire them to a server and validation before a real launch.
- The 3D world is procedural, so it needs no external model downloads. Google Fonts load from the network; the layout still reads with system fallbacks offline.
