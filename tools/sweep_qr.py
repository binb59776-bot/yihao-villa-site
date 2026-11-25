from PIL import Image
import numpy as np, cv2, os, subprocess, json
SRC=r"E:/艺豪别墅villa/Logo等农村别墅/微信图片_20261124214030_28_228.png"
TMP=r"E:/code/yihao-villa-site/tools/_probe.png"
im=Image.open(SRC).convert("RGB")
ver=r"E:/code/yihao-villa-site/tools/qr_verify.cjs"
cands=[]
# 候选：全图、以及以不同锚点/边距的方形裁剪
for box in [(0,300,950,1120),(0,338,950,1138),(60,360,890,1120),(40,340,910,1110),
            (75,333,879,1143),(100,360,850,1110),(0,0,950,1341),(120,380,834,1094)]:
    x1,y1,x2,y2=[max(0,a) for a in box[:2]]+[min(im.width,box[2]),min(im.height,box[3])]
    c=im.crop((x1,y1,x2,y2)); s=max(c.size)
    cv=Image.new("RGB",(s,s),(255,255,255)); cv.paste(c,((s-c.size[0])//2,(s-c.size[1])//2))
    cv.save(TMP,optimize=True)
    r=subprocess.run(["node",ver,TMP],capture_output=True,text=True,encoding="utf-8")
    ok="OK" in r.stdout
    print(box,"->",r.stdout.strip()[:70])
    if ok: cands.append(((x1,y1,x2,y2),s))
if cands:
    print("可解码候选:",cands)
else: print("全部失败")
