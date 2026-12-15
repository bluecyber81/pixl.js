"""Check both language editions against the public downloads, independent of historical CI fixtures."""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RELEASES = "https://github.com/bluecyber81/pixl.js/releases/"
PAGES = "https://bluecyber81.github.io/pixl.js/"
FIRMWARE = rf"(?:{re.escape(RELEASES)}download/[^/]+/|{re.escape(PAGES)}firmware/)"
DOWNLOAD = rf"(?:{re.escape(RELEASES)}download/|{re.escape(PAGES)}downloads/)web[0-9]+\.[0-9]+\.[0-9]+(?:-beta\.[0-9]+)?/"
ROUTES = {
    "LCD app": FIRMWARE + r"Allmiibo_LCD_[^/]+_NUR_APP\.zip",
    "LCD Android package": FIRMWARE + r"Allmiibo_LCD_[^/]+_KOMPLETT\.zip",
    "LCD source": DOWNLOAD + r"Allmiibo_LCD_App[0-9]+_Erweitert_Quellcode\.zip",
    "web portable ZIP": DOWNLOAD + r"Allmiibo_Dateimanager_[0-9_]+(?:-beta_[0-9]+)?_(?:Public_)?Portable\.zip",
    "web source": DOWNLOAD + r"Allmiibo_Dateimanager_[0-9_]+(?:-beta_[0-9]+)?_Quellcode\.zip",
    "mobile starter": DOWNLOAD + r"mobile/index\.html",
    "checksums": DOWNLOAD + r"SHA256SUMS\.txt",
}
ARCHIVED_REVIEW = re.escape(RELEASES) + r"download/[^/]+/Allmiibo_LCD_[^/]+_Pruefpaket\.zip"


def links(text):
    return re.findall(r"\]\(([^)\s]+)\)", text)


def verify(text, published, label):
    # Check only the first release section. An archived URL must never cover up a missing current link.
    current = re.split(r"^## (?:Archiv|Archive) ·", text, maxsplit=1, flags=re.MULTILINE)[0]
    urls = links(current)
    lcd = published["lcd"]
    web = published["web"]
    expected = {
        "LCD app": lcd["download"],
        "LCD Android package": lcd["two_stage_dfu"],
        "LCD source": lcd["source_archive"],
        "web portable ZIP": web["portable"],
        "web source": web["source"],
        "mobile starter": web["mobile"],
        "checksums": web["checksums"],
    }
    trial = published["lcd_test"]
    extra = {"LCD app": trial["download"], "LCD source": trial["source_archive"]}
    if lcd["counter"] != 732 or trial["counter"] != 733 or trial["tag"] != "de4.6-t16" or not trial["application_only"]:
        raise SystemExit("Expected App732 Final and App733 application-only test")
    for kind, route in ROUTES.items():
        matches = {url for url in urls if re.fullmatch(route, url)}
        wanted = {expected[kind]}
        if kind in extra:
            wanted.add(extra[kind])
            if len(wanted) != 2:
                raise SystemExit(f"{label} mixes stable and test {kind}")
        if matches != wanted:
            raise SystemExit(f"{label} links do not match the published {kind}")
    if any(RELEASES + "tag/" + entry["tag"] not in urls for entry in (lcd, trial, web)):
        raise SystemExit(f"{label} has a missing release tag")
    for edition, files in ((lcd, expected), (trial, extra)):
        for kind, field in (("LCD app", "ota_sha256"), ("LCD Android package", "two_stage_sha256"),
                            ("LCD source", "source_sha256")):
            if kind not in files:
                continue
            sha = edition[field]
            if not re.fullmatch(r"[a-f0-9]{64}", sha) or not any(
                files[kind] in links(line) and f"`{sha}`" in line for line in current.splitlines()
            ):
                raise SystemExit(f"{label} has a missing or incorrect SHA-256 for {edition['tag']} {kind}")
    archive = next((url for url in links(text) if re.fullmatch(ARCHIVED_REVIEW, url)), None)
    if not archive:
        raise SystemExit(f"{label} lacks the archived LCD review package")
    return archive


def main():
    published = json.loads((ROOT / "RELEASE_INFO.json").read_bytes())["published_release"]
    en, de = [verify((ROOT / name).read_text(encoding="utf-8"), published, name)
              for name in ("README.md", "README.de.md")]
    if en != de:
        raise SystemExit("English and German archived LCD review packages differ.")
    print("Both READMEs match the signed LCD stable, test and Android packages, sources, web links, tags and hashes.")


if __name__ == "__main__":
    main()
