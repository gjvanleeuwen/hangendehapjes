"""Photo-led wedding ads. Each placement is composed at its own aspect ratio."""
from functools import lru_cache
import subprocess as sp
import sys
from PIL import Image, ImageDraw
from january import ROOT, OUT
from studies import ease, cover, BONE, PINK
from versions import sheet

W = 1080
FRAMES = 240
CAKES = ["bruidstaart-herfst-paddenstoelen", "bruidstaart-botercreme-perzik-rozen",
         "semi-naked-bruidstaart-verse-bloemen", "bruidstaart-botercreme-orchidee",
         "lage_bruidstaart", "sweettable-bruiloft"]
SWEETS = ["red-velvet-cookies", "chocolade-brownies", "bananencake-karamelcreme"]
ADS = ["klassiek-bloemen", "klassiek-orchidee", "drie-taarten", "sweettable"]
WEDDINGS = [ad+ending for ad in ADS for ending in ("","-feed")]


@lru_cache(None)
def original(name):
    if name == "clean":
        path = ROOT/"design/ads/assets/tiramisutaart-bruiloft-aansnijden-clean.jpg"
    else:
        path = ROOT/"static/images/optimized"/(name+"-1920.jpg")
    return Image.open(path).convert("RGB")


# Keep the old grid as a review reference. The three new edits use the same
# photographs and duration, so comparisons can stay on the same playhead.
APPROACHES = ("ritme", "luiken", "oorspronkelijk")
COMPARISONS = [f"proef-{style}-{finish}{suffix}" for style in APPROACHES
               for finish in ("bloemen","orchidee") for suffix in ("","-feed")]


def smooth(i,start,end):
    t = min(1,max(0,(i-start)/(end-start)))
    return t**3*(10+t*(-15+6*t))


@lru_cache(maxsize=24)
def full(j,h):
    return cover(original(CAKES[j]),W,h,x=.424 if j==5 else .5,
                 y=[.25,.25,.19,.19,.6,.5][j])


def sequence(chosen):
    return [5, 5-chosen, 0, 4, 1, chosen]


def strip(i,h,chosen):
    # The hero always has its final scale. Only the neighbours move away.
    order=sequence(chosen)
    stops=[(21,40),(49,66),(74,91),(99,116),(128,152)]
    return filmstrip(i,h,[full(j,h) for j in order],stops,(158,182))


def filmstrip(i,h,images,stops,release):
    """Slide uniformly sized photographs. Open the last mask at native scale."""
    side=84 if h==1920 else 126
    gap=10
    stride=W-2*side+gap
    last=len(images)-1
    assert len(stops)==last
    def layout(t):
        pos=sum(smooth(t,a,b) for a,b in stops)
        reveal=round(side*smooth(t,*release))
        out=Image.new("RGB",(W,h),BONE)
        for k in range(int(pos)-1,int(pos)+3):
            offset=round((k-pos)*stride)
            # Extend the centre mask sideways, with no change in image size.
            margin=side-reveal if k==last else side
            offset+=reveal*((k>last)-(k<last))
            left=max(margin,-offset)
            right=min(W-margin,W-offset)
            if left<right:
                src=images[k%len(images)]
                out.paste(src.crop((left,0,right,h)),(left+offset,0))
        return out
    if i>=release[1]:
        return images[-1]
    if any(a<i<b for a,b in stops):
        # Four samples over a 144-degree shutter soften fast sideways travel.
        early=Image.blend(layout(i-.15),layout(i-.05),.5)
        late=Image.blend(layout(i+.05),layout(i+.15),.5)
        return Image.blend(early,late,.5)
    return layout(i)


def rhythm(i,h,chosen):
    # Open on the cake and sweets, then show the other designs.
    order=sequence(chosen)
    k=sum(i>=t for t in (38,68,95,119,145))
    return full(order[k],h)


@lru_cache(maxsize=4)
def spread(h,chosen):
    cols=2 if h==1920 else 3
    w,b=W//cols,h//(6//cols)
    grid=Image.new("RGB",(W,h),BONE)
    order=[3,0,1,5,4,2] if chosen==2 else [2,0,1,5,4,3]
    for j,key in enumerate(order):
        x,y=j%cols*w,j//cols*b
        tile=cover(original(CAKES[key]),w-8,b-8,x=.406 if key==5 else .5,
                   y=[.35,.32,.45,.43,.69,.5][key])
        grid.paste(tile,(x+4,y+4))
    return grid


