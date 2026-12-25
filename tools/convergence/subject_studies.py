"""Art-directed source subject masks, not automatic semantic segmentation."""
from pathlib import Path
import json
from PIL import Image, ImageDraw, ImageOps
from compositor import Asset, render_subjects, save_result
ROOT=Path("convergence-output")
wave=[(0,.47),(.10,.35),(.18,.25),(.25,.16),(.34,.10),(.40,.10),(.45,.14),(.51,.21),(.55,.29),(.53,.36),(.48,.38),(.43,.33),(.42,.43),(.48,.55),(.58,.66),(.67,.65),(.74,.62),(.82,.55),(.93,.43),(1,.38),(1,1),(0,1)]
window=[(.23,0),(.39,0),(.39,.23),(.37,.26),(.25,.22),(.23,.19)]
portrait=[(.18,1),(.25,.82),(.31,.73),(.38,.66),(.36,.58),(.29,.49),(.29,.37),(.33,.27),(.39,.18),(.49,.10),(.64,.095),(.75,.13),(.83,.20),(.87,.30),(.86,.43),(.80,.54),(.78,.65),(.89,.78),(1,.90),(1,1)]
room=[(0,0),(.64,0),(.62,.28),(.45,.40),(.30,.49),(0,.57)]
PLANS={
 "subject-water":[{"id":"water"},{"id":"wave","polygon":wave,"box":[-125,120,950],"feather":.009,"bottom_fade":.25},{"id":"room","polygon":window,"box":[295,-14,830],"feather":.005}],
 "subject-portrait":[{"id":"park","focus":[.4,.5]},{"id":"room","polygon":room,"box":[-100,-20,690],"feather":.025},{"id":"portrait","polygon":portrait,"box":[185,160,560],"feather":.014,"bottom_fade":.19}]
}
def main():
    # Reuse metadata from the already verified museum source acquisition.
    assets={}
    for name in ("water-crossing","inside-out"):
        for row in json.loads((ROOT/(name+".json")).read_text())["sources"]:
            k=row["id"]
            import hashlib
            p=ROOT/(k+".jpg")
            if hashlib.sha256(p.read_bytes()).hexdigest()!=row["sha256"]: raise ValueError("Source hash mismatch")
            assets[k]=Asset(k,p,row["permission"],row["provenance"],row["source"])
    sheet=Image.new("RGB",(1000,380),"#e9e6df")
    draw=ImageDraw.Draw(sheet)
    for i,(name,before) in enumerate((("subject-water","water-crossing"),("subject-portrait","inside-out"))):
        art,meta=render_subjects(assets,PLANS[name])
        save_result(art,meta,ROOT/(name+".png"))
        for j,f in enumerate((before,name)):
            with Image.open(ROOT/(f+".png")) as im:
                thumb=ImageOps.contain(im.convert("RGB"),(232,310))
                x=12+(i*2+j)*250
                sheet.paste(thumb,(x,45))
                draw.text((x,20),name+(" v1" if j==0 else " v2"),fill="#252525")
    sheet.save(ROOT/"comparison-v2.jpg",quality=94)
if __name__=="__main__": main()
