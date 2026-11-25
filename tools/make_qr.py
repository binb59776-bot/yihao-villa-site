from PIL import Image
import numpy as np, cv2, os
SRC=r"E:/艺豪别墅villa/Logo等农村别墅/微信图片_20261124214030_28_228.png"
OUT=r"E:/code/yihao-villa-site/public/img/wechat-qr.png"
im=Image.open(SRC).convert("RGB")
# 用 cv2 再定位一次，拿到当前文件的准确四角
g=cv2.cvtColor(np.array(im),cv2.COLOR_RGB2GRAY)
ok,pts,_=cv2.QRCodeDetector().detectAndDecode(g)
p=np.array(pts[0],dtype=int); x1,y1=p.min(0); x2,y2=p.max(0)
print("码区:",x1,y1,x2,y2)
m=int(max(x2-x1,y2-y1)*0.09)
x1,y1=max(0,x1-m),max(0,y1-m); x2,y2=min(im.width,x2+m),min(im.height,y2+m)
c=im.crop((x1,y1,x2,y2)); print("裁后:",c.size)
s=max(c.size); cv_=Image.new("RGB",(s,s),(255,255,255)); cv_.paste(c,((s-c.size[0])//2,(s-c.size[1])//2))
cv_.save(OUT,optimize=True)
print("写出",os.path.getsize(OUT)//1024,"KB",cv_.size)
