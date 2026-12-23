# Turns the three pictures Lin sent (white trimmings on black) into what trim.js hangs on the walls:
#   img/trimlace.webp   one repeat of the flower lace, seamless from top to bottom
#   img/trimribbon.webp the ribbon with the bow
#   dots.js             the centre and size of every dot of the scrollwork
import cv2, numpy as np
from PIL import Image

def grey(f): return cv2.imread(f'tools/{f}.png', 0).astype(np.float32) / 255
def up(a, k): return np.clip(cv2.resize(a, None, fx=k, fy=k, interpolation=cv2.INTER_LANCZOS4), 0, 1)
def ramp(a, lo, hi): t = np.clip((a - lo) / (hi - lo), 0, 1); return t * t * (3 - 2 * t)
def save(name, a):
    # all of the drawing is in the alpha: bright thread covers the wall, thin thread lets it through. The colour is one even white, so no dark rim can form
    im = np.dstack([np.full_like(a, 1.)] * 3 + [np.clip(a, 0, 1)]); Image.fromarray((im * 255 + .5).astype(np.uint8), 'RGBA').save(f'img/{name}.webp', quality=88, alpha_quality=94, method=5, exact=True)
    print(name, im.shape)

# ---- lace: the pattern comes back 720 rows further down and 47 columns to the right
a = grey('trim-lace'); H, W = a.shape; P, DX, F = 720, 47, 40
lean = np.float32([[1, -DX / P, 0], [0, 1, 0]]); s = cv2.warpAffine(a, lean, (W, H), flags=cv2.INTER_CUBIC); s = np.clip(s, 0, 1)
cost = [np.abs(cv2.GaussianBlur(s[y:y + F], (0, 0), 1) - cv2.GaussianBlur(s[y + P:y + P + F], (0, 0), 1)).mean() for y in range(6, H - P - F - 6)]; y0 = 6 + int(np.argmin(cost)); print('seam at', y0, round(min(cost), 4), 'typical', round(float(np.median(cost)), 4))
t = s[y0:y0 + P].copy(); w = ramp(np.arange(F, dtype=np.float32), 0, F - 1)[:, None]; t[:F] = s[y0:y0 + F] * w + s[y0 + P:y0 + P + F] * (1 - w)
cols = np.where(t.max(0) > .3)[0]; x0, x1 = cols[0] - 5, cols[-1] + 6; t = t[:, x0:x1]
t = up(np.vstack([t[-20:], t, t[:20]]), 2)[40:-40]; save('trimlace', np.clip(ramp(t + .5 * (t - cv2.GaussianBlur(t, (0, 0), 9)), .10, 1.05), 0, 1)); print('lace', t.shape, 'width / repeat', round(t.shape[1] / t.shape[0], 4))

# ---- ribbon: its cut end gets the usual notch
a = grey('trim-ribbon'); r = up(a, 1.6); H, W = r.shape; al = ramp(r, .13, .42)
n, lab, st, _ = cv2.connectedComponentsWithStats((al > .4).astype(np.uint8)); keep = np.isin(lab, [k for k in range(1, n) if st[k, 4] > 60]); al *= cv2.dilate(keep.astype(np.uint8), np.ones((5, 5)))
yy = np.where((al[:, 4:14] > .4).any(1))[0]; yy = yy[yy > H * .7]; top, bot = yy[0], yy[-1]; mid = (top + bot) / 2; Y, X = np.mgrid[0:H, 0:W]; depth = 62 * (1 - np.abs(Y - mid) / ((bot - top) / 2 + 6)); cut = np.clip(X - depth - 3, 0, 1); al = np.where((Y > top - 20) & (Y < bot + 20), al * cut, al)
# the strand it hangs by is drawn together towards the top, where a pin holds it
top = np.where(al[6:20].max(0) > .4)[0]; cx = (top[0] + top[-1]) / 2; k = .10 + .90 * ramp(np.arange(H, dtype=np.float32), 0, 330); mx = np.where(X > W * .55, cx + (X - cx) / k[:, None], X).astype(np.float32); Yf = Y.astype(np.float32)
r, al = [np.where(Y < 330, cv2.remap(q.astype(np.float32), mx, Yf, cv2.INTER_LINEAR), q) for q in (r, al)]
save('trimribbon', al * np.clip(.16 + .84 * ramp(cv2.GaussianBlur(r, (0, 0), .6) + .9 * (r - cv2.GaussianBlur(r, (0, 0), 7)), .22, 1.), 0, 1)); print('pin at', round(cx / W, 4), 'w/h', round(W / H, 4))

# ---- dots
a = grey('trim-dots'); H, W = a.shape; n, lab, st, c = cv2.connectedComponentsWithStats((up(a, 3) > .4).astype(np.uint8))
pts = [(c[k, 0] / 3 / H, 1 - c[k, 1] / 3 / H, np.sqrt(st[k, 4] / np.pi) / 3 / H) for k in range(1, n) if st[k, 4] > 20]; print('dots', len(pts), 'radius', np.percentile([p[2] * H for p in pts], [5, 50, 95]).round(2))
open('dots.js', 'w').write('// made by tools/trim.py: x, y of each dot in thousandths of the picture\'s height, y from the bottom\nexport const dots = [' + ','.join(f'{p[0] * 1000:.0f},{p[1] * 1000:.0f}' for p in pts) + '];\n')
