"""Two opening edits per static, ending on exactly the exported photo layout."""
from weddings import original, cover, CAKES, SWEETS, OUT, W
from versions import sheet, ffmpeg
from PIL import Image
import sys

INTRO = {
    "B1": ("millefoglie-bruidstaart-aansnijden", ["tiramisutaart-cacao", CAKES[3], "millefoglie-italiaanse-bruidstaart"]),
    "B2c": ("noa_aansnijden", [CAKES[3], CAKES[0], CAKES[1]]),
    "SW1": ("noa_sweets_tafel_dichtbij", SWEETS),
}
INTRO_FILES = [f"intro-{key}-{style}{suffix}" for key in INTRO for style in ("a","b") for suffix in ("","-feed")]


def make(name):
    _,key,style,*feed=name.split("-")
    moment,details=INTRO[key]
    photos=[moment] if style=="a" else details
    h=1350 if feed else 1920
    inputs=[]
    filters=[]
    for i,photo in enumerate(photos):
        temp=OUT/"_shots"/f"{name}-{i}.jpg"
        cover(original(photo),W,h,y=.19 if photo==CAKES[3] else .49).save(temp,quality=97)
        inputs.extend(["-i",str(temp)])
    still=OUT/"photos"/f"{key}-{'feed' if feed else 'story'}.jpg"
    inputs.extend(["-i",str(still)])
    for i,duration in enumerate([54//len(photos)]*len(photos)+[126]):
        filters.append(f"[{i}:v]format=yuv420p,setsar=1,loop=loop={duration-1}:size=1:start=0,settb=1/30,setpts=N[v{i}]")
    filters.append("".join(f"[v{i}]" for i in range(len(photos)+1))+f"concat=n={len(photos)+1}:v=1:a=0,fps=30,tpad=stop_mode=clone:stop=2")
    out=OUT/(name+".mp4")
    ffmpeg(*inputs,"-filter_complex",";".join(filters),"-frames:v","180","-c:v","libx264","-preset","veryfast","-crf","16","-movflags","+faststart",str(out))
    sheet(out)
    print(name,flush=True)


if __name__=="__main__":
    for key in sys.argv[1:] or INTRO_FILES:
        make(key)
