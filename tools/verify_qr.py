import cv2, numpy as np
from PIL import Image
SRC = r"E:/艺豪别墅villa/Logo等农村别墅/微信图片_20261124214030_28_228.png"
pil = Image.open(SRC).convert("RGB"); im = cv2.cvtColor(np.array(pil), cv2.COLOR_RGB2BGR)
det = cv2.QRCodeDetector()
data, pts, _ = det.detectAndDecode(im)
p = np.array(pts[0], dtype=np.float32)
print("角点:", p.tolist())
side = int(max(np.linalg.norm(p[1]-p[0]), np.linalg.norm(p[3]-p[0])))
dst = np.array([[0,0],[side,0],[side,side],[0,side]], np.float32)
M = cv2.getPerspectiveTransform(p, dst)
warp = cv2.warpPerspective(im, M, (side, side))
gray = cv2.warpPerspective(cv2.cvtColor(im, cv2.COLOR_BGR2GRAY), M, (side, side))
print("矫正尺寸:", gray.shape)
for fct in (1,2,3):
    up = cv2.resize(gray, (side*fct, side*fct), interpolation=cv2.INTER_CUBIC)
    d,_,_ = det.detectAndDecode(up)
    print(f"  放大{fct}x 解码 -> {repr(d)[:90]}")
_, th = cv2.threshold(gray, 0, 255, cv2.THRESH_BINARY+cv2.THRESH_OTSU)
d,_,_ = det.detectAndDecode(th); print("  OTSU 二值化解码 ->", repr(d)[:90])
try:
    q = cv2.wechat_qrcode_WeChatQRCode()
    r, b = q.detectAndDecode(warp)
    print("  微信专用解码:", r, b)
except Exception as e:
    print("  wechat_qrcode 不可用:", str(e)[:80])
# 模块密度体检：二维码应有大量黑白跳变
small = cv2.resize(gray, (300,300), interpolation=cv2.INTER_AREA)
gx = cv2.Sobel(small, cv2.CV_32F, 1, 0)
trans = int((np.abs(gx) > 40).sum())
print(f"横向强跳变像素: {trans} / {300*300} = {trans/90000:.1%}  (>4% 说明确实像码的纹理)")
print("灰度分布: min/mean/max =", small.min(), round(float(small.mean()),1), small.max())
