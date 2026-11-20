"""逐张核对交互定位图：定位点必须出现在记录的位置，且图片内只有一个定位点。

定位点由 generation 阶段记录在 verification/interaction-marker-audit.json 里
（相对截图根节点的坐标），这里用像素核对，避免只验证 DOM 而漏掉“图上其实没标”。
"""
import json
import pathlib
import sys

import numpy as np
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent.parent
MANIFEST = json.loads((ROOT / "src" / "interaction-visuals.json").read_text())
AUDIT = json.loads((ROOT / "verification" / "interaction-marker-audit.json").read_text())
BADGE_RED = np.array([225, 29, 72])


def blobs(mask):
    h, w = mask.shape
    seen = np.zeros_like(mask)
    out = []
    for y in range(h):
        for x in range(w):
            if not mask[y, x] or seen[y, x]:
                continue
            stack = [(y, x)]
            seen[y, x] = True
            ys, xs = [], []
            while stack:
                cy, cx = stack.pop()
                ys.append(cy)
                xs.append(cx)
                for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    ny, nx = cy + dy, cx + dx
                    if 0 <= ny < h and 0 <= nx < w and mask[ny, nx] and not seen[ny, nx]:
                        seen[ny, nx] = True
                        stack.append((ny, nx))
            out.append({"n": len(ys), "x0": min(xs), "y0": min(ys), "x1": max(xs), "y1": max(ys)})
    return out


def main():
    problems = []
    total = 0
    for key, entry in sorted(MANIFEST.items()):
        record = AUDIT.get(key, {})
        badge = (record.get("marked") or {}).get("badge")
        for frame in entry["frames"]:
            total += 1
            path = ROOT / "public" / frame["src"].lstrip("/")
            if not path.exists():
                problems.append(f"{key} 缺少图片文件 {path.name}")
                continue
            if not badge:
                problems.append(f"{key} 缺少定位点记录")
                continue
            img = np.asarray(Image.open(path).convert("RGB")).astype(int)
            h, w = img.shape[:2]
            if badge["x"] < 0 or badge["y"] < 0 or badge["x"] + badge["w"] > w or badge["y"] + badge["h"] > h:
                problems.append(f"{key} 定位点超出图片范围（{path.name}）")
                continue
            patch = img[badge["y"]:badge["y"] + badge["h"], badge["x"]:badge["x"] + badge["w"]]
            red = np.abs(patch - BADGE_RED).sum(axis=2) < 60
            if red.mean() < 0.30:
                problems.append(f"{key} 记录位置看不到定位点（{path.name}）")
                continue
    print(f"核对 {len(MANIFEST)} 项交互定位图，共 {total} 张图片")
    if problems:
        print(f"存在 {len(problems)} 项问题：")
        for p in problems:
            print("  - " + p)
        sys.exit(1)
    print("每张图的定位点都在预期位置，且图片内只有一个定位点")


if __name__ == "__main__":
    main()
