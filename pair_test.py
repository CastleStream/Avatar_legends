"""Shenin ja Rinin hahmokohtaiset toiminnot rakennetussa sovelluksessa."""
from pathlib import Path
from tempfile import TemporaryDirectory
exec(open('smoke.py').read().split('n=page()')[0])


def card(name):
    click("Liikkeet")
    a.locator("input[type=search]").fill(name)
    a.locator(".card").first.click()


def end_round():
    click("Päätä vaihto")
    click("Vahvista vaihto")


def mark(index):
    a.locator(".conditions button").nth(index).tap()
    ready()


def launch(key, context=None):
    page(context, key)
    a.get_by_text("Valmis offline-peliin", exact=False).first.wait_for()
    assert a.locator(".hero img").evaluate("img => img.naturalWidth") > 0
    assert state()["book"] and state()["characterId"] == key


launch("shen")
assert state()["track"]["position"] == 1
click("Pahe")
see("Ystävyys 0")
click("Yksin · Selviytyminen +2")
assert state()["track"]["position"] == 2
click("Sulje")
a.reload()
click("Pahe")
dice(8)
see("onnenpotkun")
assert state()["growth"] == 1 and state()["rolls"][-1]["total"] == 10
click("Valmis")
click("Arvo loukkaus")
click("Arvo toinen")
click("Sulje")
card("Arvioi tilanne")
dice(2)
see("Tavallisia kysymyksiä 0")
see("haavoittuvin")
click("Sulje")
print("OK Shen · yksin, keskeneräinen siirto, kasvu ja ylimääräinen kysymys")

launch("shen")
click("Pahe")
click("Uhkapeli")
click("Ystävän kanssa")
dice(3)
click("Jätän ystävän pulaan")
assert state()["track"]["position"] == 2 and "habit" not in state()
click("Ärsytä vastustajaa")
fill("Mihin tyhmänrohkeaan", "Hyppää")
dice(6)
see("Hyppää")
see("Kieltäytyy")
click("Sulje")
print("OK Shen · huti ystävän kanssa ja vastustajan yllytys")

launch("shen")
click("Pahe")
click("Ystävän kanssa")
dice(10)
assert state()["track"]["position"] == 0 and set(state()["status"]) == {"6", "7"}
click("Valmis")
click("Rasitus +")
mark(0)
click("Pahe")
click("Yksin")
dice(6)
see("Purettavia jäljellä 1")
click("Pura Pelokas")
click("Valmis")
click("Taistelu")
click("Intohimo")
dice(7)
click("Sweep the Leg")
click("Alle 3")
see("Käytä tekniikkaa · 1 rasitus")
click("Vähintään 3")
click("Käytä tekniikkaa")
assert state()["fatigue"] == 1
end_round()
click("Luovuus")
dice(8)
click("Eat Dirt")
click("Käytä tekniikkaa")
assert state()["techniques"][1]["level"] == "practiced" and state()["fatigue"] == 1
end_round()
print("OK Shen · ystävä, tunnetilan purku, Sweep the Leg ja Eat Dirt")
ctx = a.context
launch("rin", ctx)
assert state()["track"]["position"] == -1
click("Vihreä tee")
click("Musta tee")
assert a.locator("body").get_attribute("data-theme") == "black"
click("Murtaudu")
dice(6)
assert state()["rolls"][-1]["total"] == 8
click("Sulje")
card("Harhauta")
a.locator("dialog button").filter(has_text="Kohde on Woong").tap()
dice(6)
assert state()["rolls"][-1]["total"] == 6
click("Sulje")
click("Peli")
click("Rasitus +")
mark(0)
click("Taistelu")
click("Taistelen vihollistani")
click("Aloita taistelu")
assert state()["fatigue"] == 0 and "6" in state()["status"]
assert a.locator(".stat-choice").filter(has_text="Tunnetilat +1").count()==3
a.locator(".stat-choice").filter(has_text="Tunnetilat +1").nth(1).tap()
dice(4)
assert state()["fatigue"] == 1 and state()["fight"]["roll"]["total"] == 5
click("Merkitse Vihainen")
click("Charge")
assert a.locator("dialog .primary").is_disabled()
click("Sulje")
click("Overpower")
click("Käytä tekniikkaa")
assert state()["fatigue"] == 4 and state()["conditions"][1]=="marked"
end_round()
assert state()["duel"] and state()["fatigue"] == 4
click("Päätä taistelu")
click("Peli")
mark(0)
card("Pelottele")
dice(6)
assert state()["rolls"][-1]["total"]==9
click("Sulje")
print("OK Rin · tee, este, vihollinen, tunnetilaheitto, Vihainen hudilla ja Overpower")

launch("rin")
click("Taistelu")
click("Intohimo")
dice(8)
click("Charge")
click("Käytä tekniikkaa")
assert state()["fatigue"] == 2 and state()["techniques"][1]["level"]=="practiced"
end_round()
click("Intohimo")
dice(8)
assert state()["fight"]["extra"]
click("Charge")
click("Käytä tekniikkaa")
assert state()["fatigue"] == 3
end_round()
click("Peli")
click("Woong")
click("Tavoite täyttyi")
fill("Uusi vihollinen","Testihahmo")
fill("Mitä vääryyttä","Valhe")
click("Paljasta")
click("Vahvista uusi")
assert state()["pending"] == 1 and state()["adversary"]["name"] == "Testihahmo"
print("OK Rin · Charge, Etulyöntiasema, hinta ja voiton kehitysvalinta")

launch("rin")
mark(0)
click("Voit vaihtaa vihollista")
click("Vaihda vihollinen")
fill("Uusi vihollinen", "Testi")
fill("Mitä vääryyttä", "Valehtelu")
click("Vangitse")
a.locator("dialog button").filter(has_text="Huolenpito").nth(0).tap()
a.locator("dialog button").filter(has_text="Huolenpito").nth(1).tap()
click("Vahvista uusi")
assert state()["track"]["position"] == 1 and not state()["canSwitch"]
assert state()["adversary"]["goal"] == 1 and state()["pending"] == 0
print("OK Rin · vihollisen vaihtaminen ja pelinjohtajan siirrot")

with TemporaryDirectory() as tmp:
    for key in ("shen","rin"):
        launch(key,ctx)
        for width in (320,390):
            a.set_viewport_size(dict(width=width,height=770))
            for tab in ("Liikkeet","Taistelu","Päiväkirja","Peli"):
                click(tab)
                assert a.evaluate("document.documentElement.scrollWidth<=innerWidth"),(key,width,tab)
        click("Päiväkirja")
        fill("Omat muistiinpanot",key+" oma")
        ready()
        click("Roolipeli ja lausahdukset")
        click("Merkitse sanotuksi")
        click("Sulje")
        saved=state()
        backup=Path(tmp)/(key+".json")
        click("Valikko")
        with a.expect_download() as download:
            click("Vie varmuuskopio")
        download.value.save_as(backup)
        ctx.set_offline(True)
        a.reload()
        assert state()==saved
        ctx.set_offline(False)
        launch(key)
        click("Valikko")
        a.locator("[type=file]").set_input_files(backup)
        click("Korvaa nykyinen")
        restored=state()
        assert all(saved[k]==restored[k] for k in saved.keys()-{"revision","savedAt"})
        print("OK",key,"320/390 px, roolipeli, omat merkinnät, offline ja palautus")
browser.close()
pw.stop()
