// Export only photo-ready frames. Preserve the board's inline crop positions.
import {mkdirSync, readdirSync, writeFileSync} from "node:fs";
import {resolve} from "node:path";
import {pathToFileURL} from "node:url";
const toolkit=process.env.BANDWEB_MEDIA || "../bandweb/scripts/media";
const {chromium}=await import(pathToFileURL(resolve(toolkit,"../../frontend/node_modules/playwright/index.mjs")));
const out="design/ads/out/jan27/photos";
mkdirSync(out,{recursive:true});
const browser=await chromium.launch({channel:"chrome"});
try {
 const p=await browser.newPage({viewport:{width:360,height:640},deviceScaleFactor:3});
 p.on("pageerror",console.error);
 await p.goto(pathToFileURL(resolve("design/ads/storyboard-jan27.html")).href+"?export=1");
 const images=readdirSync("static/images/optimized");
 const ids=await p.evaluate(async images=>{
    await Promise.all([...document.images].map(async im=>{
      const file=images.find(f=>f.startsWith(im.title+"-")&&/^-\d+\.jpg$/.test(f.slice(im.title.length)));
      if(file) im.src=IMG+file;
      try{await im.decode()}catch{throw Error(im.src)}
    }));
    return [...document.querySelectorAll(".ad")].map(el=>{
      const id=el.querySelector("h3").textContent;
      return id.split(" ")[0]+(id.includes("laatste")?"-wij":id.includes("(swipe)")?"-"+id.split(" ")[3]:"")
    });
 },images);
 if(!ids.length || new Set(ids).size!==ids.length) throw Error(ids);
 await p.addStyleTag({content:".frame{position:fixed;inset:0 auto auto 0;width:360px;z-index:10;display:none} .frame.active{display:block} body.story .label{top:15%}"});
 const only=process.argv.slice(2);
 const list=[];
 for (const [i,id] of ids.entries()) {
    if(["B3","B4","B5"].includes(id) || (only.length && !only.includes(id))) continue;
    const label=await p.locator(".frame").nth(i).evaluate(el=>{
      document.querySelector(".active")?.classList.remove("active");
      el.classList.add("active");
      return el.querySelector(".label").textContent;
    });
    for(const story of [false,true])for(const priced of label?[false,true]:[false]){
      await p.evaluate(([s,l])=>{document.body.classList.toggle("story",s);document.body.classList.toggle("labels",l)},[story,priced]);
      const name=id+"-"+(story?"story":"feed")+(priced?"-prijs":"")+".jpg";
      await p.screenshot({path:out+"/"+name,quality:96,clip:{x:0,y:0,width:360,height:story?640:450}});
      list.push(name);
    }
 }
 console.log(ids,list.length);
 if(!only.length) writeFileSync(out+"/files.json",JSON.stringify(list));
}finally{await browser.close()}
