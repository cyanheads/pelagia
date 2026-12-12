<div align="center">
  <h1>Pelagia</h1>
  <p><b>Guide a bioluminescent jellyfish through a WebGL ocean and play its tentacles with Web Audio.</b></p>
  <p><a href="https://pelagia.caseyjhand.com/"><strong>Play at pelagia.caseyjhand.com ↗</strong></a></p>
</div>

> [!NOTE]
> **Developer note** — Pelagia is a one-shot experiment with GPT-6.3 Astra : Extra High. A single prompt asked for the most “magical” and futuristic visual a browser could show. The model chose a jellyfish and built the whole instrument in about 20 minutes, including the WebGL shaders, swimming motion, synthesized audio, interface, tests and docs. No human edits or feedback went into the [original build](https://github.com/cyanheads/pelagia/tree/09aae8c3e8f0f1fd82ea452379028421906f3ea2).

---

[![Moonveil with a translucent blue bell and glowing filaments](./preview.png)](https://pelagia.caseyjhand.com/)

## Play

Turn on sound, then draw a slow figure eight. Move up to play higher notes and sideways to pan them. Hold until the plankton spirals inward, then let go. The longer the hold, the more notes ring out.

| Action | Control |
|:---|:---|
| Guide the bell | Move the pointer or drag a finger |
| Charge and release a pulse | Hold the pointer, touch or Space |
| Switch between Moonveil, Solstice, Orchid and Halcyon | ← / → or the four marks beside the arrows |
| Toggle sound | M |
| Save a PNG of the water without controls | S |
| Hide or show controls | H |
| Toggle fullscreen where available | F |
| Pause or resume swimming | Open the information panel |

Sound starts off. With reduced motion enabled, the water starts still. A deliberate pulse plays once and settles.

## Run

Open [pelagia.caseyjhand.com](https://pelagia.caseyjhand.com/) in a browser with WebGL 2. The browser synthesizes all sound locally. It never requests microphone access.

To build a copy with Bun 1.4.5 and Node 26.14.0, run the following from a checkout.

```sh
bun install --frozen-lockfile
bun run build
```

Open `dist/index.html` directly. The file includes the shaders, font and synthesizer and works offline.

| Command | Result |
|:---|:---|
| `bun run dev` | Local development at [127.0.0.1:5183](http://127.0.0.1:5183/) |
| `bun run check` | Strict TypeScript, Biome, motion and resolution tests, and changelog consistency |
| `bun run build` | Standalone HTML, sharing image and Cloudflare headers in `dist/` |
| `bun run preview` | Serve the built site locally with Wrangler and the production headers |

## How it moves

Each strand samples older positions of the bell as it gets farther from the rim. The turn reaches the tips after the body changes course. The browser draws the back of the transparent bell first, then the tentacles, then the front of the bell. A final pass scatters the highlights through the surrounding water.

| Path | Role |
|:---|:---|
| `index.html`, `src/main.ts`, `src/ocean.css` | Controls, animation clock and browser events |
| `src/ocean/` | Motion, WebGL draws and GLSL shaders |
| `src/ocean/resolution.ts` | Adjusts canvas resolution when frames slow down and restores detail as the GPU catches up |
| `src/sound/` | Oscillators, panning and stereo reverb |
| `tests/ocean/` | Gesture, motion and adaptive resolution tests |
| `scripts/` | Standalone build and changelog generator |

## Hosting

Pelagia runs on Cloudflare Workers Static Assets. The build hashes the inline script and stylesheet for the Content Security Policy. Rebuild after editing the page so the hashes stay in sync.

For a fork, change the Worker name and custom domain in [wrangler.jsonc](./wrangler.jsonc) and update the URLs in [index.html](./index.html) and [package.json](./package.json). Authenticate with Wrangler, then run `bun run deploy` to check, rebuild and upload the site. Pushing to GitHub alone leaves the live site unchanged.

See [CLAUDE.md](./CLAUDE.md) for editing and verification, and [CHANGELOG.md](./CHANGELOG.md) for releases. Cormorant Garamond is bundled under the SIL Open Font License 1.1.
