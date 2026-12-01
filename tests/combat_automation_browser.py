"""Playtest live creature stats, real damage attribution and permanent automation."""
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
        page.evaluate("""()=>{const m=game().model,d=m.persistentData,u=m.upgrades;
          d.allTimeHighestLevel=2500;d.levelUnlocked=501;d.levelsCompleted=[500];d.ascensionLevel=3;
          d.pauseShopAutomation=true;d.bones=d.parts=1e12;d.harpies=1;
          d.constructions=[201,211,219,220,212,309].map(id=>{const r=u.constructionUpgrades.find(r=>r.id===id);return {id,rank:1,type:r.type,effect:r.effect}});
          m.skeleton.persistent.skeletons=1;m.skeleton.persistent.xpRate=1;
          m.startLevel(501);m.gameSpeed=0;m.creatureLimit=8;
          m.zombies.createZombie(m.graveyard.sprite.x,m.graveyard.sprite.y,false);
          m.skeleton.spawnCreature();
          for(const creature of m.creatureFactory.creatures){creature.level=10;m.creatureFactory.spawnCreature(creature);}
        }""")
        page.wait_for_function("game().model.humans.aliveHumans.some(t=>!t.flags.dead && t.visible)")
        assert page.evaluate("""()=>{const m=game().model,target=m.humans.aliveHumans.find(t=>!t.flags.dead && t.visible);
          m.resetDamageMeter();target.health=target.maxHealth=1000000;
          m.humans.damageHuman(target,100,m.zombies.zombies[0]);
          m.humans.damageHuman(target,200,m.skeleton.skeletons.find(t=>!t.flags.dead));
          for(const unit of m.creatures.creatures)m.humans.damageHuman(target,50,unit);
          m.zombies.aliveHumans=m.humans.aliveHumans;
          const h=m.graveyard.harpies;h.addAndRemoveHarpies();h.getBomb(h.sprites[0]);
          const bomb=h.sprites[0].bomb;bomb.x=target.x;bomb.y=target.y;bomb.floor=target.y;
          bomb.target=target;bomb.dropped=true;bomb.fire=false;h.updateBomb(bomb,.001);
          m.updateCombatStats(Date.now()+100);
          return m.damageTotals.zombies===100 && m.damageTotals.skeleton===200 && m.damageTotals.golem1===50 &&
            m.damageTotals.golem4===50 && m.damageTotals.harpies>0;
        }""")
        page.evaluate("""()=>{const z=game();z.openSidePanel('factory');z.factory.changeFactoryTab('creatures');
          angular.element(document.body).scope().$apply();}""")
        first = page.locator(".shop .upgrade.parts").first
        assert first.locator(".creature-stat-grid").is_visible()
        assert "HP" in first.text_content() and "Melee DPS" in first.text_content()
        assert "Actual DPS" in first.text_content()
        page.screenshot(path=str(output / "incremancer-creature-stats.png"))
        page.evaluate("""()=>{const z=game();z.closeSidePanels();z.showStats=true;angular.element(document.body).scope().$apply();}""")
        assert page.get_by_role("heading", name="Army & damage", exact=False).is_visible()
        assert page.locator(".combat-table tbody tr").filter(has=page.get_by_role("rowheader", name="Harpies", exact=True)).count() == 1
        page.screenshot(path=str(output / "incremancer-army-stats.png"))
        page.set_viewport_size({"width": 560, "height": 900})
        page.screenshot(path=str(output / "incremancer-army-stats-narrow.png"))
        assert page.locator(".level-stats").evaluate("e=>e.getBoundingClientRect().width<=window.innerWidth")
        page.set_viewport_size({"width": 1280, "height": 1000})
        page.evaluate("""()=>{const z=game();z.showStats=false;z.openSidePanel('ascension');angular.element(document.body).scope().$apply();}""")
        assert page.get_by_role("heading", name="Ascension Shop", exact=True).is_visible()
        assert "3 Ascension Points" in page.locator(".ascension-panel").text_content()
        page.screenshot(path=str(output / "incremancer-ascension-shop.png"))
        for name in ["Eternal Auto Shop", "Eternal Construction", "Eternal Factory"]:
            row = page.locator(".ascension-panel .legacy-card").filter(has=page.get_by_role("heading", name=name, exact=True))
            row.get_by_role("button", name="Buy", exact=False).click()
            assert row.get_by_role("button", name="Owned permanently", exact=True).is_disabled()
        assert page.evaluate("game().model.ascensionPoints()") == 0
        assert page.evaluate("""()=>{const z=game();z.openSidePanel('prestige');
          return z.upgrades.every(row=>![112,114].includes(row.id));}""")
        # Capture deliberately different normal/prestige and factory choices before a real reset.
        assert page.evaluate("""()=>{const m=game().model,u=m.upgrades,d=m.persistentData;
          for(const row of [...u.upgrades,...u.prestigeUpgrades])row.auto=false;
          const selected=u.upgrades.find(r=>!r.requires && r.costType==='blood');
          selected.auto=true;window.selectedShopId=selected.id;u.prestigeUpgrades[0].auto=true;
          window.selectedPrestigeId=u.prestigeUpgrades[0].id;
          m.partFactory.generators[0].auto=true;m.partFactory.generators[1].auto=false;
          m.creatureFactory.creatures[0].autoLevel=true;m.creatureFactory.creatures[0].autobuild=4;
          m.creatureFactory.creatures[1].autoLevel=false;m.creatureFactory.creatures[1].autobuild=0;
          m.autoconstruction=true;m.saveData();d.levelsCompleted.push(2500);m.ascend();
          return d.ascensionLevel===4 && m.ascensionPoints()===1 && m.autoUpgrades && m.autoconstructionUnlocked && m.autoconstruction &&
            u.upgrades.find(r=>r.id===window.selectedShopId).auto && u.prestigeUpgrades.find(r=>r.id===window.selectedPrestigeId).auto &&
            m.creatureFactory.creatures[0].autoLevel && m.creatureFactory.creatures[0].autobuild===1 &&
            !m.creatureFactory.creatures[1].autoLevel && d.upgrades.length===0 && d.constructions.length===0 && d.savedCreatures.length===0 &&
            m.skeleton.skeletons.length===0 && m.creatures.creatures.length===0;
        }""")
        assert page.evaluate("""()=>{const m=game().model,d=m.persistentData,u=m.upgrades;
          d.parts=1e12;m.creatureFactory.update(10);d.parts=0;
          if(m.creatureFactory.creatures.some(c=>c.building))return false;
          d.pauseShopAutomation=false;
          const selected=u.upgrades.find(r=>r.id===window.selectedShopId);d.blood=u.upgradePrice(selected);
          u.updateAutoUpgrades();m.saveData();return u.currentRank(selected)===1;
        }""")
        page.reload(wait_until="networkidle")
        assert page.evaluate("game().model.autoUpgrades && game().model.autoconstructionUnlocked && game().model.autoconstruction")
        assert page.evaluate("game().model.creatureFactory.creatures[0].autoLevel && game().model.partFactory.generators[0].auto")
        assert page.evaluate("game().model.persistentData.savedCreatures.length===0 && !game().model.constructions.monsterFactory")
        # Explicitly disabled settings stay off on the next reload.
        page.evaluate("""()=>{const m=game().model;m.autoconstruction=false;
          for(const row of m.upgrades.upgrades)row.auto=false;
          m.creatureFactory.creatures[0].autoLevel=false;m.creatureFactory.creatures[0].autobuild=0;m.saveData();}""")
        page.reload(wait_until="networkidle")
        assert page.evaluate("!game().model.autoconstruction && game().model.upgrades.upgrades.every(r=>!r.auto)")
        assert page.evaluate("!game().model.creatureFactory.creatures[0].autoLevel && game().model.creatureFactory.creatures[0].autobuild===0")
        assert not errors, errors
        browser.close()
        print("Passed real damage/harpy attribution, creature/army stats, responsive layout, Ascension Shop purchases, permanent settings, real reset, auto-purchase and reload.")
finally:
    server.shutdown()
    server.server_close()
