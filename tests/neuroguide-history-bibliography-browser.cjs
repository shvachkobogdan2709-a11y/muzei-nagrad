const assert=require("node:assert/strict");
const {chromium}=require("playwright");
const {createMuseumHistoryGuide}=require("../assets/neuroguide-ai.js");
(async()=>{
  const base=process.env.MUSEUM_TEST_URL||"http://127.0.0.1:8765/";
  const browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:["--no-sandbox"]});
  try{
    for(const viewport of [{width:390,height:844},{width:1280,height:800}]){
      const page=await browser.newPage({viewport});
      const errors=[];
      page.on("pageerror",error=>errors.push(error.message));
      await page.route("**/*",route=>route.request().url().startsWith(base)?route.continue():route.abort());
      await page.addInitScript(()=>localStorage.setItem("guide-voice","off"));
      // Check both direct entry and in-page navigation (the website uses history.pushState).
      await page.goto(base+(viewport.width<600?"sources.html":"index.html"),{waitUntil:"domcontentloaded"});
      if(viewport.width>=600)await page.locator('.nav a[data-page="sources"]').first().click();
      const lib=page.locator("[data-museum-bibliography]");
      await lib.waitFor({state:"visible"});
      const guide=createMuseumHistoryGuide();
      const expected=new Set([...require("../assets/museum-award-sources.js").sourceEntries().map(e=>e.url),...guide.sourceEntries().map(e=>e.url),"https://docs.historyrussia.org/ru/nodes/300733"]);
      const links=await lib.locator("a[href]").evaluateAll(as=>as.map(a=>a.getAttribute("href")));
      assert.equal(links.length,expected.size);
      assert.deepEqual(new Set(links),expected);
      assert.equal(await lib.locator("details.mb-group").count(),5);
      assert.equal(await lib.locator("details.mb-citation").count(),expected.size);
      const citation=lib.locator("details.mb-group[open] details.mb-citation").first();
      await citation.locator("summary").click();
      assert.match(await citation.locator("p").first().innerText(),/\[Электронный ресурс\].*URL: https:\/\//s);
      assert(await lib.evaluate(e=>e.scrollWidth<=e.clientWidth+2));
      await citation.locator("summary").click();
      assert.match(await lib.locator("[role=status]").innerText(),new RegExp(String(expected.size)));
      const search=lib.getByRole("searchbox");
      await search.fill("георгиевской ленты");
      assert(await lib.locator("li:not([hidden]) a").count()>=1);
      assert(await lib.locator("li:not([hidden]) a").first().isVisible());
      assert(await lib.locator("li:not([hidden]) a").count()<expected.size);
      await search.fill("неопределённость даты учреждения ордена");
      assert(await lib.locator("li:not([hidden]) a").count()>=1);
      await search.fill("ФН-507");
      assert(await lib.locator("li:not([hidden]) a").count()>=1);
      await search.fill("проверка_нулевого_результата");
      assert.match(await lib.locator("[role=status]").innerText(),/Ничего не найдено/);
      assert.equal(await lib.locator("li:not([hidden])").count(),0);
      await search.fill("");
      assert.equal(await lib.locator("li:not([hidden])").count(),expected.size);
      assert(await lib.evaluate(e=>e.scrollWidth<=e.clientWidth+2));
      assert.deepEqual(errors,[]);
      console.log("PASS bibliography direct/navigation, exact coverage, search, reset and layout",viewport);
      await page.close();
    }
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exit(1);});
