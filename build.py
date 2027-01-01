"""Rakenna jokaiselle hahmolle itsenäinen, offline-kelpoinen sivusto."""
import hashlib
from html import escape
import json
import math
import os
from pathlib import Path
import re
import shutil
import tempfile
import zipfile

from PIL import Image, ImageDraw

from new_character import ROOT, check_slug

PAGES = "/Avatar_legends"
CORE = ROOT / "core"
STATS = ["creativity", "focus", "harmony", "passion"]


def require(test, field):
    if not test:
        raise ValueError(f"Tarkista kenttä {field}")


def number(n, low, high):
    return type(n) is int and low <= n <= high


def text(s):
    return isinstance(s, str) and s.strip()


def validate(data, profile):
    require(text(data["name"]), "name")
    for field in ("title", "playbook", "home", "training", "style", "story", "growthQuestion"):
        require(isinstance(data[field], str), field)
    for field, limit in (("age", 999), ("fatigue", 5), ("growth", 3)):
        require(number(data[field], 0, limit), field)
    prompts = data["prompts"]
    require(isinstance(prompts, list) and len(prompts) == 3 and all(map(text, prompts)), "prompts")
    stats = data["stats"]
    require(set(stats) == set(STATS) and all(number(v, -99, 99) for v in stats.values()), "stats")
    data["stats"] = {key: stats[key] for key in STATS}
    track = data["track"]
    require(text(track["left"]) and text(track["right"]), "track")
    limit = track["maxRight"]
    require(number(limit, 0, 3) and all(number(track[k], -3, limit) for k in ("position", "center")), "track")
    require(isinstance(data["techniques"], list), "techniques")
    seen = set()
    for tech in data["techniques"]:
        name = tech["name"]
        require(text(name) and name not in seen, "techniques.name")
        seen.add(name)
        require(tech["approach"] in ("attack", "defend", "evade"), f"{name}.approach")
        require(tech["level"] in ("learned", "practiced", "mastered"), f"{name}.level")
        require(number(tech.get("cost", 0), 0, 5), f"{name}.cost")
        require(isinstance(tech.get("text", ""), str), f"{name}.text")
    require(re.fullmatch(r"#[a-fA-F0-9]{6}", profile["color"]), "color")
    require(isinstance(profile["alt"], str) and text(profile["help"]), "alt / help")
    if "sides" in profile:
        sides = profile["sides"]
        require(isinstance(sides, list) and len(sides) == 2 and all(map(text, sides)), "sides")
    require(isinstance(profile.get("moves", []), list), "moves")
    for move in profile.get("moves", []):
        require(text(move["name"]) and text(move["text"]), "moves")
        require(move.get("stat") in [None, *STATS], "moves.stat")
        require(number(move.get("cost", 0), 0, 5 if move.get("stat") else 0), "moves.cost")


def icon(path, color, size):
    im = Image.new("RGB", (size, size), color)
    pen = ImageDraw.Draw(im)
    for y in (35, 50, 65):
        pen.line([(int(size*x/100), int(size*(y+4*math.sin(x/8))/100))
                  for x in range(20, 81)], "white", size//17)
    im.save(path)


def render(folder, out, base):
    slug = folder.name
    check_slug(slug)
    data = json.loads((folder / "character.json").read_text(encoding="utf-8"))
    profile = json.loads((folder / "profile.json").read_text(encoding="utf-8"))
    validate(data, profile)
    role = (folder / "roleplay.md").read_text(encoding="utf-8").removesuffix("\n")
    name, color = data["name"], profile["color"]
    route = f"{base}/{slug}/"
    site = out / slug
    site.mkdir()
    icons = []
    for n in (180, 192, 512):
        icon(site / f"{n}.png", color, n)
        icons.append(dict(src=f"{n}.png", sizes=f"{n}x{n}", type="image/png"))
    manifest = dict(id=route, start_url=route, scope=route, name=name, short_name=name,
                    lang="fi", theme_color=color, background_color="white", display="standalone", icons=icons)
    (site / "manifest.webmanifest").write_text(json.dumps(manifest), encoding="utf-8")
    (site / "index.html").write_text(f'''<!doctype html><html lang="fi"><meta charset=utf-8>
<meta name="robots" content="noindex">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="{color}"><title>{escape(name)} · Tiegu</title>
<link rel=manifest href="manifest.webmanifest"><link rel=apple-touch-icon href="180.png">
<link rel=stylesheet href="style.css"><link rel=stylesheet href="theme.css">
<body><header></header><main></main><dialog></dialog><nav></nav>
<aside role=status></aside><script type=module src="app.js"></script></body></html>''', encoding="utf-8")
    (site / "data.js").write_text(
        f"export const id={json.dumps(slug)},settings={json.dumps(profile)},roleplayText={json.dumps(role)};\n"
        f"export default {json.dumps(data)};\n", encoding="utf-8")
    art = folder / "art.png"
    if art.exists():
        with Image.open(art) as im:
            require(im.format == "PNG", "art.png")
            im.verify()
    shutil.copyfile(art if art.exists() else site / "512.png", site / "art.png")
    for file in ("style.css", "app.js", "store.js", "rules.js"):
        shutil.copyfile(CORE / file, site / file)
    shutil.copyfile(folder / "character.js", site / "character.js")
    theme = (folder / "theme.css").read_text(encoding="utf-8")
    (site / "theme.css").write_text(
        f"body {{ --ink:{color}; --dark:color-mix(in srgb,{color} 68%,black); "
        f"--light:color-mix(in srgb,{color} 10%,white); }}\n" + theme, encoding="utf-8")
    files = sorted(f.name for f in site.iterdir())
    sw = (CORE / "sw.js").read_text(encoding="utf-8")
    digest = hashlib.sha256(sw.encode())
    for file in files:
        digest.update(file.encode())
        digest.update(hashlib.sha256((site / file).read_bytes()).digest())
    version = digest.hexdigest()[:16]
    (site / "sw.js").write_text(
        f'const files={json.dumps(files)},version="{version}";\n' + sw, encoding="utf-8")


def build(base=PAGES):
    dest = ROOT / "dist"
    folders = sorted(p for p in (ROOT / "characters").iterdir() if p.is_dir())
    if not folders:
        raise ValueError("Ei hahmoja")
    with tempfile.TemporaryDirectory(dir=ROOT) as temp:
        out = Path(temp) / "dist"
        out.mkdir()
        (out / ".nojekyll").touch()
        (out / "404.html").write_text('<html lang="fi"><meta charset=utf-8><meta name="robots" content="noindex"><title>Tiegu</title>Sivua ei löytynyt.</html>', encoding="utf-8")
        (out / "_headers").write_text("/*\n  X-Robots-Tag: noindex\n  Cache-Control: no-cache\n")
        for folder in folders:
            try:
                render(folder, out, base.rstrip("/"))
            except (ValueError, KeyError, TypeError, OSError, AttributeError) as exc:
                raise ValueError(f"characters/{folder.name}/ — {exc}") from exc
        archive = ROOT / ("Tiegu-pages.zip" if base else "Tiegu-julkaisu.zip")
        with zipfile.ZipFile(archive, "w", zipfile.ZIP_DEFLATED) as z:
            for file in sorted(out.rglob("*")):
                if file.is_file():
                    z.write(file, file.relative_to(out))
        if dest.exists():
            dest.rename(Path(temp) / "previous")
        out.rename(dest)
    print("Rakennettu", *(f.name for f in folders))
    return dest


if __name__ == "__main__":
    try:
        build(os.getenv("BASE", PAGES))
    except ValueError as exc:
        raise SystemExit(str(exc))
