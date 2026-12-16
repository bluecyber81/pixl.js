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


def verify_firmware(section, lcd, label):
    urls = set(links(section))
    if RELEASES + "tag/" + lcd["tag"] not in urls:
        raise SystemExit(f"{label} lacks the {lcd['tag']} release link")
    for kind, field, checksum in (
        ("LCD app", "download", "ota_sha256"),
        ("LCD Android package", "two_stage_dfu", "two_stage_sha256"),
        ("LCD source", "source_archive", "source_sha256"),
    ):
        url = lcd[field]
        if {link for link in urls if re.fullmatch(ROUTES[kind], link)} != {url}:
            raise SystemExit(f"{label} links do not match {lcd['tag']} {kind}")
        sha = lcd[checksum]
        if not re.fullmatch(r"[a-f0-9]{64}", sha) or not any(
            url in links(line) and f"`{sha}`" in line for line in section.splitlines()
        ):
            raise SystemExit(f"{label} has a missing or incorrect SHA-256 for {lcd['tag']} {kind}")


def verify(text, published, label):
    # Check each release in its own section so an archive link cannot mask a missing current link.
    sections = re.split(r"^## (?:Archiv|Archive) ·", text, maxsplit=2, flags=re.MULTILINE)
    if len(sections) < 2:
        raise SystemExit(f"{label} lacks the previous LCD release archive")
    current, previous = sections[:2]
    lcd = published["lcd"]
    prior = published["previous_lcd"]
    web = published["web"]
    if (
        lcd["counter"] != 733 or lcd["tag"] != "de4.6-app733" or
        lcd["compiled_version"] != "2.22.0-DE4.6-t16" or not lcd["application_only"] or
        prior["counter"] != 732 or prior["tag"] != "de4.6-app732" or
        web["version"] != "3.70.3" or web["tag"] != "web3.70.3" or web["channel"] != "stable"
    ):
        raise SystemExit("Expected App733 Final, archived App732 and stable web 3.70.3")
    verify_firmware(current, lcd, label)
    verify_firmware(previous, prior, label)
    urls = set(links(current))
    for kind, field in (
        ("web portable ZIP", "portable"),
        ("web source", "source"),
        ("mobile starter", "mobile"),
        ("checksums", "checksums"),
    ):
        matches = {url for url in urls if re.fullmatch(ROUTES[kind], url)}
        if matches != {web[field]} or f"/{web['tag']}/" not in web[field]:
            raise SystemExit(f"{label} links do not match the published {kind}")
    if RELEASES + "tag/" + web["tag"] not in urls:
        raise SystemExit(f"{label} lacks the stable web release tag")
    guide = PAGES + "guide/" + ("index.html" if label == "README.de.md" else "en.html")
    for anchor in ("app733", "android-app733", "littlefs"):
        if f"{guide}#{anchor}" not in urls:
            raise SystemExit(f"{label} lacks the {anchor} guide link")
    if PAGES + "?workspace=update&dfuPackage=de4.6-app733-lcd-app" not in urls:
        raise SystemExit(f"{label} lacks the App733 device check")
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
    print("Both READMEs match App733 Final, archived App732, Android packages, sources, web 3.70.3, guides and hashes.")


if __name__ == "__main__":
    main()
