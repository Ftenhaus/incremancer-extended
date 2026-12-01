"""Prepared-save playtest for challenge rewards, Legacy unlocks and old-save credit."""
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
        # Old Deep Realm clears credit shards automatically; there is no repeatable grant.
        assert page.evaluate("""()=>{const m=game().model,d=m.persistentData;
          d.deepRealmClears=3;d.realmSeals=6;return m.legacyShards()===3 && m.deepRealmBonus()===30;
        }""")
        page.evaluate("""()=>{const m=game().model,d=m.persistentData,u=m.upgrades;
          d.allTimeHighestLevel=15500;d.levelUnlocked=3000;d.levelsCompleted=[2950];
          d.legacyPrestigeRecord=30;d.championMasteryKills=100;d.autoStart=false;
          d.bones=d.parts=1e15;
          d.constructions=[211,209,219,220,307,309,310,311,312].map(id=>{const r=u.constructionUpgrades.find(r=>r.id===id);return {id,rank:1,type:r.type,effect:r.effect}});
          d.upgrades=[{id:124,rank:2},{id:125,rank:1},{id:126,rank:1}];
          m.skeleton.persistent.skeletons=1;m.skeleton.persistent.xpRate=1;
          m.startLevel(3000);m.graveyard.health=1e100;
          m.creatureFactory.spawnCreature(m.creatureFactory.creatures[0]);
          const unit=m.creatures.creatures.find(u=>!u.flags.dead && !u.netGolem);
          unit.health=unit.maxHealth/2;window.beforeGolemHealth=unit.maxHealth;
          angular.element(document.body).scope().$apply();}""")
        page.get_by_role("button", name="Challenges", exact=True).click()
        assert page.get_by_role("heading", name="Challenges", exact=True).is_visible()
        page.get_by_role("button", name="Enter Hollow Legion", exact=True).click()
        assert page.evaluate("""()=>{const m=game().model,unit=m.creatures.creatures.find(u=>!u.flags.dead && !u.netGolem);
          return m.activeChallenge.id==='hollow' && Math.abs(unit.maxHealth/window.beforeGolemHealth-.4)<1e-8 &&
            Math.abs(unit.health/unit.maxHealth-.5)<1e-8;
        }""")
        # Use the shared damage handler to accelerate combat; the real game loop awards the tier.
        page.wait_for_function("""()=>{const m=game().model;
          if(m.challengeTier('hollow')===1)return true;
          m.graveyard.health=1e100;
          for(const enemy of m.humans.aliveHumans)if(!enemy.flags.dead)m.humans.damageHuman(enemy,enemy.health);
          if(m.getHumanCount()===0)m.endLevelTimer=-1;return false;
        }""", timeout=30000)
        assert page.evaluate("game().model.legacyShards()") == 36
        assert page.evaluate("game().model.persistentData.prestigePointsToSpend") == 900300
        page.locator(".confirm").get_by_role("button", name="Resume", exact=True).click(timeout=10000)
        assert page.evaluate("game().model.level") == 3001
        # Buy every permanent unlock through the real menu with a sufficient prepared budget.
        page.evaluate("""()=>{const z=game();z.openSidePanel('prestige');angular.element(document.body).scope().$apply()}""")
        for name in ["Twin Command", "Living Archive", "Battle Memory", "Rift Heart"]:
            row = page.locator(".legacy-card").filter(has=page.get_by_role("heading", name=name, exact=True))
            row.get_by_role("button", name="Unlock", exact=False).click()
            assert row.get_by_role("button", name="Unlocked", exact=True).is_disabled()
        assert page.evaluate("game().model.legacyShards()") == 0
        assert page.evaluate("""()=>{const m=game().model,c=m.skeleton;
          for(let tick=0;tick<3;tick++){
            c.spawnTimer=-1;c.update(.001);
            for(const unit of c.skeletons)if(!unit.flags.dead)unit.health=unit.maxHealth=1e100;
          }
          return c.championCount()===2 && c.skeletons.filter(u=>!u.flags.dead && !u.netSkeleton).length===2 &&
            ['spark','scholar','hunter'].every(id=>m.hasSoulMemory(id)) && m.deepRealmBonus()===60;
        }""")
        page.locator(".legacy-shop").evaluate("e=>e.scrollIntoView({block:'start'})")
        assert page.evaluate("window.scrollY") == 0
        page.screenshot(path=str(output / "incremancer-legacy.png"))
        # Keep a modified attempt across reload, including its penalty and support assignments.
        page.evaluate("""()=>{const z=game(),m=z.model,d=m.persistentData;
          z.closeSidePanels();d.levelUnlocked=3250;d.levelsCompleted=[3200];d.harpies=1;
          m.startLevel(3250);m.graveyard.health=1e100;
          m.enterChallenge('fading');m.graveyard.health=1e100;m.saveData();}""")
        page.reload(wait_until="networkidle")
        assert page.evaluate("game().model.activeChallenge.id") == "fading"
        assert page.evaluate("game().model.persistentData.harpies") == 1
        assert page.evaluate("Math.abs(game().model.energyRate-.4)<1e-8")
        assert page.evaluate("""()=>{const m=game().model;m.currentState=m.states.failed;
          m.startTimer=-1;m.persistentData.autoStart=true;m.update(.1,Date.now());m.persistentData.autoStart=false;
          return m.level===3250 && m.activeChallenge?.id==='fading';}""")
        page.get_by_role("button", name="Challenges", exact=True).click()
        page.get_by_role("button", name="Abandon challenge", exact=True).click()
        assert page.evaluate("game().model.activeChallenge") is None
        assert page.evaluate("game().model.challengeTier('fading')") == 0
        assert page.evaluate("game().model.legacyShards()") == 0
        assert page.evaluate("game().model.energyRate") == 1
        page.screenshot(path=str(output / "incremancer-challenges.png"))
        page.set_viewport_size({"width": 560, "height": 900})
        page.screenshot(path=str(output / "incremancer-challenges-narrow.png"))
        assert page.locator(".challenges-panel").evaluate("e=>e.scrollWidth<=e.clientWidth+1")
        assert page.evaluate("window.scrollY") == 0
        assert page.locator(".challenges-panel .endgame-scroll").evaluate("e=>e.scrollHeight>e.clientHeight")
        # Prestige keeps Legacy and researched champion ranks, Ascension clears only the ranks.
        assert page.evaluate("""()=>{const m=game().model,d=m.persistentData;
          d.prestigePointsEarned=1;m.prestige();
          return m.challengeTier('hollow')===1 && m.hasLegacyUpgrade('battleMemory') &&
            [124,125,126].every(id=>d.upgrades.some(r=>r.id===id)) && !m.constructions.relicForge && m.legacyShards()===0;
        }""")
        assert page.evaluate("""()=>{const m=game().model,d=m.persistentData;d.levelsCompleted=[2500];m.ascend();
          return [124,125,126].every(id=>!d.upgrades.some(r=>r.id===id)) &&
            m.hasLegacyUpgrade('battleMemory') && m.challengeTier('hollow')===1 && m.legacyShards()===0;
        }""")
        page.evaluate("game().model.saveData()")
        page.reload(wait_until="networkidle")
        assert page.evaluate("game().model.hasLegacyUpgrade('twinCommand') && game().model.challengeTier('hollow')===1")
        assert not errors, errors
        browser.close()
        print("Passed real challenge combat/rewards, golem penalties, four Legacy purchases, twin champions, all memories, reload, abandon, prestige and Ascension.")
finally:
    server.shutdown()
    server.server_close()
