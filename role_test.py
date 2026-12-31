exec(open('smoke.py').read().split('n=page()')[0])
import tempfile,pathlib
tmp=tempfile.TemporaryDirectory()
path=pathlib.Path(tmp.name)/'neri.json'
key='Roolipeli ja lausahdukset'
def role():
 click(key)
 assert a.evaluate("document.querySelector('dialog').scrollWidth<=document.querySelector('dialog').clientWidth")
def edit(text):
 click('Muokkaa')
 a.locator('.role-editor').fill(text)
 click('Näytä lausahdukset')
n=page()
a.get_by_text('Valmis offline-peliin',exact=False).first.wait_for()
a.set_viewport_size(dict(width=320,height=660))
role()
see('Ikkuna ei.')
edit('# Minun ääneni\n- **Hei** taas\n- Hei taas\n> *Hiljaa*\n<img src=x onerror=alert(1)>')
assert a.locator('.role img').count()==0 and a.locator('.phrase strong').inner_text()=='Hei'
assert a.locator('.role em').inner_text()=='Hiljaa'
a.locator('.phrase').nth(1).tap();see('Sanottu 1 / 2')
assert not state()['sessions']
click('Sulje')
click('Valikko')
with a.expect_download() as download:click('Vie varmuuskopio')
download.value.save_as(path)
c=n.context
c.set_offline(True)
a.reload();role()
assert a.locator('.phrase.said').inner_text().endswith('Hei taas')
click('Merkitse sanotuksi');see('Sanottu 2 / 2');ready()
a.reload();role();see('Sanottu 2 / 2')
click('Tyhjennä sanottu');click('Tyhjennä merkinnät');see('Sanottu 0 / 2')
edit('');ready()
a.reload();role();see('Lisää ensimmäinen')
c.set_offline(False)
page(c,'kaito')
role();see('varasukat')
click('Sulje');click('Taistelu');click('Keskittyminen');dice(7);click('Näytä vaihtoehdot')
fight=state()['fight']
role();click('Merkitse sanotuksi');click('Sulje')
assert state()['fight']==fight
page()
click('Valikko');a.locator('[type=file]').set_input_files(path);click('Korvaa nykyinen')
role();see('Sanottu 1 / 2')
print('OK Markdown, erillisyys, samat lauseet, offline, tyhjennys, vaihto ja palautus')
browser.close()
pw.stop()
