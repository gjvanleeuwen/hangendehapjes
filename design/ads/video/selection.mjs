// Verify the actual review cards, then use their selected assets for delivery.
import {existsSync,writeFileSync,readFileSync} from "node:fs";
import {resolve,relative} from "node:path";
import {pathToFileURL,fileURLToPath} from "node:url";
import assert from "node:assert/strict";
const toolkit=process.env.BANDWEB_MEDIA||"../bandweb/scripts/media";
const {chromium}=await import(pathToFileURL(resolve(toolkit,"../../frontend/node_modules/playwright/index.mjs")));
const dir=resolve("design/ads"), target=dir+"/out/jan27/selectie/";
const url=pathToFileURL(dir+"/storyboard-jan27.html").href;
const browser=await chromium.launch({channel:"chrome"});
try{
 const p=await browser.newPage({viewport:{width:1300,height:960}});
 p.on("pageerror",console.error);
 p.setDefaultTimeout(7500);
 await p.goto(url);
 assert.equal(await p.locator("main > section .ad").count(),9);
 assert.equal(await p.locator("main > section video").count(),1);
 assert.equal(await p.locator("details .ad").count(),1);
 const items=await p.evaluate(()=>sections.slice(0,-1).flatMap(([key,title,ads])=>ads.filter(a=>!a.preview).map(a=>({
   id:a.utm, title:a.id, primary:a.primary, headline:a.headline, link:$(a.utm).querySelector(".cta").href,
   cards:a.cards?.map(c=>c[1]),files:[],review:[]
 }))));
 const b1=new URL(items.find(ad=>ad.id==='drie-taarten-foto').link);
 assert.equal(b1.hash,'#bruidstaarten');
 assert.equal(b1.searchParams.get('utm_content'),'drie-taarten-foto');
 assert.equal(await p.locator('#allCopy article').count(),10);
 const allText=await p.locator('#allCopy').textContent();
 assert.doesNotMatch(allText,/—|\b(tafel|uw|u)\b|geen fondant|8 smaken|vanaf €11,50/i);
 assert.match(allText,/6 de smaken/);
 const copy=id=>items.find(ad=>ad.id===id);
 assert.match(copy('klassiek-carrousel').headline,/in de smaak valt/);
 assert.match(copy('klassiek-carrousel').primary,/op maat.*afwerking.*6 de smaken/);
 assert.match(copy('tiramisutaart-drieluik').headline,/live op jullie bruiloft/i);
 assert.doesNotMatch(copy('sweettable-foto').primary,/€|per portie/);
 assert.match(copy('drie-taarten-foto').primary,/klassieke bruidstaart.*tiramisutaart.*millefoglie/);
 for(const field of ['.primary','.headline']){
   assert.equal(await p.locator('#klassiek-carrousel '+field).textContent(),await p.locator('#bruidstaart-aansnijden-bloemen '+field).textContent());
 }
 await p.screenshot({path:target+"overzicht.jpg"});
 await p.click('#copyReview summary');
 await p.locator('#copyReview').screenshot({path:target+'teksten.jpg'});
 await p.click('[data-view="hartig-zoet"]');
 assert.equal(await p.locator('#category').inputValue(),'reserve');
 await p.click('#copyReview summary');
 await p.selectOption('#category','');
 for(const fmt of ["feed","story"]){
    await p.click("#"+fmt);
    for(const entry of items){
        const ad=p.locator("#"+entry.id);
        for(let i=0;i<(entry.cards?.length||1);i++){
          const url=await ad.locator("[download]").evaluate(el=>el.href);
          const path=relative(dir,fileURLToPath(url));
          assert(existsSync(dir+"/"+path),path);
          if(!entry.files.includes(path))entry.files.push(path);
          if(entry.cards)await ad.locator(".next").click();
        }
        if(await ad.locator("video").count()){
          const video=ad.locator("video");
          await video.evaluate(async el=>{await el.play();el.pause();el.currentTime=7.5});
          for(const variant of [0,1,0]){
            await ad.locator('[data-text="'+variant+'"]').click();
            await p.waitForFunction(()=>{
              const v=document.querySelector("main video");
              return v.paused && v.readyState>=2 && !v.seeking && Math.abs(v.currentTime-7.5)<.05;
            });
            const seconds=await video.evaluate(el=>el.duration);
            assert((await ad.locator(".kind").textContent()).includes(seconds.toLocaleString("nl-NL",{maximumFractionDigits:1})+" s"));
            const src=await video.evaluate(el=>el.src);
            assert.equal(src,await ad.locator("[download]").evaluate(el=>el.href));
            assert(src.endsWith(variant?"-tekst.mp4":"tiramisutaart.mp4"));
            const path=relative(dir,fileURLToPath(src));
            assert(existsSync(dir+"/"+path));
            if(!entry.files.includes(path))entry.files.push(path);
            const poster=await video.evaluate(el=>el.poster);
            const sheet=await ad.locator(".tools a").last().evaluate(el=>el.href);
            for(const link of [poster,sheet]){
              assert(existsSync(fileURLToPath(link)));
              const rel=relative(dir,fileURLToPath(link));
              if(!entry.review.includes(rel))entry.review.push(rel);
            }
          }
        }
    }
    await p.click("#labels");
    assert.doesNotMatch(await p.locator('#sweettable-foto img').getAttribute('src'),/-prijs/);
    const preview=p.locator("#bruidstaart-aansnijden-bloemen");
    assert.equal(await preview.locator(".pages button").count(),3);
    for(const code of ["B2a","bloemen","B2a-wij"]){
      const source=await preview.locator("img").evaluate(async img=>{await img.decode();return img.src});
      assert(source.endsWith("/"+code+"-"+fmt+".jpg"),source);
      assert.equal(await preview.locator("[download]").count(),0);
      await preview.locator(".next").click();
    }
    for(const url of await p.locator("main img").evaluateAll(els=>els.map(e=>e.src)))assert(existsSync(fileURLToPath(url)),url);
    await p.click("#labels");
    const player=p.locator("main video");
    await player.evaluate(v=>v.play());
    await p.waitForFunction(()=>document.querySelector("main video").currentTime>7.6);
    await p.click('[data-text="1"]');
    await p.waitForFunction(()=>{
      const v=document.querySelector("main video");
      return v.currentTime>7.7 && !v.paused;
    });
    await player.evaluate(v=>v.pause());
    await p.click('[data-text="0"]');
 }
 await p.selectOption("#category","klassiek");
 assert.equal(await p.locator(".ad").count(),2);
 assert.equal(await p.locator("#bruidstaart-aansnijden-bloemen [download]").count(),0);
 assert.equal(await p.locator("#bruidstaart-rode-rozen").count(),0);
 await p.screenshot({path:target+"klassiek.jpg"});
 await p.selectOption("#category","reserve");
 for(let i=0;i<4;i++){assert(existsSync(fileURLToPath(await p.locator(".ad img").evaluate(e=>e.src))));await p.click(".next")}
 await p.setViewportSize({width:390,height:844});
 await p.selectOption("#category","");
 assert.equal(await p.evaluate(()=>document.body.scrollWidth),390);
 await p.goto(url+"#plan");
 await p.locator("#plan").evaluate(el=>el.open=true);
 assert.equal(await p.locator('#plan fieldset').count(),7);
 assert.match(await p.locator('#projection').textContent(),/252.*42.*84.*162.*105/);
 await p.fill('#share','20');
 assert.match(await p.locator('#projection').textContent(),/16,80.*65.*42.*onder/);
 await p.fill('#daily','12');
 assert.match(await p.locator('#projection').textContent(),/168.*28.*56/);
 await p.fill('#daily','18');
 await p.fill('#share','50');
 const score=async (id,values)=>{
   for(const [key,value] of Object.entries(values))
     await p.locator('[name="'+id+'-'+key+'"]').fill(String(value));
   return p.locator('#week-'+id+' output').textContent();
 };
 assert.match(await score('T1',{cost:'22,00',clicks:100,visits:100,views:8}),/Stop.*11%/);
 assert.match(await score('T1',{views:11,leads:1,wins:0}),/Verkeersdoel gehaald/);
 assert.match(await score('B2',{cost:30,clicks:100,visits:99,views:14}),/Nog geen oordeel/);
 assert.match(await score('B2',{visits:100,views:15}),/Verkeersdoel gehaald/);
 assert.match(await score('B2',{cost:34,views:17}),/Grensgeval/);
 assert.match(await score('B2',{cost:35,views:18}),/Klikprijs boven/);
 assert.match(await score('B2',{cost:30,views:101}),/Controleer/);
 assert.match(await score('B2',{cost:30,views:0}),/Te weinig/);
 assert.match(await score('M1',{cost:30,clicks:150,visits:100,views:10}),/verschil tussen klikken.*15 formulierbezoeken/);
 assert.match(await score('V1',{cost:35,clicks:140,visits:120,views:20,impressions:16000,starts:4000,ends:700,warm:999}),/Verkeersdoel gehaald.*te weinig bereik.*25%/);
 assert.match(await score('V1',{warm:1000,ends:0}),/Datumcheck later.*0%/);
 assert.match(await p.locator('#totals').textContent(),/117,00.*K · Klassiek.*30,00.*T · Tiramisutaart.*57,00.*M · Millefoglie.*30,00/s);
 await score('B2a',{cost:5});
 assert.match(await p.locator('#split-1').textContent(),/35,00.*ongelijke/);
 await score('B2a',{cost:54});
 assert.match(await p.locator('#split-1').textContent(),/Budget bereikt/);
 await score('B2a',{cost:55});
 assert.match(await p.locator('#split-1').textContent(),/Boven budget/);
 await score('B2a',{cost:''});
 assert.match(await p.locator('#split-1').textContent(),/van €42/);
 await score('B1',{cost:42});
 assert.match(await p.locator('#split-0').textContent(),/Budget bereikt/);
 await score('B1',{cost:30,clicks:110,visits:103,views:17});
 await score('M2',{cost:0});
 assert.match(await p.locator('#versus').textContent(),/B1.*1,76.*Producten.*2,85/s);
 assert.equal(await p.evaluate(()=>document.body.scrollWidth),390);
 const [download]=await Promise.all([p.waitForEvent('download'),p.click('#saveResults')]);
 assert.equal(download.suggestedFilename(),'resultaten-jan27.csv');
 const csv=readFileSync(await download.path(),'utf8').trim().split('\n');
 assert.equal(csv.length,8);
 assert.match(csv[3],/^B2a;4–17 jan;K/);
 await p.setViewportSize({width:1360,height:1040});
 await p.locator('#plan').screenshot({path:target+'testplan-check.jpg'});
 for(const [n,ids] of [[1,['drie-taarten-foto','klassiek-carrousel','bruidstaart-aansnijden-bloemen','tiramisutaart','tiramisutaart-drieluik','millefoglie-hero','millefoglie-split']],[2,['sweettable-foto','tiramisutaart-kasteel']]]){
   await p.click('[data-pair="'+n+'"]');
   assert.deepEqual(await p.locator('main .ad').evaluateAll(nodes=>nodes.map(el=>el.id)),ids);
   assert.equal(await p.locator('main .wall').count(),n===1?4:2);
   if(n===1){
     await p.click('#klassiek-carrousel .next');
     const link=new URL(await p.locator('#klassiek-carrousel .cta').getAttribute('href'));
     assert.equal(link.searchParams.get('utm_content'),'klassiek-carrousel');
     await p.click('#klassiek-carrousel .prev');
     assert.match(await p.locator('main video').getAttribute('src'),/tiramisutaart-tekst.mp4$/);
   }
   await p.locator('main').screenshot({path:target+'ronde'+n+'.jpg'});
 }
 await p.goto(url+"?export=1");
 assert.equal(await p.locator(".ad").count(),23);
 assert.equal(await p.locator('img[src*="aansnijden-rode-rozen"]').count(),0);
 assert.equal(await p.locator('.B2a img[src$="noa_aansnijden.jpeg"]').count(),1);
 writeFileSync(target+"selectie.json",JSON.stringify(items,null,2));
 console.log("Verified",items.length,"ads and all three carousels");
}finally{await browser.close()}
