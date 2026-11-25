from PIL import Image
import os, pathlib
SRC_LOGO = r"E:/艺豪别墅villa/Logo等农村别墅/20210421195628712.jpg"
SRC_QR   = r"E:/艺豪别墅villa/Logo等农村别墅/微信图片_20261124214030_28_228.png"
OUT = pathlib.Path(r"E:/code/yihao-villa-site/public/img"); OUT.mkdir(parents=True, exist_ok=True)

def info(tag, p):
    im = Image.open(p); print(f"{tag}: {im.size} mode={im.mode} bytes={os.path.getsize(p)}")
    return im

info("源 logo", SRC_LOGO); info("源 二维码", SRC_QR)

# --- logo: 白底转透明 + 裁边 + 输出 512 ---
im = Image.open(SRC_LOGO).convert("RGBA")
w, h = im.size
px = im.load()
corners = [px[2,2], px[w-3,2], px[2,h-3], px[w-3,h-3]]
print("四角颜色:", [tuple(c[:3]) for c in corners])
br = sum(sum(c[:3]) for c in corners)/4
if br > 540:   # 背景偏白 -> 做去底
    datas = im.getdata()
    new = [(r,g,b, 0 if (r>238 and g>238 and b>238) else (0 if (r>225 and g>225 and b>225) else 255)) for (r,g,b,a) in datas]
    im.putdata(new)
    alpha = im.getchannel("A")
    bbox = alpha.getbbox()
    if bbox: im = im.crop(bbox)
    print("去底后裁剪:", bbox, "->", im.size)
else:
    print("背景偏深，保留原底不做去底")
# 补方
s = max(im.size); pad = Image.new("RGBA", (s, s), (0,0,0,0)); pad.paste(im, ((s-im.size[0])//2, (s-im.size[1])//2), im)
pad = pad.resize((512,512), Image.LANCZOS)
alpha_ratio = sum(1 for a in pad.getchannel("A").getdata() if a > 8)/ (512*512)
pad.save(OUT/"logo.png", optimize=True)
tr = pad.getpixel((5,5))[3]
print(f"输出 logo.png 不透明像素占比={alpha_ratio:.2%} 角落alpha={tr} bytes={os.path.getsize(OUT/'logo.png')}")

# 深色版（给深底页脚用）
dark = pad.copy()
d2 = [(250,247,242,a) for (r,g,b,a) in d2g] if False else [(250,247,242,p[3]) for p in pad.getdata()]
dark.putdata(d2); dark.save(OUT/"logo-light.png", optimize=True)

# --- 二维码: 居中裁方 + 430 ---
q = Image.open(SRC_QR).convert("RGB")
qw, qh = q.size
side = int(min(qw, qh)*0.86)
box = ((qw-side)//2, (qh-side)//2, (qw+side)//2, (qh+side)//2)
q2 = q.crop(box).resize((430,430), Image.LANCZOS)
q2.save(OUT/"wechat-qr.png", optimize=True)
print(f"输出 wechat-qr.png {q2.size} bytes={os.path.getsize(OUT/'wechat-qr.png')}")
g = q2.convert("L").getdata()
dark_px = sum(1 for v in g if v < 128)/len(g)
print(f"二维码黑色占比={dark_px:.1%} （正常应在 20%-50%，过高可能是照片或截图）")
