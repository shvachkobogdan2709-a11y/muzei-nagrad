const assert=require("node:assert/strict");
const {chromium}=require("playwright");
const sources=require("../assets/museum-award-sources.js");
(async()=>{
  const base=process.env.MUSEUM_TEST_URL||"http://127.0.0.1:8765/";
  const browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:["--no-sandbox"]});
  try{
    for(const viewport of [{width:390,height:844},{width:1280,height:800}]){
      const page=await browser.newPage({viewport});
      const errors=[],requested=[];
      page.on("pageerror",error=>errors.push(error.message));
      page.on("request",r=>requested.push(r.url()));
      // Simulate failure of the production renderer on purpose, even when it is same-origin.
      await page.route("**/*",route=>{const url=route.request().url();return url.startsWith(base)&&!url.includes("/vendor/model-viewer-4.1.0/model-viewer.min.js")?route.continue():route.abort();});
      await page.addInitScript(()=>localStorage.setItem("guide-voice","off"));
      await page.goto(base+"index.html",{waitUntil:"domcontentloaded"});
      await page.waitForFunction(()=>window.museumAwardSources&&document.getElementById("ngTour"));
      assert(!requested.some(u=>u.includes("model-viewer.min.js")));
      assert(!requested.some(u=>u.includes("neuroguide-empire.webp")));
      const ids=await page.evaluate(()=>AWARDS.map(a=>a.id));
      assert.equal(ids.length,83);
      for(const id of ids){assert(sources.forAward(id).length,id);assert(sources.forAward(id).every(r=>r.url.startsWith("https://")&&r.scope));}
      const fit=()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2);
      assert(await fit());
      await page.locator('.nav a[data-page="timeline"]').click();
      assert.match(await page.title(),/Хронология/);
      const era=page.locator('#tlEras [data-tl-era="rf"]');
      await era.click();
      assert.equal(await era.getAttribute("aria-pressed"),"true");
      assert(await page.locator('#tl [data-open="rf-andrew"]').count()===1);
      assert(await fit());
      if(viewport.width<700)assert.equal(await page.locator("#tl").evaluate(e=>getComputedStyle(e).display),"grid");
      await page.locator('#tl [data-open="rf-andrew"]').click();
      const dlg=page.locator("#dlg");
      await dlg.waitFor({state:"visible"});
      await dlg.getByText("Источники и документы",{exact:true}).click();
      assert.equal(await dlg.locator(".award-reference").count(),sources.forAward("rf-andrew").length);
      assert(await dlg.locator(".award-reference a").first().isVisible());
      if(await dlg.locator('[data-suv-mode="3d"]').count()){
        await dlg.locator('[data-suv-mode="3d"]').click();
        await dlg.locator("[data-suv-fallback]").waitFor({state:"visible",timeout:20000});
        assert(await dlg.locator("[data-suv-photo]").isVisible());
        assert(requested.some(u=>u.includes("/vendor/model-viewer-4.1.0/model-viewer.min.js")),"production module was actually requested and blocked");
      }
      await page.evaluate(()=>document.getElementById("dlg").close());
      await page.locator('.nav a[data-page="tours"]').click();
      assert.match(await page.title(),/^Экскурсии/);
      assert(await page.locator("#tours").isVisible());
      assert(!(await page.locator("#tour-guides").isVisible()));
      assert.equal(await page.locator("#tours [data-tour-route]").count(),9);
      assert.equal(await page.locator("#tours .tour-feature-grid button").count(),2);
      assert.equal(await page.locator("#tours .tour-era-grid button").count(),3);
      assert.equal(await page.locator("#tours .museum-lesson").count(),4);
      assert(await fit());
      for(const [id,n] of [["overview",9],["empire",15],["ussr",46],["rf",22],["all",83]]){
        await page.locator('#tours [data-tour-route="'+id+'"]').click();
        const dialog=page.locator("#ngTour");
        assert(await dialog.isVisible());
        assert.equal(await page.locator("#ngtRoute").inputValue(),id);
        assert.equal(await page.locator("#ngtRoute optgroup").count(),2);
        assert.match(await page.locator("#ngtCount").innerText(),new RegExp(String(n)));
        assert.equal(await dialog.locator('[data-ngt="auto"]').getAttribute("aria-pressed"),"true");
        await dialog.locator('[data-ngt="close"]').click();
      }
      await page.locator('[data-lesson="lesson-civil"]').click();
      const tour=page.locator("#ngTour");
      await tour.waitFor({state:"visible"});
      assert.equal(await page.locator("#ngtRoute").inputValue(),"lesson-civil");
      assert.match(await page.locator("#ngtNarration").innerText(),/Добро пожаловать/);
      assert.match(await page.locator("#ngtLesson").innerText(),/общественно значимые/);
      assert.equal(await tour.locator('[data-ngt="auto"]').getAttribute("aria-pressed"),"false");
      assert(await tour.evaluate(e=>e.scrollWidth<=e.clientWidth+2));
      await tour.locator('[data-ngt="next"]').click();
      assert.match(await page.locator("#ngtQuestion").innerText(),/трудовые заслуги/);
      assert(await page.locator("#ngtQuestion").isVisible());
      await tour.locator('[data-ngt="close"]').click();
      await page.locator('.nav a[data-page="sources"]').click();
      assert.match(await page.title(),/Источники/);
      assert(await page.locator("[data-museum-bibliography]").isVisible());
      assert(await fit());
      await page.goto(base+"guides.html",{waitUntil:"domcontentloaded"});
      assert(await page.locator("#tour-guides .tg-card").first().isVisible());
      assert(!(await page.locator("#tours").isVisible()));
      assert.equal(await page.locator("#tour-guides .museum-lesson").count(),0);
      assert(await fit());
      await page.goto(base+"tours.html",{waitUntil:"domcontentloaded"});
      assert(await page.locator("#tours .museum-lesson").first().isVisible());
      assert.equal(await page.locator('.nav a[data-page="tours"]').getAttribute("aria-current"),"page");
      await page.locator('.nav a[data-page="tour-guides"]').click();
      assert(await page.locator("#tour-guides .tg-card").first().isVisible());
      await page.goBack();
      assert(await page.locator("#tours").isVisible());
      assert(await fit());
      assert.deepEqual(errors,[]);
      console.log("PASS all 83 sources, timeline, titles, model fallback, dedicated tours, team, responsive layout",viewport);
      await page.close();
    }
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exit(1);});
