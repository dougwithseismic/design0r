# The Foley bank

The shipped sound sprite is local. It combines new synthesized sounds with excerpts of three CC0 sound libraries. The generator trims, repitches, layers, filters and mixes each cue.

- [Squeak toy sounds by bart](https://opengameart.org/content/squeak-toy-sounds) for the duck, nose and window squeaks
- [Squish Sounds Effects by EZduzziteh](https://opengameart.org/content/squish-sounds-effects) for the pie, tomato and nose
- [8 wet squish, slurp impacts by Independent.nu, submitted by qubodup](https://opengameart.org/content/8-wet-squish-slurp-impacts) for splashes and crackles

The sounds are already built. To regenerate them, install NumPy, SciPy, SoundFile, and FFmpeg. Make a folder with the loose files squish_01.mp3, squishpop.mp3 and squishsplat_impact.mp3, a toy subfolder with the four WAV files from squeak_toy.zip, and the impsplat folder from independent_nu_ljudbank-wet_squish_slurp_impacts.7z. Run `python3 tools/audio/foley.py /path/to/that/folder` from the workspace. It writes the MP3 and its clip times together.

Run `python3 tools/audio/weather.py` from the workspace to synthesize the stereo rain bed and thunder roll. The live electric buzz, gull call and instrument sequencing are in `designer-hero/src/hero/sfx.ts`.
