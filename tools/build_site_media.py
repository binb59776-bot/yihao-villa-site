# -*- coding: utf-8 -*-
"""
tools/build_site_media.py — 把外部素材压成网站用图，并生成两份图片清单。

来源（均为本司自有素材，2026-12-11 整理）：
  1. 设计效果图：腾讯文档《施工案例-艺豪别墅》各户「效果图」栏，共 43 户 165 张
  2. 工地过程照：百度网盘 /01-villa别墅（西平皮庄李府 2022-03~04；另有两张 2022-11 基础航拍，不对应具体某一户）
  3. 工序照：本机项目视频抽帧（上蔡孟赵孟总 2026-10、平舆杨埠李总 2026-08）
  4. 门楼：本机 F:/video+Img/大门现浇门楼

隐私口径：上站的工地照只取「无门牌、无人脸、无车牌」的；完工照与带门牌的照片只在微信里发。
用法：D:/anaconda3/python.exe tools/build_site_media.py <素材工作目录>
"""
import json, os, re, sys, subprocess, shutil
from PIL import Image

Image.MAX_IMAGE_PIXELS = None
REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = sys.argv[1] if len(sys.argv) > 1 else r"E:\code\_tmp\yihao_media"
IMG = os.path.join(REPO, "public", "img")
FFMPEG = r"D:\anaconda3\Library\bin\ffmpeg.exe"
slug_table = json.load(open(os.path.join(REPO, "src", "data", "case-slug.json"), encoding="utf-8"))
made = []

def norm(s):
    return re.sub(r"[\d\.\s\-_（）()、,，;；]", "", s)

def save(im, rel, widths=((720, "jpg"), (720, "webp"), (1200, "jpg"), (1200, "webp")), box=None):
    """rel 不带宽度与扩展名，如 cases/xxx-render-1。每张图输出 720/1200 两档、jpg/webp 两种格式。"""
    im = im.convert("RGB")
    if box:
        im = im.crop(box)
    for w, ext in widths:
        if w > im.size[0]:
            w = im.size[0]
        out = im.resize((w, round(im.size[1] * w / im.size[0])), Image.LANCZOS) if w != im.size[0] else im
        p = os.path.join(IMG, f"{rel}-{w}.{ext}")
        os.makedirs(os.path.dirname(p), exist_ok=True)
        out.save(p, quality=(76 if ext == "jpg" else 72), **({"method": 6} if ext == "webp" else {}))
        made.append(os.path.relpath(p, os.path.join(REPO, "public")))
    # 返回 (缩略图, 大图) 的实际落盘路径。小图不会被放大，文件名里的宽度以实际落盘为准，
    # 调用方不能用 "-1200" 拼接（2026-12-11 竖图实际是 1080，拼出来就是破图）。
    return f"{rel}-720.jpg", made[-1], im.size

def load(p):
    im = Image.open(p)
    im = ImageOps_exif(im)
    return im

def ImageOps_exif(im):
    try:
        from PIL import ImageOps
        return ImageOps.exif_transpose(im)
    except Exception:
        return im

# ---------- 1. 设计效果图 ----------
renders = json.load(open(os.path.join(SRC, "renders_by_case.json"), encoding="utf-8"))
cases = [f[:-3] for f in os.listdir(os.path.join(REPO, "src", "content", "cases")) if f.endswith(".md")]
render_map, unmatched = {}, []
for doc_name, files in renders.items():
    key = norm(re.sub(r"^\d+\.", "", doc_name))
    hit = [c for c in cases if key in norm(c) or (len(key) >= 5 and norm(c).endswith(key))]
    if len(hit) != 1:
        # 文档名与档案名写法不一致时按「姓氏 + 县」兜底匹配一次，仍多义就不收
        hit = [c for c in cases if key[-2:] in norm(c) and key[:2] in norm(c)] if len(hit) == 0 else hit[:1]
    if not hit:
        unmatched.append(doc_name); continue
    c = sorted(hit)[0]
    slug = slug_table.get(c)
    if not slug:
        unmatched.append(doc_name); continue
    out = []
    for i, f in enumerate(files[:3], 1):
        rel = f"cases/{slug}-render-{i}"
        # 第一张放大图（详情页首图），其余只出 720 一档：服务器带宽 3Mbps，图多了会拖慢整站
        _, big, _ = save(load(f), rel, widths=((720, "jpg"), (720, "webp")) if i > 1 else ((720, "jpg"), (720, "webp"), (1200, "webp")))
        out.append(big)
    render_map[c] = out

