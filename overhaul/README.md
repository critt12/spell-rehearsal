# Wanderfull visual development build

This preview keeps the Lantern Trail quest, bridge interaction, camera input, and combat logic from the current game. It replaces the terrain and riverbank, bridge, and keeper's waystation with three authored GLBs. An original generated matte painting provides the far horizon. The foreground and route are walkable geometry.

## Review views

- Ridge spawn looking north across the valley.
- Near bridge deck looking toward the open crossing.
- Beside the waystation door and window.

WebGL shows the material atlas and animated water. The Canvas compatibility view loads the same meshes with simpler shading. It does not meet the graphical acceptance target. The HUD identifies the renderer in use.

## Rebuild the assets

Run `python3 tools/build_wanderfull_assets.py` from the repository root with Pillow installed. The three GLBs import into Blender. The renderer intentionally accepts the controlled glTF layout produced by this build script. The scene uses existing positions and collision on the central route. The distant painting is a separate WebP.

## Playable scope

Launch via `overhaul/` on the Pages site. The original game is at the site root. This iteration shares the existing save schema with the original game. Coarse foliage and wolf art are still in development.
