import json
import os
import re
from pathlib import Path
from pypdf import PdfReader
from PIL import Image

ROOT = Path(r"D:\Claude\Перевод правил\Тени")
CREATURES_DIR = ROOT / "Актуальное" / "04 — Существа — полный комплект"
ART_PDF = CREATURES_DIR / "Тайны — все 332 иллюстрации.pdf"
FULL_PDF = CREATURES_DIR / "Тайны — все 332 существа.pdf"
LIST_TXT = CREATURES_DIR / "Список существ и сверка.txt"
MONSTERS_REF_JSON = ROOT / "tmp" / "encounter_sources" / "monsters.json"
TRAPS_SRC_JSON = ROOT / "tmp" / "encounter_sources" / "traps-data.json"

OUT_ART_DIR = ROOT / "tmp" / "grimoire_ux" / "assets_cache" / "monsters"
GRIMOIRE_DIR = ROOT / "grimoire-v3"
OUT_MONSTERS_JSON = GRIMOIRE_DIR / "private" / "monsters.json"
OUT_TRAPS_JSON = GRIMOIRE_DIR / "private" / "traps.json"


def norm_key(s: str) -> str:
    return re.sub(r"\s+", " ", s.lower().replace("ё", "е").replace("—", "-").replace("–", "-")).strip()


ROMAN_RE = re.compile(r"\b(i|ii|iii|iv|v|vi|vii|viii|ix|x)\b", re.IGNORECASE)


def title_case_ru(upper_name: str, case_map: dict[str, str]) -> str:
    k = norm_key(upper_name)
    if k in case_map:
        return case_map[k]
    s = upper_name.strip().lower()
    if not s:
        return s
    s = s[0].upper() + s[1:]
    # Restore Roman numerals (e.g. Демон IV типа)
    s = ROMAN_RE.sub(lambda m: m.group(0).upper(), s)
    # Normalize spaced dashes
    s = re.sub(r"\s+—\s+", " — ", s)
    return s


def extract_monsters():
    case_map: dict[str, str] = {}
    if MONSTERS_REF_JSON.exists():
        for m in json.loads(MONSTERS_REF_JSON.read_text(encoding="utf-8")):
            name = (m.get("name") or m.get("название") or "").strip()
            if name:
                case_map[norm_key(name)] = name

    lines = [ln.strip() for ln in LIST_TXT.read_text(encoding="utf-8").splitlines() if ln.strip()]
    rows = []
    for ln in lines[1:]:
        parts = [p.strip() for p in ln.split("|")]
        if len(parts) >= 3:
            num, raw_name, page_str = parts[0], parts[1], parts[2]
            rows.append((int(num), raw_name, int(page_str)))

    assert len(rows) == 332, f"Expected 332 rows in list, got {len(rows)}"

    art_reader = PdfReader(str(ART_PDF))
    full_reader = PdfReader(str(FULL_PDF))
    assert len(art_reader.pages) == 332, f"Expected 332 art pages, got {len(art_reader.pages)}"
    assert len(full_reader.pages) == 332, f"Expected 332 full pages, got {len(full_reader.pages)}"

    OUT_ART_DIR.mkdir(parents=True, exist_ok=True)
    monsters = []
    mismatches = []
    total_bytes = 0

    for idx, (num, raw_name, page) in enumerate(rows):
        # Cross-check page idx of full PDF against row name
        full_text = full_reader.pages[idx].extract_text() or ""
        first_chunk = norm_key(" ".join(full_text.splitlines()[:4]))
        check_token = norm_key(raw_name.split()[0].replace("-", " ").split()[0])
        if check_token and check_token not in first_chunk:
            mismatches.append((num, raw_name, full_text.splitlines()[:2]))

        mid = f"m{num:03d}"
        out_webp = OUT_ART_DIR / f"{mid}.webp"
        if not out_webp.exists():
            imgs = art_reader.pages[idx].images
            assert len(imgs) >= 1, f"No image on page {idx + 1}"
            im = imgs[0].image.convert("RGB").resize((340, 510), Image.Resampling.LANCZOS)
            im.save(out_webp, format="WEBP", quality=65, method=5)
        total_bytes += out_webp.stat().st_size

        nice_name = title_case_ru(raw_name, case_map)
        monsters.append({
            "id": mid,
            "name": nice_name,
            "img": f"monsters/{mid}",
            "source": "Тайны Странного волшебника",
            "page": page
        })

    OUT_MONSTERS_JSON.parent.mkdir(parents=True, exist_ok=True)
    OUT_MONSTERS_JSON.write_text(json.dumps(monsters, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Monsters extracted: {len(monsters)}, WebP total: {total_bytes / 1024 / 1024:.2f} MB, alignment mismatches: {len(mismatches)}")
    if mismatches:
        print("Sample mismatches:", mismatches[:10])
    print("Sample monster names:", [m["name"] for m in monsters[:12]])


def extract_traps():
    raw_traps = json.loads(TRAPS_SRC_JSON.read_text(encoding="utf-8"))
    seen = set()
    cleaned = []
    for t in raw_traps:
        tid = t["id"].strip()
        assert tid not in seen, f"Duplicate trap id: {tid}"
        seen.add(tid)
        page_str = str(t.get("bookPage") or "").strip()
        m_page = re.search(r"\d+", page_str)
        page_num = int(m_page.group(0)) if m_page else 0
        cleaned.append({
            "id": tid,
            "name": t["name"].strip(),
            "category": t["category"].strip(),
            "categoryLabel": t["categoryLabel"].strip(),
            "lethality": t["lethality"].strip(),
            "summary": t["summary"].strip(),
            "text": t["text"].strip(),
            "source": t["source"].strip(),
            "bookPage": page_str,
            "page": page_num
        })
    OUT_TRAPS_JSON.parent.mkdir(parents=True, exist_ok=True)
    OUT_TRAPS_JSON.write_text(json.dumps(cleaned, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Traps exported: {len(cleaned)} -> {OUT_TRAPS_JSON}")


if __name__ == "__main__":
    extract_monsters()
    extract_traps()
