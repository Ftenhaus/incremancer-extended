"""Playtest rarity selection, protected equipment, XP and persistent autosell settings."""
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
        page.wait_for_function("game()?.model")
        page.evaluate("""()=>{const z=game(),m=z.model,d=m.persistentData,c=m.skeleton;
          d.allTimeHighestLevel=100;d.levelUnlocked=101;d.autoSellGear=true;d.autoSellGearLegendary=false;
          delete d.gearAutosell;m.migrateGearAutosell();
          c.persistent.skeletons=1;c.persistent.level=1;c.persistent.xpRate=2;c.persistent.xp=0;
          m.startLevel(101);m.gameSpeed=0;
          c.persistent.items=Array.from({length:7},(_,i)=>z.generateStrappedItem(1,i+1,1));
          for(const [slot,rarity] of [[2,4],[3,7]]){const item=z.generateStrappedItem(slot,rarity,1);item.q=true;c.persistent.items.push(item);}
          z.openSidePanel('options');angular.element(document.body).scope().$apply();}""")
        panel = page.locator(".gear-autosell-filter")
        for rarity in ["Common", "Rare", "Epic"]:
            assert panel.get_by_label(rarity, exact=True).is_checked()
        for rarity in ["Legendary", "Ancient", "Divine", "Chaos"]:
            assert not panel.get_by_label(rarity, exact=True).is_checked()
        panel.get_by_role("button", name="Autosell On", exact=True).click()
        for rarity in ["Common", "Rare", "Epic"]:
            panel.get_by_label(rarity, exact=True).uncheck()
        panel.get_by_label("Legendary", exact=True).check()
        panel.get_by_label("Chaos", exact=True).check()
        assert "Currently matches 2 items" in panel.text_content()
        assert "960 XP" in panel.text_content()
        panel.get_by_role("button", name="Autosell Off", exact=True).click()
        # With no living champion the engine must leave matching items untouched.
        assert page.evaluate("game().model.skeleton.persistent.items.length") == 9
        assert page.evaluate("""()=>{const c=game().model.skeleton;c.spawnCreature();c.update(.001);
          return c.persistent.items.length===7 && c.persistent.items.filter(i=>i.q).length===2 &&
            c.persistent.items.every(i=>![4,7].includes(i.r)||i.q) && c.persistent.level===2 && c.persistent.xp===160;
        }""")
        assert page.evaluate("""()=>{const c=game().model.skeleton;c.update(.001);return c.persistent.xp===160 && c.persistent.items.length===7;}""")
        panel.get_by_role("button", name="Autosell On", exact=True).click()
        assert page.evaluate("""()=>{const z=game(),c=z.model.skeleton;c.persistent.items.push(z.generateStrappedItem(1,7,1));
          c.update(.001);z.model.saveData();return c.persistent.items.length===8 && c.persistent.xp===160;}""")
        page.evaluate("""()=>{const z=game();z.closeSidePanels();z.skeletonMenu.show();angular.element(document.body).scope().$apply();}""")
        page.get_by_role("button", name="Autosell filter", exact=True).click()
        assert panel.is_visible()
        page.screenshot(path=str(output / "incremancer-gear-autosell.png"))
        page.set_viewport_size({"width": 560, "height": 900})
        page.screenshot(path=str(output / "incremancer-gear-autosell-narrow.png"))
        assert panel.evaluate("e=>e.scrollWidth<=e.clientWidth+1")
        page.reload(wait_until="networkidle")
        assert page.evaluate("""()=>{const m=game().model;return !m.gearAutosellSettings().enabled &&
          JSON.stringify(m.gearAutosellSettings().rarities)==='[4,7]' && m.skeleton.persistent.items.length===8 &&
          m.skeleton.persistent.level===2 && m.skeleton.persistent.xp===160;}""")
        assert page.evaluate("""()=>{const m=game().model;m.persistentData.prestigePointsEarned=1;m.prestige();
          m.persistentData.levelsCompleted=[2500];m.ascend();
          return !m.gearAutosellSettings().enabled && JSON.stringify(m.gearAutosellSettings().rarities)==='[4,7]';}""")
        assert page.evaluate("""()=>{const z=game(),m=z.model,c=m.skeleton;m.persistentData.gearAutosell={enabled:true,rarities:[]};
          c.persistent.skeletons=1;c.persistent.xpRate=1;c.persistent.items=[z.generateStrappedItem(1,1,1)];
          c.spawnCreature();c.update(.001);return c.persistent.items.length===1 && c.persistent.xp===0;}""")
        assert not errors, errors
        browser.close()
        print("Passed legacy migration, seven rarity checkboxes, equipped protection, exact XP, empty/paused filters, inventory shortcut, reload, prestige and Ascension.")
finally:
    server.shutdown()
    server.server_close()
