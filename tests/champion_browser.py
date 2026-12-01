"""Prepared-save integration checks; requires Playwright and a Chromium browser."""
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
        page.evaluate("""()=>{const z=game(),m=z.model,d=m.persistentData;
          d.levelUnlocked=999;d.allTimeHighestLevel=0;m.autoconstruction=false;
          m.startLevel(999);
          d.constructions=[];d.currentConstruction=false;
          d.bones=1e15;d.parts=1e15;d.autoStart=false;
          m.skeleton.persistent.skeletons=1;m.skeleton.persistent.xpRate=1;
          z.filterConstruction('upcoming');z.sidePanels.construction=true;
          angular.element(document.body).scope().$apply();}""")
        college = page.locator(".shop .upgrade").filter(has=page.get_by_role("heading", name="Champion War College", exact=True))
        assert "Frontier 1000" in college.text_content()
        assert "Bone Citadel" in college.text_content()
        assert college.get_by_role("button", name="Begin Construction").count() == 0
        # Build through the real construction control, then advance its paid ticks.
        page.evaluate("""()=>{const z=game(),m=z.model,u=m.upgrades;
          m.persistentData.levelUnlocked=1500;
          m.persistentData.constructions=[211,209].map(id=>{const r=u.constructionUpgrades.find(r=>r.id===id);return {id,rank:1,type:r.type,effect:r.effect}});
          u.applyUpgrades();z.filterConstruction('available');angular.element(document.body).scope().$apply();}""")
        for name, building_id in [("Champion War College", 309), ("Relic Forge", 310), ("Spirit Belfry", 307), ("Ossified Treasury", 311), ("Soul Crucible", 312)]:
            print("Building", name, flush=True)
            row = page.locator(".shop .upgrade").filter(has=page.get_by_role("heading", name=name, exact=True))
            row.get_by_role("button", name="Begin Construction").click()
            assert page.evaluate("""id=>{const m=game().model,u=m.upgrades;
              if(m.persistentData.currentConstruction.id!==id)return false;
              for(let i=0;i<8;i++)if(m.persistentData.currentConstruction)u.updateConstruction(2);
              return m.persistentData.constructions.some(r=>r.id===id);
            }""", building_id), page.evaluate("game().model.persistentData.currentConstruction")
        page.evaluate("""()=>{const z=game();z.closeSidePanels();z.skeletonMenu.isShown=true;
          angular.element(document.body).scope().$apply();}""")
        page.get_by_role("button", name="Paths", exact=True).click()
        assert page.get_by_role("heading", name="Champion Mastery", exact=False).is_visible()
        for name, path_id in [("Reaper", "reaper"), ("Arcanist", "arcanist"), ("Vanguard", "vanguard")]:
            page.locator(".champion-path").filter(has=page.get_by_role("heading", name=name, exact=True)).get_by_role("button", name="Choose path").click()
            assert page.evaluate("game().model.persistentData.championPath") == path_id
        for name, expected in [("Martial Drills", 1), ("Soul Resonance", 1), ("Swift Rituals", 1)]:
            row = page.locator(".champion-research article").filter(has=page.get_by_role("heading", name=name, exact=False))
            row.get_by_role("button", name="Research", exact=False).click()
            assert f"{expected} /" in row.text_content()
        # Orb kills run through real projectiles and the shared reward handler.
        page.evaluate("""()=>{const z=game(),m=z.model;
          m.persistentData.championMasteryKills=99;m.skeleton.selectChampionPath('arcanist');
          z.skeletonMenu.isShown=false;m.startLevel(1001);}""")
        page.wait_for_function("game().model.humans.aliveHumans.some(t=>!t.flags.dead && t.visible)")
        assert page.evaluate("""()=>{const m=game().model,c=m.skeleton,e=c.spawnCreature();
          const target=m.humans.aliveHumans.find(t=>!t.flags.dead && t.visible);
          e.position.set(target.x+50,target.y);e.health=e.maxHealth=1e100;e.attackDamage=1e90;
          e.championCooldown=0;c.championVolley(e,0);return e.championProfile.seconds===6;
        }""")
        page.wait_for_function("game().model.skeleton.championProgress().rank >= 1", timeout=15000)
        page.evaluate("""()=>{const z=game(),m=z.model;
          m.currentState=m.states.playingLevel;m.saveData();z.skeletonMenu.isShown=true;z.skeletonMenu.tab='paths';
          angular.element(document.body).scope().$apply();}""")
        page.screenshot(path=str(output / "incremancer-champion-paths.png"))
        page.set_viewport_size({"width": 560, "height": 900})
        page.screenshot(path=str(output / "incremancer-champion-paths-narrow.png"))
        assert page.locator("#champ-hold").evaluate("e=>e.scrollWidth<=e.clientWidth+1")
        page.reload(wait_until="networkidle")
        assert page.evaluate("game().model.skeleton.selectedChampionPath()") == "arcanist"
        assert page.evaluate("game().model.skeleton.championProgress().rank") >= 1
        assert page.evaluate("game().model.persistentData.upgrades.some(r=>r.id===124 && r.rank===1)")
        # Prestige keeps mastery/path, removes research and requires rebuilding.
        assert page.evaluate("""()=>{const m=game().model,rank=m.skeleton.championProgress().rank;
          m.persistentData.prestigePointsEarned=1;m.prestige();
          return m.skeleton.selectedChampionPath()==='arcanist' && m.skeleton.championProgress().rank===rank &&
            !m.constructions.championCollege && !m.persistentData.upgrades.some(r=>[124,125,126].includes(r.id));
        }""")
        assert page.evaluate("""()=>{const m=game().model,rank=m.skeleton.championProgress().rank;m.persistentData.levelsCompleted=[2500];m.ascend();
          return m.skeleton.selectedChampionPath()==='arcanist' && m.skeleton.championProgress().rank===rank && !m.constructions.championCollege;
        }""")
        assert not errors, errors
        browser.close()
        print("Passed champion construction, research, path controls, real orb kills, mastery, reload, prestige and ascension.")
finally:
    server.shutdown()
    server.server_close()
