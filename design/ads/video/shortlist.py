"""January selection. Keep the photo strips and tray edits available as archived studies only."""
import json
import subprocess as sp
import sys
from PIL import Image, ImageStat, ImageDraw, ImageFont
from zipfile import ZipFile
from january import OUT, ROOT, CACHE, TRAY, BUILD, Shot, render
from bwmedia import grade
from build import ffmpeg, outfit_ttf
from studies import cover
from weddings import CAKES, smooth, filmstrip
from versions import sheet

DEST = OUT / "selectie"
WORK = CACHE / "selectie"
DEST.mkdir(parents=True,exist_ok=True)
WORK.mkdir(parents=True,exist_ok=True)
PHOTOS = {"orchidee":3, "bloemen":2, "herfst":0}
# Balance off the icing. Preserve texture in the whites and the colour in the flowers.
LOOKS = {
    "orchidee":{"eq":{"saturation":.94},"balance":{"rs":.025,"bs":-.03,"rm":.008}},
    "bloemen":{"curves":{"all":"0/0.025 0.3/0.34 0.7/0.76 1/1"},"eq":{"saturation":.86},"balance":{"bm":.014}},
    "herfst":{"eq":{"saturation":.97},"balance":{"rh":-.022,"bh":.032}},
    "opbouw":{
        "curves":{"all":"0/0 0.12/0.098 0.36/0.39 0.65/0.715 0.9/0.925 1/0.985"},
        "balance":{"rs":-.009,"gm":-.019,"bm":.021,"bh":.026,"rh":-.012},
        "eq":{"saturation":.98},
    },
    "dienblad":{"curves":{"all":"0/0.018 0.3/0.32 0.75/0.73 1/0.955"},"eq":{"saturation":.82},"balance":{"gm":-.013,"rm":.012,"bh":-.018}},
}


def filters(key):
    return grade.chain(grade.parse(LOOKS[key]))


def photos():
    comparison=Image.new("RGB",(900,900))
    for j,(key,index) in enumerate(PHOTOS.items()):
        src=ROOT/"static/images/optimized"/(CAKES[index]+"-1920.jpg")
        path=WORK/(key+".png")
        grade.grade_file(src,path,grade.parse(LOOKS[key]))
        im=Image.open(path).convert("RGB")
        for r,image in enumerate([Image.open(src),im]):
            small=image.resize((300,450))
            comparison.paste(small,(300*j,450*r))
            print(key,r,[round(v) for v in ImageStat.Stat(small.crop((143,111,157,127))).mean])
        for h,fmt in [(1920,"story"),(1350,"feed")]:
            cover(im,1080,h,y=.19 if key!="herfst" else .25).save(DEST/f"{key}-{fmt}.jpg",quality=97,subsampling=0)
    comparison.save(DEST/"kleur.jpg",quality=93)



# Source seconds, duration in frames, crop and crop anchor. Real time throughout.
# The same centre on adjacent shots lets each filled layer appear in place.
def take(title, start, frames, zoom=1.09, x=.5, y=.48, end=None):
    return Shot(title, BUILD, start, start + frames/30, frames, zoom, x, y, end)


PHASES=[
    take("Eerste spiraal",151.82,63),
    take("Bodem gladstrijken",193.9,78,1.31),
    # Cut through the hold while the glove is still on the first biscuit.
    # Keep both early placements framed right of the tub in the foreground.
    take("Eerste lange vinger",406.88,30,1.58,.94),
    take("Eerste lange vinger loslaten",411.42,18,1.58,.94),
    take("Volgende lange vinger",413.45,60,1.58,.94),
    take("Buitenring leggen",932.6,93),
    take("De laatste lange vinger",1264.23,63),
    take("De cirkel sluiten",1377.6,141,1.31),
    take("Crème gladstrijken",1713.95,75,1.31),
    take("Tweede ring leggen",1827.78,78,1.31),
    take("Tweede laag vol",2532.4,30,1.31),
    # Skip the second piping: straight from the full second layer to the spatula.
    take("Crème uitstrijken",2874.0,123,1.31),
    take("Een gast kijkt mee",2950.60,123,1),
    take("Cacao zeven",3071.35,105,1.30),
    take("Cacao tot de rand",3207.7,39,1.30),
    take("Sjabloon neerleggen",3264.55,141),
    take("Letters bestuiven",3338.1,108,1.30),
    take("Onthulling",3353.5,75),
    take("Just Married",3356,135,end=1.26),
]


