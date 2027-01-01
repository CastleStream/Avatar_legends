"""Tarkista GitHub Pages -julkaisu. Vain --push päivittää etähaaran."""
import argparse
import os
from pathlib import Path
import subprocess
import tempfile

from build import ROOT, build


def git(*args, env=None, cwd=ROOT):
    return subprocess.check_output(["git", *args], env=env, cwd=cwd, text=True).strip()


def publish(push):
    if git("status", "--porcelain"):
        raise SystemExit("Työpuussa on muutoksia. Julkaise vain tarkistettu, tallennettu versio.")
    head = git("rev-parse", "HEAD")
    if git("ls-remote", "origin", "refs/heads/main").split()[0] != head:
        raise SystemExit("HEAD ei vastaa origin/main-haaraa. Päivitä main ennen julkaisua.")
    git("fetch", "origin", "refs/heads/gh-pages")
    previous = git("rev-parse", "FETCH_HEAD")
    dist = build()
    sites = {p.name for p in dist.iterdir() if p.is_dir()}
    old = set(git("ls-tree", "-d", "--name-only", previous).splitlines())
    if not old <= sites:
        raise SystemExit(f"Julkaisu poistaisi sivuja {sorted(old - sites)}")
    for site in sorted(sites):
        subprocess.run(["node", "--check", dist / site / "character.js"], check=True)
    # Use an empty, temporary index so tracked sources never enter the site.
    with tempfile.TemporaryDirectory() as tmp:
        env = dict(os.environ, GIT_DIR=git("rev-parse", "--absolute-git-dir"),
                   GIT_WORK_TREE=str(dist), GIT_INDEX_FILE=str(Path(tmp) / "index"))
        git("add", "-f", "--", ".", env=env, cwd=dist)
        tree = git("write-tree", env=env, cwd=dist)
    changes = git("diff", "--stat", previous, tree)
    if not changes:
        print("Julkaisu on jo ajan tasalla.")
        return
    print(changes, flush=True)
    if not push:
        print("Esikatselu valmis. Julkaise komennolla python publish.py --push")
        return
    commit = git("commit-tree", tree, "-p", previous, "-m", f"Julkaise main {head[:12]}")
    git("push", "origin", f"{commit}:refs/heads/gh-pages")
    print("Julkaisu lähetetty GitHub Pagesiin", commit)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--push", action="store_true", help="Päivitä gh-pages-haara")
    publish(parser.parse_args().push)
