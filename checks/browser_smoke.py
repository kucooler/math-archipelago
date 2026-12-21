"""Run against a local test instance. Each scenario creates disposable demo accounts."""

import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

url = os.environ.get("URL", "http://localhost:3030")
shots = Path(".run/screenshots")
shots.mkdir(exist_ok=True, parents=True)
errors = []
# SwiftShader can take over a second per frame when several browsers are
# sharing the CPU. Allow more wall time for the longer outdoor walks in CI.
travel_ms = int(os.environ.get("TRAVEL_TIMEOUT_MS", "105000"))


def make(w=1366, h=800, touch=False):
    page = browser.new_page(viewport=dict(width=w, height=h), has_touch=touch)
    page.set_default_timeout(45000)
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto(url, wait_until="networkidle")
    return page


def cap(a, name):
    a.wait_for_timeout(340)
    assert "[object Object]" not in a.locator("body").inner_text()
    a.screenshot(path=str(shots / (name + ".jpg")), quality=88)


def allgames():
    a = make(720, 530, True)
    a.evaluate('localStorage.quality="low"')
    a.locator('[data-a="enter"]').tap()
    a.wait_for_selector("#joy")

    def act(k, v=""):
        loc = a.locator(
            '[data-a="' + k + '"]' + ('[data-v="' + v + '"]' if v else "")
        ).first
        loc.tap()
        a.wait_for_timeout(130)

    def goto(dest, prompt):
        print("goto", dest)
        act("h:map")
        a.locator('[data-id="' + dest + '"]').last.tap()
        expect(a.locator("#prompt")).to_have_text(prompt, timeout=travel_ms)
        act("h:use")

    def solve(text, k):
        act("g:submit")
        expect(a.locator(".panel")).to_contain_text(text, timeout=12000)
        assert not "[object" in a.locator(".panel").inner_text()
        cap(a, k + "win")
        act("close")

    goto("math", "苹果小摊")
    a.locator("#guess").fill("12")
    solve("4 × 3 = 12", "math")
    goto("buy", "溪风集市")
    for v in ["a+", "a+", "b+", "b+"]:
        act("g:count", v)
    solve("最低花费 20 枚", "buy")
    goto("water", "水车磨坊")
    for v in ["a+", "a+", "b+", "b+", "b+"]:
        act("g:count", v)
    solve("刚好 5 格", "water")
    goto("nature", "青苹果园")
    act("g:pick", "0")
    solve("花粉", "nature")
    goto("sound", "风声麦田")
    for v in "012":
        act("g:tone", v)
    solve("麦浪", "sound")
    goto("garden", "向阳花圃")
    a.locator("#guess").fill("3")
    solve("每垄 3 株", "garden")
    act("h:shop")
    act("g:item", "wings")
    expect(a.locator("#funds")).to_contain_text("0 ·")
    act("close")
    cap(a, "wings")
    a.close()


def family():
    a = make(1220, 800)

    def act(k, v=None):
        a.locator(
            ("#overlay " if a.locator("#overlay").is_visible() else "")
            + '[data-a="'
            + k
            + '"]'
            + ('[data-v="' + v + '"]' if v else "")
        ).first.click()
        a.wait_for_timeout(420)
        print(k, v, a.locator("#toast").text_content())

    act("family")
    cap(a, "today")
    act("connect")
    act("f:switch", "pa")
    act("f:nav", "grow")
    a.fill("#goalNote", "去市场前做计划")
    a.fill("#promise", "周六一起去市场")
    act("f:goal")
    cap(a, "growth")
    act("f:propose")
    act("f:plan")
    cap(a, "plans")
    act("f:nav", "devices")
    act("f:editDevice")
    a.fill("#minutes", "25")
    act("f:device")
    act("f:nav", "report")
    act("f:nav", "letters")
    a.select_option("#to", "iz")
    a.fill("#letter", "早上好")
    act("f:letter")
    act("connect")
    a.select_option("#member", "iz")
    act("f:invite")
    code = a.locator("#ticket strong").text_content().split("·")[-1].strip()
    a = make(390, 844, True)
    act("connect")
    a.fill("#code", code)
    act("f:join")
    act("family")
    cap(a, "mtoday")
    act("f:nav", "letters")
    expect(a.locator(".panel")).to_contain_text("早上好")
    act("f:nav", "plans")
    act("f:rsvp", "share")
    cap(a, "mplans")
    a.close()


