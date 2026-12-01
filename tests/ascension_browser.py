"""Ascension dialog regression checks using prepared current-run milestones."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from os import environ
from pathlib import Path
from shutil import which
from threading import Thread
from playwright.sync_api import sync_playwright


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


root = Path(__file__).resolve().parents[1]
server = ThreadingHTTPServer(("127.0.0.1", 0), partial(QuietHandler, directory=root))
Thread(target=server.serve_forever, daemon=True).start()
try:
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(channel=environ.get("PLAYWRIGHT_CHANNEL"), executable_path=which("chromium"), args=["--enable-unsafe-swiftshader"])
        page = browser.new_page(viewport={"width": 1280, "height": 900})
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.route("https://**/*", lambda route: route.abort())
        page.add_init_script("window.name='NG_ENABLE_DEBUG_INFO!'; window.game=()=>angular.element(document.body).scope().zm;")
        page.goto(f"http://127.0.0.1:{server.server_port}", wait_until="networkidle")
        page.wait_for_function("game()?.model")
        page.evaluate("""()=>{const m=game().model;m.persistentData.levelUnlocked=2501;
          m.persistentData.allTimeHighestLevel=2500;m.persistentData.levelsCompleted=[2450,2500];
          m.persistentData.autoStart=false;m.startLevel(2500);
          m.currentState=m.states.levelCompleted;m.startTimer=-1;}""")
        dialog = page.locator(".confirm")
        dialog.get_by_role("button", name="Ascend", exact=True).wait_for()
        # A second game update while the dialog is open used to reassert its trigger.
        page.evaluate("game().model.update(.1,Date.now());angular.element(document.body).scope().$apply()")
        dialog.get_by_role("button", name="Resume", exact=True).click()
        assert page.evaluate("game().model.level") == 2501
        assert page.evaluate("game().model.persistentData.ascensionLevel || 0") == 0
        assert not page.evaluate("Boolean(game().confirmCallback)")
        page.evaluate("""()=>{const z=game();z.levelSelect.show();z.levelSelect.select(z.model.levelInfo(2500));
          angular.element(document.body).scope().$apply();}""")
        page.get_by_role("button", name="Start Level 2500", exact=True).click()
        # Finish a replay through the actual damage/completion handlers.
        page.wait_for_function("""()=>{const m=game().model;
          for(const enemy of m.humans.aliveHumans)if(!enemy.flags.dead)m.humans.damageHuman(enemy,enemy.health);
          if(m.getHumanCount()===0)m.endLevelTimer=-1;
          return m.currentState===m.states.levelCompleted;
        }""", timeout=30000)
        dialog.get_by_role("button", name="Ascend", exact=True).wait_for(timeout=10000)
        assert "Level 2500" in dialog.text_content()
        print("Passed Resume followed by milestone replay.", flush=True)
        dialog.get_by_role("button", name="Resume", exact=True).click()
        # A postponed milestone remains available after save/reload in the current run.
        page.evaluate("game().model.saveData()")
        page.reload(wait_until="networkidle")
        assert page.evaluate("game().model.canAscend()")
        page.evaluate("""()=>{const z=game();z.openSidePanel('prestige');angular.element(document.body).scope().$apply()}""")
        page.locator(".shop").get_by_role("button", name="Ascend", exact=True).click()
        dialog.get_by_role("button", name="Cancel", exact=True).click()
        assert page.evaluate("game().model.persistentData.ascensionLevel || 0") == 0
        assert page.evaluate("game().model.canAscend()")
        page.locator(".shop").get_by_role("button", name="Ascend", exact=True).click()
        dialog.get_by_role("button", name="Ascend", exact=True).click()
        assert page.evaluate("game().model.persistentData.ascensionLevel") == 1
        assert not page.evaluate("game().model.canAscend()")
        assert page.evaluate("game().model.persistentData.levelsCompleted.length") == 0
        # A milestone queued behind another confirmation must open when that closes.
        page.evaluate("""()=>{const z=game(),m=z.model;m.startLevel(3000);
          m.persistentData.levelsCompleted=[3000];
          m.currentState=m.states.levelCompleted;m.startTimer=-1;
          z.confirmMessage='Another confirmation';z.confirmCallback=()=>{z.confirmCallback=false};
          m.update(.1,Date.now());angular.element(document.body).scope().$apply();}""")
        dialog.get_by_role("button", name="Yes", exact=True).click()
        dialog.get_by_role("button", name="Ascend", exact=True).wait_for()
        dialog.get_by_role("button", name="Ascend", exact=True).click()
        assert page.evaluate("game().model.persistentData.ascensionLevel") == 2
        assert not errors, errors
        browser.close()
        print("Passed deferred menu Ascension, cancel, reload, single reset, and queued confirmations.")
finally:
    server.shutdown()
    server.server_close()
