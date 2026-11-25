from PIL import Image
import os, subprocess
SRC=r"E:/艺豪别墅villa/Logo等农村别墅/微信图片_20261124214030_28_228.png"
OUT=r"E:/code/yihao-villa-site/public/img/wechat-qr.png"
ver=r"E:/code/yihao-villa-site/tools/qr2b.cjs"
im=Image.open(SRC).convert("RGB").resize((700,int(1341*700/950)),Image.LANCZOS)
p=im.convert("P",palette=Image.ADAPTIVE,colors=256)
p.save(OUT,optimize=True)
print("调色板版:",os.path.getsize(OUT)//1024,"KB",subprocess.run(["node",ver,OUT],capture_output=True,text=True,encoding="utf-8").stdout.strip())
if "FAIL" in subprocess.run(["node",ver,OUT],capture_output=True,text=True,encoding="utf-8").stdout:
    im.save(OUT,optimize=True); print("回退真彩版:",os.path.getsize(OUT)//1024,"KB")