def route():
    a = make(900, 565)

    def act(txt):
        print("click", txt)
        a.locator('[data-a="' + txt + '"]').first.evaluate("(b)=>b.click()")

    def goto(dest, prompt):
        act("h:map")
        a.locator('[data-id="' + dest + '"]').last.evaluate("(b)=>b.click()")
        expect(a.locator("#prompt")).to_have_text(prompt, timeout=travel_ms)
        act("h:use")

    a.evaluate('localStorage.quality="low"')
    act("enter")
    a.wait_for_selector("#joy")
    cap(a, "start2")
    goto("math", "苹果小摊")
    cap(a, "board")
    a.locator("#guess").fill("12")
    act("g:submit")
    a.wait_for_selector('[data-a="g:feedback"]')
    cap(a, "solved")
    act("g:next")
    expect(a.locator(".panelHead")).to_contain_text("2", timeout=15000)
    act("g:save")
    a.wait_for_selector("#overlay", state="hidden")
    goto("home", "蓝门小院")
    expect(a.locator("#place")).to_contain_text("客厅", timeout=15000)
    cap(a, "indoor")
    goto("iz", "伊泽的房间")
    cap(a, "room")
    a.close()


def mill():
    a = make(930, 640)

    def click(aid):
        a.locator('[data-a="' + aid + '"]').first.click()

    def go(place, label, shot=False):
        click("h:map")
        if shot:
            cap(a, "map")
        a.locator('[data-id="' + place + '"]').last.click()
        expect(a.locator("#prompt")).to_have_text(label, timeout=travel_ms)
        click("h:use")

    a.evaluate('localStorage.quality="low"')
    click("enter")
    a.wait_for_selector("#joy")
    go("water", "水车磨坊", True)
    click("g:mill")
    expect(a.locator("#place")).to_have_text("磨坊里间")
    cap(a, "inside")
    go("grain", "分装面粉")
    a.locator('[data-a="g:sack"][data-v="6"]').click()
    expect(a.locator(".panel")).to_contain_text("恰好分完")
    cap(a, "flour")
    click("close")
    go("millExit", "回到溪边")
    expect(a.locator("#place")).to_have_text("溪风村")
    a.close()


def touch():
    a = make(390, 844, True)
    a.locator('[data-id="mq"]').tap()
    a.locator('[data-a="enter"]').tap()
    a.wait_for_selector("#joy")
    cap(a, "touch")
    a.locator('[data-a="h:turn"]').tap()
    cap(a, "front")
    a.locator('[data-a="h:map"]').first.tap()
    cap(a, "tmap")
    a.locator('[data-id="garden"]').tap()
    expect(a.locator("#prompt")).to_have_text("向阳花圃", timeout=travel_ms)
    a.locator(".prompt").tap()
    a.locator("#guess").fill("3")
    a.locator('[data-a="g:submit"]').tap()
    a.wait_for_selector('[data-a="g:feedback"]')
    cap(a, "garden")
    a.locator('[data-a="g:seed"]').nth(1).tap()
    a.wait_for_timeout(500)
    a.locator('[data-a="close"]').tap()
    cap(a, "flowers")
    a.close()


with sync_playwright() as p:
    browser = p.chromium.launch(
        executable_path=os.getenv("CHROMIUM") or None,
        args=[
            "--enable-unsafe-swiftshader",
            "--disable-dev-shm-usage",
            "--use-angle=swiftshader",
        ],
    )
    for scenario in [family, route, allgames, mill, touch]:
        if os.getenv("ONLY") and os.getenv("ONLY") != scenario.__name__:
            continue
        print(scenario.__name__, flush=True)
        scenario()
        for context in browser.contexts:
            context.close()
    browser.close()
assert not errors, errors
