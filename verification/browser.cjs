const {chromium}=require('playwright-core');
const fs=require('node:fs'),assert=require('node:assert/strict');
const sizes=[[1920,1080],[1440,900],[1280,800],[1024,768],[768,1024],[430,932],[390,844],[375,812]];
const report=[];
(async()=>{
 const browser=await chromium.launch(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{});
 try{
 for(const [width,height] of sizes){
 for(const [site,url] of Object.entries({local:'http://127.0.0.1:5111/menu',original:'https://cafehuas.framer.website/menu'})){
 const page=await browser.newPage({viewport:{width,height},hasTouch:width<=768});
 const dir='verification/'+width+'/'+site;
 fs.mkdirSync(dir,{recursive:true});
 const result={site,width,height,errors:[],filters:{},sections:[]};
 report.push(result);
 page.on('pageerror',e=>result.errors.push(e.message));
 page.on('console',e=>{if(e.type()==='error')result.errors.push(e.text())});
 page.on('requestfailed',r=>result.errors.push(r.url()));
 page.on('response',r=>{if(r.status()>=400)result.errors.push(r.url())});
 try{
 await page.addInitScript(()=>{
 window.stats={cls:0,longTasks:0};
 for(const type of ['layout-shift','largest-contentful-paint','longtask']){
 new PerformanceObserver(list=>{for(const e of list.getEntries()){
 if(type==='layout-shift'&&!e.hadRecentInput)stats.cls+=e.value;
 if(type==='largest-contentful-paint')stats.lcp=e.startTime;
 if(type==='longtask')stats.longTasks++;
 }}).observe({type,buffered:true});
 }
 });
 await page.goto(url,{waitUntil:'load'});
 await page.evaluate(()=>document.fonts.ready);
 await page.waitForTimeout(1200);
 await page.screenshot({path:dir+'/top.png'});
 result.overflow=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
 for(const [i,section] of (await page.locator('main section:visible,footer:visible').all()).entries()){
 await section.scrollIntoViewIfNeeded();
 await page.waitForTimeout(850);
 result.sections.push(await section.evaluate(el=>[el.dataset.framerName,el.offsetWidth,el.offsetHeight,getComputedStyle(el).opacity]));
 await section.screenshot({path:dir+'/'+i+'.png'});
 }
 result.broken=await page.evaluate(async()=>{const imgs=[...document.images].filter(i=>i.getClientRects().length);await Promise.allSettled(imgs.map(i=>i.decode()));return imgs.filter(i=>!i.naturalWidth).map(i=>i.src)});
 await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
 await page.waitForTimeout(800);
 await page.screenshot({path:dir+'/full.png',fullPage:true});
 result.metrics=await page.evaluate(()=>({...stats,heap:performance.memory?.usedJSHeapSize}));
 if(width<810){
 await page.getByRole('button',{name:'Open site menu'}).click();
 await page.getByRole('button',{name:'Close site menu'}).click();
 }
 for(const [name,count] of Object.entries({Coffee:7,Tea:3,Bakes:4,Food:3,Combos:3,All:20})){
 const button=page.getByRole('button',{name,exact:true});
 await button.click();
 await page.waitForTimeout(850);
 result.filters[name]=await page.locator('#full-menu h3:visible').allTextContents();
 assert.equal(new Set(result.filters[name]).size,count);
 }
 }catch(e){result.errors.push(e.message)}
 finally{await page.close();fs.writeFileSync('verification/results.json',JSON.stringify(report,null,2))}
 }
 }
 }finally{await browser.close()}
 if(report.some(r=>r.errors.length||r.overflow||r.broken?.length))process.exitCode=1;
})();
