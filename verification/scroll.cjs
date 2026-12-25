const {JSDOM}=require('jsdom');
const fs=require('node:fs'),assert=require('node:assert/strict');
const html=fs.readFileSync('dist/index.html','utf8').replace(/<style[^>]*>[\s\S]*?<\/style>/g,'');
for(const [width,height] of [[682,810],[1069,810],[390,844],[375,812],[430,932],[768,1024],[1024,768],[1280,800],[1440,900],[1920,1080]]){
 const {window:w}=new JSDOM(html,{runScripts:'outside-only'});
 const doc=w.document, mobile=width<810;
 w.innerWidth=width;w.innerHeight=height;
 w.matchMedia=q=>({matches:q.includes('max-width')&&mobile,addEventListener(){}});
 w.ResizeObserver=class{observe(){}};
 w.document.fonts={ready:Promise.resolve()};
 let frame;
 w.requestAnimationFrame=fn=>{frame=fn};
 const loops=[];
 for(const list of doc.querySelectorAll('ul')){
   Object.defineProperty(list.parentElement,'clientWidth',{value:width});
   for(const item of list.children)item.getBoundingClientRect=()=>({width:125.5});
   list.animate=(frames,options)=>{
     const expected=list.querySelectorAll('li[aria-hidden=false]').length*(125.5+parseFloat(list.style.gap));
     assert.equal(options.iterations,Infinity);
     assert.equal(options.easing,'linear');
     assert.equal(frames[1].transform,'translate3d(-'+expected+'px,0,0)');
     assert.ok(list.children.length*(125.5+parseFloat(list.style.gap))>=width+expected);
     loops.push(options);
     return {};
   };
 }
 w.eval(fs.readFileSync('home.js','utf8'));
 assert.equal(loops.length,1);
 const strips=doc.querySelectorAll('.framer-cpnxgg .coffee-loop');
 assert.equal(strips.length,3);
 for(const strip of strips){
   const items=Array.from(strip.children,n=>n.textContent);
   assert.equal(items.length,32);
   assert.equal(strip.style.paddingRight,strip.style.gap);
   for(let i=8;i<32;i++)assert.equal(items[i],items[i%8]);
 }
 const scenes=[...doc.querySelectorAll('.flight-board')];
 assert.equal(scenes.length,2);
 for(const [i,board] of scenes.entries()){
  const ritual=doc.querySelectorAll('section[aria-label^="From coffee"]')[i];
  Object.defineProperty(ritual,'offsetHeight',{value:height*3.7});
  Object.defineProperty(ritual.firstElementChild,'offsetHeight',{value:height});
  const svg=ritual.querySelector('svg'),cup=svg.children[3];
  const clip=cup.querySelector('rect'),plane=board.querySelector('svg[style*="z-index:4"] >g');
  const ink=board.querySelector('mask path');
  const size=mobile?1960:1900;
  const values=new Map();
  for(const p of [0,.15,.4,.55,.72,.90,1,.90,.72,.55,.4,.15,0]){
    ritual.getBoundingClientRect=()=>({height:height*3.7,top:-p*height*2.7});
    board.getBoundingClientRect=()=>({height:size,top:.78*height-p*(size+.3*height)});
    frame();
    const lid=svg.children[5].lastElementChild;
    if(p<=.4)assert.equal(lid.getAttribute('opacity'),'0');
    if(p>=.58)assert.equal(lid.getAttribute('opacity'),'1');
    if(p===.55)assert.ok(+lid.getAttribute('opacity')>.8);
    const layers=ritual.firstElementChild.children;
    assert.equal(layers[4].classList.contains('brew-dark'),p>=.1);
    if(p===.15)assert.ok(Math.abs(+layers[0].style.opacity-.15625)<.0001);
    if(p>=.2)assert.equal(layers[0].style.opacity,'0');
    if(p===0)assert.equal(layers[0].style.opacity,'1');
    const transform=plane.getAttribute('transform');
    assert.ok(!transform.includes('NaN'));
    assert.ok(Math.abs(Number(ink.getAttribute('stroke-dashoffset'))-(1-p))<.0001);
    if(!p)assert.ok(transform.startsWith(mobile?'translate(330 325)':'translate(800 120)'),transform);
    if(p===.55)assert.ok(Math.abs(Number(clip.getAttribute('y'))-509.46)<2);
    if(p===.72)assert.ok(Number(clip.getAttribute('height'))>340);
    if(p===1)assert.equal(Number(clip.getAttribute('height')),351);
    const snapshot=[transform,clip.outerHTML,svg.children[6].outerHTML,svg.children[5].getAttribute('opacity'),cup.getAttribute('transform')];
    if(values.has(p))assert.deepEqual(snapshot,values.get(p));
    values.set(p,snapshot);
  }
  assert.equal(new Set([...values.values()].map(v=>v[0])).size,7);
  if(width===682){
    board.getBoundingClientRect=()=>({height:size,top:-596.590881});
    frame();
    const xy=plane.getAttribute('transform').match(/[\d.]+/g).map(Number);
    assert.ok(Math.hypot(xy[0]-289.782,xy[1]-1106.097)<1,xy.join(','));
  }
  cup.querySelector('image').dispatchEvent(new w.Event('error'));
  frame();
  assert.equal(svg.children[2].getAttribute('opacity'),'1');
 }
 console.log(width,height,'passed');
 w.close();
}