# 档案 md 自带 photos 的户：腾讯文档没收录时，用档案里的本户效果图补上。
# 不补的后果：详情页没有「本户设计效果图」，只能拿同风格示意图（别人的房子）顶上，
# 并且相关推荐里另一户同姓业主的图会看起来像本户 —— 2026-12-11 西平皮庄李总就是这种情况。
for c in cases:
    if c in render_map:
        continue
    slug = slug_table.get(c)
    if not slug:
        continue
    txt = open(os.path.join(REPO, "src", "content", "cases", c + ".md"), encoding="utf-8").read()
    paths = []
    for line in txt.splitlines():
        if line.strip().startswith("photos:"):
            v = line.split(":", 1)[1].strip()
            if v.startswith("[") and v.endswith("]"):
                paths = [x.strip().strip('"\'') for x in v[1:-1].split(",") if x.strip()]
            break
    out = []
    for i, p in enumerate(paths[:3], 1):
        src = os.path.join(IMG, p)
        if not os.path.exists(src):
            continue
        rel = f"cases/{slug}-render-{i}"
        _, big, _ = save(load(src), rel, widths=((720, "jpg"), (720, "webp"), (1200, "webp")))
        out.append(big)
    if out:
        render_map[c] = out

# ---------- 2. 工地过程照 ----------
ND = os.path.join(SRC, "netdisk", "06西平皮庄李府")
# 公共航拍文件夹里的两张基础航拍（2022-11-30）：画面以基槽和基础钢筋为主体，对不上具体是哪一户，只用于工艺页和关于页
CHEN = os.path.join(SRC, "netdisk", "0航拍大疆拍摄", "dji_fly_20221130_145830_85_1669791522549_photo_optimized.jpg")
PICK = os.path.join(SRC, "pick")
def pz(name):
    return os.path.join(ND, name)
def fr(name):
    return os.path.join(PICK, name + ".jpg")

# (来源文件, 图下标注, 是否裁掉左下角手机水印)
SITE = {
    "西平-西平皮庄李总": [
        (pz("IMG_20220323_103917.jpg"), "2022年3月23日 · 基槽开挖成形"),
        (pz("IMG_20220323_174205.jpg"), "2022年3月23日 · 槽底放线，核对轴线与标高"),
        (pz("moza_20220328_072646.jpg"), "2022年3月28日 · 基础钢筋与模板绑扎完成，等待验收"),
        (pz("IMG_20220327_171527.jpg"), "2022年3月27日 · 基础钢筋绑扎"),
        (pz("moza_20220323_180740.jpg"), "2022年3月23日 · 基础混凝土浇筑"),
        (pz("moza_20220323_180744.jpg"), "2022年3月23日 · 基础浇筑后（航拍）"),
        (pz("IMG_20220422_093236.jpg"), "2022年4月22日 · 砌体施工"),
        (pz("IMG_20220426_090631.jpg"), "2022年4月26日 · 构造柱钢筋与砌体连接"),
    ],
    "上蔡-上蔡孟赵孟总": [
        (fr("mz_zhuti_a"), "2026年10月 · 主体结构完成，外墙未装饰"),
        (fr("mz_zhuti_b"), "2026年10月 · 主体结构与门窗洞口"),
        (fr("mz_zhuti_c"), "2026年10月 · 构造柱钢筋与砌体"),
        (fr("mz_wujia_c"), "2026年10月 · 屋面钢屋架安装"),
    ],
    "平舆-平舆杨埠李总": [
        (fr("yl_waiqiang_d"), "2026年8月 · 外墙真石漆与线条"),
        (fr("yl_e1"), "2026年8月 · 外墙装饰与壁柱"),
        (fr("yl_g1"), "2026年8月 · 外墙浮雕与栏杆"),
        (fr("yl_h1"), "2026年8月 · 阳台栏杆与外墙线条"),
    ],
}
site_map = {}
for c, items in SITE.items():
    slug = slug_table[c]
    lst = []
    for i, (f, cap) in enumerate(items, 1):
        rel = f"cases/{slug}-site-{i}"
        im = load(f)
        box = None
        if f.endswith("092016.jpg"):                      # 左下角带手机水印，裁掉底部一条
            box = (0, 0, im.size[0], int(im.size[1] * 0.93))
        thumb, big, _ = save(im, rel, widths=((720, "jpg"), (720, "webp"), (1200, "jpg"), (1200, "webp")), box=box)
        lst.append({"src": big, "thumb": thumb, "caption": cap})
    site_map[c] = lst

# ---------- 3. 工艺页七道工序照 ----------
PROC = [
    ("p1", pz("IMG_20220323_103917.jpg"), "基槽开挖成形", "2022年3月 · 西平"),
    ("p2", pz("moza_20220328_072646.jpg"), "基础钢筋与模板", "2022年3月 · 西平"),
    ("p3", fr("mz_zhuti_a"), "主体结构完成", "2026年10月 · 上蔡"),
    ("p4", pz("IMG_20220426_090631.jpg"), "构造柱钢筋与砌体", "2022年4月 · 西平"),
    ("p5", pz("IMG_20220422_093236.jpg"), "砌体施工", "2022年4月 · 西平"),
    ("p6", fr("mz_wujia_c"), "屋面钢屋架", "2026年10月 · 上蔡"),
    ("p7", fr("yl_h1"), "外墙真石漆与线条", "2026年8月 · 平舆"),
]
proc_list = []
for key, f, cap, when in PROC:
    rel = f"process/{key}"
    save(load(f), rel)
    proc_list.append({"src": rel + "-720.jpg", "caption": cap, "when": when})

