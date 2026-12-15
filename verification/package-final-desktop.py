import os, zipfile
from pathlib import Path
src = Path(r'C:\Users\QHYS0196\Documents\ChatGPT\耗材管理交易平台')
dst = Path(r'C:\Users\QHYS0196\Desktop\汇元包装耗材平台_最终版_20261120.zip')
tmp = dst.with_name(dst.name + '.tmp')
exclude_dirs = {'.git', 'node_modules', 'dist-demo', 'edge-profile', 'output'}
exclude_names = {'001', '{for(const', '$null'}
if tmp.exists():
    tmp.unlink()
files = []
for root, dirs, names in os.walk(src):
    rel_root = Path(root).relative_to(src)
    dirs[:] = [d for d in dirs if d not in exclude_dirs and not (rel_root == Path('verification') and d == 'edge-profile')]
    for name in names:
        if name in exclude_names or name.lower().endswith('.zip'):
            continue
        p = Path(root) / name
        rel = p.relative_to(src)
        files.append((p, rel.as_posix()))
with zipfile.ZipFile(tmp, 'w', compression=zipfile.ZIP_DEFLATED, compresslevel=6) as z:
    for i, (p, rel) in enumerate(files, 1):
        z.write(p, rel)
        if i % 100 == 0:
            print(f'packed {i}/{len(files)}')
os.replace(tmp, dst)
print({'target': str(dst), 'files': len(files), 'bytes': dst.stat().st_size})