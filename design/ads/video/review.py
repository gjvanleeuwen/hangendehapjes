"""Verify outputs and write a file:// friendly index with frame-accurate chapters."""
import json
import subprocess as sp
from january import OUT, MASTERS
from versions import RENDITIONS
from studies import STUDIES
from PIL import Image
from pathlib import Path
from zipfile import ZipFile
from weddings import WEDDINGS, FRAMES, COMPARISONS
from intros import INTRO_FILES

wedding_copy = json.loads(Path(__file__).with_name("weddings.json").read_text())
for name in WEDDINGS:
    item = wedding_copy[name.removesuffix("-feed")]
    item.setdefault("links", {})[name] = (
        "https://hangendehapjes.nl/blog/bruidstaart?utm_source=instagram&utm_medium=paid"
        f"&utm_campaign=trouwen-jan27&utm_content={name}"
    )


movies = {}
for key in [*MASTERS,*RENDITIONS,*STUDIES,*WEDDINGS,*COMPARISONS,*INTRO_FILES]:
    path = OUT/(key+".mp4")
    info = json.loads(sp.check_output(["ffprobe","-v","error","-show_streams","-of","json",str(path)]))["streams"]
    assert len(info)==1 and info[0]["r_frame_rate"]=="30/1",key
    stream = info[0]
    timeline = json.loads(path.with_suffix(".json").read_text()) if key in MASTERS or key in RENDITIONS else []
    frames = int(stream["nb_frames"])
    expected = sum(row[-1] for row in timeline) if timeline else (
        150 if key in STUDIES else 180 if key in INTRO_FILES else FRAMES)
    assert frames==expected,key
    assert (stream["width"],stream["height"])==((1080,1350) if key.endswith("feed") or key=="kaart" else (540,960) if key in STUDIES else (1080,1920)),key
    assert path.with_suffix(".jpg").is_file()
    movies[key] = [frames/30,timeline]
    sp.run(["ffmpeg","-v","error","-y","-ss","0.08" if key in INTRO_FILES or key in COMPARISONS or key in WEDDINGS else "1.15","-i",str(path),"-frames:v","1","-vf","scale=720:-2","-q:v","2",str(OUT/(key+"-cover.jpg"))],check=True)
old = OUT.parent/"video/v1-tiramisutaart.mp4"
if old.is_file():
    sp.run(["ffmpeg","-v","error","-y","-i",str(old),"-frames:v","1","-vf","scale=720:-2",
            "-q:v","2",str(OUT/"oud-cover.jpg")],check=True)
for k in ["hart","punt","cacao"]:
    for n in (0,11,12,23):
        alpha=Image.open(OUT/f"_shots/{k}{n:03}.png").getchannel("A")
        assert alpha.getextrema()==((255,255) if n in [11,12] else (0,0)),(k,n)
files=json.loads((OUT/"photos/files.json").read_text())
for name in files:
    assert Image.open(OUT/"photos"/name).size==(1080,1920 if "story" in name else 1350)
(OUT/"library.js").write_text("const movies="+json.dumps(movies,ensure_ascii=False)+", files="+json.dumps(files)+", weddingCopy="+json.dumps(wedding_copy,ensure_ascii=False))
print(len(movies),"videos,",len(files),"photos")


with ZipFile(OUT/"start-jan27.zip","w") as archive:
    archive.write(Path(__file__).with_name("launch.md"),"launch.md")
    for video in ("v3-samen","datum-reel","datum-feed"):
        archive.write(OUT/(video+".mp4"),video+".mp4")
    for photo in (OUT/"photos").glob("T5-*.jpg"):
        archive.write(photo,photo.name)

with ZipFile(OUT/"bruiloft-jan27.zip","w") as archive:
    notes = ["# Bruiloft · januari 2027", "Concepten voor Instagram. Stille masters zonder tekst. Knop ‘Meer informatie’."]
    for item in wedding_copy.values():
        notes += ["## "+item["title"], "**"+item["headline"]+"**", item["primary"]]
        for name,url in item["links"].items():
            notes.append(f"[{name}.mp4]({url})")
            archive.write(OUT/(name+".mp4"), name+".mp4")
    archive.writestr("advertenties.md","\n\n".join(notes))

with ZipFile(OUT/"varianten-jan27.zip","w") as archive:
    for name in [*WEDDINGS,*COMPARISONS,*INTRO_FILES]:
        if "oorspronkelijk" not in name:
            archive.write(OUT/(name+".mp4"),name+".mp4")
