"""Static views of the real game. Count GPU submissions per rendered frame
and pause the game between captures so SwiftShader can finish composition.
Usage: CHROMIUM=/usr/bin/chromium python checks/visual_smoke.py
"""

from pathlib import Path
import os, time
from playwright.sync_api import sync_playwright

shots = Path(".run/views")
shots.mkdir(parents=True, exist_ok=True)
url = os.getenv("URL", "http://localhost:3030")
probe = """(()=>{
 const gl=WebGL2RenderingContext.prototype;
 const raf=window.requestAnimationFrame.bind(window);
 let draws=0,tris=0,batches=0,instances=0,game;
 window.stats=[]; window.steps=1;
 for(const key of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){
  const original=gl[key]
  const indexed=key.startsWith('drawElements')
  const instanced=key.endsWith('Instanced')
  gl[key]=function(...args){
    draws++
    const copies=instanced?args[indexed?4:3]:1
    if(instanced){batches++;instances+=copies}
    if(args[0]===4)tris+=copies*args[indexed?1:2]/3
    return original.apply(this,args)
  }
 }
 window.requestAnimationFrame=fn=>raf(function wait(t){
   if(fn===game&&!steps)return raf(wait)
   draws=tris=batches=instances=0;
   fn(t)
   if(draws>5){
     game=fn;
     const c=document.querySelector('#viewport canvas')
     stats.push([draws,tris,c.width,c.height,batches,instances])
     steps=Math.max(0,steps-1)
   }
 })
})()"""


def check(browser, label, w, h, profile, touch, dpr):
    page = browser.new_page(
        viewport=dict(width=w, height=h), has_touch=touch, device_scale_factor=dpr
    )
    page.set_default_timeout(90000)
    errors = []
    page.on("pageerror", lambda msg: errors.append(str(msg)))
    page.on(
        "console", lambda msg: errors.append(msg.text) if msg.type == "error" else None
    )
    page.add_init_script(probe)
    page.goto(url, wait_until="networkidle")
    page.evaluate("q=>localStorage.quality=q", profile)

    def activate(action):
        loc = page.locator('[data-a="' + action + '"]').first
        if touch:
            loc.tap()
        else:
            loc.click()

    def capture(name):
        start = time.monotonic()
        while not page.evaluate("window.stats.length>0 && window.steps===0"):
            assert time.monotonic() - start < 130, errors
            page.wait_for_timeout(95)
        stats = page.evaluate("stats.at(-1)")
        print(name, stats, flush=True)
        assert stats[0] < 80 and stats[1] < 270000, stats
        assert stats[4] > 0 and stats[5] > 100, stats
        page.screenshot(path=str(shots / (name + ".jpg")), quality=95, scale="css")
        if label == "desktop":
            page.screenshot(
                path=str(shots / (name + "-clean.jpg")),
                quality=97,
                scale="css",
                style="#hud {visibility:hidden}",
            )

    activate("enter")
    page.wait_for_selector("#joy")
    page.wait_for_function("stats.length>0 && steps===0")
    print(label + "-first", page.evaluate("stats[0]"), flush=True)
    page.evaluate("window.steps=2")
    capture(label)
    if label != "economy":
        activate("h:turn")
        page.evaluate("window.steps=5")
        capture(label + "-portrait")
    assert not errors, errors
    page.close()


with sync_playwright() as p:
    browser = p.chromium.launch(
        executable_path=os.getenv("CHROMIUM") or None,
        args=[
            "--enable-unsafe-swiftshader",
            "--disable-dev-shm-usage",
            "--use-angle=swiftshader",
        ],
    )
    for case in [
        ("desktop", 1440, 858, "high", False, 1),
        ("tablet", 1180, 820, "auto", True, 2),
        ("economy", 1024, 768, "low", True, 2),
    ]:
        if not os.getenv("ONLY") or case[0] == os.getenv("ONLY"):
            check(browser, *case)
    browser.close()