def shutters(i,h,chosen):
    # Each row parts along the centre to reveal the final image underneath.
    grid=spread(h,chosen)
    hero=full(chosen,h)
    if i<62:
        return grid
    if i>=118:
        return hero
    out=hero.copy()
    rows=3 if h==1920 else 2
    for row in range(rows):
        y=row*h//rows
        bottom=(row+1)*h//rows
        start=62+row*10
        gap=round(W/2*smooth(i,start,start+36))
        if gap<W//2:
            out.paste(grid.crop((gap,y,W//2,bottom)),(0,y))
            out.paste(grid.crop((W//2,y,W-gap,bottom)),(W//2+gap,y))
    return out


def previous(i, h, chosen):
    # The moving line visits each design once, then the chosen tile fills the frame.
    order = [0,1,3,5,4,2] if chosen==2 else [0,1,2,4,5,3]
    cols = 2 if h==1920 else 3
    w,b = W//cols,h//(6//cols)
    tile = order[min(i//15,5)]
    grow = ease(i,101,132)
    if i>=132:
        return cover(original(CAKES[chosen]),W,h,1+(.022 if h==1350 else .045)*ease(i,132,239),y=.19 if h==1350 else .44)
    out = Image.new("RGB",(W,h),BONE)
    for j,key in enumerate(CAKES):
        if j==chosen and grow:
            continue
        x,y = j%cols*w, j//cols*b
        im = cover(original(key),w-8,b-8,1+.045*ease(i,0,110),x=.46 if j==5 else .5,
                   y=[.41,.4,.52,.45,.69,.5][j])
        if j!=tile:
            im = im.point([round(k*.78) for k in range(256)]*3)
        out.paste(im,(x+4,y+4))
        if j==tile:
            ring(out,x,y,w,b,1)
    if grow:
        x = round((w*(chosen%cols)+4)*(1-grow))
        y = round((b*(chosen//cols)+4)*(1-grow))
        w = round(w-8+(W-w+8)*grow)
        b = round(b-8+(h-b+8)*grow)
        out.paste(cover(original(CAKES[chosen]),w,b,1+.045*(1-grow),y=.19 if h==1350 else .44),(x,y))
        ring(out,x,y,w,b,1-grow)
    return out


def ring(im,x,y,w,h,opacity):
    d=ImageDraw.Draw(im)
    for color,weight in [(BONE,21),(PINK,14)]:
        thickness=round(weight*opacity)
        if thickness:
            d.rectangle((x,y,x+w-1,y+h-1),outline=color,width=thickness)


def trio(i,h):
    # Replace each wedding moment with the corresponding product shot.
    scenes = [("tiramisutaart-cacao",.75,"clean",.93),
              ("sweettable-bruiloft",.5,"bruidstaart-botercreme-orchidee",.48),
              ("millefoglie-bruidstaart-aansnijden",.77,"millefoglie-italiaanse-bruidstaart",.53)]
    out = Image.new("RGB",(W,h),BONE)
    for j,(start,sy,end,ey) in enumerate(scenes):
        b = h//3-8
        change = ease(i,33+42*j,51+42*j)
        offset = round(W*change)*(1 if j==1 else -1)
        if change<1:
            out.paste(cover(original(start),W,b,[1.08,1.04,1.45][j]+.04*i/140,y=sy),
                      (offset,j*h//3+4))
        if change:
            out.paste(cover(original(end),W,b,[1.50,1,1][j]+.07*i/239,y=ey),
                      (offset+(W if j!=1 else -W),j*h//3+4))
    return out


def sweets(i,h):
    # Pull back from separate treats into the full arrangement and three details.
    out = Image.new("RGB",(W,h),BONE)
    enter = ease(i,94,125)
    if enter<1:
        for j,key in enumerate(SWEETS):
            focus = ease(i,18+j*22,40+j*22)
            tile = cover(original(key),W,h//3-8,1+.28*focus,y=[.45,.32,.48][j])
            out.paste(tile,(0,j*h//3+4))
    if enter:
        top = round(.57*h)
        zoom = 1+.05*ease(i,125,239)
        hero = cover(original("noa_sweets_tafel_dichtbij"),W,top,zoom,y=.62)
        out.paste(hero,(0,round((enter-1)*top)))
        row = Image.new("RGB",(W,h-top),BONE)
        for j,key in enumerate(SWEETS):
            tile=cover(original(key),352,h-top-8,zoom,y=[.45,.32,.48][j])
            row.paste(tile,(360*j+4,8))
        out.paste(row,(0,round(h-enter*(h-top))))
    return out


def frame(ad,i,h):
    if ad.startswith(("klassiek","proef-")):
        style = ad.split("-")[1] if ad.startswith("proef-") else "strook"
        draw = {"strook":strip, "ritme":rhythm, "luiken":shutters, "oorspronkelijk":previous}[style]
        return draw(i,h,2 if "bloemen" in ad else 3)
    return trio(i,h) if ad.startswith("drie") else sweets(i,h)


def render_ad(ad):
    path=OUT/(ad+".mp4")
    h=1350 if ad.endswith("feed") else 1920
    print(ad,flush=True)
    with sp.Popen(["ffmpeg","-v","error","-y","-f","rawvideo","-pix_fmt","rgb24","-s",f"{W}x{h}",
                   "-r","30","-i","-","-c:v","libx264","-preset","veryfast","-crf","16",
                   "-pix_fmt","yuv420p","-movflags","+faststart",str(path)],stdin=sp.PIPE) as p:
        for i in range(FRAMES):
            p.stdin.write(frame(ad,i,h).tobytes())
    if p.returncode:
        raise RuntimeError(ad)
    sheet(path)


if __name__=="__main__":
    for key in sys.argv[1:] or WEDDINGS+COMPARISONS:
        render_ad(key)
