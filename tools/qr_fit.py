from PIL import Image
import os, subprocess
SRC=r"E:/艺豪别墅villa/Logo等农村别墅/微信图片_20261124214030_28_228.png"
OUT=r"E:/code/yihao-villa-site/public/img/wechat-qr.png"
ver=r"E:/code/yihao-villa-site/tools/qr2b.cjs"
im=Image.open(SRC).convert("RGB"); print("源",im.size)
for w in (950,860,780,700):
    r=w; sc=w/im.width
    c=im.resize((w,int(im.height*sc)),Image.LANCZOS); c.save(OUT,optimize=True)
    print(f"  宽{w} -> {os.path.getsize(OUT)//1024}KB", end=" ")
    print(subprocess.run(["node",ver,OUT],capture_output=True,text=True,encoding="utf-8").stdout.strip())
