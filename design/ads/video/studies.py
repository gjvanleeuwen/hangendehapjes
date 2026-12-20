"""Five-second motion studies, rendered at half resolution."""
from PIL import Image, ImageDraw, ImageFont
from functools import lru_cache
import sys
import subprocess as sp
from versions import OUT, ROOT, CACHE, sheet, ffmpeg, outfit_ttf

W, H = 540, 960
BONE, PINK, TEAL = "#f6f4ee", "#d03861", "#004643"
PHOTOS = ["burrata-bowl-live-opmaken","millefoglie-italiaanse-bruidstaart",
          "charlotte-hangend-dienblad-tussen-gasten","bruidstaart-botercreme-orchidee",
          "tiramisu-cacao-strooien-dienblad","sweettable-bruiloft",
          "charlotte-gijs-hangende-hapjes","tiramisutaart-hapje","tiramisutaart-cacao"]
STUDIES = ["stroken","naad","muur","keuze","aftik","wissel","hart","punt","cacao","kaart"]


@lru_cache(maxsize=12)
def photo(i):
    path = next((ROOT/"static/images/optimized").glob(PHOTOS[i]+"-*.jpg"))
    im = Image.open(path).convert("RGB")
    im.thumbnail((1100,1500))
    return im


def get_frames():
    for key,source,start in [("tray","v3",5),("cake","v1",14),("dust","v1",9.8),("base","v1",0)]:
        ffmpeg("-ss",str(start),"-i",str(OUT/(source+".mp4")),"-vf","scale=540:960","-frames:v","150",
               "-start_number","0","-q:v","2",str(CACHE/(key+"%03d.jpg")))
    for key in ["hart","punt","cacao"]:
        ffmpeg("-i",str(OUT/(key+".mov")),"-vf","scale=540:960,format=rgba","-start_number","0",str(CACHE/(key+"%03d.png")))


def frame(key,i):
    return Image.open(CACHE/f"{key}{i:03}.jpg").convert("RGB")


def cover(im,w=W,h=H,z=1,x=.5,y=.5):
    ratio = max(w/im.width,h/im.height)*z
    a,b = w/ratio,h/ratio
    l,t = (im.width-a)*x,(im.height-b)*y
    return im.resize((w,h),Image.Resampling.BILINEAR,(max(0,l),max(0,t),min(im.width,l+a),min(im.height,t+b)))


def ease(i,a,b):
    t = min(1,max(0,(i-a)/(b-a)))
    return t*t*(3-2*t)


def tiles(i,search):
    # Both moves land on the moving bottom-middle tile.
    out = Image.new("RGB",(W,H),BONE)
    enter = 0 if search else 1-ease(i,12,43)
    leave = ease(i,72,103)
    w,h = round(W/3*(1+2*(enter+leave))), round(H/3*(1+2*(enter+leave)))
    sources = [0,1,2,3,frame("tray",i),5,6,frame("cake",i),7]
    for j,item in enumerate(sources):
        x,y = round((W-w)/2)+(j%3-1)*w, round((H-h)/2+(j//3-1-leave)*h)
        if x>=W or y>=H or x+w<=0 or y+h<=0:
            continue
        pad = round(2*(1-enter-leave))
        im = photo(item) if type(item)==int else item
        out.paste(cover(im,w-pad*2,h-pad*2,1+.07*i/150),(x+pad,y+pad))
        if search and i<85:
            chosen = [1,2,5,4,3,6,7][min(6,i//9)]
            if j==chosen:
                d = ImageDraw.Draw(out)
                d.rectangle((x,y,x+w-1,y+h-1),outline=PINK,width=10)
                d.rectangle((x+10,y+10,x+w-11,y+h-11),outline=BONE,width=3)
    return out


def draw(key,i):
    if key in ("muur","keuze"):
        return tiles(i,key=="keuze")
    if key=="stroken":
        out = frame("cake",i)
        for j,im in enumerate([photo(0),frame("tray",i),photo(1)]):
            dx = round(W*(1-ease(i,7*j,7*j+12)+ease(i,52+8*j,68+8*j)))
            band = cover(im,W,320,1+.08*i/150,y=[.5,.57,.45][j])
            ImageDraw.Draw(band).line((0,318,W,318),BONE,width=4)
            out.paste(band,(dx*(-1 if j==1 else 1),320*j))
        return out
    if key=="naad":
        out = cover(frame("tray",round(i*.46)),z=1+.1*i/150,y=.7)
        y = round(1080-600*ease(i,8,35)-600*ease(i,70,95))
        mask = Image.new("L",out.size)
        ImageDraw.Draw(mask).polygon([(0,0),(W,0),(W,y-70),(0,y+70)],255)
        top = cover(photo(0),z=1+.1*i/150,y=.35)
        offset = max(0,(H-y)//2)
        out.paste(top.crop((0,offset,W,H)),(0,0),mask.crop((0,0,W,H-offset)))
        ImageDraw.Draw(out).line((0,y+70,W,y-70),BONE,width=6)
        return out
    if key=="aftik":
        if i<36:
            return frame("base",i) if i<18 else frame("dust",i-18)
        return frame("cake",i-36)
    if key=="kaart":
        out = cover(frame("cake",i),W,675)
        ticket = Image.new("RGBA",(458,104))
        d = ImageDraw.Draw(ticket)
        d.rounded_rectangle((0,0,457,103),13,BONE)
        for y in (0,104):
            d.ellipse((355,y-12,379,y+12),fill=(0,0,0,0))
        for y in range(14,94,10):
            d.line((367,y,367,y+5),PINK,2)
        f = ImageFont.truetype(str(outfit_ttf()),27)
        f.set_variation_by_axes([600])
        d.text((24,32),"Is jullie datum nog vrij?",TEAL,f,anchor="lm")
        f.set_variation_by_axes([400])
        d.text((24,71),"Tiramisutaart",TEAL,f,anchor="lm")
        d.line((389,52,434,52),PINK,4)
        d.line([(420,37),(435,52),(420,67)],PINK,4)
        yp = round(690-205*ease(i,25,40))
        out.paste(ticket.crop((0,0,367,104)),(41,yp),ticket.crop((0,0,367,104)))
        tip = ticket.crop((367,0,458,104))
        out.paste(tip,(408+round(150*ease(i,104,121)),yp+round(55*ease(i,104,121))),tip)
        return out
    # Hold the underlying pictures constant to compare graphic treatments.
    out = frame("tray",i) if i<48 else frame("dust",i-48) if i<81 else frame("cake",i-40)
    if key!="wissel" and 36<=i<60:
        wipe = Image.open(CACHE/f"{key}{i-36:03}.png")
        out.paste(wipe,(0,0),wipe)
    return out


if __name__=="__main__":
    get_frames()
    for key in sys.argv[1:] or STUDIES:
        print(key,flush=True)
        path=OUT/(key+".mp4")
        # Double feed dimensions so yuv420 has an even height.
        with sp.Popen(["ffmpeg","-v","error","-y","-f","rawvideo","-pix_fmt","rgb24","-s",
                       "540x675" if key=="kaart" else "540x960","-r","30","-i","-",
                       "-vf","scale=1080:1350" if key=="kaart" else "null","-c:v","libx264","-crf","17",
                       "-preset","veryfast","-pix_fmt","yuv420p","-movflags","+faststart",str(path)],stdin=sp.PIPE) as p:
            for i in range(150):
                p.stdin.write(draw(key,i).tobytes())
        if p.returncode:
            raise RuntimeError(key)
        sheet(path)
