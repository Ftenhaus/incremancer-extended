"""Playtest permanent champion, gear/research retention, construction and income."""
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
        page.evaluate("""()=>{const z=game(),m=z.model,d=m.persistentData;
          d.ascensionLevel=9;d.allTimeHighestLevel=2500;d.trophies=[10,20,30];
          m.startLevel(1);m.gameSpeed=0;z.openSidePanel('ascension');angular.element(document.body).scope().$apply();}""")
        panel = page.locator(".ascension-panel")
        assert panel.locator(".legacy-card").count() == 8
        for name, cost in [("Undying Companion", 1), ("Soulbound Arsenal", 3), ("Immortal Knowledge", 2),
                           ("Grave Architects", 1), ("Necrotic Industry", 2)]:
            row = panel.locator(".legacy-card").filter(has=page.get_by_role("heading", name=name, exact=True))
            row.get_by_role("button", name=f"Buy · {cost} Ascension Point" + ("s" if cost != 1 else ""), exact=True).click()
            assert row.get_by_role("button", name="Owned permanently", exact=True).is_disabled()
        assert page.evaluate("game().model.ascensionPoints()") == 0
        assert page.evaluate("""()=>{const m=game().model;return m.skeleton.persistent.skeletons===1 &&
          m.skeleton.persistent.xpRate===1 && JSON.stringify(m.persistentData.trophies)==='[10,20,30]';}""")
        page.screenshot(path=str(output / "incremancer-ascension-expanded.png"), full_page=True)
        page.set_viewport_size({"width": 560, "height": 900})
        panel.get_by_role("heading", name="Necrotic Industry", exact=True).scroll_into_view_if_needed()
        page.screenshot(path=str(output / "incremancer-ascension-expanded-narrow.png"))
        assert panel.evaluate("e=>e.scrollWidth<=e.clientWidth+1")

        # Real persistent gear/sets, then an actual full reset. Existing battle actors must be replaced.
        assert page.evaluate("""()=>{const z=game(),m=z.model,c=m.skeleton,d=m.persistentData;
          c.persistent.items=[z.generateStrappedItem(1,7,20),z.generateStrappedItem(2,5,10)];
          c.persistent.items[0].q=true;c.persistent.gearSets=[{name:'Soulbound',slots:[{s:1,id:c.persistent.items[0].id}]}];
          c.persistent.gearSetEquipped=0;window.savedGear=JSON.stringify(c.persistent.items);
          window.savedNextId=c.persistent.currItemId;c.persistent.level=20;c.persistent.xpRate=8;
          c.spawnCreature();c.skeletons[0].health=c.skeletons[0].maxHealth=1e100;
          d.upgrades=[{id:124,rank:3,costType:'bones'},{id:125,rank:2,costType:'parts'},
            {id:126,rank:1,costType:'bones'},{id:24,rank:1,costType:'brains'}];
          d.constructions=[309,310,311,312].map(id=>m.upgrades.constructionUpgrades.find(r=>r.id===id));d.prestigePointsEarned=10;m.prestige();
          if(d.upgrades.length!==3||c.persistent.level!==20)return false;
          d.levelsCompleted=[2500];m.ascend();
          return d.ascensionLevel===10 && m.ascensionPoints()===1 && d.constructions.length===0 &&
            d.upgrades.length===3 && c.persistent.level===1 && c.persistent.xp===0 && c.persistent.xpRate===1 &&
            c.persistent.skeletons===1 && JSON.stringify(c.persistent.items)===window.savedGear &&
            c.persistent.currItemId===window.savedNextId && c.persistent.gearSets[0].name==='Soulbound' &&
            c.persistent.gearSetEquipped===0 && c.skeletons.length===0;
        }""")
        # Gear applies to a freshly spawned champion; retained research needs its buildings.
        assert page.evaluate("""()=>{const m=game().model,c=m.skeleton,d=m.persistentData;
          m.startLevel(1);m.gameSpeed=0;c.spawnCreature();
          if(!(c.skeletons[0].attackDamage>0)||c.championProfile('reaper')!==null)return false;
          d.constructions=[309,310,311,312].map(id=>m.upgrades.constructionUpgrades.find(r=>r.id===id));m.upgrades.applyUpgrades();
          const p=c.championProfile('reaper');
          return Math.abs(p.damage-1.625)<1e-9 && p.power===1.5 && p.hits===3;
        }""")
        # Real construction consumes the same full cost, with multiple ticks per high-speed frame.
        assert page.evaluate("""()=>{const m=game().model,u=m.upgrades,d=m.persistentData;
          d.bones=100;d.currentConstruction={id:306,name:'Speed check',time:4,timeRemaining:4,
            state:u.constructionStates.building,costPerTick:{bones:10}};
          u.constructionTickTimer=1;u.updateConstruction(1.01);
          if(d.currentConstruction.timeRemaining!==2||d.bones!==80)return false;
          u.updateConstruction(5);return !d.currentConstruction&&d.bones===60;
        }""")
        # Production and collection multipliers apply once, and factory offline quotes use the same multiplier.
        assert page.evaluate("""()=>{const m=game().model,d=m.persistentData,p=m.partFactory;
          d.constructions=[];m.upgrades.applyUpgrades();
          const boosted=m.partsPCMod,bones=m.bonesPCMod;
          d.ascensionUpgrades.necroticIndustry=false;m.upgrades.applyUpgrades();
          const base=m.partsPCMod,baseBones=m.bonesPCMod;
          d.ascensionUpgrades.necroticIndustry=true;m.upgrades.applyUpgrades();m.upgrades.applyUpgrades();
          if(Math.abs(boosted/base-1.5)>1e-9||Math.abs(bones/baseBones-1.5)>1e-9||m.partsPCMod!==boosted)return false;
          p.generatorsApplied=[{total:10,time:2,timeLeft:2}];
          const quote=p.updateLongTime(20);p.generatorsApplied=[];
          m.saveData();return Math.abs(quote-100*boosted)<1e-9;
        }""")
        page.reload(wait_until="networkidle")
        assert page.evaluate("""()=>{const m=game().model,c=m.skeleton;return m.ascensionPoints()===1 &&
          m.ascensionUpgrades.filter(u=>m.hasAscensionUpgrade(u.id)).length===5 && c.persistent.items.length===2 &&
          c.persistent.items[0].q && c.persistent.gearSets[0].name==='Soulbound' && c.persistent.xpRate===1 &&
          m.persistentData.upgrades.length===3;}""")
        assert not errors, errors
        browser.close()
        print("Passed five shop purchases, exact costs, champion recruitment, real resets, gear/sets, research gates, high-speed construction, income, offline quotes and reload.")
finally:
    server.shutdown()
    server.server_close()
