#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""从腾讯文档《施工案例-艺豪别墅》正文提取案例字段，并匹配到本地案例文件。

★ 关键结构（踩过的坑）：
  文档里有两种「案例名」：
    A. 真正的案例标题 —— 后面紧跟「工程概况」再跟字段行
    B. 年份清单里的名字 —— 如「上蔡孟赵孟总」「张楼张总张彦勇」，
       它们只是年份列表的条目，后面跟的是**下一个**案例的字段块
  如果不区分，会把下一个案例的字段错挂到 B 类名字上（已实测串过一次：
  「上蔡孟赵孟总」和「诸市崔庄刘总」拿到同一组 16.7/10.2 全现浇新中式）。
  → 所以：**只有紧跟在「工程概况」之前的那个非空行，才是案例标题。**

只取文档里明确写着的值；缺失留空（不猜、不推）。
"""
import json
import os
import re
import sys

SRC, OUT, CASE_DIR = sys.argv[1], sys.argv[2], sys.argv[3]
d = json.load(open(SRC, encoding="utf-8"))
content = d["MRLCqMIquEyA"]["content"]

clean = re.sub(r"HYPERLINK\s+\S+\s+normalLink\s+\\tdkey.*?\\tdlt\s+inline\s+\S+", " ", content)
clean = re.sub(r"\\tdkey|\\tdfe|\\tdfu|\\tdlt|\\tdlf|\\tdsub|\\tdnorm", " ", clean)
clean = re.sub(r"https?://\S+", " ", clean)
raw = [l.strip() for l in clean.split("\n") if l.strip()]

F_WIDTH = re.compile(r"^面宽[：:]\s*([\d.]+)\s*m?")
F_DEPTH = re.compile(r"^进深[：:]\s*([\d.]+)\s*m?")
F_BOTH = re.compile(
    r"^面宽[：:]\s*(?:进深[：:]?\s*)?([\d.]+)\s*m?[，,]\s*(?:进深[：:]?\s*)?([\d.]+)\s*m?"
)
F_STRUCT = re.compile(r"^结构形式[：:]\s*(\S+)")
F_STYLE = re.compile(r"^风格[：:]\s*(\S+)")
F_LAYOUT = re.compile(r"^布置[：:]\s*(.+)$")
F_FEAT = re.compile(r"^特点[：:]\s*(.+)$")
ANY_FIELD = re.compile(r"^(面宽|进深|结构形式|风格|布置|特点)[：:]")
SKIP_PREFIX = ("工程概况", "效果图", "施工过程：", "平面图", "基础", "主体", "完成",
               "方案", "报价表", "基础 ", "主体 ", "完成 ")

# ① 先按「工程概况」定位每个字段块的起点
blocks = []
i = 0
while i < len(raw):
    l = re.sub(r"^[0-9a-zA-Z]\.\s*", "", raw[i]).strip()
    if l == "工程概况":
        # 往上找最近的非空非字段行 → 那就是案例标题
        title = None
        for j in range(i - 1, max(-1, i - 6), -1):
            cand = re.sub(r"^[0-9a-zA-Z]\.\s*", "", raw[j]).strip()
            if not cand or ANY_FIELD.match(cand) or cand.startswith(SKIP_PREFIX):
                continue
            if re.match(r"^\d{4}$", cand):
                continue
            title = cand
            break
        if title is None:
            i += 1
            continue
        # 收集字段行（直到下一个「工程概况」或明显的新标题）
        fields = {}
        k = i + 1
        while k < len(raw):
            fl = re.sub(r"^[0-9a-zA-Z]\.\s*", "", raw[k]).strip()
            if fl == "工程概况":
                break
            m = F_BOTH.match(fl)
            if m:
                fields.setdefault("width", m.group(1)); fields.setdefault("depth", m.group(2)); k += 1; continue
            m = F_WIDTH.match(fl)
            if m and not ANY_FIELD.match(fl[3:]):
                fields.setdefault("width", m.group(1)); k += 1; continue
            m = F_DEPTH.match(fl)
            if m and not ANY_FIELD.match(fl[3:]):
                fields.setdefault("depth", m.group(1)); k += 1; continue
            hit = False
            for key, rx in (("structure", F_STRUCT), ("style", F_STYLE),
                            ("layout", F_LAYOUT), ("features", F_FEAT)):
                mm = rx.match(fl)
                if mm:
                    fields.setdefault(key, mm.group(1).strip().rstrip("，,。 ")); hit = True; break
            if hit:
                k += 1; continue
            if ANY_FIELD.match(fl) or fl.startswith(SKIP_PREFIX):
                k += 1; continue
            # 遇到别的标题行 → 收工
            break
        blocks.append({"title": title, **fields})
        i = k
        continue
    i += 1

blocks = [b for b in blocks if b.get("width") or b.get("depth") or b.get("structure")]
print(f"提取到 {len(blocks)} 个有完整字段的案例块（按「工程概况」锚定，不会串）\n")

local = []
for f in sorted(os.listdir(CASE_DIR)):
    if not f.endswith(".md"):
        continue
    t = open(os.path.join(CASE_DIR, f), encoding="utf-8").read()
    g = lambda k: (re.search(r'^\s*' + k + r':\s*"?([^"\n]*)"?', t, re.M).group(1).strip()
                   if re.search(r'^\s*' + k + r':\s*"?([^"\n]*)"?', t, re.M) else "")
    local.append({"file": f[:-3], "owner": g("owner"), "county": g("county"), "place": g("place"),
                  "width": g("width"), "depth": g("depth"), "structure": g("structure"),
                  "style": g("style"), "layout": g("layout"), "year": g("year")})

def norm(s):
    return re.sub(r"[^一-鿿A-Za-z0-9]", "", s or "")

filled = []
for L in local:
    if L["width"] and L["depth"]:
        continue
    key = norm(L["owner"])
    if len(key) < 3:
        continue
    hit = None
    for b in blocks:
        bt = norm(b["title"])
        if len(bt) < 3:
            continue
        # 只认互相包含的强匹配（曾用弱匹配把「遂平和兴杜总」错配到「和兴丁庄吴总」）
        if key in bt or bt in key:
            hit = b; break
    if hit:
        filled.append({**L, "from_title": hit["title"], "new_width": hit.get("width"),
                       "new_depth": hit.get("depth"), "new_structure": hit.get("structure"),
                       "new_style": hit.get("style"), "new_layout": hit.get("layout"),
                       "new_features": hit.get("features")})

print(f"可从文档补齐的本地案例：{len(filled)}\n")
for f in filled:
    add = []
    if f["new_width"] and not f["width"]: add.append("width")
    if f["new_depth"] and not f["depth"]: add.append("depth")
    if f["new_structure"] and not f["structure"]: add.append("structure")
    if f["new_style"] and not f["style"]: add.append("style")
    if f["new_layout"] and not f["layout"]: add.append("layout")
    print(f"  {f['file'][:26]:28s} ← {f['from_title'][:20]:22s} 补: {','.join(add) if add else '（无新增）'}")

json.dump(filled, open(OUT, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("\n->", OUT)
