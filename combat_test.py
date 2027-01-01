exec(open('smoke.py').read().split('n=page()')[0])
for key,roll,title in [('neri',5,'Houkuttelu'),('kaito',7,'Yhteispeli')]:
 page(None,key)
 click('Taistelu');click('Keskittyminen');dice(roll)
 assert not a.locator('dialog').is_visible()
 assert state()['fight']['roll']['total']==8
 click(title)
 use=a.locator('dialog .primary')
 if key=='neri':
  assert use.is_disabled()
  click('Hallittu')
 assert use.is_enabled()
 if key=='kaito': fill('Liittolainen','N')
 fill('Vihollinen','Vartija')
 click('Käytä tekniikkaa')
 click('Päätä vaihto')
 if key=='neri':
  ready();a.reload();click('Taistelu');click('Päätä vaihto')
  click('Kyllä')
 click('Vahvista vaihto')
 assert state()['round']==2
 if key=='neri':assert state()['status']['5']['from']==2
 print('OK',title)
browser.close()
pw.stop()
