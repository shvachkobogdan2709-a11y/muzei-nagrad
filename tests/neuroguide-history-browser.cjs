const assert=require("node:assert/strict");
const {chromium}=require("playwright");
(async()=>{
  const base=process.env.MUSEUM_TEST_URL||"http://127.0.0.1:8765/";
  const browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:["--no-sandbox"]});
  try{
    for(const viewport of [{width:390,height:844},{width:1280,height:800}]){
      const page=await browser.newPage({viewport});
      const errors=[],requests=[];
      page.on("pageerror",error=>errors.push(error.message));
      page.on("request",r=>{if(r.url().includes("/functions/v1/museum-neuroguide-own-test"))requests.push(r.url());});
      await page.route("**/*",route=>route.request().url().startsWith(base)?route.continue():route.abort());
      await page.addInitScript(()=>localStorage.setItem("guide-voice","off"));
      await page.goto(base+"index.html",{waitUntil:"domcontentloaded"});
      await page.locator("#heroGuide").click();
      assert(await page.getByRole("button",{name:"Кто и зачем придумал награды?"}).isVisible());
      const ask=async q=>{
        await page.locator("#gInput").fill(q);
        await page.locator("#gForm button[type=submit]").click();
        await page.waitForFunction(()=>!document.querySelector(".g-typing"));
        return page.locator("#gLog .g-msg").last();
      };
      let msg=await ask("почему на георгиевской ленте такие цвета?");
      assert.match(await msg.innerText(),/пороховым дымом/);
      assert.match(await msg.innerText(),/1769/);
      assert.equal(await msg.locator("[data-history-answer=georgeRibbon]").count(),1);
      assert.equal(await msg.locator(".g-chip").count(),0);
      assert.equal(await msg.locator(".g-src a").count(),3);
      await msg.locator("summary").click();
      assert(await msg.getByText("Президентская библиотека — история ордена Святого Георгия").isVisible());
      msg=await ask("А почему именно такие цвета?");
      assert.match(await msg.innerText(),/историческое толкование/);
      msg=await ask("Чем отличается Георгиевская лента от гвардейской?");
      assert.equal(await msg.locator("[data-history-answer=guardRibbon]").count(),1);
      msg=await ask("За что вручали Георгиевский крест?");
      assert.equal(await msg.locator("[data-history-answer]").count(),0);
      msg=await ask("а кто и почему решили вообще выдавать награды");
      assert.match(await msg.innerText(),/нет одного известного изобретателя/);
      assert.equal(await msg.locator("[data-history-answer=origins]").count(),1);
      assert(await msg.locator(".g-src a").count()>=3);
      msg=await ask("а в России?");
      assert.match(await msg.innerText(),/1698/);
      msg=await ask("а в СССР?");
      assert.match(await msg.innerText(),/1918/);
      msg=await ask("а в Японии?");
      assert.match(await msg.innerText(),/1875/);
      msg=await ask("а почему?");
      assert.match(await msg.innerText(),/традиционную национальную символику/);
      msg=await ask("Когда учредили орден Славы?");
      assert.match(await msg.innerText(),/8 ноября 1943/);
      assert.equal(await msg.locator("[data-history-answer]").count(),0);
      msg=await ask("А из чего он сделан?");
      assert.match(await msg.innerText(),/золото|серебро/i);
      assert.equal(await msg.locator("[data-history-answer]").count(),0);
      assert.equal(requests.length,0,"History guide must work before network consent");
      assert.deepEqual(errors,[]);
      console.log("PASS local history, context, sources, existing award answers and privacy",viewport);
      await page.close();
    }
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exit(1);});
