"""Rebuild HD visual assets for Grimoire (Shadow-RU 1.8.0):
- 27 Deities Tarot cards: full native 1024x1536 WebP (q86)
- Borderlands map (v15): 4096x2927 WebP (q90, WebView GPU safe max)
- 332 Monsters: 720x1080 WebP (q81, sharp on mobile FullHD+ displays)
- 18 Conditions: 480x320 WebP (q86)
"""
import io
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

sys.path.insert(0, r"D:\Claude\Перевод правил\Тени\tmp\guide\venv\Lib\site-packages")
import fitz
from PIL import Image
from pypdf import PdfReader

Image.MAX_IMAGE_PIXELS = None
ROOT = Path(r"D:\Claude\Перевод правил\Тени")
CACHE = ROOT / "tmp" / "grimoire_ux" / "assets_cache"
(CACHE / "deities").mkdir(parents=True, exist_ok=True)
(CACHE / "conditions").mkdir(parents=True, exist_ok=True)
(CACHE / "monsters").mkdir(parents=True, exist_ok=True)


def save_webp(img: Image.Image, path: Path, quality: int, method: int = 5) -> int:
    if img.mode not in ("RGB", "RGBA"):
        img = img.convert("RGB")
    elif img.mode == "RGBA":
        bg = Image.new("RGB", img.size, (16, 23, 34))
        bg.paste(img, mask=img.split()[3])
        img = bg
    buf = io.BytesIO()
    img.save(buf, format="WEBP", quality=quality, method=method)
    data = buf.getvalue()
    path.write_bytes(data)
    return len(data)


