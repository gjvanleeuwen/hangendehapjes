"""
Reel V1: de tiramisutaart bouwen, versneld. 9:16, 1080x1920, 30 fps, zonder geluid
(muziek kies je in Instagram / Ads Manager).

Draaien (vanuit de repo-root):
    UV_CACHE_DIR=$TMPDIR/uv uv run --with pillow --with fonttools --with brotli \
        python design/ads/video/build.py

Uitvoer in design/ads/out/video/ (gitignored):
    v1-tiramisutaart.mp4              master: de opbouw van begin tot eind, geen hook, geen tekst
    v1-tiramisutaart-hook-label.mp4   versie: hook (sjabloon eraf) ervoor + prijslabel aan het eind
    *-sheet.jpg                       contactsheets, één beeld per halve seconde

De master is de basis; elke versie (hook, tekst, label) komt daar bovenop. Een nieuwe
versie: voeg een regel toe aan RENDITIONS.

Aanpassen: de SHOTS-lijst hieronder. Per shot: bronbestand, starttijd en lengte in de
bron (seconden), hoe lang het in de reel duurt, en hoeveel er ingezoomd wordt op de taart.
De versnelling volgt uit bronlengte / reellengte.
"""

import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
DESIGN = ROOT / "design"
OUT = DESIGN / "ads" / "out" / "video"
WORK = OUT / "_work"

BUILD = "20260808_152613.mp4"  # 62 min, de hele opbouw vanaf de bar
SERVE_CLOSE = "20260808_163359.mp4"  # (nu niet gebruikt) 8 s, close-up: aansnijden, Just Married in de cacao
SERVE_TOP = "20260808_163345.mp4"  # 5 s, van boven: gasten pakken een bordje (nu niet gebruikt)

# (naam, bron, start, bronlengte, reellengte, zoom[, eindzoom[, xpos]])
# zoom: 1.0 = hele beeld, 1.25 = taart groter, 1.8 = alleen het midden van de taart.
# eindzoom: zoomt langzaam van zoom naar eindzoom tijdens het shot (push-in).
# xpos: waar de uitsnede horizontaal zit, 0 = links, 0.5 = midden, 1 = rechts.
# Versnelling = bronlengte / reellengte.
# Opbouw per fase: begin van de fase, dan het eind ervan. Tijden = seconden in de bron.
SHOTS = [
    ("bodem-room-begin", BUILD, 150.0, 10.0, 2.0, 1.25),       # eerste room op de lege plank
    ("bodem-room-glad", BUILD, 186.0, 24.0, 2.0, 1.25),        # gladgestreken
    # De bak lange vingers staat links voor de taart; rechts zie je de eerste vingers gaan.
    ("laag1-vingers-begin", BUILD, 405.0, 20.0, 2.0, 1.4, None, 1.0),
    ("laag1-vingers-eind", BUILD, 1255.0, 25.0, 2.0, 1.25),    # laatste vingers, laag vol
    ("laag1-room-begin", BUILD, 1292.0, 20.0, 2.0, 1.25),      # eerste room uit de spuitzak
    ("laag1-room-glad", BUILD, 1660.0, 62.0, 2.5, 1.25),       # gladstrijken, eindigt strak
    ("laag2-vingers-begin", BUILD, 1830.0, 20.0, 2.0, 1.25),   # eerste vingers van de buitenring
    ("laag2-vingers-eind", BUILD, 2526.0, 26.0, 2.0, 1.25),    # laag vol
    ("laag2-room-glad", BUILD, 2950.0, 52.0, 2.5, 1.25),       # eindigt strak
    ("cacao", BUILD, 3045.0, 82.0, 2.2, 1.25),                 # tot de taart helemaal bruin is; daarna handen in beeld
    ("sjabloon-eraf", BUILD, 3351.5, 5.5, 2.75, 1.25),         # Just Married verschijnt
    ("eindbeeld", BUILD, 3357.5, 5.0, 5.0, 1.25, 1.6),         # echt tempo, langzame push-in
]

# Hooks: shots die een versie vóór de master zet
HOOKS = {
    "sjabloon": ("hook-sjabloon-eraf", BUILD, 3351.5, 5.5, 3.0, 1.8),  # Just Married verschijnt
}

# Versies bovenop de master: (achtervoegsel, hook of None, prijslabel ja/nee)
RENDITIONS = [
    ("hook-label", "sjabloon", True),
]

# Prijslabel: tekst en wanneer (seconden in de reel, vanaf het eind)
LABEL = "Vanaf €475 voor 50 gasten"
LABEL_SECONDS = 2.6
LABEL_Y = 1430  # middenlijn van het label; Instagram tekent onder ~1580 zijn eigen knoppen

GRADE = "eq=contrast=1.04:saturation=1.08"


def run(cmd):
    subprocess.run(cmd, check=True)


def ffmpeg(*args):
    run(["ffmpeg", "-loglevel", "error", "-y", *args])


