"""Luo hahmo koskematta muiden kansioihin."""
import argparse
import json
from pathlib import Path
import re
import shutil

ROOT = Path(__file__).resolve().parent


def check_slug(slug):
    if len(slug) > 48 or not re.fullmatch(r"[a-z][a-z0-9]*(?:-[a-z0-9]+)*", slug):
        raise ValueError(f"Tunnus {slug!r} ei kelpaa. Käytä 1–48 merkkiä, esim. oma-hahmo.")
    if slug in {"core", "template", "characters", "dist", "con", "aux", "nul", "prn"}:
        raise ValueError(f"Tunnus {slug!r} on varattu.")


def create(slug, name):
    check_slug(slug)
    if not name.strip():
        raise ValueError("Anna hahmolle nimi.")
    target = ROOT / "characters" / slug
    seed = ROOT / "template"
    data = json.loads((seed / "character.json").read_text(encoding="utf-8"))
    data["name"] = name.strip()
    try:
        shutil.copytree(seed, target)
    except FileExistsError:
        raise ValueError(f"Hahmo {slug} on jo olemassa. Valitse eri tunnus.") from None
    (target / "character.json").write_text(
        json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Muokkaa kansiota characters/{slug}/ ohjeen HAHMO.md mukaan.")
    print("Aja python build.py ja python serve.py")
    print(f"Paikallinen osoite on http://127.0.0.1:4173/Avatar_legends/{slug}/")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("slug", help="Pysyvä osoitetunnus, esim. oma-hahmo")
    parser.add_argument("name", help="Hahmon nimi")
    args = parser.parse_args()
    try:
        create(args.slug, args.name)
    except ValueError as exc:
        parser.error(str(exc))
