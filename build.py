import json, hashlib, zipfile, os
from pathlib import Path
from PIL import Image,ImageDraw
out=Path('dist')
out.mkdir(exist_ok=True)
(out/".nojekyll").touch()
(out/'404.html').write_text('<html lang="fi"><meta charset=utf-8><meta name="robots" content="noindex"><title>Tiegu</title>Sivua ei löytynyt.</html>')
(out/'_headers').write_text('/*\n  X-Robots-Tag: noindex\n  Cache-Control: no-cache\n')
for key,color in [('neri','#384e99'),('kaito','#006e70')]:
    p=out/key
    p.mkdir(exist_ok=True)
    name=key.title()
    root=os.getenv('BASE','/Avatar_legends').rstrip('/')+'/'+key+'/'
    icons=[]
    for n in (180,192,512):
        im=Image.new('RGB',(n,n),color)
        pen=ImageDraw.Draw(im)
        for y in (35,50,65):
            import math
            pen.line([(int(n*x/100),int(n*(y+4*math.sin(x/8))/100)) for x in range(20,81)],'white',n//17)
        im.save(p/f'{n}.png')
        icons.append(dict(src=f'{n}.png',sizes=f'{n}x{n}',type='image/png'))
    (p/'manifest.webmanifest').write_text(json.dumps(dict(id=root,start_url=root,scope=root,name=name,short_name=name,lang='fi',theme_color=color,background_color='white',display='standalone',icons=icons)))
    (p/'index.html').write_text(f'''<!doctype html><html lang="fi"><meta charset=utf-8><meta name="robots" content="noindex"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><meta name="theme-color" content="{color}"><title>{name} · Tiegu</title><link rel=manifest href="manifest.webmanifest"><link rel=apple-touch-icon href="180.png"><link rel=stylesheet href="style.css"><body class="{key}"><header></header><main></main><dialog></dialog><nav></nav><aside role=status></aside><script type=module src="app.js"></script></body></html>''')
    (p/'data.js').write_text('export default '+Path(key+'.json').read_text())
    (p/'art.png').write_bytes(Path('kuvat/'+key+'.png').read_bytes())
    for f in ['style.css','app.js','store.js','rules.js']:
        (p/f).write_bytes(Path(f).read_bytes())
    files=sorted(f.name for f in p.iterdir() if f.name!='sw.js')
    sw=Path('sw.js').read_text()
    version=hashlib.sha256(sw.encode()+b''.join((p/f).read_bytes() for f in files)).hexdigest()[:16]
    (p/'sw.js').write_text(f'const files={json.dumps(files)},version="{version}";\n'+sw)
with zipfile.ZipFile('Tiegu-pages.zip' if os.getenv('BASE','/Avatar_legends') else 'Tiegu-julkaisu.zip','w',8) as z:
    for f in out.rglob('*'):
        if f.is_file(): z.write(f,f.relative_to(out))
