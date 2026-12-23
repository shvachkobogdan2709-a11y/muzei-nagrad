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
      msg=await ask("Откуда у людей возник обычай отмечать заслуги почётными знаками?");
      assert.equal(await msg.locator("[data-history-answer=origins]").count(),1);
      msg=await ask("Как устроена процедура отбора кандидатов на медали?");
      assert.equal(await msg.locator("[data-history-answer=rules]").count(),1);
      assert(await msg.locator(".g-src a").count()>0);
      msg=await ask("Когда учредили орден Славы, за что его давали и из какого сплава он сделан?");
      assert.equal(await msg.locator("[data-catalog-passage=glory]").count(),1);
      assert.match(await msg.innerText(),/8 ноября 1943/);
      assert.match(await msg.innerText(),/личный подвиг/);
      assert.match(await msg.innerText(),/серебро/i);
      assert(await msg.locator(".g-src details").count()>0);
      msg=await ask("А кто удостаивался этой награды и из какого сплава она сделана?");
      assert.equal(await msg.locator("[data-catalog-passage=glory]").count(),1);
      assert.match(await msg.innerText(),/Известные кавалеры/i);
      assert.match(await msg.innerText(),/серебро/i);
      msg=await ask("Что изучает фалеристика?");
      assert.equal(await msg.locator("[data-history-answer=phaleristics]").count(),1);
      assert.match(await msg.innerText(),/историческая дисциплина/);
      assert(await msg.locator(".g-src a").count()>=2);
      msg=await ask("Чем орден отличается от медали?");
      assert.equal(await msg.locator("[data-history-answer=types]").count(),1);
      msg=await ask("Для чего нужна орденская книжка?");
      assert.equal(await msg.locator("[data-history-answer=awardDocuments]").count(),1);
      await msg.locator("summary").click();
      assert(await msg.getByText("Культура.РФ — орденская книжка (Алексеевский краеведческий музей)",{exact:true}).isVisible());
      msg=await ask("Когда появились первые советские медали?");
      assert.equal(await msg.locator("[data-history-answer=firstSovietMedals]").count(),1);
      assert.match(await msg.innerText(),/1938/);
      msg=await ask("Когда появились золотые олимпийские медали?");
      assert.equal(await msg.locator("[data-history-answer=olympicMedals]").count(),1);
      assert.match(await msg.innerText(),/1904/);
      msg=await ask("Какие награды есть в Италии?");
      assert.equal(await msg.locator("[data-history-answer=italy]").count(),1);
      msg=await ask("А в Германии?");
      assert.equal(await msg.locator("[data-history-answer=germany]").count(),1);
      assert.match(await msg.innerText(),/1951/);
      msg=await ask("Когда учредили орден Славы?");
      assert.match(await msg.innerText(),/8 ноября 1943/);
      assert.equal(await msg.locator("[data-history-answer]").count(),0);
      await page.evaluate(()=>{
        window.__voiceChunks=[];
        window.museumGuideHybrid={...window.museumGuideHybrid,predict:async text=>{
          window.__voiceChunks.push(text);
          return {blob:new Blob(["test"],{type:"audio/wav"}),processed:true};
        }};
        window.Audio=class {
          play(){this.onplaying?.();this.timer=setTimeout(()=>this.onended?.(),20);return Promise.resolve();}
          pause(){clearTimeout(this.timer);}
        };
      });
      await msg.locator(".g-say").click();
      await page.waitForFunction(()=>window.__voiceChunks.length>0&&!document.querySelector(".g-say.playing"));
      const spoken=await page.evaluate(()=>window.__voiceChunks.join(" "));
      assert.match(spoken,/восьмого ноября тысяча девятьсот сорок третьего года/i);
      assert.doesNotMatch(spoken,/Прослушать|Источники/);
      assert(await page.evaluate(()=>window.__voiceChunks.every(x=>x.length<=118)));
      console.log("PASS voice playback queue, prepared dates, and exclusion of UI labels",viewport);
      assert.equal(requests.length,0,"History guide must work before network consent");
      assert.deepEqual(errors,[]);
      console.log("PASS local history, context, sources, existing award answers and privacy",viewport);
      await page.close();
    }
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exit(1);});
