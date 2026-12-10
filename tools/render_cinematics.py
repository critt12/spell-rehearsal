#!/usr/bin/env python3
"""Render the campaign's original motion-illustrated cutscenes to H.264 MP4."""
import argparse
import base64
import hashlib
import json
from pathlib import Path
import math
import random
import re
import shutil
import subprocess
import tempfile

from PIL import Image, ImageDraw

WIDTH, HEIGHT, FPS, SECONDS = 480, 270, 20, 4
ROOT = Path(__file__).resolve().parents[1]


def mix(a, b, amount):
    return tuple(round(x + (y - x) * amount) for x, y in zip(a, b))


def prepare_scene(scene):
    sky, moon, land = (tuple(scene[key]) for key in ("sky", "moon", "land"))
    backdrop = Image.new("RGB", (WIDTH, HEIGHT))
    brush = ImageDraw.Draw(backdrop)
    for y in range(HEIGHT):
        color = mix((8, 15, 24), sky, min(1, y / 180))
        brush.line((0, y, WIDTH, y), fill=color)
    for ring in range(65, 10, -1):
        color = mix(sky, moon, (1 - ring / 70) ** 3 * 0.85)
        brush.ellipse((348-ring, 78-ring, 348+ring, 78+ring), fill=color)
    brush.ellipse((334, 64, 362, 92), fill=moon)
    rng = random.Random(scene["id"])
    silhouettes = [
        (x, rng.randrange(35, 108), rng.randrange(4, 14))
        for x in range(-24, WIDTH + 50, 12)
    ]
    sparks = [(rng.randrange(WIDTH), rng.randrange(130, HEIGHT), rng.random()) for _ in range(27)]
    return backdrop, land, moon, silhouettes, sparks


def render_frame(scene, assets, frame_number):
    backdrop, land, moon, silhouettes, sparks = assets
    time = frame_number / FPS
    terrain = scene["terrain"]
    image = backdrop.copy()
    brush = ImageDraw.Draw(image)
    for layer in range(3):
        shift = time * (3 + layer * 5)
        horizon = 120 + layer * 24
        color = mix(land, (5, 10, 17), layer * 0.31)
        ridge = [(x, horizon + 13 * math.sin((x + shift) / 47 + layer)
                  + 5 * math.sin(x / 18 + layer)) for x in range(0, WIDTH + 9, 8)]
        brush.polygon(ridge + [(WIDTH, HEIGHT), (0, HEIGHT)], fill=color)
        for x, height, width in silhouettes:
            x = x - shift
            floor = horizon + 12 * math.sin((x + shift) / 47 + layer)
            if terrain == "forest":
                brush.rectangle((x - 1, floor - 12, x + 1, floor + 15), fill=color)
                for tier in (0, 1, 2):
                    peak = floor - height / (2.3 - layer * .35) + tier * 10
                    span = width * (1 + tier * .16)
                    brush.polygon([(x, peak), (x-span, peak+29), (x+span, peak+29)], fill=color)
            elif terrain == "crown" and int(x + shift) % 5 == 1:
                brush.polygon([(x-width, floor+5), (x, floor-height*.52), (x+width, floor+5)], fill=color)
    if terrain == "mire":
        for j in range(14):
            y = 166 + j*6
            x = int(251 + 37 * math.sin(j * 3.6 + time))
            brush.line((x-15-j*2, y, x+14+j*2, y), fill=mix(land, moon, .1 + .08 * math.sin(j + time)), width=2)
    else:
        brush.polygon([(235, 154), (248, 154), (288, HEIGHT), (118, HEIGHT)],
                      fill=mix(land, moon, .17 if scene["id"] == "home" else .09))
    for x, y, pulse in sparks:
        if scene["id"] == "home" or pulse > .58:
            bright = (math.sin(time * 2 + pulse * 11) + 1) * .24 + .18
            sx, sy = (x + time * 8) % WIDTH, y - time * (6 + pulse * 8)
            brush.ellipse((sx, sy, sx+2, sy+2), fill=mix(land, moon, bright))
    fade = min(1, frame_number / 12, (SECONDS * FPS - frame_number) / 9)
    return Image.blend(Image.new("RGB", image.size), image, fade)


def render(scene, out):
    out.mkdir(parents=True, exist_ok=True)
    assets = prepare_scene(scene)
    with tempfile.TemporaryDirectory(dir=out) as temporary:
        video = Path(temporary) / "scene.mp4"
        command = ["ffmpeg", "-nostdin", "-loglevel", "error", "-f", "rawvideo",
                   "-pixel_format", "rgb24", "-video_size", f"{WIDTH}x{HEIGHT}",
                   "-framerate", str(FPS), "-i", "-", "-an", "-c:v", "libx264",
                   "-preset", "fast", "-crf", "25", "-pix_fmt", "yuv420p",
                   "-movflags", "+faststart", str(video)]
        with subprocess.Popen(command, stdin=subprocess.PIPE) as encoder:
            try:
                for frame in range(SECONDS * FPS):
                    encoder.stdin.write(render_frame(scene, assets, frame).tobytes())
            finally:
                encoder.stdin.close()
            if encoder.wait() != 0:
                raise RuntimeError(f"FFmpeg could not encode {scene['id']}")
        video.replace(out / f"{scene['id']}.mp4")


def sync_player(scenes):
    page = ROOT / "index.html"
    html = page.read_text()
    metadata = {scene["id"]: {key: scene[key] for key in ("title", "caption")} for scene in scenes}
    html, matches = re.subn(r"(/\* cutscene-metadata:start \*/) .*? (/\* cutscene-metadata:end \*/)",
                            lambda match: f"{match[1]} {json.dumps(metadata, ensure_ascii=True)} {match[2]}", html)
    if matches != 1:
        raise ValueError("Expected exactly one cutscene metadata block in index.html")
    script = re.search(r"<script>(.*?)</script>", html, re.S)[1]
    digest = base64.b64encode(hashlib.sha256(script.encode()).digest()).decode()
    html = re.sub(r"script-src 'sha256-[^']+'", f"script-src 'sha256-{digest}'", html)
    page.write_text(html)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--scene", help="Render a single scene ID from the manifest.")
    parser.add_argument("--output", type=Path, default=ROOT / "media")
    parser.add_argument("--sync-player", action="store_true", help="Sync scene titles and captions into the player.")
    args = parser.parse_args()
    if not shutil.which("ffmpeg"):
        parser.error("FFmpeg with libx264 is required.")
    scenes = json.loads((ROOT / "tools" / "cinematics.json").read_text())
    selected = [scene for scene in scenes if not args.scene or scene["id"] == args.scene]
    if not selected:
        parser.error(f"Unknown scene {args.scene}")
    for scene in selected:
        render(scene, args.output)
    if args.sync_player:
        sync_player(scenes)


if __name__ == "__main__":
    main()