def master():
    timeline=[]
    frame=0
    for shot in PHASES:
        timeline.append([frame/30,shot.phase,shot.start,round(shot.stop,3)])
        frame+=shot.frames
    assert PHASES[-2].stop==PHASES[-1].start
    print("Master",frame/30,"seconds",flush=True)
    path=DEST/"tiramisutaart.mp4"
    render(PHASES,path,CACHE,grade=filters("opbouw"))
    path.with_suffix(".json").write_text(json.dumps(timeline,ensure_ascii=False,indent=2))
    sheet(path)


def live(name,source,phases,look):
    shots=[]
    timeline=[]
    for title,start,duration in phases:
        n=round(duration*30)
        timeline.append([sum(s.frames for s in shots)/30,title,start,round(start+n/30,3)])
        shots.append(Shot(title,source,start,start+n/30,n,1.12 if source==BUILD else 1,
                          .5,.55,1.26 if title=="Just Married" else None))
    (DEST/f"{name}.json").write_text(json.dumps(timeline,ensure_ascii=False))
    print(name,sum(s.frames for s in shots)/30,flush=True)
    render(shots,DEST/f"{name}.mp4",CACHE,grade=filters(look),size=(1080,1920) if source==BUILD else (720,1280))
    sheet(DEST/f"{name}.mp4")



STRIPS={"ja-a":["orchidee","herfst","bloemen"],"ja-b":["bloemen","herfst","orchidee"]}


def strips():
    for fmt,h in [("story",1920),("feed",1350)]:
        for name,order in STRIPS.items():
            dest=DEST/f"{name}-{fmt}.mp4"
            print(dest.name,flush=True)
            frames=[Image.open(DEST/f"{key}-{fmt}.jpg").convert("RGB") for key in order]
            with sp.Popen(["ffmpeg","-v","error","-y","-f","rawvideo","-pix_fmt","rgb24","-s",f"1080x{h}",
                           "-r","30","-i","-","-c:v","libx264","-preset","veryfast","-crf","16",
                           "-pix_fmt","yuv420p","-movflags","+faststart",str(dest)],stdin=sp.PIPE) as p:
                for i in range(195):
                    p.stdin.write(filmstrip(i,h,frames,[(35,58),(90,115)],(121,149)).tobytes())
            if p.returncode:
                raise RuntimeError(name)
            sheet(dest)



# The only variable in the live test is the first 60 frames. The last 11.1 s
# are identical and run at 1x. Keep the 720p source at native resolution.
SERVICE=[("Espresso",1.8,3.2),("Schaaltje",6.2,3.4),("Room",11.6,3.3),("Cacao",16.6,3.2)]


