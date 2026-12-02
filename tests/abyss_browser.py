"""Playtest complete Abyss routes, actual defender kills, boss abilities and relics."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from os import environ
from pathlib import Path
from shutil import which
from tempfile import TemporaryDirectory
from threading import Thread
from playwright.sync_api import sync_playwright


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


root = Path(__file__).resolve().parents[1]
output = root.parent / "outputs"
output.mkdir(exist_ok=True)
server = ThreadingHTTPServer(("127.0.0.1", 0), partial(QuietHandler, directory=root))
Thread(target=server.serve_forever, daemon=True).start()
try:
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(channel=environ.get("PLAYWRIGHT_CHANNEL"), executable_path=which("chromium"), args=["--enable-unsafe-swiftshader"])
        page = browser.new_page(viewport={"width": 1280, "height": 1000})
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.route("https://**/*", lambda route: route.abort())
        page.add_init_script("window.name='NG_ENABLE_DEBUG_INFO!'; window.game=()=>angular.element(document.body).scope().zm;")
        page.goto(f"http://127.0.0.1:{server.server_port}", wait_until="networkidle")
        page.evaluate("""()=>{const z=game(),m=z.model,d=m.persistentData;
          d.allTimeHighestLevel=3500;d.levelUnlocked=3500;d.autoStart=true;
          m.startLevel(3500);m.gameSpeed=0;m.graveyard.health=1e100;
          z.openSidePanel('abyss');angular.element(document.body).scope().$apply();}""")
        panel = page.locator(".abyss-panel")
        assert panel.get_by_role("heading", name="Abyss Expeditions", exact=True).is_visible()
        assert panel.locator(".abyss-world").count() == 3
        assert panel.get_by_role("button", name="Explore Starless Sea", exact=True).is_disabled()
        page.screenshot(path=str(output / "incremancer-abyss-worlds.png"))

        def finish_battle():
            # Use normal enemy damage/death handling and the real model victory update.
            page.wait_for_function("""()=>{const m=game().model;
              if(m.persistentData.abyssRun.phase!=='battle')return true;
              m.graveyard.health=1e100;m.gameSpeed=1;
              for(const enemy of m.humans.aliveHumans)if(!enemy.flags.dead)m.humans.damageHuman(enemy,enemy.health);
              if(m.getHumanCount()===0)m.endLevelTimer=-1;
              return false;
            }""", timeout=30000)
            page.evaluate("game().model.gameSpeed=0")

        for world, name, level, relic in [("forge", "Ashen Forge", 3500, "Crown of Ruin"),
                                           ("sea", "Starless Sea", 4000, "Soul Engine"),
                                           ("citadel", "Glass Citadel", 4500, "Everlight Lantern")]:
            if world != "forge":
                page.evaluate("""level=>{const z=game(),m=z.model,d=m.persistentData;
                  d.levelUnlocked=level;d.allTimeHighestLevel=level;d.levelsCompleted=[];
                  m.startLevel(level);m.gameSpeed=0;m.graveyard.health=1e100;
                  z.openSidePanel('abyss');angular.element(document.body).scope().$apply();}""", level)
            panel.get_by_role("button", name=f"Explore {name}", exact=True).click()
            assert page.evaluate("game().model.persistentData.abyssRun.stage") == 0
            finish_battle()
            assert panel.get_by_role("heading", name="Battle won · Choose your next boon", exact=True).is_visible()
            # A completed stage must hold even with Auto Start and a negative start timer.
            assert page.evaluate("""()=>{const m=game().model;m.startTimer=-100;m.update(100,Date.now());
              return m.level===m.persistentData.abyssRun.level && m.persistentData.abyssRun.phase==='choice' && !m._milestonePending;}""")
            if world == "forge":
                page.screenshot(path=str(output / "incremancer-abyss-boons.png"))
                page.reload(wait_until="networkidle")
                assert page.evaluate("game().model.level") == 3500
                assert page.evaluate("game().model.persistentData.abyssRun.phase") == "choice"
                page.evaluate("game().model.gameSpeed=0")
            panel.get_by_role("button", name="Choose War Banner", exact=True).click()
            finish_battle()
            panel.get_by_role("button", name="Choose Ember Pact", exact=True).click()
            page.wait_for_function("game().model.abyssBoss && game().model.humans.aliveHumans.length>0")
            assert page.evaluate("""()=>{const m=game().model,b=m.abyssBoss;
              m.gameSpeed=0;m.graveyard.health=1e100;
              return m.persistentData.abyssRun.stage===2 && b.maxHealth>m.humans.getMaxHealth(m.level)*4;
            }""")
            # Exercise each sovereign's actual pulse against living enemies/energy.
            assert page.evaluate("""()=>{const m=game().model,b=m.abyssBoss,world=m.activeAbyss.id;
              const ally=m.humans.aliveHumans.find(u=>u!==b&&!u.flags.dead);
              b.health=b.maxHealth*.5;if(ally)ally.health=ally.maxHealth*.5;m.energy=100;
              m.abyssPulse=0;m.updateAbyssBoss(.001);
              return world==='sea' ? m.energy===75 : world==='forge' ? b.health>b.maxHealth*.5 :
                b.health>b.maxHealth*.5 && (!ally||ally.health>ally.maxHealth*.5);
            }""")
            if world == "forge":
                page.screenshot(path=str(output / "incremancer-abyss-sovereign.png"))
            finish_battle()
            assert panel.get_by_role("heading", name="Sovereign defeated!", exact=True).is_visible()
            assert page.evaluate("world=>game().model.abyssTier(world)", world) == 1
            if world == "forge":
                assert page.evaluate("game().model.persistentData.abyssEmbers") == 10
                assert page.evaluate("game().model.legacyShards()") == 3
                page.reload(wait_until="networkidle")
                assert page.evaluate("game().model.persistentData.abyssRun.phase") == "victory"
                assert page.evaluate("game().model.persistentData.abyssEmbers") == 10
                page.evaluate("game().model.gameSpeed=0")
            panel.get_by_role("button", name="Return to campaign", exact=True).click()
            row = panel.locator(".legacy-card").filter(has=page.get_by_role("heading", name=relic, exact=False))
            row.get_by_role("button", name="Upgrade · 8 Embers", exact=True).click()
            row.get_by_role("button", name="Equip", exact=True).click() if world != "forge" else None
            assert row.get_by_role("button", name="Equipped", exact=True).is_disabled()

        page.set_viewport_size({"width": 560, "height": 900})
        panel.locator(".abyss-relics").scroll_into_view_if_needed()
        page.screenshot(path=str(output / "incremancer-abyss-relics-narrow.png"))
        assert panel.evaluate("e=>e.scrollWidth<=e.clientWidth+1")
        assert page.evaluate("""()=>{const m=game().model,d=m.persistentData;
          const before=JSON.stringify(d.abyssRelics);d.prestigePointsEarned=1;m.prestige();
          d.levelsCompleted=[2500];m.ascend();
          return JSON.stringify(d.abyssRelics)===before && d.abyssRelic==='lantern' && d.abyssEmbers===6 &&
            m.abyssTier('forge')===1 && m.abyssTier('sea')===1 && m.abyssTier('citadel')===1 && !d.abyssRun;
        }""")
        page.reload(wait_until="networkidle")
        assert page.evaluate("game().model.relicRank('crown')===1 && game().model.persistentData.abyssRelic==='lantern'")
        # A battle attempt resumes at its original level; leaving and resetting discard it without rewards.
        assert page.evaluate("""()=>{const m=game().model,d=m.persistentData;d.levelUnlocked=4000;d.levelsCompleted=[];
          m.startLevel(4000);m.gameSpeed=0;m.enterAbyss('forge');m.saveData();return !!m.activeAbyss;}""")
        page.reload(wait_until="networkidle")
        assert page.evaluate("game().model.activeAbyss.id==='forge' && game().model.persistentData.abyssRun.stage===0")
        page.evaluate("game().model.gameSpeed=0")
        page.get_by_role("button", name="Abyss", exact=False).first.click()
        panel.get_by_role("button", name="Abandon expedition", exact=True).click()
        assert page.evaluate("!game().model.activeAbyss && game().model.persistentData.abyssEmbers===6")
        # Failed battles require an explicit retry and keep their route. Import must restore
        # a saved choice at 4000 even though the campaign unlock has advanced to 4001.
        panel.get_by_role("button", name="Explore Ashen Forge", exact=True).click()
        assert page.evaluate("""()=>{const m=game().model;m.currentState=m.states.failed;m.startTimer=-100;
          m.update(10,Date.now());angular.element(document.body).scope().$apply();
          return m.currentState===m.states.failed && m.level===4000;}""")
        panel.get_by_role("button", name="Retry expedition battle", exact=True).click()
        finish_battle()
        panel.get_by_role("button", name="Close", exact=True).click()
        page.get_by_role("button", name="Options", exact=True).click()
        with TemporaryDirectory() as downloads:
            with page.expect_download() as download:
                page.locator("a[download]").evaluate("link=>link.click()")
            path = Path(downloads) / "abyss.sav"
            download.value.save_as(path)
            page.evaluate("game().model.leaveAbyss()")
            page.locator("#import-file").set_input_files(path)
            page.wait_for_function("game().model.persistentData.abyssRun?.phase==='choice'")
            assert page.evaluate("game().model.level===4000 && game().model.persistentData.levelUnlocked===4001")
        assert page.evaluate("""()=>{const m=game().model;m.persistentData.prestigePointsEarned=1;m.prestige();
          return !m.persistentData.abyssRun && m.persistentData.abyssEmbers===6 && m.relicRank('crown')===1;}""")
        assert not errors, errors
        browser.close()
        print("Passed all three expeditions, choice/victory holds, bosses, exact rewards, relics, reload/import, reset persistence, failed retries and abandonment.")
finally:
    server.shutdown()
    server.server_close()
