#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""把从腾讯文档提取的字段落库到本地案例 md。
只写「文档里明确有、本地为空」的字段；已有值不覆盖（避免用旧文档覆盖新核对结果）。
用法：python tools/apply_case_fields.py <filled.json>
"""
import json
import os
import re
import sys

SRC = sys.argv[1]
CASE_DIR = "src/content/cases"
filled = json.load(open(SRC, encoding="utf-8"))

changed = []
for x in filled:
    path = os.path.join(CASE_DIR, x["file"] + ".md")
    if not os.path.exists(path):
        print(f"跳过（文件不存在）: {x['file']}")
        continue
    t = open(path, encoding="utf-8").read()

    # 只补本地为空的字段
    def cur(k):
        m = re.search(r'^\s*' + k + r':\s*"?([^"\n]*)"?', t, re.M)
        return (m.group(1).strip() if m else "")

    adds = []
    for key, val in (("width", x.get("new_width")), ("depth", x.get("new_depth")),
                     ("structure", x.get("new_structure")), ("style", x.get("new_style")),
                     ("layout", x.get("new_layout")), ("features", x.get("new_features"))):
        if not val:
            continue
        if cur(key):                       # 已有值 → 不覆盖
            continue
        if key == "features":
            new_line = f'  features: ["{val}"]'
        else:
            new_line = f'  {key}: "{val}"'
        # 插到 front matter 末尾（--- 之前）
        m = re.search(r"^---\s*$", t, re.M)
        idx = t.find("\n---", m.end())
        if idx < 0:
            print(f"跳过（front matter 异常）: {x['file']}")
            continue
        t = t[:idx] + "\n" + new_line + t[idx:]
        adds.append(f"{key}={val}")

    if adds:
        open(path, "w", encoding="utf-8", newline="\n").write(t)
        changed.append((x["file"], adds))
        print(f"✅ {x['file']}: {', '.join(adds)}")
    else:
        print(f"—  {x['file']}: 无新增字段")

print(f"\n共更新 {len(changed)} 个案例文件")
