#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""把 villa 盘的效果图压缩进 public/img/styles/，建立「风格 → 示意图」映射。
用途：56 个案例页里只有 3 户有专属效果图，其余 53 户详情页首屏是纯文字，
观感弱。用「同风格示意图」占位（明确标注非本户）比留白更可信也更完整。
输出：public/img/styles/<slug>.jpg（1600px）+ style-images.json 映射表
"""
import json
import os
import shutil

from PIL import Image

VILLA = "E:/艺豪别墅villa/销售素材/效果图"
OUT = "E:/code/yihao-villa-site/public/img/styles"
MAP_OUT = "E:/code/yihao-villa-site/src/data/style-images.json"

# 源文件 → 风格 slug。认领依据：文件名标注 + 站内既有归类。
# 只用能确定风格的；无法判断的不硬塞（宁缺勿错，闸门会查）。
SOURCES = {
    "xinzhongshi": ["2-029新中式16x10.jpg", "2-042新中式16x13.jpg"],
    "jianou": ["2-020简欧12.79x13.46.jpg"],
    "oushi": ["上蔡张总别墅2(1).jpg"],
    "xiandai": ["ts2(1).jpg"],
    "xibanya": ["效果图.jpg"],
}

TARGET_W = 1600
QUALITY = 82


def process(src_path, out_path):
    im = Image.open(src_path).convert("RGB")
    if im.width > TARGET_W:
        h = round(im.height * TARGET_W / im.width)
        im = im.resize((TARGET_W, h), Image.LANCZOS)
    # 剥掉可能存在的 EXIF/GPS（上线素材铁律）
    im.save(out_path, "JPEG", quality=QUALITY, optimize=True, progressive=True)
    return im.size


def main():
    os.makedirs(OUT, exist_ok=True)
    mapping = {}
    for slug, names in SOURCES.items():
        for i, name in enumerate(names):
            src = os.path.join(VILLA, name)
            if not os.path.exists(src):
                print(f"跳过（不存在）: {name}")
                continue
            suffix = "" if i == 0 else f"-{i + 1}"
            out = os.path.join(OUT, f"{slug}{suffix}.jpg")
            size = process(src, out)
            kb = os.path.getsize(out) // 1024
            mapping.setdefault(slug, []).append(f"styles/{slug}{suffix}.jpg")
            print(f"✅ {slug}{suffix}.jpg  {size[0]}x{size[1]}  {kb}KB")

    with open(MAP_OUT, "w", encoding="utf-8") as f:
        json.dump(mapping, f, ensure_ascii=False, indent=2)
    print(f"\n写入映射表: {MAP_OUT}")
    for k, v in mapping.items():
        print(f"  {k}: {len(v)} 张")


if __name__ == "__main__":
    main()
