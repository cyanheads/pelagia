<div align="center">
  <h1>pelagia</h1>
  <p><b>Guide a bioluminescent jellyfish through a WebGL ocean and play its tentacles with Web Audio.</b></p>
</div>

> [!NOTE]
> **Developer note** — Pelagia is a one-shot experiment with GPT-6.3 Astra : Extra High. A single prompt asked for the most “magical” and futuristic visual a browser could show. The model chose a jellyfish and built the whole instrument in about 20 minutes, including the WebGL shaders, swimming motion, synthesized audio, interface, tests and docs. No human edits or feedback went into the [original build](https://github.com/cyanheads/pelagia/tree/09aae8c3e8f0f1fd82ea452379028421906f3ea2).

---

![Moonveil with a translucent blue bell and glowing filaments](./preview.png)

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

Use a browser with WebGL 2. From a checkout with Bun and Node installed, run `bun install --frozen-lockfile` followed by `bun run build`. Open `dist/index.html` directly. The file includes the shaders, font and synthesizer and works offline.

| Command | Result |
|:---|:---|
| `bun run dev` | Local development at [127.0.0.1:5183](http://127.0.0.1:5183/) |
| `bun run check` | Strict TypeScript, Biome, motion tests and changelog consistency |
| `bun run build` | Standalone HTML |
| `bun run preview` | Serve the build on loopback |

## How it moves

Each strand samples older positions of the bell as it gets farther from the rim. The turn reaches the tips after the body changes course. The browser draws the back of the transparent bell first, then the tentacles, then the front of the bell. A final pass scatters the highlights through the surrounding water.

| Path | Role |
|:---|:---|
| `index.html`, `src/main.ts`, `src/ocean.css` | Controls, animation clock and browser events |
| `src/ocean/` | Motion, WebGL draws and GLSL shaders |
| `src/sound/` | Oscillators, panning and stereo reverb |
| `tests/ocean/` | Gesture and motion tests |
| `scripts/` | Standalone build and changelog generator |

See [CLAUDE.md](./CLAUDE.md) for editing and verification, and [CHANGELOG.md](./CHANGELOG.md) for releases. Cormorant Garamond is bundled under the SIL Open Font License 1.1.
