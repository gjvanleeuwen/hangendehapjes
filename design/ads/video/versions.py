"""Text and format passes on clean January edits."""
from build import WORK, ffmpeg, outfit_ttf
from january import OUT, CACHE, ROOT
from PIL import Image, ImageDraw, ImageFont
import sys
import math

PRICE = "Vanaf €475 voor 50 gasten excl. btw"
DATE = "Is jullie trouwdatum nog vrij?"
STORY = [(0, 3.8, "Tiramisu als bruidstaart?"), (4, 7.7, "Wij bouwen ’m bij jullie op."),
         (9.8, 12.5, "Dan de cacao."), (13.7, 16, "En daar staat het."), (16,20,PRICE)]
RENDITIONS = {
    "v1-kort": ("v1-vast", [(0, 2.7, "Tiramisu voor 50?"), (2.7, 5.4, "Wij maken er één taart van."), (10.5, 13.5, PRICE)]),
    "v1-lagen": ("v1", STORY),
    "v1-cacao": ("_cacao", [(0, 3, "Tiramisutaart als bruidstaart"), (7.5, 10.3, "Twee lagen lange vingers."),
                            (17.5, 21.5, PRICE)]),
    "v1-lift": ("_lift", [(0, 3, "Tiramisutaart als bruidstaart"), (7.5, 10.3, "Twee lagen lange vingers."),
                          (17.5, 21.5, PRICE)]),
    "v1-feed": ("v1", STORY),
    "datum-reel": ("datum", [(0, 2.6, "Tiramisutaart voor jullie?"), (2.6, 5.2, PRICE), (5.2, 8.2, DATE)]),
    "datum-feed": ("datum", [(0, 2.6, "Tiramisutaart voor jullie?"), (2.6, 5.2, PRICE), (5.2, 8.2, DATE)]),
    "v3-samen": ("v3", [(0, 2.4, "Tiramisu voor één?"), (2.4, 5, "Wij maken ’m ter plekke."),
                         (5, 7.6, "Nog wat cacao erop."), (7.6, 11, "En als je liever samen deelt?"),
                         (11, 13.3, "Dan maken wij er een taart van."), (13.3, 17.3, "HANGENDE\nHAPJES")]),
}


def label(text):
    logo = "\n" in text
    size = 68 if logo else 55
    while True:
        font = ImageFont.truetype(str(ROOT/"static/lovelo/Lovelo Line Bold.otf" if logo else outfit_ttf()), size)
        if not logo:
            font.set_variation_by_axes([550])
        width = max(font.getlength(line) for line in text.splitlines())
        if width < 820:
            break
        size -= 1
    w, h = round(width)+78, 196 if logo else 108
    im = Image.new("RGBA", (w,h))
    d = ImageDraw.Draw(im)
    dark = text == PRICE or logo
    bone, teal = "#f6f4ee", "#004643"
    d.rounded_rectangle((0,0,w-1,h-1), radius=28 if logo else h//2, fill=teal if dark else bone)
    l,t,r,b = d.multiline_textbbox((0,0),text,font,align="center")
    d.multiline_text(((w-l-r)/2,(h-t-b)/2),text,teal if not dark else bone,font,align="center")
    return im


def sheet(path):
    import subprocess
    dur = float(subprocess.check_output(["ffprobe","-v","error","-show_entries","format=duration","-of","csv=p=0",str(path)]))
    rows = math.ceil(dur*2/8)
    ffmpeg("-i",str(path),"-vf",f"fps=2,scale=144:-2,tile=8x{rows}:padding=3:color=0xf6f4ee",
           "-frames:v","1","-q:v","3",str(path.with_suffix(".jpg")))


def version(name, source, captions):
    feed = name.endswith("-feed")
    graph = ["[0:v]crop=1080:1350:0:285[v0]" if feed else "[0:v]null[v0]"]
    inputs = []
    for i, (start, stop, text) in enumerate(captions):
        png = CACHE/f"{name}-{i}.png"
        label(text).save(png)
        inputs += ["-i",str(png)]
        graph.append(f"[v{i}][{i+1}:v]overlay=(W-w)/2:{1090 if feed else 1340}-h/2:enable='gte(t,{start})*lt(t,{stop})'[v{i+1}]")
    ffmpeg("-i",str(OUT/(source+".mp4")),*inputs,"-filter_complex",";".join(graph),"-map",f"[v{len(captions)}]",
           "-c:v","libx264","-preset","veryfast","-crf","17","-pix_fmt","yuv420p","-movflags","+faststart",str(OUT/(name+".mp4")))
    (OUT/(name+".json")).write_bytes((OUT/(source+".json")).read_bytes())


if __name__ == "__main__":
    WORK.mkdir(exist_ok=True,parents=True)
    for name in sys.argv[1:] or ["v1","v1-vast","v3","datum",*RENDITIONS]:
        print(name, flush=True)
        if name in RENDITIONS:
            version(name,*RENDITIONS[name])
        sheet(OUT/(name+".mp4"))
