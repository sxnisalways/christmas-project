#!/usr/bin/env python3
"""Bundle Christmas Wonderland into a single self-contained HTML file."""
import argparse
import json
import pathlib
import re
import shutil
import subprocess
import sys


def find_esbuild():
    for candidate in (
        shutil.which("esbuild"),
        "/usr/bin/esbuild",
        "/opt/npm-tools/node_modules/esbuild/bin/esbuild",
    ):
        if candidate and pathlib.Path(candidate).exists():
            return candidate
    raise RuntimeError(
        "esbuild not found. Install it with `sudo apt-get install -y esbuild` or `npm i -g esbuild`."
    )


def build(root: pathlib.Path, out: pathlib.Path) -> pathlib.Path:
    esbuild = find_esbuild()
    js = subprocess.run(
        [esbuild, str(root / "src/main.js"), "--bundle", "--format=iife", "--target=es2020"],
        capture_output=True,
        text=True,
        check=True,
    ).stdout
    html = (root / "index.html").read_text(encoding="utf-8")
    css = (root / "styles/main.css").read_text(encoding="utf-8")

    html, n1 = re.subn(
        r'<link rel="stylesheet"[^>]*>',
        lambda _: "<style>\n:root { color-scheme: dark; }\n" + css + "\n</style>",
        html,
    )
    html, n2 = re.subn(
        r'<script[^>]*src="[^"]*main\.js"[^>]*></script>',
        lambda _: "<script>\n" + js.replace("</script", "<\\/script") + "\n</script>",
        html,
    )
    if n1 != 1 or n2 != 1:
        raise RuntimeError(f"Expected 1 stylesheet and 1 script tag, replaced ({n1}, {n2})")

    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(html, encoding="utf-8")
    return out


def main():
    repo = pathlib.Path(__file__).resolve().parent.parent
    pkg = json.loads((repo / "package.json").read_text(encoding="utf-8"))
    version = pkg.get("version", "dev")
    default_out = repo.parent / f"christmas-wonderland-{version}.html"

    parser = argparse.ArgumentParser(description="Build single-file Christmas Wonderland HTML.")
    parser.add_argument("--root", type=pathlib.Path, default=repo, help="Project root directory")
    parser.add_argument("--out", type=pathlib.Path, default=default_out, help="Output HTML path")
    args = parser.parse_args()

    out = build(args.root.resolve(), args.out.resolve())
    size_kb = out.stat().st_size // 1024
    print(f"Built {out} ({size_kb} KB)")


if __name__ == "__main__":
    try:
        main()
    except Exception as exc:
        print(f"Build failed: {exc}", file=sys.stderr)
        sys.exit(1)
