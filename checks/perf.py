"""Exercise the actual WebGL HUD and both ways of restoring it."""

from playwright.sync_api import sync_playwright, expect
from pathlib import Path
import os, re

url = os.getenv("URL", "http://localhost:3030")
shots = Path(".run/views")
shots.mkdir(parents=True, exist_ok=True)

with sync_playwright() as p:
    b = p.chromium.launch(
        executable_path=os.getenv("CHROMIUM") or None,
        args=[
            "--enable-unsafe-swiftshader",
            "--disable-dev-shm-usage",
            "--use-angle=swiftshader",
        ],
    )
    for touch in [False, True]:
        a = b.new_page(
            viewport=dict(width=930 if touch else 1200, height=690), has_touch=touch
        )
        a.set_default_timeout(75000)
        errors = []
        a.on("pageerror", lambda m: errors.append(str(m)))
        a.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
        a.goto(url)
        a.evaluate("localStorage.quality='low'")

        def press(selector):
            loc = a.locator(selector).first
            loc.tap() if touch else loc.click()

        press('[data-a="enter"]')
        expect(a.locator(".perfToggle strong")).to_have_text(
            re.compile("[0-9.]+ FPS"), timeout=75000
        )
        press(".perfToggle")
        expect(a.locator(".perf section div")).to_contain_text("三角形", timeout=75000)
        print(
            "touch" if touch else "desktop", a.locator(".perf").inner_text(), flush=True
        )
        press(".bones")
        a.evaluate(
            "new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true)))))"
        )
        expect(a.locator(".bones")).to_have_text("隐藏骨骼")
        if not touch:
            a.screenshot(path=str(shots / "rig.jpg"), quality=94)
            a.keyboard.press("F4")
            expect(a.locator(".bones")).to_have_text("显示骨骼")
            a.keyboard.press("F3")
        else:
            press(".dismiss")
        expect(a.locator(".perf")).to_be_hidden()
        if not touch:
            a.keyboard.press("F3")
        else:
            press('[data-a="h:pause"]')
            press('#overlay [data-a="options"]')
            press('#overlay [data-a="debug"]')
        expect(a.locator(".perf")).to_be_visible()
        expect(a.locator(".bones")).to_have_text("显示骨骼")
        assert not errors, errors
        a.close()
    b.close()
