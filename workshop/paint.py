"""Bake original illustrated material maps. Works offline with the QA Chromium."""

from base64 import b64decode
from pathlib import Path
import os, subprocess
from playwright.sync_api import sync_playwright

Path(".run").mkdir(exist_ok=True)
subprocess.run(
    [
        "node_modules/.bin/esbuild",
        "workshop/paint.js",
        "--bundle",
        "--outfile=.run/bake.js",
    ],
    check=True,
)
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.getenv("CHROMIUM") or None)
    page = browser.new_page()
    page.add_script_tag(path=".run/bake.js")
    for key in ["atlas", "field", "grain"]:
        data = b64decode(page.evaluate("name=>window.bake(name)", key))
        assert data[:4] == b"RIFF"
        Path(f"public/assets/{key}.webp").write_bytes(data)
        print(key, len(data))
    browser.close()
