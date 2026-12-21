"""Capture deterministic, actor-free views at the same budget and camera."""

from pathlib import Path
import os, subprocess
from playwright.sync_api import sync_playwright

shots = Path(".run") / os.getenv("SHOTS", "land")
shots.mkdir(exist_ok=True, parents=True)
bundle = shots / "outside.js"
subprocess.run(
    [
        "node_modules/.bin/esbuild",
        "checks/outdoor.js",
        "--bundle",
        "--format=esm",
        "--outfile=" + str(bundle),
    ],
    check=True,
)
with sync_playwright() as p:
    b = p.chromium.launch(
        executable_path=os.getenv("CHROMIUM") or None,
        args=[
            "--no-sandbox",
            "--enable-unsafe-swiftshader",
            "--disable-dev-shm-usage",
            "--use-angle=swiftshader",
        ],
    )
    a = b.new_page(viewport=dict(width=1260, height=720))
    errors = []

    def error(e):
        print(e, flush=True)
        errors.append(str(e))

    a.on("pageerror", error)
    a.on("console", lambda m: error(m.text) if m.type == "error" else None)
    a.route(
        "**/studio",
        lambda r: r.fulfill(
            content_type="text/html",
            body='<body style="margin:0"><script type="module" src="/outside.js"></script>',
        ),
    )
    a.route(
        "**/outside.js",
        lambda r: r.fulfill(path=bundle, content_type="text/javascript"),
    )
    a.goto(os.getenv("URL", "http://localhost:3030").rstrip("/") + "/studio")
    a.wait_for_function("typeof window.view==='function'", timeout=30000)
    for k in os.getenv(
        "VIEWS",
        "gate creek lane tree village field reverse windhill cedars wildflowers",
    ).split():
        stats = a.evaluate("key=>window.view({key})", k)
        print(k, stats, flush=True)
        assert stats["calls"] <= 25 and stats["triangles"] < 145000, stats
        a.screenshot(path=str(shots / (k + ".jpg")), quality=94)
    print("checks", a.evaluate("window.verify()"))
    memory = a.evaluate("window.disposeView()")
    print("disposed", memory)
    assert memory == dict(geometries=0, textures=0), memory
    b.close()
    assert not errors, errors