def build_deities():
    deities_pdf = ROOT / "Актуальное" / "05 — Божества" / "Deities_Tarot_Cards_70x120.pdf"
    doc = fitz.open(deities_pdf)
    tasks = []
    for i in range(0, len(doc), 2):
        idx = i // 2 + 1
        page = doc[i]
        best = None
        for info in page.get_images(full=True):
            raw = doc.extract_image(info[0])
            im = Image.open(io.BytesIO(raw["image"])).convert("RGB")
            if best is None or im.size[0] * im.size[1] > best.size[0] * best.size[1]:
                best = im
        assert best is not None, f"No image on deity page {i + 1}"
        bw, bh = best.size
        target = 2 / 3
        if abs(bw / bh - target) > 0.01:
            if bw / bh > target:
                nw = int(round(bh * target))
                left = (bw - nw) // 2
                best = best.crop((left, 0, left + nw, bh))
            else:
                nh = int(round(bw / target))
                top = max(0, (bh - nh) // 3)
                best = best.crop((0, top, bw, top + nh))
        if best.size != (1024, 1536):
            best = best.resize((1024, 1536), Image.Resampling.LANCZOS)
        tasks.append((best, CACHE / "deities" / f"d{idx:02d}.webp"))
    doc.close()

    with ThreadPoolExecutor(max_workers=8) as ex:
        sizes = list(ex.map(lambda t: save_webp(t[0], t[1], quality=86, method=6), tasks))
    print(f"Deities HD (1024x1536 q86): {len(sizes)} files, {sum(sizes)/1024/1024:.2f} MB")


def build_conditions():
    obj_atlas = Image.open(ROOT / "tmp/cards_source/object_focus_atlas.png").convert("RGB")
    clr_atlas = Image.open(ROOT / "tmp/cards_source/detail_clarity_atlas.png").convert("RGB")

    clarity_map = {1: 0, 3: 1, 5: 2, 7: 3, 10: 4, 15: 5, 16: 6}
    clr_cx = [0.5, 0.55, 0.43, 0.5, 0.48, 0.52, 0.60]
    clr_cy = [0.48, 0.48, 0.45, 0.5, 0.45, 0.5, 0.52]
    obj_cx = [0.5, 0.5, 0.5, 0.5, 0.5, 0.35, 0.5, 0.5, 0.5, 0.5, 0.55, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5]
    obj_cy = [0.35, 0.5, 0.35, 0.5, 0.5, 0.62, 0.5, 0.5, 0.6, 0.4, 0.6, 0.6, 0.36, 0.55, 0.4, 0.48, 0.6, 0.58]

    def crop_ratio(img, x0, y0, x1, y1, cx, cy, target_ratio):
        x0 += 4; y0 += 4; x1 -= 4; y1 -= 4
        rw, rh = x1 - x0, y1 - y0
        if rw / rh > target_ratio:
            nw = rh * target_ratio
            c = x0 + rw * cx
            left = max(x0, min(c - nw / 2, x1 - nw))
            x0, x1 = left, left + nw
        else:
            nh = rw / target_ratio
            c = y0 + rh * cy
            top = max(y0, min(c - nh / 2, y1 - nh))
            y0, y1 = top, top + nh
        return img.crop((int(round(x0)), int(round(y0)), int(round(x1)), int(round(y1))))

    total = 0
    for n in range(18):
        if n in clarity_map:
            idx = clarity_map[n]
            col, row = idx % 2, idx // 2
            aw, ah = clr_atlas.size
            xb = [0, 0.5, 1.0]
            yb = [0, 383 / 1536, 768 / 1536, 1118 / 1536, 1.0]
            crop = crop_ratio(clr_atlas, xb[col] * aw, yb[row] * ah, xb[col + 1] * aw, yb[row + 1] * ah, clr_cx[idx], clr_cy[idx], 480 / 320)
        else:
            col, row = n % 3, n // 3
            aw, ah = obj_atlas.size
            xb = [0, 342 / 1024, 684 / 1024, 1.0]
            yb = [0, 230 / 1536, 470 / 1536, 706 / 1536, 944 / 1536, 1208 / 1536, 1.0]
            crop = crop_ratio(obj_atlas, xb[col] * aw, yb[row] * ah, xb[col + 1] * aw, yb[row + 1] * ah, obj_cx[n], obj_cy[n], 480 / 320)
        crop = crop.resize((480, 320), Image.Resampling.LANCZOS)
        total += save_webp(crop, CACHE / "conditions" / f"c{n:02d}.webp", quality=86, method=6)
    print(f"Conditions HD (480x320 q86): 18 files, {total/1024/1024:.2f} MB")


def build_map():
    map_src = ROOT / "Актуальное" / "09 — Карта Пограничья" / "Финальные версии" / "Приграничье — финал v15.png"
    with Image.open(map_src) as m:
        mw, mh = m.size
        tw = 4096
        th = int(round(mh * tw / mw))
        m_hd = m.convert("RGB").resize((tw, th), Image.Resampling.LANCZOS)
        sz = save_webp(m_hd, CACHE / "borderlands_map.webp", quality=90, method=5)
        print(f"Map HD ({tw}x{th} q90): {sz/1024/1024:.2f} MB")


def build_monsters():
    art_pdf = ROOT / "Актуальное" / "04 — Существа — полный комплект" / "Тайны — все 332 иллюстрации.pdf"
    reader = PdfReader(str(art_pdf))
    assert len(reader.pages) == 332, f"Expected 332 pages, got {len(reader.pages)}"

    def encode_one(item):
        num, raw_im = item
        im = raw_im.convert("RGB").resize((720, 1080), Image.Resampling.LANCZOS)
        return save_webp(im, CACHE / "monsters" / f"m{num:03d}.webp", quality=81, method=4)

    # Extract in chunks to keep RAM modest while utilizing multi-core WebP encoding
    total = 0
    chunk = 32
    with ThreadPoolExecutor(max_workers=8) as ex:
        for start in range(0, 332, chunk):
            batch = []
            for idx in range(start, min(332, start + chunk)):
                imgs = reader.pages[idx].images
                assert len(imgs) >= 1, f"No image on page {idx + 1}"
                batch.append((idx + 1, imgs[0].image))
            total += sum(ex.map(encode_one, batch))
    print(f"Monsters HD (720x1080 q81): 332 files, {total/1024/1024:.2f} MB")


if __name__ == "__main__":
    build_deities()
    build_conditions()
    build_map()
    build_monsters()
