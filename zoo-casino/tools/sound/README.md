# Sound effects

`build.py` mixes every cue and writes `dist/sound-foley.mp3`, `dist/sound-show.mp3` and
`dist/sound-map.mjs`. `kit.py` holds the tools: recordings, the band, crowd voices, room, limiter.

Needs: `ffmpeg`, `fluidsynth`, the FluidR3 GM soundfont, the Sonic Pi samples, and Python with
`numpy scipy soundfile librosa mido pedalboard`. Set `SND` to a folder holding the unpacked npm
packages named in `dist/SOUND-CREDITS.txt` (each as `<name>/package/`).

    SND=/path/to/packages python build.py ../../dist [folder for single wav files]

The band plays in C, the key of `midnight.mp3`. Levels are set by what is left above 300 Hz,
so that a cue is as loud on a telephone as it is meant to be.
