# The Lost Lantern

An iPad spellcasting campaign. The released site ships four original motion-illustrated MP4 cutscenes. The chapter starts use `trail`, `mire`, and `crown`, and the ending uses `home`. Campaign progress is saved before the cutscene opens.

## Produce or replace a cinematic

1. Install Python 3, Pillow, and FFmpeg with the libx264 encoder.
2. Edit the scene entry in `tools/cinematics.json`. Each entry defines a clip ID, title, caption, color palette and terrain. The renderer creates the camera movement, layered backgrounds, lighting and particles.
3. Run `python3 tools/render_cinematics.py --sync-player` to render all clips and update the titles and captions used by the game. Run with `--scene mire` to render just the Mire clip. Run from the repository root or pass the script's full path.
4. To replace a clip with a custom production, export it as MP4, H.264, yuv420p, progressive-download ready (FFmpeg `-movflags +faststart`) and use its existing filename under `media/`. Keep the caption sufficient to follow the scene without sound. The current prototype plays muted. Commit the clip and any associated metadata change together.

The cutscene player supports skip, end-to-continue and a caption fallback if playback is unavailable. It honors reduced motion. It pauses when the page is hidden and releases the casting camera before opening a cutscene.
