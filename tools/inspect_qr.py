from PIL import Image
import numpy as np, cv2, os
SRC = r"E:/艺豪别墅villa/Logo等农村别墅/微信图片_20261124214030_28_228.png"
im = Image.open(SRC)
print("mode", im.mode, "size", im.size, "bytes", os.path.getsize(SRC))
a = np.array(im)
print("通道数", a.shape)
if a.shape[-1] == 4:
    al = a[..., 3]
    print("alpha: min", al.min(), "max", al.max(), "mean", round(float(al.mean()),1), "全透明像素占比", f"{(al<10).mean():.1%}")
g = np.array(im.convert("L"))
print("直接灰度: min", g.min(), "p1", int(np.percentile(g,1)), "median", int(np.median(g)), "max", g.max())
print("低于128的像素占比", f"{(g<128).mean():.2%}", " 低于64:", f"{(g<64).mean():.3%}")
# 合成到白底
rgb = np.array(im.convert("RGB")).astype(np.float32); al3 = (np.array(im)[:,:,3:4]/255.0) if a.shape[-1]==4 else 1.0
comp = (rgb*al3 + 255*(1-al3)).astype(np.uint8)
for name, arr in (("合成白底", comp), ("原始RGB", np.array(im.convert("RGB")))):
    gg = cv2.cvtColor(arr, cv2.COLOR_RGB2GRAY)
    d, pts, _ = cv2.QRCodeDetector().detectAndDecode(gg)
    print(f"{name}: min={gg.min()} 解码={repr(d)[:80]} 定位={'有' if pts is not None else '无'}")
# 顶部区域是什么（头像/昵称区）
print("\n分块灰度统计（判断内容布局）:")
for i,(y0,y1) in enumerate([(0,300),(300,500),(500,700),(700,900),(900,1100),(1100,1341)]):
    s = g[y0:y1]; print(f"  行{y0:4d}-{y1:4d}: mean={s.mean():6.1f} min={s.min():3d} 暗像素={ (s<128).mean():5.1%}")
