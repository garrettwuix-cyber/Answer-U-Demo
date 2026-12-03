#!/usr/bin/env python3
"""Render tools/promo-scene.html to assets/answer-u-promo.mp4.

This produces the stand-in promo that plays in the How it works hero. To use your own
video instead, replace assets/answer-u-promo.mp4 with your file (keep the name, H.264 MP4).

Requires: Python playwright, Google Chrome (or Chromium), ffmpeg.
Run from the project root:  python3 tools/make-promo.py
"""
import pathlib
import shutil
import subprocess
import sys
import tempfile

from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
SCENE = ROOT / "tools" / "promo-scene.html"
OUT = ROOT / "assets" / "answer-u-promo.mp4"
FPS, DUR = 24, 12
W, H = 1440, 540

chrome = shutil.which("google-chrome") or shutil.which("chromium") or shutil.which("chromium-browser")
if not chrome:
    sys.exit("Chrome/Chromium not found")

with tempfile.TemporaryDirectory() as tmp, sync_playwright() as p:
    browser = p.chromium.launch(executable_path=chrome, args=["--no-sandbox"])
    page = browser.new_page(viewport={"width": W, "height": H})
    page.goto(SCENE.as_uri())
    page.wait_for_function("document.fonts.ready.then(() => true)")
    page.evaluate("Promise.all(Array.from(document.images).map(i => i.decode()))")
    frames = FPS * DUR
    for n in range(frames):
        page.evaluate(f"setT({n / FPS})")
        page.screenshot(path=f"{tmp}/f{n:04d}.jpg", type="jpeg", quality=90)
    browser.close()
    subprocess.run(
        [
            "ffmpeg", "-y", "-loglevel", "error", "-framerate", str(FPS), "-i", f"{tmp}/f%04d.jpg",
            "-c:v", "libx264", "-preset", "veryfast", "-crf", "24", "-pix_fmt", "yuv420p",
            "-movflags", "+faststart", "-an", str(OUT),
        ],
        check=True,
    )
print("wrote", OUT, OUT.stat().st_size // 1024, "KB")
