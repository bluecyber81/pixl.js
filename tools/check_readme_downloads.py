"""Keep the first published LCD app, review ZIP and web release identical in both READMEs."""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RELEASES = "https://github.com/bluecyber81/pixl.js/releases/"
PAGES_DOWNLOADS = "https://bluecyber81.github.io/pixl.js/downloads/"
ROUTES = {
    "LCD app": re.escape(RELEASES) + r"download/[^/]+/Allmiibo_LCD_[^/]+_NUR_APP\.zip",
    "LCD review package": re.escape(RELEASES) + r"download/[^/]+/Allmiibo_LCD_[^/]+_Pruefpaket\.zip",
    "web portable ZIP": (
        rf"(?:{re.escape(RELEASES + 'download/')}|{re.escape(PAGES_DOWNLOADS)})"
        r"web[0-9]+\.[0-9]+\.[0-9]+(?:-beta\.[0-9]+)?/Allmiibo_Dateimanager_"
        r"[0-9_]+(?:-beta_[0-9]+)?_(?:Public_)?Portable\.zip"
    ),
}


def published_downloads(readme):
    # Local candidate artifacts and untranslated archive links can appear in either README.
    links = re.findall(r"\]\(([^)\s]+)\)", readme.read_text(encoding="utf-8"))
    downloads = {}
    for name, route in ROUTES.items():
        match = next((url for url in links if re.fullmatch(route, url)), None)
        if match is None:
            raise SystemExit(f"{readme.name}: missing published {name}")
        downloads[name] = match
    return downloads


def main():
    en = published_downloads(ROOT / "README.md")
    de = published_downloads(ROOT / "README.de.md")
    published = json.loads((ROOT / "RELEASE_INFO.json").read_bytes())["published_release"]
    expected = {"LCD app": published["lcd"]["download"], "web portable ZIP": published["web"]["portable"]}
    for kind, url in expected.items():
        if en[kind] != url:
            raise SystemExit(f"README.md does not link to the published {kind}")
    for kind in ROUTES:
        if en[kind] != de[kind]:
            raise SystemExit(f"Published {kind} differs between README.md ({en[kind]}) and README.de.md ({de[kind]})")
    print("German and English published LCD app, review ZIP and web release match.")


if __name__ == "__main__":
    main()
