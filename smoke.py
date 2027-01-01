from playwright.sync_api import sync_playwright
import shutil,re,os,json
pw=sync_playwright().start()
browser=pw.webkit.launch() if os.getenv('WEBKIT') else pw.chromium.launch(executable_path=shutil.which('chromium'))
url=os.getenv('TEST_URL','http://127.0.0.1:4173/Avatar_legends/')
def page(context=None,key="neri"):
 global a
 c=context or browser.new_context(viewport={'width':390,'height':844},has_touch=True)
 a=c.new_page()
 a.on('pageerror',lambda e: print('ERROR',e))
 a.set_default_timeout(12000)
 a.goto(url+key+'/')
 a.wait_for_selector('header button')
 return a
def click(q):
 (a.locator('dialog') if a.locator('dialog').is_visible() else a).get_by_role('button',name=re.compile('^'+re.escape(q)+('$' if q in ['Taistelu','Peli','Liikkeet','Päiväkirja'] else ''))).first.click()
 a.wait_for_timeout(35)
def fill(q,v):a.get_by_label(q,exact=False).first.fill(str(v))
def see(q):assert q in a.locator('body').inner_text(),(q,a.locator('body').inner_text())
def ready():
 a.wait_for_function("document.querySelector('header').innerText.includes('Tallennettu')")
def state():
 ready()
 return a.evaluate("""async()=>new Promise(ok=>{let r=indexedDB.open('tiegu-'+location.pathname.split('/').at(-2));r.onsuccess=()=>{let x=r.result.transaction('game').objectStore('game').get('current');x.onsuccess=()=>ok(x.result.s)}})""")
def dice(n):fill('Syötä noppien summa',n);click('Vahvista summa')
n=page()
n.get_by_text('Valmis offline-peliin',exact=False).first.wait_for()
n.screenshot(path='/tmp/tiegu.png')
for q in ['Rasitus','Kasvu']:
 click(q+' +');click(q+' +');click('Mitä '+q.lower());see('3 ruutua' if q=='Rasitus' else '2 kasvupistettä');click('Sulje')
assert state()['growth']==state()['fatigue']==2
click('Liikkeet');a.locator('[type=search]').fill('Ice Spear')
assert a.locator('.card').count()==1
click('Jääpuikkojen');click('Sulje');click('Peli')
click('Hyvitys');dice(10);see('Avaa Yhteys')
click('Avaa Yhteys')
assert state()['track']['maxRight']==1 and not state()['connectionGifts']
click('Keskipiste');click('Yhteys +1');fill('Kumppani','K');fill('Lahjaliike','Apua');click('Kirjaa liike')
click('Keskipiste');click('Hallinta');click('Keskipiste');click('Yhteys +1')
assert len(state()['connectionGifts'])==1
click('Hyvitys');see('Käytetty');click('Sulje')
print('OK Neri, lukot, ohjeet, haku')
def edit(label,num):
 click('Muokkaa arvoja');a.locator('dialog input[aria-label="'+label+'"]').fill(str(num));click('Tallenna')
def note(v):
 click('Päiväkirja');fill('Muistiinpanot',v);ready();click('Peli')
edit('Intohimo',1);note('Nerin vihko')
click('Rasitus +');click('Rasitus +')
click('Taistelu');click('Intohimo');dice(7)
click('Jääpuikkojen');see('Puuttuu 1');click('Haitattu')
a.locator('.primary:visible').last.evaluate('e=>{e.click();e.click()}')
assert state()['fatigue']==5
click('Kumoa edellinen');assert state()['fatigue']==4 and not state()['fight']['used']
click('Peli');click('Kasvu +')
click('Päiväkirja');click('Päätä istunto')
for q in ['Opitko','Torjuitko']:a.locator('dialog button').filter(has_text=q).tap()
a.locator('dialog .primary').evaluate('e=>{e.click();e.click()}')
assert state()['pending']==1 and state()['growth']==1
click('Aloita seuraava')
assert state()['fight'] and state()['fatigue']==4 and 'amends' not in state()['sessions'][-1]
click('Peli');click('Yhteys kohti')
a.locator('.conditions button').first.click()
click('Taistelu');a.get_by_text('Muiden lähestymistapojen tekniikat',exact=False).click();click('Houkuttelu');a.get_by_text('Muokkaa tekniikkaa',exact=False).click();click('Hallittu');click('Sulje')
saved=state()
print('OK kaksoisnapautus, kumoa, istunnon vaihto')
c=n.context
k=page(c,'kaito')
def nuki(total):
 click('Nuki auttaa');dice(6);assert state()['last'].endswith('= '+str(total));click('Sulje')
click('Nuki auttaa');click('Yksin');dice(6);see('= 5');click('Sulje')
nuki(8);assert state()['fatigue']==1
a.locator('.conditions button').filter(has_text='Syyllinen').tap();nuki(6)
click('Suunnitelma');fill('Mihin sitoudut','Vene');fill('Vastustavien','1');dice(9)
assert state()['plan']['hold']==2 and state()['last'].endswith('= 10')
click('Sulje');click('Suunnitelma');click('Luo etu');assert state()['plan']['hold']==1
edit('Luovuus',1);note('Kaiton vihko')
assert state()['sessions'][0]['j3']=='Kaiton vihko'
print('OK Nuki, suunnitelma, erilliset tallenteet')
n.close();c.set_offline(True)
n=page(c)
assert saved==state()
click('Rasitus −');ready();a.reload();assert state()['fatigue']==3
c.set_offline(False)
print('OK offline')
browser.close()
pw.stop()
