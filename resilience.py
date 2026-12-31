exec(open('smoke.py').read().split('n=page()')[0])
import tempfile,pathlib
tmp=tempfile.TemporaryDirectory()
path=pathlib.Path(tmp.name)/'backup.json'
n=page()
click('Rasitus +')
fillnote='Testi <script>alert(1)</script>'
click('Päiväkirja');fill('Muistiinpanot',fillnote);ready()
click('Valikko')
with a.expect_download() as download:click('Vie varmuuskopio')
download.value.save_as(path)
orig=json.loads(path.read_text())
n2=page()
assert state()['fatigue']==0
click('Valikko');click('Jaa aloituslinkki')
assert a.locator('dialog input').input_value()==url+'neri/'
click('Sulje')
def upload():
 click('Valikko');a.locator('[type=file]').set_input_files(path)
upload();click('Korvaa nykyinen')
def content(s):return {k:v for k,v in s.items() if k not in ('revision','savedAt')}
assert content(orig)==content(state())
for changes in [{'schemaVersion':2},{'characterId':'kaito'},{'fatigue':8}]:
 path.write_text(json.dumps({**orig,**changes}))
 upload();a.get_by_text('Tiedosto ei kelpaa').wait_for();click('Sulje')
 assert content(state())==content(orig)
print('OK linkki ja varmuuskopiot')
stale=page(n2.context)
a=n2;click('Kasvu +');ready()
a=stale;click('Rasitus +');a.get_by_text('Toinen välilehti',exact=False).wait_for()
a.reload();assert state()['growth']==1 and state()['fatigue']==1
a.evaluate("""()=>{const t=IDBDatabase.prototype.transaction;IDBDatabase.prototype.transaction=function(...args){IDBDatabase.prototype.transaction=t;throw Error('Simuloitu virhe')}}""")
click('Rasitus +');click('Yritä uudelleen');assert state()['fatigue']==2
print('OK vanha välilehti, kirjoitusvirhe ja uudelleenyritys')
for key in ['neri','kaito']:
 page(None,key)
 for width in [320,360,390,430]:
  a.set_viewport_size(dict(width=width,height=844))
  for q in ['Liikkeet','Taistelu','Päiväkirja','Peli']:
   click(q)
   assert a.evaluate('document.documentElement.scrollWidth<=innerWidth'),(key,q,width)
  for q in ['Muokkaa arvoja','Valikko','Mitä rasitus','Mitä kasvu','Hyvitys' if key=='neri' else 'Nuki auttaa']:
   click(q)
   assert a.evaluate("document.querySelector('dialog').scrollWidth<=document.querySelector('dialog').clientWidth"),(key,q,width)
   click('Sulje')
 print('OK leveydet',key)
browser.close()
pw.stop()
