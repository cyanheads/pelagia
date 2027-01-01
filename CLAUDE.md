# pelagia

**Visibility:** public
**GitHub Issues:** yes — run `gh issue list` before starting; file what you don't fix
**Releases:** yes — version bump, dated changelog, annotated tag, GitHub Release
**Gate:** `bun run check`
**Ships to:** pelagia.caseyjhand.com, with `bun run deploy`, only on request

Interactive jellyfish rendered by WebGL 2 at [pelagia.caseyjhand.com](https://pelagia.caseyjhand.com/). The browser runs the whole instrument. See [README.md](README.md) for controls.

## Stack and gate

Use Bun, strict TypeScript, Vite, Biome and Vitest. Run `bun run check` and `bun run build` before handing off. Use `bun run dev` for the loopback Vite server. Reload after changing a shader.

## Editing the scene

- `src/main.ts` owns the frame clock, browser lifecycle, shortcuts and pointer capture. Keep Web Audio opt-in and honor reduced motion.
- `src/ocean/motion.ts` integrates the bell pose and the delay along the tentacles. Lengths are in bell radii, positive Y is up, and time is in seconds.
- `src/ocean/resolution.ts` controls drawing buffer size from frame timing. Use the CSS viewport dimensions for motion and pointer input so changing resolution leaves the pose alone.
- `src/ocean/render.ts` binds uniforms and issues draws. Keep array sizes aligned with `src/ocean/common.glsl` and `src/ocean/motes.vert`. The vertex and fragment files share the common shader header. Each surface vertex shader also gets `src/ocean/mesh.glsl`.
- To add a lifeform, add a row to `species` in `src/ocean/motion.ts`. Shape components control height, width, frills and twist. Update the initial label in `index.html` if the first entry changes.
- `src/sound/instrument.ts` uses a shared tonic for the sustained voices and the plucked notes.

## Verification

- For shader or layout changes check a portrait and a landscape view with WebGL enabled, including charge and release. TypeScript cannot check GLSL.
- `scripts/build.ts` creates `dist/index.html`. Open it via `file://` to check that the font, shaders and icon all travel with it.
- Change the per-version file under `changelog/`, then run `bun run changelog:build`. The root index is generated.

## Publishing

This repository is public. Keep credentials and local settings out of tracked files. Commit verified work to main and push to origin.

Deploy only on request. Run `bun run preview` after building to check the generated security headers locally. `bun run deploy` runs the gate and build, then publishes `dist/` to the custom domain in `wrangler.jsonc`. Verify the live HTML and sharing image against the build. Keep the Worker static and the inline script and style hashes synchronized with the HTML.
