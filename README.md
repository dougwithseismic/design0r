# design0r® — World's Okayest Designer

[Play the live portfolio](https://design0r.withseismic.com/)

[![The clay designer, his seagull, and three highly questionable ways to give feedback](docs/preview.webp)](https://design0r.withseismic.com/)

Drag across **DESIGNER** to play an octave. Tap the white cloud on the right, then the angry one. If you have client feedback, throw a tomato, a pie, or a rubber duck. On the third revision, he gets a turn.

## Run locally

Tested with Node.js 22.21.1 and pnpm 11.25.0. The art, fonts and effects ship with the project. Spoken lines use a voice from your browser.

```sh
cd designer-hero
pnpm install --frozen-lockfile
pnpm dev
```

Run `pnpm build` inside `designer-hero` to produce the static site in `dist/`. Use `pnpm preview` to check the build.

## Behind the scenes

- [The interactive page](designer-hero/src/hero/Hero.tsx) coordinates the puppet, weather, flybys and return pie.
- [Artwork and prompts](designer-hero/ARTWORK.md) show how the original sketch became a cast of transparent clay cutouts.
- [Sound design](designer-hero/src/hero/sfx.ts) combines Web Audio synthesis with a [credited Foley bank](tools/audio/SOURCES.md).
- [Browser checks](designer-hero/README.md#browser-check) cover the desktop and phone layouts, sound controls and reduced motion.
- [Recording](tools/video/record.mjs) and [editing](tools/video/montage.py) use Chrome, Playwright, FFmpeg and macOS speech to make a 5:4 montage.
