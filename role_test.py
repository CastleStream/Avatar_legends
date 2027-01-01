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
role();see('varasukat');see('Kolme hokemaa');see('Sanottu 0 / 44')
assert a.locator('.phrase').filter(has_text='Katso tarkkaan.').count()==3
assert a.locator('.phrase .role-cue').count()==6
assert 'Sano tämä' in a.locator('.role-cue').first.inner_text()
assert 'Sano tämä' not in a.locator('.role-speech').first.inner_text()
saved=state()
for width in [320,390]:
 a.set_viewport_size(dict(width=width,height=710))
 a.get_by_label('Siirry kohtaan').select_option(label='Sama lause kampanjan eri vaiheissa')
 heading=a.get_by_role('heading',name='Sama lause kampanjan eri vaiheissa')
 nav=a.locator('.role-nav').bounding_box()
 assert nav['y']+nav['height']<=heading.bounding_box()['y']<350
 assert a.evaluate("document.querySelector('dialog').scrollWidth<=document.querySelector('dialog').clientWidth")
 assert state()==saved
a.locator('.phrase').filter(has_text='Kun oppilas viimein').tap()
see('Sanottu 1 / 44')
assert a.locator('.said .role-speech').evaluate('e=>getComputedStyle(e).textDecorationLine')=='line-through'
assert a.locator('.said .role-cue').evaluate('e=>getComputedStyle(e).textDecorationLine')=='none'
ready()
a.reload();role()
assert 'Kun oppilas viimein' in a.locator('.phrase.said').inner_text()
click('Sulje');click('Taistelu');click('Keskittyminen');dice(7)
fight=state()['fight']
role();click('Merkitse sanotuksi');click('Sulje')
assert state()['fight']==fight
page()
click('Valikko');a.locator('[type=file]').set_input_files(path);click('Korvaa nykyinen')
role();see('Sanottu 1 / 2')
# Pre-update Kaito backup with a marked motto and a custom line.
backup=pathlib.Path(tmp.name)/'kaito.json'
page(key='kaito')
old=state()
del old['roleplayVersion']
old['notes']['roleplay']='# Oma lista\n- [x] Syvimmälläkin merellä on pinta.\n- [x] Minun repliikkini.'
backup.write_text(json.dumps(old))
click('Valikko');a.locator('[type=file]').set_input_files(backup);click('Korvaa nykyinen')
role();see('Sanottu 2 / 41')
assert a.locator('.phrase.said').filter(has_text='Syvimmälläkin').count()==1
assert a.locator('.phrase.said').filter(has_text='Minun repliikkini').count()==1
edit('');ready()
a.reload();role();see('Lisää ensimmäinen')
print('OK Markdown, erillisyys, samat lauseet, offline, tyhjennys, vaihto ja palautus')
browser.close()
pw.stop()
