const {JSDOM}=require('jsdom'), fs=require('node:fs'), assert=require('node:assert/strict');
for(const page of fs.readdirSync('dist',{recursive:true}).filter(f=>f.endsWith('.html'))){
 const {window:w}=new JSDOM(fs.readFileSync('dist/'+page,'utf8').replace(/<style[^>]*>[\s\S]*?<\/style>/g,''),{runScripts:'outside-only'});
 w.matchMedia=()=>({matches:true});
 w.IntersectionObserver=class{constructor(cb){this.cb=cb} observe(target){this.cb([{target,isIntersecting:true}])} unobserve(){}};
 w.eval(fs.readFileSync('repair.js','utf8'));
 let frame;
 w.requestAnimationFrame=fn=>{frame=fn};
 w.ResizeObserver=class{observe(){}};
 w.document.fonts={ready:Promise.resolve()};
 w.matchMedia=()=>({matches:true,addEventListener(){}});
 w.eval(fs.readFileSync('home.js','utf8'));
 const q=sel=>Array.from(w.document.querySelectorAll(sel));
 const [toggle]=q('[aria-label="Open site menu"]');
 toggle.click();
 assert.equal(q('nav.framer-v-aifsfl a').length,6);
 toggle.click();
 assert.equal(q('nav.framer-v-aifsfl').length,0);
 if(page==='index.html'){
   const [ritual]=q('section[aria-label^="From coffee bean"]');
   Object.defineProperty(ritual,'offsetHeight',{value:3000});
   Object.defineProperty(ritual.firstElementChild,'offsetHeight',{value:1000});
   for(const step of [0,1,2,1,0]){
     ritual.getBoundingClientRect=()=>({height:3000,top:-step*1000});
     frame();
     assert.equal(ritual.querySelector('h2').textContent.split('\n')[0],['IT STARTS','SLOW BREW.','GOOD COFFEE.'][step]);
   }
   assert.equal(q('article[id^="signature-"] img').length,3);
   for(const card of q('button[aria-label^="Read postcard"]')){
     card.click();assert.equal(card.children[1].getAttribute('aria-hidden'),'false');card.click();
   }
   assert.equal(q('ul').filter(el=>el.style.opacity==='1').length,4);
 }
 if(page==='menu.html'){
 const buttons=q('button[aria-pressed]');
 assert.equal(buttons.length,12);
 for(const start of [0,6,0,6]){
 for(const [label,total] of Object.entries({Coffee:7,Tea:3,Bakes:4,Food:3,Combos:3,All:20})){
 buttons.slice(start,start+6).find(el=>el.textContent.trim()===label).click();
 assert.deepEqual(q('[aria-pressed=true]').map(el=>el.textContent.trim()),[label,label]);
 const cards=q('[data-framer-name="Menu Product / Reusable CMS Instance"]:not([hidden])');
 assert.equal(cards.length,total);
 for(const card of cards){
 if(label!=='All')assert.equal(card.querySelector('[data-framer-name="Category / Eyebrow"]').textContent,label==='Bakes'?'Bakery':label);
 assert.ok(card.querySelector('img').src);
 }
 }
 }
 }
 console.log(page,'passed');
 w.close();
}
