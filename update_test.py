exec(open('smoke.py').read().split('n=page()')[0])
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from pathlib import Path
import tempfile
with tempfile.TemporaryDirectory() as tmp:
 root=Path(tmp)/'Avatar_legends'
 previous=os.getenv('PREVIOUS_DIST')
 shutil.copytree(previous or 'dist',root)
 server=ThreadingHTTPServer(('127.0.0.1',0),lambda *args:SimpleHTTPRequestHandler(*args,directory=tmp))
 Thread(target=server.serve_forever,daemon=True).start()
 url=f'http://127.0.0.1:{server.server_port}/Avatar_legends/'
 n=page()
 a.get_by_text('Valmis offline-peliin',exact=False).first.wait_for()
 click('Rasitus +')
 click('Päiväkirja');fill('Muistiinpanot','Jatkuu satamassa');ready()
 click('Taistelu');click('Intohimo');dice(8)
 if a.locator('dialog').is_visible():click('Näytä vaihtoehdot')
 before=state()
 worker=root/'neri/sw.js'
 if previous:
  shutil.copytree('dist',root,dirs_exist_ok=True)
 else:
  worker.write_text(worker.read_text().replace('version="','version="test-'))
 a.evaluate('async()=>{await (await navigator.serviceWorker.ready).update()}')
 a.get_by_text('Uusi versio saatavilla').wait_for(timeout=10000)
 assert state()==before
 with a.expect_navigation():click('Uusi versio')
 a.wait_for_selector('header button')
 if before['title']=='Kuun jääpuikko':
  updated=state()
  assert updated['revision']==before['revision']+1
  before.update(title='Kuunkuiskaus',revision=updated['revision'],savedAt=updated['savedAt'])
 see('Kuunkuiskaus')
 assert state()==before
 click('Roolipeli ja lausahdukset');see('Ikkuna ei.');click('Sulje')
 a.context.set_offline(True)
 a.reload();click('Roolipeli ja lausahdukset');see('Ikkuna ei.')
 assert state()==before
 for k in ['neri','kaito']:
  m=json.loads((root/k/'manifest.webmanifest').read_text())
  assert m['start_url']==m['scope']==m['id']=='/Avatar_legends/'+k+'/'
  assert all((root/k/i['src']).exists() for i in m['icons'])
 print('OK päivitys ja manifestit')
 server.shutdown()
browser.close()
pw.stop()
