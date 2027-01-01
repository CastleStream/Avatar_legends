"""Luo testihahmot erilliseen työhakemistoon. Ei muuta varsinaista julkaisua."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
from threading import Thread
import zipfile

exec(open("smoke.py").read().split("n=page()")[0])


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def run(*args, fail=False):
    result = subprocess.run([sys.executable, *args], cwd=root, capture_output=True, text=True,
                            env={**os.environ, "BASE": "/Avatar_legends"})
    assert (result.returncode != 0) == fail, (args, result.stderr)
    return result.stderr


def versions():
    return {f.parent.name: f.read_bytes() for f in dist.glob("*/sw.js")}


def write_json(path, obj):
    path.write_text(json.dumps(obj))


with tempfile.TemporaryDirectory() as tmp:
    root = Path(tmp)
    dist = root / "dist"
    for folder in ("core", "characters", "template"):
        shutil.copytree(folder, root / folder)
    for file in ("build.py", "new_character.py"):
        shutil.copy(file, root)
    run("build.py")
    first = versions()
    run("new_character.py", "testi-a", "Aava & <Ilma>")
    run("new_character.py", "testi-b", "Tuisku")
    for bad in ("../ulos", "Kaksi sanaa", "core", "testi-a"):
        run("new_character.py", bad, "Ei korvata", fail=True)
    folder = root / "characters/testi-a"
    profile = folder / "profile.json"
    cfg = json.loads(profile.read_text())
    cfg["moves"] = [dict(name="Tuulen kutsu", text="Tarkkaile tuulta.", stat="focus", cost=1),
                    dict(name="Lukija", text="Selvitä kulkusuunta.")]
    write_json(profile, cfg)
    char = folder / "character.json"
    data = json.loads(char.read_text())
    assert data["name"] == "Aava & <Ilma>"
    data["stats"]["focus"] = 2
    data["techniques"] = [dict(name=name, text="Hahmon oma tekniikka.", level="mastered",
                               approach="attack", cost=2) for name in ("Lure", "Tuuli", "Myrsky")]
    write_json(char, data)
    (folder / "roleplay.md").write_text("# Yksin\n- Tuuli kertoo.")
    (folder / "character.js").write_text(
        'export default ({b,change,s})=>({game:()=>b("Myrskypiste "+(s.notes.storm||0),'
        '()=>change("Myrsky",()=>s.notes.storm=(s.notes.storm||0)+1))});')
    (dist / "stale").touch()
    run("build.py")
    assert not (dist / "stale").exists()
    second = versions()
    assert second.keys() == first.keys() | {"testi-a", "testi-b"}
    assert all(first[k] == second[k] for k in first)
    cfg["moves"][0]["stat"] = "virhe"
    write_json(profile, cfg)
    assert "moves.stat" in run("build.py", fail=True)
    assert versions() == second
    cfg["moves"][0]["stat"] = "focus"
    write_json(profile, cfg)
    (folder / "theme.css").write_text("body {--ink:#672932}")
    run("build.py")
    third = versions()
    assert [k for k in second if third[k] != second[k]] == ["testi-a"]
    with (root / "core/style.css").open("a") as file:
        file.write("\nbody {--test:shared}")
    run("build.py")
    assert all(third[k] != v for k, v in versions().items())
    with zipfile.ZipFile(root / "Tiegu-pages.zip") as archive:
        assert archive.testzip() is None
        assert not any(name.startswith("template/") for name in archive.namelist())
    for key in third:
        site = dist / key
        manifest = json.loads((site / "manifest.webmanifest").read_text())
        assert manifest["id"] == manifest["scope"] == manifest["start_url"] == f"/Avatar_legends/{key}/"
        assert (site / "style.css").read_bytes() == (root / "core/style.css").read_bytes()
        assert (site / "character.js").read_bytes() == (root / "characters" / key / "character.js").read_bytes()
    print("OK luonti, virhetilanteet, hahmokohtainen ja yhteinen päivitys, paketointi")

    web = root / "web"
    web.mkdir()
    dist.rename(web / "Avatar_legends")
    server = ThreadingHTTPServer(("127.0.0.1", 0), partial(Handler, directory=web))
    Thread(target=server.serve_forever, daemon=True).start()
    url = f"http://127.0.0.1:{server.server_port}/Avatar_legends/"
    a = page(key="testi-a")
    a.set_viewport_size(dict(width=320, height=800))
    a.get_by_text("Valmis offline-peliin", exact=False).first.wait_for()
    assert a.title() == "Aava & <Ilma> · Tiegu"
    assert a.evaluate("getComputedStyle(document.body).getPropertyValue('--ink')") == "#672932"
    assert a.evaluate("document.documentElement.scrollWidth<=innerWidth")
    click("Myrskypiste 0")
    see("Myrskypiste 1")
    click("Tuulen kutsu")
    dice(6)
    assert state()["fatigue"] == 1 and state()["last"].endswith("= 8")
    click("Sulje")
    click("Taistelu")
    click("Intohimo")
    dice(9)
    click("Lure")
    click("Käytä tekniikkaa")
    assert state()["fatigue"] == 3 and "lure" not in state()["fight"]
    click("Päätä vaihto")
    click("Vahvista vaihto")
    click("Roolipeli ja lausahdukset")
    see("Tuuli kertoo.")
    click("Sulje")
    stored = state()
    click("Valikko")
    with a.expect_download() as download:
        click("Vie varmuuskopio")
    backup = root / "test.json"
    download.value.save_as(backup)
    ctx = a.context
    a = page(ctx, "testi-b")
    a.get_by_text("Valmis offline-peliin", exact=False).first.wait_for()
    assert state()["techniques"] == [] and state()["fatigue"] == 0
    assert not any(s in a.locator("body").inner_text() for s in ("Myrskypiste", "Hyvitys", "Nuki", "Tuulen kutsu"))
    click("Valikko")
    a.locator("[type=file]").set_input_files(backup)
    a.get_by_text("Tiedosto ei kelpaa").wait_for()
    click("Sulje")
    click("Liikkeet")
    click("Lisää liike")
    fill("Nimi", "Testitekniikka")
    fill("Vaikutus", "Kokeilu")
    click("Etene ja hyökkää")
    click("Lisää")
    ready()
    ctx.set_offline(True)
    a.reload()
    assert state()["techniques"][0]["name"] == "Testitekniikka"
    a = page(ctx, "testi-a")
    assert state() == stored
    see("Myrskypiste 1")
    print("OK omat liikkeet, tekniikat, lisätoiminto, erilliset tallenteet, väärä tuonti ja offline")
    server.shutdown()
    server.server_close()
browser.close()
pw.stop()