def cut_shot(i, name, src, start, src_len, out_len, zoom, zoom_end=None, xpos=0.5):
    speed = src_len / out_len
    vf = []
    if zoom_end:
        n = round(out_len * 30)
        vf += [
            f"setpts=PTS/{speed:.4f}", "fps=30", f"trim=duration={out_len}",
            "scale=2160:3840:flags=lanczos",  # groot schalen tegen trillen van zoompan
            f"zoompan=z='{zoom}+({zoom_end}-{zoom})*on/{n}':x='iw/2-iw/zoom/2':"
            f"y='ih/2-ih/zoom/2':d=1:s=1080x1920:fps=30",
            GRADE, "setsar=1",
        ]
    else:
        if zoom > 1:
            w, h = round(1080 / zoom / 2) * 2, round(1920 / zoom / 2) * 2
            vf.append(f"scale=1080:1920,crop={w}:{h}:(iw-{w})*{xpos}:(ih-{h})/2")
        vf += [
            "scale=1080:1920:flags=lanczos",
            GRADE,
            f"setpts=PTS/{speed:.4f}",
            "fps=30",
            f"trim=duration={out_len}",
            "setsar=1",
        ]
    out = WORK / f"{i:02d}-{name}.mp4"
    ffmpeg(
        "-ss", f"{start}", "-t", f"{src_len}", "-i", str(DESIGN / src),
        "-vf", ",".join(vf), "-an",
        "-c:v", "libx264", "-crf", "16", "-preset", "medium", "-pix_fmt", "yuv420p",
        str(out),
    )
    return out


def outfit_ttf():
    """Outfit staat alleen als woff2 in node_modules; Pillow wil ttf."""
    from fontTools.ttLib import TTFont

    src = ROOT / "node_modules/@fontsource-variable/outfit/files/outfit-latin-wght-normal.woff2"
    dst = WORK / "outfit.ttf"
    if not dst.exists():
        f = TTFont(str(src))
        f.flavor = None
        f.save(str(dst))
    return dst


def label_png():
    from PIL import Image, ImageDraw, ImageFont

    font = ImageFont.truetype(str(outfit_ttf()), 50)
    try:
        font.set_variation_by_axes([500])
    except Exception:
        pass
    pad_x, pad_y = 40, 22
    l, t, r, b = font.getbbox(LABEL)
    w, h = r - l + 2 * pad_x, b - t + 2 * pad_y
    img = Image.new("RGBA", (1080, 1920), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    x0, y0 = (1080 - w) // 2, LABEL_Y - h // 2
    d.rounded_rectangle((x0 + 3, y0 + 6, x0 + w + 3, y0 + h + 6), radius=h // 2, fill=(0, 0, 0, 70))
    d.rounded_rectangle((x0, y0, x0 + w, y0 + h), radius=h // 2, fill=(0, 70, 67, 255))  # teal
    d.text((x0 + pad_x - l, y0 + pad_y - t), LABEL, font=font, fill=(246, 244, 238, 255))  # bone
    out = WORK / "label.png"
    img.save(out)
    return out


ENC = ["-c:v", "libx264", "-crf", "18", "-preset", "slow", "-pix_fmt", "yuv420p",
       "-c:a", "aac", "-shortest", "-movflags", "+faststart"]
SILENCE = ["-f", "lavfi", "-i", "anullsrc=r=48000:cl=stereo"]


def join(parts, name):
    concat = WORK / f"{name}.txt"
    concat.write_text("".join(f"file '{p.name}'\n" for p in parts))
    out = WORK / f"{name}.mp4"
    ffmpeg("-f", "concat", "-safe", "0", "-i", str(concat), "-c", "copy", str(out))
    return out


def sheet(video):
    out = video.with_name(video.stem + "-sheet.jpg")
    ffmpeg("-i", str(video), "-vf", "fps=2,scale=180:-2,tile=10x7:padding=4:color=white",
           "-frames:v", "1", str(out))


def render(joined, total, label, out):
    if not label:
        ffmpeg("-i", str(joined), *SILENCE, "-map", "0:v", "-map", "1:a", *ENC, str(out))
    else:
        a = total - LABEL_SECONDS
        fade = (
            f"[1:v]format=rgba,fade=t=in:st={a:.2f}:d=0.25:alpha=1[l];"
            f"[0:v][l]overlay=0:0:enable='gte(t,{a:.2f})'[v]"
        )
        ffmpeg(
            "-i", str(joined), "-loop", "1", "-t", f"{total}", "-i", str(label_png()), *SILENCE,
            "-filter_complex", fade, "-map", "[v]", "-map", "2:a", *ENC, str(out),
        )
    sheet(out)
    print(f"{out.name}  {total:.1f} s")


def main():
    if not shutil.which("ffmpeg"):
        sys.exit("ffmpeg ontbreekt")
    WORK.mkdir(parents=True, exist_ok=True)

    parts = [cut_shot(i, *s) for i, s in enumerate(SHOTS)]
    total = sum(s[4] for s in SHOTS)
    render(join(parts, "master"), total, False, OUT / "v1-tiramisutaart.mp4")

    for suffix, hook, label in RENDITIONS:
        pre, t = [], total
        if hook:
            h = HOOKS[hook]
            pre, t = [cut_shot(99, *h)], total + h[4]
        render(join(pre + parts, suffix), t, label, OUT / f"v1-tiramisutaart-{suffix}.mp4")


if __name__ == "__main__":
    main()
