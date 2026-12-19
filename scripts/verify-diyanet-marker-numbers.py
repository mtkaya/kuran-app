"""Numeric-only visual similarity check against manually reviewed medallions.

Not an OCR confidence score or a Quran text correctness check. All non-matches
must be reviewed separately; never silently accept predicted alternative labels.
Development dependencies: numpy, Pillow. Does not write image or corpus files.
"""
import json
from pathlib import Path
import numpy as np
from PIL import Image

root = Path(__file__).resolve().parents[1]
data = json.loads((root / 'src/utils/diyanetAyahMarkers.json').read_text())
entries = []
for page in data['pages']:
    image = np.asarray(Image.open(root / f"public/mushaf/diyanet-webp/page-{page['page']:03d}.webp").convert('RGB'))
    for surah, ayah, x, y, width, height in page['markers']:
        crop = image[y:y+height, x:x+width, :]
        yy, xx = np.ogrid[:height, :width]
        circle = ((xx-(width-1)/2)/(width/2-4))**2 + ((yy-(height-1)/2)/(height/2-4))**2 < 1
        mask = (crop[:, :, 0] < 85) & (crop[:, :, 1] < 85) & circle
        ys, xs = np.nonzero(mask)
        if len(xs) == 0:
            raise ValueError(f'No numeral ink {surah}:{ayah}')
        ink = mask[ys.min():ys.max()+1, xs.min():xs.max()+1]
        scale = min(24/ink.shape[0], 44/ink.shape[1])
        glyph = np.asarray(Image.fromarray(ink.astype(np.uint8)*255).resize((max(1, round(ink.shape[1]*scale)), max(1, round(ink.shape[0]*scale))), Image.Resampling.BILINEAR)) / 255.0
        feature = np.zeros((32, 48), dtype=np.float32)
        oy, ox = (32-glyph.shape[0])//2, (48-glyph.shape[1])//2
        feature[oy:oy+glyph.shape[0], ox:ox+glyph.shape[1]] = glyph
        entries.append({'page': page['page'], 'surah': surah, 'ayah': ayah, 'feature': feature})

# First specimens were visually reviewed; see the immutable verification manifest.
templates = {}
for entry in entries:
    templates.setdefault(entry['ayah'], entry['feature'])
labels = sorted(templates)
t = np.stack([templates[label].ravel() for label in labels])
t /= np.linalg.norm(t, axis=1, keepdims=True)
features = np.stack([entry['feature'] for entry in entries])
scores = np.full((len(entries), len(labels)), -1, dtype=np.float32)
for dy, dx in [(0,0),(-1,0),(1,0),(0,-1),(0,1),(-1,-1),(-1,1),(1,-1),(1,1)]:
    f = np.roll(features, (dy, dx), axis=(1,2)).reshape(len(entries), -1)
    f /= np.linalg.norm(f, axis=1, keepdims=True)
    scores = np.maximum(scores, f @ t.T)
best = scores.argmax(axis=1)
uncertain = []
for i, entry in enumerate(entries):
    predicted = labels[best[i]]
    if predicted != entry['ayah'] or scores[i, best[i]] < .8:
        uncertain.append({'page': entry['page'], 'surah': entry['surah'], 'ayah': entry['ayah'], 'predicted': predicted, 'score': round(float(scores[i, best[i]]),4)})
print(json.dumps({'total': len(entries), 'templateSpecimens': len(templates), 'matched': len(entries)-len(uncertain), 'uncertain': uncertain}))