# ---------- 4. 关于页航拍横幅 ----------
im = load(CHEN)
h = int(im.size[0] * 0.46)
save(im, "site/about-aerial", widths=((1280, "jpg"), (1280, "webp"), (1600, "jpg"), (1600, "webp")),
     box=(0, max(0, (im.size[1] - h) // 2), im.size[0], max(0, (im.size[1] - h) // 2) + h))

# ---------- 5. 门楼 ----------
ML = r"F:\video+Img\大门现浇门楼"
MLX = r"F:\video+Img\现浇门楼视频素材"
menlou = []
for key, f, cap in [
    ("g1", os.path.join(ML, "微信图片_20260705160313_126_308.jpg"), "现浇门楼主体完成，清水面"),
    ("g2", os.path.join(ML, "微信图片_20261014095313_367_308.jpg"), "现浇门楼立柱与门帽"),
    ("g3", os.path.join(ML, "微信图片_20261014095326_371_308.jpg"), "现浇门楼门帽檐口"),
]:
    rel = f"menlou/{key}"
    thumb, big, _ = save(load(f), rel)
    menlou.append({"src": big, "thumb": thumb, "caption": cap, "kind": "photo"})
for key, f, cap in [
    ("r1", os.path.join(ML, "门楼效果图-咖色水包砂.jpg"), "咖色水包砂 · 效果图"),
    ("r2", os.path.join(ML, "门楼成品效果图-檐口跳棕.jpg"), "檐口跳棕 · 效果图"),
    ("r3", os.path.join(MLX, "2026-12-04_新门楼效果图_方案A米白咖线.jpg"), "米白咖线 · 效果图"),
    ("r4", os.path.join(MLX, "2026-12-04_新门楼效果图_方案C新中式围墙楼体外装.jpg"), "新中式围墙 · 效果图"),
]:
    rel = f"menlou/{key}"
    thumb, big, _ = save(load(f), rel)
    menlou.append({"src": big, "thumb": thumb, "caption": cap, "kind": "render"})

# ---------- 6. 两条短视频（点击才加载，单条 2MB 以内） ----------
VM = os.path.join(REPO, "public", "media")
os.makedirs(VM, exist_ok=True)
clips = {
    "上蔡-上蔡孟赵孟总": (r"F:\video+Img\项目视频\上蔡孟赵孟总\c487dd53de316c680647c1f0b964856c.mp4", 12),
    "平舆-平舆杨埠李总": (r"F:\video+Img\项目视频\平舆杨埠李总\0e2600749f136cbb71bac7e4d980ef32.mp4", 5),
}
clip_map = {}
for c, (f, dur) in clips.items():
    if not os.path.exists(f):
        continue
    slug = slug_table[c]
    out = os.path.join(VM, f"{slug}.mp4")
    subprocess.run([FFMPEG, "-y", "-loglevel", "error", "-i", f, "-t", str(dur), "-an", "-vf", "scale=720:-2",
                    "-c:v", "libx264", "-crf", "30", "-preset", "veryfast", "-movflags", "+faststart", out], check=False)
    if os.path.exists(out) and os.path.getsize(out) < 2_500_000:
        poster = os.path.join(IMG, "cases", f"{slug}-clip.jpg")
        subprocess.run([FFMPEG, "-y", "-loglevel", "error", "-ss", "1", "-i", f, "-frames:v", "1", "-q:v", "4", poster], check=False)
        clip_map[c] = {"src": f"/media/{slug}.mp4", "poster": f"/img/cases/{slug}-clip.jpg",
                       "size": round(os.path.getsize(out) / 1e6, 1), "dur": dur}

# save() 返回的是相对 public 目录的 Windows 路径（img\cases\...），页面侧统一按
# 「相对 public/img、正斜杠」读取。写清单前归一，否则整站图片都会 404。
def clean(p):
    return re.sub(r"^img/", "", p.replace("\\", "/"))

for k in render_map:
    render_map[k] = [clean(p) for p in render_map[k]]
for k in site_map:
    for ph in site_map[k]:
        ph["src"] = clean(ph["src"])
        ph["thumb"] = clean(ph["thumb"])
for ph in proc_list:
    ph["src"] = clean(ph["src"])
for m in menlou:
    m["src"] = clean(m["src"])
    m["thumb"] = clean(m["thumb"])

json.dump(render_map, open(os.path.join(REPO, "src", "data", "case-renders.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
json.dump(site_map, open(os.path.join(REPO, "src", "data", "case-site.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
json.dump({"process": proc_list, "menlou": menlou}, open(os.path.join(REPO, "src", "data", "site-media.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
json.dump(clip_map, open(os.path.join(REPO, "src", "data", "case-clips.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("图片文件", len(made), "个；有效果图的案例", len(render_map), "户；有过程照的案例", len(site_map), "户；短视频", len(clip_map), "条")
print("未匹配到档案的文档户数：", unmatched)
total = sum(os.path.getsize(os.path.join(REPO, "public", p)) for p in made)
print("新增图片体积合计 %.1f MB" % (total / 1e6))
