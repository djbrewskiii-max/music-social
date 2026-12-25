"""Offline, permission-gated artwork compositor. No music-provider inputs."""
from dataclasses import dataclass
from pathlib import Path
import hashlib
import json
from PIL import Image, ImageDraw, ImageFilter, ImageOps

VERSION = "0.1"
@dataclass(frozen=True)
class Asset:
    id: str
    path: Path
    permission: str
    provenance: str
    source: str

def authorize(asset):
    if (asset.source not in {"first-party", "commissioned", "licensed", "public-domain"}
        or asset.permission != "blend-approved" or not asset.provenance.strip()):
        raise ValueError("Unapproved art: " + asset.id)

def load(asset):
    authorize(asset)
    with Image.open(asset.path) as im:
        return ImageOps.exif_transpose(im).convert("RGB")

def region_mask(size, polygon, feather):
    """Authored irregular spatial region, not inferred semantic segmentation."""
    w,h = size
    if len(polygon)<3 or not all(0<=x<=1 and 0<=y<=1 for x,y in polygon):
        raise ValueError("Polygon must use normalized canvas coordinates")
    if not 0<=feather<=0.2:
        raise ValueError("Feather out of range")
    mask = Image.new("L",size)
    ImageDraw.Draw(mask).polygon([(round(x*(w-1)),round(y*(h-1))) for x,y in polygon],fill=255)
    return mask.filter(ImageFilter.GaussianBlur(radius=min(size)*feather))

def render(assets, plan, size=(720,960)):
    """Render base + local artwork regions, retaining intact pixel detail in cores.
    """
    if not 1 <= len(plan) <= 6 or not all(64<=v<=2048 for v in size):
        raise ValueError("Invalid canvas or layer count")
    ids=[p["id"] for p in plan]
    if len(ids)!=len(set(ids)):
        raise ValueError("Duplicate layer")
    # Fail before decoding any images, not after rendering restricted assets.
    for i in ids: authorize(assets[i])
    provenance=[]
    result=None
    for index,layer in enumerate(plan):
        asset=assets[layer["id"]]
        image=load(asset)
        focus=tuple(layer.get("focus",(.5,.5)))
        if len(focus)!=2 or not all(0<=v<=1 for v in focus):
            raise ValueError("Invalid crop focus")
        crop=layer.get("crop")
        if crop:
            x0,y0,x1,y1=crop
            if not (0<=x0<x1<=1 and 0<=y0<y1<=1): raise ValueError("Invalid crop")
            w,h=image.size
            image=image.crop((round(x0*w),round(y0*h),round(x1*w),round(y1*h)))
        image=ImageOps.fit(image,size,method=Image.Resampling.LANCZOS,centering=focus)
        if index==0:
            result=image.copy()
        else:
            alpha=region_mask(size,layer["polygon"],layer.get("feather",.04))
            opacity=layer.get("opacity",1)
            if not 0<opacity<=1: raise ValueError("Invalid opacity")
            if opacity<1: alpha=alpha.point(lambda p:round(p*opacity))
            result=Image.composite(image,result,alpha)
        provenance.append({"id":asset.id,"source":asset.source,"permission":asset.permission,
                           "provenance":asset.provenance,"sha256":hashlib.sha256(asset.path.read_bytes()).hexdigest(),
                           "transform":layer})
    return result,{"renderer":VERSION,"size":list(size),"sources":provenance}

def save_result(image, provenance, out):
    out=Path(out)
    out.parent.mkdir(parents=True,exist_ok=True)
    image.save(out,format="PNG")
    provenance={**provenance,"output_sha256":hashlib.sha256(out.read_bytes()).hexdigest()}
    out.with_suffix(".json").write_text(json.dumps(provenance,indent=2)+"\n")

def subject_layer(image, polygon, width, feather=.012, bottom_fade=0):
    """Source-relative contour, scaled without distortion or cutting through a subject."""
    if not isinstance(width,int) or not 1<=width<=4096 or not 0<=bottom_fade<=1:
        raise ValueError("Invalid subject placement")
    w,h=image.size
    if h*width/w>8192:
        raise ValueError("Subject layer too tall")
    mask=region_mask(image.size,polygon,feather)
    if bottom_fade:
        from PIL import ImageChops
        fade=Image.new("L",(1,h))
        fade.putdata([round(255*min(1,(1-y/max(1,h-1))/bottom_fade)) for y in range(h)])
        mask=ImageChops.multiply(mask,fade.resize((w,h)))
    layer=image.convert("RGBA")
    layer.putalpha(mask)
    return layer.resize((width,max(1,round(h*width/w))),Image.Resampling.LANCZOS)

def render_subjects(assets, plan, size=(720,960)):
    """Composite source-local subjects at independent positions over one base."""
    if not 1<=len(plan)<=6 or not all(isinstance(v,int) and 64<=v<=2048 for v in size):
        raise ValueError("Invalid canvas or layer count")
    ids=[p["id"] for p in plan]
    if len(ids)!=len(set(ids)): raise ValueError("Duplicate layer")
    for i in ids: authorize(assets[i])
    canvas=None
    records=[]
    for index,item in enumerate(plan):
        asset=assets[item["id"]]
        im=load(asset)
        if index==0:
            focus=tuple(item.get("focus",(.5,.5)))
            if len(focus)!=2 or not all(0<=v<=1 for v in focus): raise ValueError("Invalid focus")
            canvas=ImageOps.fit(im,size,method=Image.Resampling.LANCZOS,centering=focus).convert("RGBA")
        else:
            x,y,width=item["box"]
            if not all(isinstance(v,int) for v in (x,y,width)): raise ValueError("Invalid box")
            layer=subject_layer(im,item["polygon"],width,item.get("feather",.012),item.get("bottom_fade",0))
            if x>=size[0] or y>=size[1] or x+layer.width<=0 or y+layer.height<=0: raise ValueError("Off-canvas layer")
            canvas.alpha_composite(layer,(x,y))
        records.append({"id":asset.id,"source":asset.source,"permission":asset.permission,"provenance":asset.provenance,
                        "sha256":hashlib.sha256(asset.path.read_bytes()).hexdigest(),"transform":item})
    return canvas.convert("RGB"),{"renderer":"0.2","size":list(size),"sources":records}
