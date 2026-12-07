#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""生成社交分享图 og-image.jpg（1200×630）。
底图用站内已有的效果图（新中式），叠一层压暗 + 品牌文字层。
为什么需要：og:image 缺失时，微信/FB/LinkedIn 分享没有缩略图，转化明显受损。
"""
import os
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "public", "img", "styles", "xinzhongshi.jpg")
OUT = os.path.join(ROOT, "public", "img", "og-image.jpg")
W, H = 1200, 630

PAPER = (250, 247, 242)
INK = (26, 26, 26)
INK2 = (91, 86, 79)
WALL = (94, 111, 79)
GOLD = (212, 160, 76)

font_b = "C:/Windows/Fonts/msyhbd.ttc"
font_r = "C:/Windows/Fonts/msyh.ttc"


def f(path, size):
    return ImageFont.truetype(path, size)


img = Image.new("RGB", (W, H), PAPER)

# 底图：效果图放右侧，左侧留给文字
if os.path.exists(SRC):
    bg = Image.open(SRC).convert("RGB")
    # cover 裁切
    ratio = max(W / bg.width, H / bg.height)
    bg = bg.resize((int(bg.width * ratio), int(bg.height * ratio)), Image.LANCZOS)
    left = (bg.width - W) // 2
    bg = bg.crop((left, 0, left + W, H))
    img.paste(bg, (0, 0))

    # 左侧渐变遮罩，保证文字可读
    mask = Image.new("L", (W, H), 0)
    md = ImageDraw.Draw(mask)
    for x in range(W):
        md.line([(x, 0), (x, H)], fill=int(238 * max(0.0, 1 - (x / (W * 0.68))) ** 1.25))
    img.paste(Image.new("RGB", (W, H), PAPER), (0, 0), mask)

d = ImageDraw.Draw(img)

# 顶部品牌条
d.rectangle([0, 0, W, 8], fill=WALL)

y = 74
d.text((72, y), "艺豪别墅", font=f(font_b, 46), fill=INK)
d.text((72 + 4 * 46 + 14, y + 16), "驻马店自建房", font=f(font_r, 24), fill=WALL)

y += 92
d.text((72, y), "驻马店农村自建房，", font=f(font_b, 52), fill=INK)
y += 70
d.text((72, y), "主体做扎实", font=f(font_b, 52), fill=INK)

y += 88
d.text((72, y), "45 套实打实的自有施工案例 · 驻马店及周边逐年可查", font=f(font_r, 25), fill=INK2)

y += 48
d.text((72, y), "砖混 / 框架 / 全现浇 / 免拆模板全现浇 / 框剪", font=f(font_r, 21), fill=INK2)

# 底部信息条
bar_h = 74
d.rectangle([0, H - bar_h, W, H], fill=INK)
d.text((72, H - bar_h + 24), "电话微信同号 15516672177", font=f(font_b, 27), fill=(255, 255, 255))
d.text((W - 300, H - bar_h + 26), "www.ncbs.top", font=f(font_r, 23), fill=GOLD)

img.save(OUT, "JPEG", quality=88, optimize=True, progressive=True)
print("生成:", OUT, os.path.getsize(OUT), "bytes", img.size)
