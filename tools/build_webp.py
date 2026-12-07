#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""图片瘦身管线：jpg → webp（1200px），并保留 jpg 兜底。
为什么做：
1) 性能：站点在 3Mbps 带宽的机器上，图片是首屏主要瓶颈（实测首页图片 1.6MB）
2) 部署：dist 体积直接决定上传分片数，WebP 后可省约 60%
产出：public/img/**/*.webp（保留原 jpg 不删，<picture> 里做兜底）
"""
import os

from PIL import Image

ROOT = "E:/code/yihao-villa-site/public/img"
MAX_W = 1200
QUALITY = 80

total_jpg = total_webp = 0
count = 0

for dirpath, _dirs, files in os.walk(ROOT):
    for f in files:
        if not f.lower().endswith(".jpg"):
            continue
        src = os.path.join(dirpath, f)
        out = os.path.join(dirpath, f[:-4] + ".webp")
        try:
            im = Image.open(src).convert("RGB")
        except Exception as e:
            print(f"跳过 {f}: {e}")
            continue
        # 小于 1200px 的不缩放，但也要转（省体积）
        if im.width > MAX_W:
            im = im.resize((MAX_W, round(im.height * MAX_W / im.width)), Image.LANCZOS)
        im.save(out, "WEBP", quality=QUALITY, method=6)
        jb = os.path.getsize(src)
        wb = os.path.getsize(out)
        total_jpg += jb
        total_webp += wb
        count += 1
        print(f"{f[:44]:46s} {jb//1024:5d}KB → {wb//1024:5d}KB")

print(f"\n共 {count} 张：jpg {total_jpg//1024}KB → webp {total_webp//1024}KB "
      f"(省 {(1 - total_webp/max(total_jpg,1))*100:.0f}%)")
