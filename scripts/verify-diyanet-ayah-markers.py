"""Read-only verification of the existing Diyanet image medallions.

Development dependencies: numpy, Pillow, scipy. Emits pixel bounds only; no OCR,
Quran text, source image editing, or personal storage access. A candidate is NOT
accepted until build-diyanet-ayah-markers.mjs checks every page count/address.
"""
import json
import sys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage

root = Path(__file__).resolve().parents[1]
index = json.loads((root / 'src/utils/diyanetPageIndex.json').read_text())
pages = [int(arg) for arg in sys.argv[1:]] or list(range(2, 607))
for page in pages:
    filename = root / f'public/mushaf/diyanet-webp/page-{page:03d}.webp'
    a = np.asarray(Image.open(filename).convert('RGB')).astype(np.int16)
    assert a.shape == (1625, 1123, 3), f"Image dimensions changed: {page}"
    r, g, b = a[:, :, 0], a[:, :, 1], a[:, :, 2]
    mask = (r > 85) & (r < 200) & (g > 65) & (g < 180) & (b > 30) & (b < 150) & (r-g > 5) & (r-g < 40) & (g-b > 12) & (g-b < 55)
    mask[:100, :] = False
    mask[-100:, :] = False
    mask[:, :120] = False
    mask[:, -120:] = False
    labels, count = ndimage.label(mask, structure=np.ones((3, 3)))
    sizes = np.bincount(labels.ravel())
    candidates = []
    for i, box in enumerate(ndimage.find_objects(labels), 1):
        if box is None:
            continue
        y, x = box
        width, height = x.stop-x.start, y.stop-y.start
        area = int(sizes[i])
        if 18 <= width <= 65 and 18 <= height <= 65 and 200 <= area <= 2600 and .4 <= width / height <= 1.8 and area / (width*height) >= .28:
            if page in (2, 3) and not (240 <= x.start <= 850 and 550 <= y.start <= 1120 and 30 <= width <= 40 and 30 <= height <= 40 and 740 <= area <= 850):
                continue
            candidates.append([x.start, y.start, width, height, area])
    rows = []
    for box in sorted(candidates, key=lambda box: box[1] + box[3]/2):
        center = box[1] + box[3]/2
        if not rows or center - np.median([b[1] + b[3]/2 for b in rows[-1]]) > 20:
            rows.append([])
        rows[-1].append(box)
    candidates = [box for line in rows for box in sorted(line, key=lambda box: -box[0])]
    row = index['pages'][page - index['imageOffset']]
    print(json.dumps({'page': page, 'expected': row[5], 'found': len(candidates), 'boxes': candidates}), flush=True)
