# design0r®

An interactive, single-screen parody portfolio built with React, TypeScript and Vite. All art and fonts ship with the project. Web Audio mixes local Foley samples, synthesized stereo rain and thunder, pitched musical cues and a live electric buzz. See [the audio credits](../tools/audio/SOURCES.md). Spoken lines use whichever English voice the browser provides.

## Run locally

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Use `pnpm build` for the static site in `dist/`, `pnpm preview` to serve that build, and `pnpm lint` for Oxlint.

## Explore

- Click the upper-right white cloud to give him his own rainstorm. Click the angry cloud to see six lightning reactions. The sun brings his color back. Tap the sun to replay, or press Escape to return to clear skies.
- Tap the seagull or wait for a surprise flyby. Drag across DESIGNER to play an octave.
- Tap the designer's face or throw something under **Give feedback**. Each prop has its own sound, animation, and rotating punchlines. After three throws, the designer returns the favor. Wipe the pie away with the sponge or choose Clean up. Use the invoice to see the running tally or ask for another pie.
- Click the logo for lights out. Click anywhere or press Escape to return.
- Print the parody résumé, play one of three Spotifi singles, or save a shot from Photos. The original drawing is the last photo.
- Click the yellow sticker to make a pretend job offer. This is a local gag. It sends nothing and collects no contact details.
- Use **Sound** to silence effects and speech. The landing page honors the system's reduced-motion preference.

## Editing

[Content](src/hero/content.ts) contains the punchlines. [Poster](src/hero/Poster.tsx) contains the headline and margin notes, and [Overlay](src/hero/Overlay.tsx) contains the portfolio panels. [Artwork](ARTWORK.md) lists the assets and prompts. The eye coordinates in [Puppet](src/hero/Puppet.tsx) and [the stylesheet](src/hero/hero.css) use the neutral portrait as their reference.

## Browser check

With Chrome installed and Vite running, run the following from the app directory. The script checks both weather stages, the six poses, a flyby, the return pie, wiping, the invoice, throwing, mute, keyboard dismissal, keyboard focus, media controls, print, photo downloads, and reduced motion. The optional second argument is a directory for screenshots.

```sh
(cd ../tools/video && npm install --no-package-lock)
node ../tools/video/verify.mjs http://127.0.0.1:5173 /tmp/design0r-check
```
