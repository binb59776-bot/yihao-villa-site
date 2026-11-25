import cv2, numpy as np, pathlib
from PIL import Image
SRC = r"E:/艺豪别墅villa/Logo等农村别墅/微信图片_20261124214030_28_228.png"
OUT = pathlib.Path(r"E:/code/yihao-villa-site/public/img/wechat-qr.png")
pil = Image.open(SRC).convert("RGB"); im = cv2.cvtColor(np.array(pil), cv2.COLOR_RGB2BGR)
h, w = im.shape[:2]
det = cv2.QRCodeDetector()
data, pts, _ = det.detectAndDecode(im)
print("整图解码:", repr(data)[:120], "| 定位点:", None if pts is None else pts[0].astype(int).tolist())
if pts is None:
    g = cv2.cvtColor(im, cv2.COLOR_BGR2GRAY)
    ok, pts2, _ = det.detectMulti(g)
    print("多码检测结果:", ok, None if pts2 is None else [p.astype(int).tolist() for p in pts2])
    pts = pts2
if pts is not None:
    p = np.array(pts[0] if pts.ndim == 3 else pts, dtype=float)
    x1, y1 = p.min(0); x2, y2 = p.max(0)
    side = max(x2-x1, y2-y1) * 1.16            # 四周留白, 保证可扫
    cx, cy = (x1+x2)/2, (y1+y2)/2
    X1, Y1 = int(max(0, cx-side/2)), int(max(0, cy-side/2))
    X2, Y2 = int(min(w, cx+side/2)), int(min(h, cy+side/2))
    crop = im[Y1:Y2, X1:X2]
    print(f"二维码位置 box=({X1},{Y1})-({X2},{Y2}) 源图 {w}x{h}")
    s = max(crop.shape[:2])
    pad = np.full((s, s, 3), 255, np.uint8)
    pad[(s-crop.shape[0])//2:(s+crop.shape[0])//2, (s-crop.shape[1])//2:(s+crop.shape[1])//2] = crop
    big = cv2.resize(pad, (900, 900), interpolation=cv2.INTER_CUBIC)
    chk, _ = det.detect(big) if False else (None, None)
    d2, p2, _ = det.detectAndDecode(big)
    print("放大后复验解码:", repr(d2)[:120])
    Image.fromarray(cv2.cvtColor(big, cv2.COLOR_BGR2RGB)).save(OUT, optimize=True)
    print("写入", OUT, OUT.stat().st_size, "bytes")
else:
    print("!! 没定位到二维码。可能原因: 截图被压缩 / 不是标准二维码 / 图中是收款码或群码")
