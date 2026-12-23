"""Exercise the standalone household desk with disposable demo identities."""

import os
from pathlib import Path
from datetime import datetime, timedelta, timezone

from playwright.sync_api import sync_playwright, expect

url = os.getenv("URL", "http://127.0.0.1:3030")
shots = Path(".run/keeper")
shots.mkdir(parents=True, exist_ok=True)

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get("CHROMIUM"))
    page = browser.new_page(viewport={"width": 1366, "height": 900})
    page.set_default_timeout(5500)
    errors = []
    page.on("pageerror", lambda e: errors.append(e.stack))
    page.on(
        "response",
        lambda r: (
            errors.append((r.url, r.status)) if not r.ok and r.status != 304 else None
        ),
    )
    page.on(
        "request",
        lambda r: (
            errors.append("unexpected game asset")
            if ".glb" in r.url or "/world-" in r.url
            else None
        ),
    )
    page.on("dialog", lambda dialog: dialog.accept())

    def click(key, value=None, within=""):
        sel = within + ' [data-a="' + key + '"]'
        if value is not None:
            sel += '[data-v="' + value + '"]'
        page.locator(sel).first.click()
        page.wait_for_timeout(130)

    def tab(key):
        click("b:nav", key, "nav")
        expect(page.locator("nav .selected")).to_have_attribute("data-v", key)

    def picture(name):
        assert page.locator("#desk").evaluate("e=>e.scrollWidth<=e.clientWidth+1"), name
        page.screenshot(path=shots / (name + ".jpg"))

    def switch(who):
        click("connect")
        click("f:switch", who, "#overlay")
        expect(page.locator(".identity .portrait." + who)).to_be_visible()

    try:
        page.goto(url + "/family")
        expect(page.locator(".identity")).to_contain_text("爸爸")
        picture("desk")
        tab("care")
        page.select_option("#duty", "pa")
        fixed = page.locator("#paETA").input_value()
        page.fill("#eta", "21:45")
        click("b:coverage", "assign")
        expect(page.locator("#eta")).to_have_value("21:45")
        expect(page.locator("#paETA")).to_have_value(fixed)
        picture("care")
        tab("grow")
        page.fill("#goalNote", "做决定前先列清单")
        page.fill("#promise", "周末陪孩子整理材料")
        page.check("#authorize")
        click("f:goal")
        expect(page.locator("#desk")).to_contain_text("停止并取消")
        picture("grow")
        page.locator('[data-a="f:propose"][data-id="iz"]').first.click()
        expect(page.locator("#participants")).to_have_value("iz")
        click("f:plan")
        expect(page.locator("#desk")).to_contain_text("待进行")
        tab("today")
        click("b:new")
        page.fill("#jobName", "检查书包")
        # A weekday avoids the default weekend invitation.
        tomorrow = datetime.now(timezone(timedelta(hours=8))) + timedelta(days=1)
        page.fill("#jobDue", tomorrow.strftime("%Y-%m-%dT14:00"))
        click("b:job")
        expect(page.locator(".agenda")).to_contain_text("检查书包")
        click("b:ask")
        click("b:question", "麦琪的周报")
        expect(page.locator("#answer")).to_contain_text("麦琪")
        click("close")
        page.set_viewport_size({"width": 1024, "height": 768})
        switch("iz")
        click("b:pulse", "light")
        expect(page.locator(".current")).to_contain_text("轻松一点")
        picture("tablet")
        page.set_viewport_size({"width": 390, "height": 844})
        picture("mobile")
        click("b:day", "1")
        expect(page.locator(".agenda")).to_contain_text("检查书包")
        click("b:jobAction", "skip")
        expect(page.locator(".agenda")).to_contain_text("已跳过")
        for key in ["grow", "devices", "plans", "report", "care"]:
            tab(key)
            picture("mobile-" + key)
        click("f:help")
        expect(page.locator("#desk")).to_contain_text("我需要大人帮忙")
        switch("mq")
        click("b:day", "1")
        expect(page.locator(".agenda")).not_to_contain_text("检查书包")
        tab("plans")
        expect(page.locator("#desk")).not_to_contain_text("待进行")
        switch("pa")
        expect(page.locator(".promptBox")).to_contain_text("伊泽需要大人帮忙")
        tab("letters")
        page.locator('input[id^="rep"]').first.fill("我马上打过来")
        click("f:reply")
        tab("today")
        expect(page.locator("#desk")).not_to_contain_text("伊泽需要大人帮忙")
        page.reload()
        expect(page.locator(".identity")).to_contain_text("爸爸")
        expect(page.locator("#desk")).to_contain_text("做决定前先列清单")
        picture("mobile-parent")
        assert not errors, errors
        print(
            "Family desk passed: desktop, tablet, mobile, permissions, help, persistence"
        )
    except Exception:
        print(errors, page.locator("#toast").inner_text())
        page.screenshot(path=shots / "failure.jpg")
        raise
    finally:
        browser.close()
