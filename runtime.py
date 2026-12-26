"""Cache the pinned Framer module graph. Never enable a partial download."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import re,subprocess,sys
source=next(Path('_external/framerusercontent.com/sites').glob('*/script_main.*.mjs.js'))
cdn='https://framerusercontent.com/sites/'+source.parent.name+'/'
cache=Path('.framer-cache')
entry=source.name[:-3]
module=re.compile(r"""["'`](?:\./)?([a-zA-Z0-9_.-]+\.mjs)["'`]""")
def fetch(name):
    file=cache/name
    if file.exists():return file.read_text()
    result=subprocess.run(['curl','--fail','--silent','--show-error','--max-time','18',cdn+name],capture_output=True)
    if result.returncode:raise RuntimeError(name+': '+result.stderr.decode().strip())
    text=result.stdout.decode()
    if not text.strip() or text.lstrip().startswith('<'):raise RuntimeError('Invalid module '+name)
    file.write_text(text)
    return text

def brew_photos():
    from html import unescape
    page=Path('cafehuas.framer.website/index.html').read_text()
    urls=set(re.findall(r'<image href="(https://framerusercontent.com/images/[a-zA-Z0-9]+\.png[^"]*)"',page))
    dest=cache/'brew'
    dest.mkdir(exist_ok=True)
    def save(url):
        path=dest/url.split('?')[0].split('/')[-1]
        if path.exists():return
        proc=subprocess.run(['curl','--silent','--fail','--max-time','12',unescape(url)],capture_output=True)
        if proc.returncode==0 and proc.stdout.startswith(bytes.fromhex('89504e470d0a1a0a')):
            path.write_bytes(proc.stdout)
    with ThreadPoolExecutor(3) as pool:
        list(pool.map(save,urls))

def sync():
    cache.mkdir(exist_ok=True)
    brew_photos()
    (cache/entry).write_bytes(source.read_bytes())
    seen=set()
    pending={entry}
    with ThreadPoolExecutor(6) as pool:
        while pending:
            seen.update(pending)
            pending={name for text in pool.map(fetch,sorted(pending)) for name in module.findall(text)}-seen
    (cache/'ready').write_text('\n'.join(sorted(seen)))
    print('Cached',len(seen),'Framer modules')

def install(out,assets):
    if not (cache/'ready').exists():return False
    files=(cache/'ready').read_text().splitlines()
    if entry not in files or len(files)<5 or not all((cache/name).is_file() for name in files):return False
    dest=out/'assets/framer'
    dest.mkdir(exist_ok=True)
    by_id={name.split('.')[0]:name for name in assets}
    def photo(m):
        name=by_id.get(m[1])
        return '/assets/images/'+name if name else m[0]
    for name in files:
        text=(cache/name).read_text().replace('https://framerusercontent.com/assets/KKVgRk4IhQBAtfvpZlegcjg2ds.mp4','./assets/videos/cafe_video.mp4')
        text=re.sub(r"""https://framerusercontent.com/images/([\w-]+)\.\w+(?:\?[^\s"'`)]+)?""",photo,text)
        (dest/name).write_text(text)
    return True
if __name__=='__main__':
    try:sync()
    except Exception as error:
        print('Using local fallback.',error,file=sys.stderr)
        sys.exit(1)
