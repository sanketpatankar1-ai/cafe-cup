from pathlib import Path
import runtime
import re,json,shutil,html,collections
from urllib.parse import urlsplit
src=Path('cafehuas.framer.website')
out=Path('dist')
video=Path('assets/videos/cafe_video.mp4')
(out/video).parent.mkdir(parents=True,exist_ok=True)
shutil.copyfile(src/video,out/video)
images=out/'assets/images'
images.mkdir(parents=True,exist_ok=True)
manifest={}
for f in Path('_external/framerusercontent.com/images').glob('*'):
    shutil.copyfile(f,images/f.name)
    name=f.name.split('.')[0]
    url='https://framerusercontent.com/images/'+name+f.suffix
    dims=re.search(r'width_(\d+)_height_(\d+)',f.name)
    if dims: url+='?width=%s&height=%s'%dims.groups()
    manifest[f.name]=dict(original=url,path='assets/images/'+f.name,usage=[],replacement=None)
brew_urls={}
for f in (runtime.cache/'brew').glob('*.png'):
    original=re.search(r'https://framerusercontent.com/images/'+re.escape(f.name)+r'[^"]*',(src/'index.html').read_text())
    if not original:continue
    shutil.copyfile(f,images/f.name)
    brew_urls[original[0]]=f.name
    manifest[f.name]=dict(original=html.unescape(original[0]),path='assets/images/'+f.name,usage=['index.html — coffee ritual SVG'],replacement=None)
native=runtime.install(out,manifest)
for f in ['repair.js','repair.css','home.js']:shutil.copyfile(f,out/f)
for page in src.rglob('*.html'):
    rel=page.relative_to(src)
    root='../'*(len(rel.parts)-1)
    s=page.read_text()
    for url,name in brew_urls.items():s=s.replace(url,root+"assets/images/"+name)
    s=re.sub(r'<!-- LOCAL START -->.*?<!-- LOCAL END -->','',s,flags=re.S)
    s=re.sub(r'<script[^>]* src="[^"]*"[^>]*>.*?</script>|<link [^>]*(?:modulepreload|rel="icon")[^>]*>', '',s,flags=re.S)
    if not native:s=re.sub(r'<script type="framer/handover".*?</script>','',s,flags=re.S)
    s=s.replace('href="."','href="'+page.name+'"').replace('undefinedpx','0px')
    def anchor(m):
        a=m[0]
        if root:a=re.sub(r'href="(index|journal|contact|terms|about|menu|privacy)\.html"',r'href="../\1.html"',a)
        if 'request a table' in a.lower() or 'book a table' in a.lower():a=a.replace('contact.html"','contact.html#book-a-table"')
        if page.name=='menu.html' and 'explore the menu' in a.lower():a=a.replace('menu.html"','menu.html#full-menu"')
        return a
    s=re.sub('<a [^>]+>',anchor,s)
    s=re.sub(r'(?:\.\./)+_external/framerusercontent.com/images/',root+'assets/images/',s)
    def photo(m):
        tag=m[0]
        file=re.search('src="([^"]+)"',tag)[1].split('/')[-1]
        alt=re.search('alt="([^"]*)"',tag)
        usage=str(rel)+' — '+(html.unescape(alt[1]) if alt else '')
        if usage not in manifest[file]['usage']:manifest[file]['usage'].append(usage)
        return tag
    s=re.sub('<img [^>]*>',photo,s)
    if page.name=='menu.html':
        cards=s.split('data-framer-name="Menu Product / Reusable CMS Instance"')[1:]
        groups=collections.Counter(re.search('Category / Eyebrow".*?<span[^>]*>([^<]+)',c,re.S)[1] for c in cards)
        assert len(cards)==20 and groups==dict(Coffee=7,Tea=3,Bakery=4,Food=3,Combos=3)
        assert len({re.search('<h3[^>]*>.*?<span[^>]*>([^<]+)',c,re.S)[1] for c in cards})==20
        print(groups)
    if native:
        s=s.replace('</head>','<style>[data-framer-name="More From Menu / Product Card"]{transform:none!important}</style></head>')
        s=s.replace('</body>',f'<script type="module" data-framer-bundle="main" src="{root}assets/framer/{runtime.entry}"></script></body>')
    else:
        s=s.replace('</head>',f'<link rel="stylesheet" href="{root}repair.css"><script defer src="{root}repair.js"></script><script defer src="{root}home.js"></script></head>')
    dest=out/rel
    dest.parent.mkdir(exist_ok=True)
    dest.write_text(s)
for page in out.rglob('*.html'):
    for link in re.findall('<a [^>]*href="([^"]+)"',page.read_text()):
        u=urlsplit(link)
        if u.scheme:continue
        dest=page.parent/u.path if u.path else page
        assert dest.is_file(),(page,link)
        if u.fragment:assert 'id="'+u.fragment+'"' in dest.read_text(),link
Path('verification').mkdir(exist_ok=True)
Path('verification/images.json').write_text(json.dumps(list(manifest.values()),indent=2,ensure_ascii=False))
print(len(manifest),'assets;',sum(bool(i['usage']) for i in manifest.values()),'used by img tags')
