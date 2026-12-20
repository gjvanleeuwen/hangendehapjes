"""January cuts. See README.md for rendering and review."""
import json
import os
import sys
from pathlib import Path
from build import DESIGN, ROOT

sys.path.insert(0, str(os.getenv("BANDWEB_MEDIA", ROOT.parent / "bandweb/scripts/media")))
from bwmedia.phases import Shot, render

OUT = DESIGN / "ads/out/jan27"
CACHE = OUT / "_shots"
BUILD = DESIGN / "20260808_152613.mp4"
TRAY = DESIGN / "ads/source/mux-fallback-720p.mp4"


def cake(name, a, b, frames, z=1.16, x=.5, y=.55, end=None):
    return Shot(name, BUILD, a, b, frames, z, x, y, end)


SHOTS = [
    cake("Eerste spiraal", 138.7, 159.6, 39),
    cake("Bodem glad", 194, 203.5, 27),
    cake("Eerste lange vingers", 428.95, 430.48, 24, 2.45, .89, .49),
    cake("Eerste laag vol", 1260, 1266, 30),
    cake("Room spuiten", 1310, 1326, 33, 1.48),
    cake("Eerste laag glad", 1709, 1718, 27),
    cake("Tweede ring", 1824.5, 1830.1, 24, 1.65, .93),
    cake("Tweede laag vol", 2539, 2545, 30),
    cake("Laatste room", 2589, 2606, 30, 1.48),
    cake("Bovenkant glad", 2920, 2930, 30),
    cake("Eerste cacao", 3066, 3085.5, 36, 1.4),
    cake("Helemaal bruin", 3202, 3203, 21),
    cake("Sjabloon erop", 3262.7, 3270, 30),
    cake("Sjabloon bestuiven", 3291, 3303, 30, 1.46),
    cake("Sjabloon eraf", 3351.8, 3355.6, 69, 1.43),
    cake("Just Married", 3355.7, 3359.7, 120, 1.16, .5, .55, 1.36),
]
HOOKS = {
    "cacao": cake("Zeef", 3073, 3085, 45, 1.87, .25, .48),
    "lift": cake("Onthulling", 3353.3, 3355.5, 45, 1.78),
}
SERVICE = [
    Shot("Dienblad", TRAY, 1.6, 5.3, 72),
    Shot("Schaaltje", TRAY, 6, 10, 78),
    Shot("Cacao", TRAY, 16, 20.8, 78),
    Shot("Voor de gast", TRAY, 24, 29.3, 102),
    *SHOTS[-2:],
]
DATE = [SHOTS[10], SHOTS[11], *SHOTS[-2:]]
# Keep the board registered. A jump to the completed outer ring avoids the crate.
LOCKED = [
    cake("Spiraal",139,158,24), cake("Glad",196,203,18),
    cake("Buitenring",852,852.6,18), cake("Laag één",1261,1266,21),
    cake("Spuitzak",1310,1325,21), cake("Glad",1712,1718,18),
    cake("Tweede ring",1825,1830,21), cake("Laag twee",2539,2545,18),
    cake("Spuitzak",2590,2604,21), cake("Glad",2923,2930,18),
    cake("Cacao",3068,3085,27), cake("Bruin",3202,3202.6,18),
    cake("Sjabloon",3263,3270,21), cake("Onthulling",3352,3355.6,51,1.16),
    cake("Just Married",3355.7,3358.7,90,1.16,.5,.55,1.32),
]
MASTERS = {"v1-vast":LOCKED, "v1":SHOTS, "datum":DATE, "v3":SERVICE}


def master(name, shots, hook=None):
    timeline = []
    pos = 0
    pre = [HOOKS[hook]] if hook else []
    for s in pre + shots:
        timeline.append([pos/30, s.phase, s.source.name, s.start, s.stop, s.frames])
        pos += s.frames
    print(name, pos/30, flush=True)
    (OUT / (name+".json")).write_text(json.dumps(timeline, ensure_ascii=False))
    render(shots, OUT/(name+".mp4"), CACHE, opener=pre, grade="eq=contrast=1.025:saturation=1.04")


def masters():
    OUT.mkdir(exist_ok=True,parents=True)
    for name, shots in MASTERS.items():
        master(name, shots)
    for hook in HOOKS:
        master("_"+hook, SHOTS, hook)


if __name__ == "__main__":
    masters()
