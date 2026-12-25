(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const named = name => '[data-framer-name="' + name + '"]';
  const all = (selector, root = document) => [...root.querySelectorAll(selector)];
  const ease = 'cubic-bezier(.2,.75,.2,1)';
  // Framer still owns its inline appear animations. Restore scroll-only layers separately.
  const reveal = new IntersectionObserver(entries => {
    for (const {target, isIntersecting} of entries) {
      if (!isIntersecting) continue;
      reveal.unobserve(target);
      const {opacity, transform} = target.style;
      target.style.opacity = '1';
      target.style.transform = 'none';
      target.style.willChange = 'auto';
      if (!reduced.matches) target.animate([{opacity,transform},{opacity:1,transform:'none'}],
        {duration:410,easing:ease});
    }
  }, {rootMargin:'0px 0px 30px'});
  for (const el of all('[style*="opacity:0"]:not([data-framer-appear-id])')) {
    // These layers are continuously positioned by home.js.
    if (el.closest('article[id^="signature-"],section[aria-label^="From coffee bean"],section[aria-label^="Our café story"]')) continue;
    if (el.matches('ul:has(> li.ticker-item)')) continue;
    if (el.style.transform && el.style.transform !== 'none' && +el.style.opacity < 1) reveal.observe(el);
  }

  const cards = all(named('Menu Product / Reusable CMS Instance'));
  const tabs = all('button[name^="Category Tab"]');
  const templates = tabs.slice(0,2).map(t => t.cloneNode(true));
  for (const tab of tabs) {
    tab.parentElement.removeAttribute('tabindex');
    tab.addEventListener('click', () => {
      if (tab.ariaPressed === 'true') return;
      const selection = tab.textContent.trim();
      for (const button of tabs) {
        const label = button.textContent.trim();
        const source = templates[Number(label !== selection)];
        for (const attr of ['class','style','aria-pressed','data-framer-name'])
          button.setAttribute(attr,source.getAttribute(attr));
        button.replaceChildren(...source.cloneNode(true).childNodes);
        button.querySelector('span').textContent = label;
      }
      for (const card of cards) {
        const category = card.querySelector(named('Category / Eyebrow')).textContent.trim().toLowerCase();
        const show = selection === 'All' || category === (selection === 'Bakes' ? 'bakery' : selection.toLowerCase());
        card.hidden = !show;
        if (show) {
          all('img',card).forEach(img => img.loading = 'eager');
          if (!reduced.matches && !card.getAnimations().length)
            card.animate([{opacity:.8,translate:'0 12px'},{opacity:1,translate:'0 0'}],{duration:410,easing:ease});
        }
      }
    });
  }

  const toggle = document.querySelector(named('Menu Toggle'));
  if (toggle) {
    const nav = toggle.closest('nav');
    const links = document.querySelector(named('Navigation Links')).cloneNode(true);
    links.id = toggle.getAttribute('aria-controls');
    links.style.background = 'transparent';
    all('a',links).forEach(a => a.classList.replace('framer-v-1e9g6wy','framer-v-1yo08hb'));
    function expand(open) {
      nav.classList.toggle('framer-v-7r2vyc',!open);
      nav.classList.toggle('framer-v-aifsfl',open);
      toggle.setAttribute('aria-expanded',String(open));
      toggle.setAttribute('aria-label',open?'Close site menu':'Open site menu');
      (toggle.querySelector('span') || toggle.querySelector('h5')).textContent = open?'CLOSE':'MENU';
      if (open) {
        nav.append(links);
        if (!reduced.matches) links.animate([{opacity:0},{opacity:1}],{duration:250,easing:ease});
      } else links.remove();
    }
    toggle.onclick = () => expand(!links.isConnected);
    document.addEventListener('keydown',e => {
      if (links.isConnected && e.key === 'Escape') {expand(false);toggle.focus()}
    });
    document.addEventListener('click',e => {
      if (links.isConnected && (!nav.contains(e.target) || links.contains(e.target))) expand(false);
    });
  }
  for (const close of all('button[data-framer-name="Close"]'))
    close.onclick = () => close.closest(named('Free Remix Badge'))?.remove();
  for (const form of all('form[data-framer-form]')) form.onsubmit = event => {
    event.preventDefault();
    let status = form.querySelector('[role=status]');
    if (!status) {
      status = document.createElement('p');
      status.setAttribute('role','status');
      form.append(status);
    }
    status.textContent = 'Preview only. No request has been sent.';
  };
})();
