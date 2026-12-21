"""Review the in-game GLB, part materials and animation in isolation."""

import os, subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright

url = os.getenv("URL", "http://localhost:3030")
shots = Path(".run/views")
shots.mkdir(exist_ok=True, parents=True)
bundle = shots / "studio.js"
subprocess.run(
    [
        "node_modules/.bin/esbuild",
        "checks/studio.js",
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
            "--enable-unsafe-swiftshader",
            "--disable-dev-shm-usage",
            "--use-angle=swiftshader",
        ],
    )
    a = b.new_page(viewport=dict(width=1260, height=720))
    errors = []
    a.on("pageerror", lambda e: errors.append(str(e)))
    a.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    a.route(
        "**/studio",
        lambda route: route.fulfill(
            content_type="text/html",
            body='<body style="margin:0"><script type="module" src="/studio.js"></script>',
        ),
    )
    a.route(
        "**/studio.js",
        lambda route: route.fulfill(path=bundle, content_type="text/javascript"),
    )
    a.goto(url.rstrip("/") + "/studio")
    a.wait_for_function("typeof window.pose==='function'", timeout=65000)
    for key, args in [
        ("faces", {}),
        ("wardrobe", dict(frame="full")),
        ("bags", dict(frame="full", angle=3.14159)),
        ("profile", dict(angle=0.98)),
        ("sprint", dict(frame="full", speed=5, angle=1.25)),
        ("wave", dict(activity="hi")),
        ("sit", dict(frame="full", activity="sit", angle=0.64)),
        ("walk", dict(frame="full", speed=2.82, angle=2.44)),
    ]:
        metrics = a.evaluate("opts=>window.pose(opts)", args)
        print(key, metrics, flush=True)
        a.screenshot(path=str(shots / (key + ".jpg")), quality=95)
    b.close()
    assert not errors, errors
