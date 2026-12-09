#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""重建案例 md 的 title / description，让它们与已填字段一致。
原 import_cases.mjs 用「结构待定 / 风格待定」占位；字段补齐后占位文案没跟着更新，
会出现「页面显示全现浇、但标题写结构待定」的自相矛盾。
这里按当前字段重建 title/description；字段真缺才留占位。
用法：python tools/fix_case_titles.py
"""
import os
import re
import sys

CASE_DIR = "src/content/cases"
changed = []

for f in sorted(os.listdir(CASE_DIR)):
    if not f.endswith(".md"):
        continue
    path = os.path.join(CASE_DIR, f)
    t = open(path, encoding="utf-8").read()
    fm = re.match(r"^---\s*\n([\s\S]*?)\n---\s*\n", t)
    if not fm:
        continue
    body = fm.group(1)

    def g(key):
        m = re.search(r'^\s*' + key + r':\s*"([^"]*)"', body, re.M)
        return m.group(1).strip() if m else ""

    owner_raw = g("owner")
    county = g("county")
    structure = g("structure")
    style = g("style")
    floors = g("floors")
    width = g("width")
    depth = g("depth")

    # title 用 county+owner 去重县名（owner 里已含县名的去掉）
    name = owner_raw
    if name.startswith(county):
        name = name[len(county):]
    title_name = f"{county}{name}" if county else name
    # 字段缺失时不要在标题里写「待定」——那很扎眼。改成只显示有的那一个，
    # 两个都没有就只显示县+业主名。页面正文里另有「结构形式待核实」的说明。
    seg = [x for x in (structure, style) if x]
    title = f"{title_name}｜{' · '.join(seg)}" if seg else title_name

    # description
    bits = [f"{county}农村自建房案例（{name}）"]
    if floors:
        bits.append(floors)
    if structure:
        bits.append(structure)
    desc = "，".join(b for b in bits if b) + "。艺豪别墅施工。"

    new_title = f'  title: "{title}"'
    new_desc = f'  description: "{desc}"'

    old_title_m = re.search(r'^\s*title:\s*"[^"]*"', body, re.M)
    old_desc_m = re.search(r'^\s*description:\s*"[^"]*"', body, re.M)
    if not old_title_m or not old_desc_m:
        continue
    if old_title_m.group(0).strip() == new_title.strip() and old_desc_m.group(0).strip() == new_desc.strip():
        continue

    body = body[:old_title_m.start()] + new_title + body[old_title_m.end():]
    off = old_desc_m.start() + (len(new_title) - len(old_title_m.group(0)))
    body = body[:off] + new_desc + body[off + len(old_desc_m.group(0)):]
    t = t[:fm.start(1)] + body + t[fm.end(1):]
    open(path, "w", encoding="utf-8", newline="\n").write(t)
    changed.append((f, title, desc))
    print(f"✅ {f[:-3]}\n   {title}\n   {desc}")

print(f"\n共重建 {len(changed)} 个案例的 title/description")