def tray():
    live("basis",TRAY,SERVICE,"dienblad")
    for j,start in enumerate([26.7,6.1,12,17.4]):
        ffmpeg("-ss",str(start),"-i",str(TRAY),"-vf","fps=30,"+filters("dienblad"),
               "-frames:v","60","-start_number","0","-q:v","2",str(WORK/f"live{j}-%03d.jpg"))
    ffmpeg("-i",str(DEST/"basis.mp4"),"-frames:v","60","-start_number","0","-q:v","2",str(WORK/"coffee-%03d.jpg"))
    for style in ["veeg","raster"]:
        intro=WORK/f"{style}.mp4"
        with sp.Popen(["ffmpeg","-v","error","-y","-f","rawvideo","-pix_fmt","rgb24","-s","720x1280",
                       "-r","30","-i","-","-c:v","libx264","-preset","veryfast","-crf","15","-bf","0",
                       "-pix_fmt","yuv420p","-video_track_timescale","30000",str(intro)],stdin=sp.PIPE) as p:
            for i in range(60):
                # Incoming coffee runs continuously through the seam at t=2.
                bg=Image.open(WORK/f"coffee-{i:03d}.jpg").convert("RGB")
                if style=="veeg":
                    slide=round(720*smooth(i,35,59))
                    bg=Image.new("RGB",(720,1280))
                    bg.paste(Image.open(WORK/f"live0-{i:03d}.jpg"),(-slide,0))
                    bg.paste(Image.open(WORK/f"coffee-{i:03d}.jpg"),(720-slide,0))
                else:
                    for j in range(4):
                        shift=round(360*smooth(i,31+5*(j//2),54+5*(j//2)))
                        x=j%2*360+shift*(1 if j%2 else -1)
                        tile=Image.open(WORK/f"live{j}-{i:03d}.jpg").resize((360,640),Image.Resampling.LANCZOS)
                        bg.paste(tile,(x,j//2*640))
                p.stdin.write(bg.tobytes())
        if p.returncode:
            raise RuntimeError(style)
        name="dienblad-"+style
        # Decode and re-encode at the placement resolution. No video frame is sped up.
        out=DEST/f"{name}.mp4"
        ffmpeg("-i",str(intro),"-ss","2","-i",str(DEST/"basis.mp4"),
               "-filter_complex","[0:v][1:v]concat=n=2:v=1:a=0,scale=1080:1920:flags=lanczos,setsar=1[v]",
               "-map","[v]","-r","30","-c:v","libx264","-crf","17","-preset","veryfast","-pix_fmt","yuv420p","-movflags","+faststart",str(out))
        sheet(out)
    for ext in ("mp4","json","jpg"):
        (DEST/f"basis.{ext}").replace(WORK/f"basis.{ext}")



MOVIES=("tiramisutaart","tiramisutaart-tekst")

# Text follows the action. Leave the lift and the entire finish free of graphics.
CAPTIONS=[
    (0,4.1,"Wij maken jullie tiramisutaart\nop de trouwlocatie."),
    (4.7,9.0,"Wij dopen de lange vingers\nin koffie uit de mokapot."),
    (13.5,17.9,"Daar komt een laag\nmascarponecrème op."),
    (20.7,25.9,"Nog een laag lange vingers\nen nog een laag crème."),
    (28.6,32.5,"Altijd in voor een praatje\nmet jullie gasten."),
    (32.9,36.0,"Een laagje cacao erover."),
    (37.8,42.0,"En dan voorzichtig\nhet sjabloon erop."),
]


def captions():
    clean,subtitled=[DEST/(name+".mp4") for name in MOVIES]
    inputs=[]
    overlays=[]
    font=ImageFont.truetype(str(outfit_ttf()),52)
    font.set_variation_by_axes([550])
    for i,(start,stop,text) in enumerate(CAPTIONS):
        assert 0<=start<stop<=sum(s.frames for s in PHASES[:-2])/30
        assert not i or CAPTIONS[i-1][1]<=start
        line_width=max(font.getlength(line) for line in text.splitlines())
        w=round(line_width/2)*2+70
        assert w<=868, text
        h=156 if "\n" in text else 96
        im=Image.new("RGBA",(w,h))
        draw=ImageDraw.Draw(im)
        draw.rounded_rectangle((0,0,w-1,h-1),radius=26,fill=(0,52,50,222))
        l,t,r,b=draw.multiline_textbbox((0,0),text,font,align="center",spacing=8)
        draw.multiline_text(((w-l-r)/2,(h-t-b)/2),text,"#f6f4ee",font,align="center",spacing=8)
        png=WORK/f"caption-{i}.png"
        im.save(png)
        inputs+=["-i",str(png)]
        src=f"v{i}" if i else "0:v"
        overlays.append(f"[{src}][{i+1}:v]overlay=(W-w)/2-22:1330-h/2:enable='gte(t,{start})*lt(t,{stop})'[v{i+1}]")
    ffmpeg("-i",str(clean),*inputs,"-filter_complex",";".join(overlays),"-map",f"[v{len(overlays)}]",
           "-c:v","libx264","-preset","fast","-crf","17","-pix_fmt","yuv420p","-movflags","+faststart",str(subtitled))
    sheet(subtitled)


def verify():
    expected={name:sum(s.frames for s in PHASES) for name in MOVIES}
    for name,count in expected.items():
        path=DEST/(name+".mp4")
        streams=json.loads(sp.check_output(["ffprobe","-v","error","-show_streams","-of","json",str(path)]))["streams"]
        assert len(streams)==1
        stream=streams[0]
        assert int(stream["nb_frames"])==count and stream["r_frame_rate"]=="30/1",name
        assert (stream["width"],stream["height"])==(1080,1350 if name.endswith("feed") else 1920)
        ffmpeg("-ss","0.25","-i",str(path),"-frames:v","1","-vf","scale=720:-2","-q:v","2",str(DEST/(name+"-cover.jpg")))
    # Compare untreated footage to the exported image at the same instant.
    pairs=[(0,0.85),(12,2.4),(16,1.3)]
    out=Image.new("RGB",(1320,390))
    for j,(index,dt) in enumerate(pairs):
        shot=PHASES[index]
        offset=sum(s.frames for s in PHASES[:index])/30+dt
        for k,(file,at) in enumerate([(BUILD,shot.start+dt),(DEST/"tiramisutaart.mp4",offset)]):
            temp=WORK/"preview.png"
            vf=f"crop=trunc(iw/{shot.zoom}/2)*2:trunc(ih/{shot.zoom}/2)*2:(iw-ow)*{shot.x}:(ih-oh)*{shot.y}," if k==0 else ""
            ffmpeg("-ss",str(at),"-i",str(file),"-frames:v","1","-vf",vf+"scale=220:390",str(temp))
            out.paste(Image.open(temp),(440*j+220*k,0))
    out.save(DEST/"licht.jpg",quality=95)
    print("Verified",len(expected),"files")


def package():
    entries=json.loads((DEST/"selectie.json").read_text())
    assert len(entries)==8 and len({ad["id"] for ad in entries})==8
    assert not any(ad["id"] in {"bruidstaart-rode-rozen","bruidstaart-aansnijden-bloemen"} for ad in entries)
    videos=[f for ad in entries for f in ad["files"] if f.endswith(".mp4")]
    assert sorted(videos)==sorted(f"out/jan27/selectie/{name}.mp4" for name in MOVIES)
    order=["B1","B2","V1","T1","M1","M2","SW1","T2"]
    entries.sort(key=lambda ad:order.index(ad["title"].split()[0]))
    write_package(entries, "selectie-jan27.zip")
    launch=[{**entry, "files":[f for f in entry["files"] if not f.endswith("/tiramisutaart.mp4")]}
            for entry in entries[:6]]
    assert [entry["title"].split()[0] for entry in launch]==order[:6]
    write_package(launch, "start-jan27.zip")


def write_package(entries, filename):
    path=OUT/filename
    launch=filename=="start-jan27.zip"
    groups={"B1":"A · Algemeen", "B2":"K · Klassiek", "V1":"T · Tiramisutaart",
            "T1":"T · Tiramisutaart", "M1":"M · Millefoglie", "M2":"M · Millefoglie"}
    notes=["# Hangende Hapjes · januari 2027",
           "Knop ‘Meer informatie’. Gebruik de volledige link per advertentie en dezelfde link voor alle kaarten van de carrousel.",
           "Voorstel 4–17 januari · HH Jan27 Verkeer · Instagram · 24–40 jaar · 40 km rond Hilversum · Advantage+ doelgroep uit.",
           "Zonder B2a · €42 voor A, €42 voor K, €84 voor T en €84 voor M. Samen €252 voor 14 dagen. Dit zijn bedragen per set. Controleer de voorwaarden in testplan-jan27.md voordat je inplant.",
           "Gebruik de foto’s in Feed 4:5 en Stories 9:16. Houd B2 op volgorde. Kies voor V1 tiramisutaart-tekst.mp4 in 9:16."]
    if not launch:
        notes.append("SW1 en T2 zijn voor later. De schone video blijft reserve.")
    with ZipFile(path,"w") as archive:
        archive.write(OUT.parents[1]/"testplan-jan27.md","testplan-jan27.md")
        for i,ad in enumerate(entries,1):
            folder=f'{i:02}-{ad["id"]}'
            group=groups.get(ad["title"].split()[0],"Voor later")
            notes += [f'## {i:02} · {ad["title"]}',group,ad["primary"],"**"+ad["headline"]+"**",ad["link"]]
            if ad["id"]=="tiramisutaart":
                notes += ["**Ondertitels · tiramisutaart-tekst.mp4**",
                          "\n".join(f"- {start:g}–{end:g} s · {line.replace(chr(10), ' ')}" for start,end,line in CAPTIONS)]
            for j,src in enumerate(ad["files"]):
                source=OUT.parents[1]/src
                name=source.name.replace("B2a-wij-", "charlotte-en-gijs-")
                if "cards" in ad:
                    card=j%len(ad["cards"])
                    name=f"{card+1}-{name}"
                    if j<len(ad["cards"]):
                        notes.append(f'{j+1}. {ad["cards"][card]}')
                archive.write(source,f"{folder}/{name}")
        archive.writestr("advertenties.md","\n\n".join(notes))
    with ZipFile(path) as archive:
        assert archive.testzip() is None
        print(len(archive.namelist())-2,"assets + copy + plan:",path)


if __name__=="__main__":
    commands={"photos":photos, "strips":strips, "build":master,
              "tray":tray, "captions":captions, "verify":verify, "package":package}
    for cmd in sys.argv[1:] or ["photos","build","captions","verify"]:
        commands[cmd]()
