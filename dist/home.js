(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const all = (selector, root=document) => Array.from(root.querySelectorAll(selector));
  const clamp = n => Math.min(1,Math.max(0,n));
  const rituals = all('section[aria-label^="From coffee bean"]');
  const products = all('article[id^="signature-"]');
  const scrolling = [];
  // Read geometry before writing transforms. Sticky cards use their actual viewport position.
  function register(section, render) {
    scrolling.push({section,render});
  }
  const phone=matchMedia('(max-width: 809.98px)');
  const attr=(el,key,value)=>el.setAttribute(key,String(value));
  function smooth(p,start,end){
    const t=clamp((p-start)/(end-start));
    return t*t*(3-2*t);
  }
  function brewingArt(ritual,buttons){
    const svg=ritual.querySelector('svg[role="img"]');
    const layers=Array.from(svg.children);
    const [,,vectorCup,cup,water,filter]=layers;
    const [drops,steam]=layers.slice(-2);
    const lid=filter.lastElementChild;
    const fill=cup.querySelector('rect'),surface=cup.lastElementChild;
    const grains=layers.slice(6,-2).map(el=>({
      el,values:el.getAttribute('transform').match(/-?[\d.]+/g).map(Number)
    }));
    const photos=all('image',svg);
    // The export contains vector alternates for the photographic SVG layers.
    let vector=false;
    function useVector(){
      vector=true;previous=null;
      attr(cup,'opacity',0);
      attr(vectorCup,'opacity',1);
      attr(filter.firstElementChild,'opacity',1);
      photos.forEach(img=>attr(img,'opacity',0));
      schedule();
    }
    photos.forEach(img=>{
      img.addEventListener('error',useVector,{once:true});
      const probe=new Image();
      probe.onerror=useVector;
      probe.src=img.getAttribute('href');
    });
    const controls=buttons.map(b=>({
      dot:b.querySelector('span'), bar:b.lastElementChild.firstElementChild,
      arrow:b.firstElementChild.lastElementChild
    }));
    const dotStyles=controls.map(c=>c.dot.style.cssText);
    const [cream,glow,halo]=ritual.firstElementChild.children;
    const grid=svg.parentElement.parentElement;
    const panel=grid.parentElement;
    grid.firstElementChild.firstElementChild.classList.add('brew-label');
    grid.classList.add('brew-grid');
    grid.parentElement.classList.add('brew-panel');
    svg.parentElement.classList.add('brew-art');
    buttons[0].parentElement.classList.add('brew-steps');
    let previous;
    return (progress,stage)=>{
      const p=progress;
      if(previous===p)return;
      previous=p;
      const green=smooth(p,0,.2);
      cream.style.opacity=1-green;
      glow.style.opacity=.35+.65*green;
      halo.style.transform='translateY('+(-30*p)+'px) scale('+(1+.08*p)+')';
      panel.classList.toggle('brew-dark',green>=.5);
      const pour=smooth(p,.22,.31)*(1-smooth(p,.43,.51));
      const level=smooth(p,.424,.744);
      const finish=smooth(p,.70,.98);
      const lift=smooth(p,.65,.98);
      const y=630-350*level;
      attr(fill,'y',y);
      attr(fill,'height',631-y);
      attr(surface,'cy',y);
      attr(surface,'rx',88+9*level);
      attr(surface,'opacity',level>.13&&level<.72 ? .8 : 0);
      const zoom='translate(0 '+(-95*finish)+') translate(300 460) scale('+(1.1+.42*finish)+') translate(-300 -460)';
      attr(cup,'transform',zoom);
      if(vector){
        attr(vectorCup,'transform',zoom);
        const liquid=vectorCup.querySelector('[clip-path]');
        attr(liquid.querySelector('rect'),'y',515-level*150);
        attr(liquid.querySelector('rect'),'height',10+level*150);
        all('ellipse',liquid).forEach((e,i)=>attr(e,'cy',515-level*150-i*3));
      }
      // Seat the original metal lid after pouring. It lifts with the filter.
      const closed=smooth(p,.46,.58);
      attr(lid,'opacity',closed);
      attr(lid,'transform','translate(0 '+(-100+98*closed)+')');
      attr(filter,'opacity',1-lift);
      attr(filter,'transform','translate(0 '+(-90+55*smooth(p,.08,.32)-65*lift)+') translate(300 220) scale(1.18) translate(-300 -220)');
      attr(water,'opacity',pour);
      attr(water,'transform','translate(0 '+(-35+35*pour)+')');
      grains.forEach(({el,values:[x,y,angle,scale]},i)=>{
        const t=smooth(p,(i%5)*.021,.19+(i%5)*.029);
        attr(el,'opacity',(.6+.4*smooth(t,0,.3))*(1-smooth(t,.64,1)));
        attr(el,'transform','translate('+(x+(300-x)*t)+' '+(y+(150-y)*t)+') rotate('+(angle+170*t)+') scale('+scale+')');
      });
      attr(drops,'opacity',smooth(p,.32,.4)*(1-smooth(p,.65,.72)));
      Array.from(drops.children).forEach((drop,i)=>attr(drop,'transform','translate(0 '+((p*450+i*10)%30)+')'));
      attr(steam,'opacity',smooth(p,.72,.92)*(1-finish));
      controls.forEach(({dot,bar,arrow},i)=>{
        const state=i===stage?0:1;
        buttons[i].dataset.brewState=i===stage?'active':i<stage?'done':'next';
        if(dot.dataset.state!==String(stage)){
          dot.dataset.state=state;
          dot.style.cssText=dotStyles[state];
          dot.textContent=i<stage?'✓':'0'+(i+1);
          arrow.style.opacity=i===stage?'1':'.35';
        }
        bar.style.width='100%';
        bar.style.transformOrigin='left';
        bar.style.transform='scaleX('+clamp(3*progress-i)+')';
      });
    };
  }

  // Sample the exported cubic and quadratic segments once, by arc length.
  function flightCurve(d){
    const tokens=d.match(/[MCQ]|-?[\d.]+/g);
    const points=[];
    let length=0;
    while(tokens.length){
      const type=tokens.shift();
      const pair=()=>[Number(tokens.shift()),Number(tokens.shift())];
      if(type==='M'){points.push([...pair(),0]);continue}
      const controls=[points.at(-1),pair(),pair()];
      if(type==='C')controls.push(pair());
      for(let j=1;j<=120;j++){
        const t=j/120;
        let row=controls;
        while(row.length>1)row=row.slice(1).map(([x,y],i)=>[row[i][0]*(1-t)+x*t,row[i][1]*(1-t)+y*t]);
        const [x,y]=row[0],prev=points.at(-1);
        length+=Math.hypot(x-prev[0],y-prev[1]);
        points.push([x,y,length]);
      }
    }
    return p=>{
      const dist=length*p;
      let lo=0,hi=points.length-1;
      while(hi-lo>1){
        const mid=(lo+hi)>>1;
        if(points[mid][2]<dist)lo=mid;else hi=mid;
      }
      const [x,y,start]=points[lo],[u,v,end]=points[hi];
      const f=(dist-start)/(end-start);
      return [x+f*(u-x),y+f*(v-y),Math.atan2(v-y,u-x)*180/Math.PI];
    };
  }
  function wireFlight(story,cards,jumps,id){
    const board=story.firstElementChild.nextElementSibling;
    const route=board.querySelector('path[stroke-dasharray="22 25"]');
    if(!route)return;
    const map=route.ownerSVGElement;
    const overlay=map.nextElementSibling;
    const plane=overlay.firstElementChild;
    const pin=route.nextElementSibling;
    const desktop=route.getAttribute('d');
    const mobile='M330 325 C335 390 340 470 330 660 C330 735 100 730 65 795 C30 860 40 990 60 1035 C85 1120 295 1060 330 1140 C350 1230 345 1330 330 1400 C320 1475 70 1430 65 1515 C45 1630 50 1720 90 1790';
    const mask=document.createElementNS(map.namespaceURI,'mask');
    mask.id='flight-trace-'+id;
    const ink=route.cloneNode(false),trail=route.cloneNode(false);
    attr(ink,'stroke','white');attr(ink,'stroke-opacity',1);
    attr(ink,'stroke-width',16);attr(ink,'pathLength',1);
    attr(ink,'stroke-dasharray','1 1');
    mask.append(ink);
    attr(trail,'mask','url(#'+mask.id+')');
    attr(trail,'stroke','var(--token-C2b3cWcHE)');
    attr(trail,'stroke-opacity',.72);
    route.after(mask,trail);
    const baseStyles=cards.map(card=>card.parentElement.style.cssText);
    const navStyles=jumps.map(b=>b.style.cssText);
    let point,last;
    board.classList.add('flight-board');
    function layout(){
      const small=phone.matches;
      const d=small?mobile:desktop;
      point=flightCurve(d);
      last=null;
      for(const layer of [map,overlay])attr(layer,'viewBox',small?'0 0 390 1900':'0 0 1200 1900');
      for(const path of [route,ink,trail])attr(path,'d',d);
      for(const path of [route,trail]){
        attr(path,'stroke-width',small?4:7);
        attr(path,'stroke-dasharray',small?'12 16':'22 25');
      }
      attr(pin,'transform',small?'translate(90 1790)':'translate(660 1760)');
      cards.forEach((card,i)=>{
        const box=card.parentElement;
        box.style.cssText=baseStyles[i];
        if(small)Object.assign(box.style,{left:i%2?'37.1795%':'6.15385%',top:[430,798,1160,1530][i]/19+'%',width:'56.4103%'});
      });
    }
    layout();
    phone.addEventListener('change',()=>{layout();schedule()});
    register(board,({top,height})=>{
      const p=clamp((innerHeight*.78-top)/(height+innerHeight*.30));
      if(p===last)return;
      last=p;
      const [x,y,angle]=point(p);
      attr(plane,'transform','translate('+x+' '+y+') rotate('+angle+') scale('+(phone.matches ? .9 : 1.65)+')');
      attr(ink,'stroke-dashoffset',1-p);
      const active=Math.min(3,Math.max(0,Math.round(((innerHeight*.28-top)/height-.226)/.193)));
      jumps.forEach((b,i)=>{
        if(b.dataset.selected===String(active===i))return;
        b.dataset.selected=String(active===i);
        b.style.cssText=navStyles[i===active?0:1];
        b.setAttribute('aria-current',i===active?'step':'false');
      });
    });
  }
  for (const product of products) {
    const photo = product.querySelector('img');
    const beans = all('svg',product).filter(el=>el.style.transform.includes('scale(0.35)'));
    const shadow = all('div',product).find(el=>el.style.transform.includes('rotate(-8deg)'));
    register(product,({top,height})=>{
      const remaining = reduced.matches ? 0 : clamp(top/height);
      photo.style.opacity=1-.88*remaining;
      photo.style.transform='translateY('+82*remaining+'px) scale('+(1-.28*remaining)+') rotate('+(-13*remaining)+'deg)';
      if(shadow) shadow.style.transform='rotate(-8deg) translateY('+20*remaining+'px)';
      beans.forEach((bean,i)=>{
        bean.style.opacity=.65*(1-remaining);
        bean.style.transform='translate('+(i%2?130:-130)*remaining+'px,'+(i%2?170:-120)*remaining+'px) scale('+(1-.65*remaining)+') rotate('+(i*63-30+90*remaining)+'deg)';
      });
    });
  }
  for(const ritual of rituals){
    const buttons=all('button[aria-label^="Jump to"]',ritual);
    const title=ritual.querySelector('h2');
    const body=title.nextElementSibling;
    const stages=[[title.textContent,body.textContent],['SLOW BREW.\nDEEP FLAVOUR.','Hot water meets freshly ground coffee. Then time does its thing, one delicious drop at a time.'],['GOOD COFFEE.\nWORTH THE WAIT.','From freshly roasted beans to your favourite cup. A little care in every drop.']];
    const spans=all('span',ritual);
    const counter=spans.find(el=>el.textContent.includes('% BREWED'));
    const index=spans.find(el=>el.textContent.includes('— 03'));
    const draw=brewingArt(ritual,buttons);
    const styles=buttons.map(b=>b.getAttribute('style'));
    const range=()=>Math.max(1,ritual.offsetHeight-ritual.firstElementChild.offsetHeight);
    buttons.forEach((button,i)=>button.onclick=()=>scrollTo({top:scrollY+ritual.getBoundingClientRect().top+range()*[0,.55,1][i],behavior:reduced.matches?'instant':'smooth'}));
    let last=-1;
    register(ritual,({top},distance)=>{
      const progress=clamp(-top/distance);
      const stage=Math.min(2,Math.floor(progress*3));
      const value=Math.round(progress*100)+'% BREWED';
      if(counter && counter.textContent!==value) counter.textContent=value;
      draw(progress,stage);
      if(stage===last)return;
      last=stage;
      if(index)index.textContent='0'+(stage+1)+' — 03';
      [title.textContent,body.textContent]=stages[stage];
      buttons.forEach((button,i)=>{
        button.setAttribute('style',styles[i===stage?0:1]);
        if(i===stage)button.setAttribute('aria-current','step');
        else button.removeAttribute('aria-current');
      });
    });
  }
  let queued=false;
  function update(){
    queued=false;
    const rects=scrolling.map(({section})=>section.getBoundingClientRect());
    const ranges=rituals.map(r=>Math.max(1,r.offsetHeight-r.firstElementChild.offsetHeight));
    scrolling.forEach(({render,section},i)=>{if(rects[i].height)render(rects[i],ranges[rituals.indexOf(section)])});
  }
  function schedule(){if(!queued){queued=true;requestAnimationFrame(update)}}
  if(scrolling.length){
    addEventListener('scroll',schedule,{passive:true});
    addEventListener('resize',schedule);
    addEventListener('load',schedule);
    reduced.addEventListener('change',schedule);
    schedule();
  }
  for(const list of all('ul:has(> li.ticker-item)')){
    const original=Array.from(list.children);
    const parent=list.parentElement;
    parent.style.overflow='hidden';
    list.style.cssText+=';opacity:1;width:max-content;max-width:none;transform:none;flex-shrink:0';
    if(list.closest('.framer-cpnxgg')){
      // Four identical cycles, including the final gap. CSS keeps running
      // while scrolling stops and when the visible breakpoint changes.
      for(let cycle=1;cycle<4;cycle++){
        for(const item of original){
          const copy=item.cloneNode(true);
          copy.setAttribute('aria-hidden','true');
          list.append(copy);
        }
      }
      list.style.paddingRight=list.style.gap;
      list.classList.add('coffee-loop');
      continue;
    }
    let animation,period=0;
    function repeat(){
      const viewport=parent.clientWidth;
      if(!viewport)return;
      const gap=parseFloat(getComputedStyle(list).columnGap)||parseFloat(list.style.gap)||0;
      const width=original.reduce((sum,item)=>sum+item.getBoundingClientRect().width+gap,0);
      if(!width)return;
      const copies=reduced.matches?0:Math.ceil(viewport/width);
      if(width===period && list.children.length===original.length*(copies+1))return;
      const phase=animation?.effect.getComputedTiming().progress||0;
      animation?.cancel();
      period=width;
      while(list.children.length>original.length)list.lastElementChild.remove();
      if(!copies)return;
      const extras=document.createDocumentFragment();
      for(let i=0;i<copies;i++){
        for(const item of original){
          const copy=item.cloneNode(true);
          copy.setAttribute('aria-hidden','true');
          extras.append(copy);
        }
      }
      list.append(extras);
      const duration=width/46*1000;
      animation=list.animate([{transform:'translate3d(0,0,0)'},{transform:'translate3d(-'+width+'px,0,0)'}],
        {duration,iterations:Infinity,easing:'linear'});
      animation.currentTime=phase*duration;
    }
    const observer=new ResizeObserver(repeat);
    observer.observe(parent);
    original.forEach(item=>observer.observe(item));
    reduced.addEventListener('change',repeat);
    document.fonts.ready.then(repeat);
    repeat();
  }
  const stories=all('section[aria-label^="Our café story"]');
  for(const story of stories){
    const cards=all('button[aria-label^="Read postcard"]',story);
    const jumps=all('button[aria-label^="Jump to"]',story);
    const details=all('button[aria-label^="See more"]',story);
    wireFlight(story,cards,jumps,stories.indexOf(story));
    cards.forEach((card,i)=>{
      card.onclick=()=>{
        const open=card.getAttribute('aria-pressed')!=='true';
        card.setAttribute('aria-pressed',String(open));
        Array.from(card.children).forEach((side,j)=>side.setAttribute('aria-hidden',String(j!==Number(open))));
      };
      if(details[i])details[i].onclick=()=>card.click();
      if(jumps[i])jumps[i].onclick=()=>card.scrollIntoView({block:'center',behavior:reduced.matches?'instant':'smooth'});
    });
  }
})();
