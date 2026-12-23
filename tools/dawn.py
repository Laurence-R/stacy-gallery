# 《曙光》 60.5 x 72.5 cm. Lin's straight-on photo cuts off both sides of the painting; one of her walk-around photos shows all of it.
# This straightens the walk-around photo to the canvas's real proportions, matches its colour to the straight-on photo, and lays the straight-on photo over the middle.
#   python3 tools/dawn.py <walk-around photo, upright> <straight-on photo>  ->  img/glow.jpg
import sys, cv2, numpy as np
W, H = 1450, 1738; blur = lambda a, s: cv2.GaussianBlur(a, (0, 0), s)
wide = cv2.imread(sys.argv[1]); near = cv2.imread(sys.argv[2])
q = np.float32([[461, 957], [2703, 1441], [1992, 3543], [565, 2826]]); m = 11  # corners of the painted face; m trims the bright rim
full = cv2.warpPerspective(wide, cv2.getPerspectiveTransform(q, np.float32([[-m, -m], [W + m, -m], [W + m, H + m], [-m, H + m]])), (W, H), flags=cv2.INTER_AREA)
g = lambda a: cv2.createCLAHE(4, (8, 8)).apply(cv2.cvtColor(a, cv2.COLOR_BGR2GRAY)); s = cv2.SIFT_create(9000, contrastThreshold=.01)
k1, d1 = s.detectAndCompute(blur(g(near), 1.5), None); k2, d2 = s.detectAndCompute(blur(g(full), 1), None)
ok = [a for a, b in cv2.BFMatcher().knnMatch(d1, d2, k=2) if a.distance < .75 * b.distance]
M, inl = cv2.findHomography(np.float32([k1[a.queryIdx].pt for a in ok]), np.float32([k2[a.trainIdx].pt for a in ok]), cv2.RANSAC, 6); print('matches', len(ok), 'kept', int(inl.sum()))
h, w = near.shape[:2]; print('straight-on photo covers', cv2.perspectiveTransform(np.float32([[[0, 0], [w, 0], [w, h], [0, h]]]), M).round().tolist())
over = cv2.warpPerspective(near, M, (W, H), flags=cv2.INTER_AREA).astype(np.float32); mask = cv2.warpPerspective(np.full((h, w), 255, np.uint8), M, (W, H)); f = full.astype(np.float32)
# fine alignment, then colour: a smooth gain between the two photos, carried on past the edges of the straight-on one
inside = cv2.erode(mask, np.ones((25, 25)), borderValue=0) > 250; w1 = inside.astype(np.float32)[..., None]; sg = 90
def wideblur(a): a = cv2.resize(a, None, fx=.25, fy=.25, interpolation=cv2.INTER_AREA); r = cv2.resize(blur(a, sg / 4), (W, H)); return r if r.ndim == 3 else r[..., None]
den = wideblur(w1); ga = (wideblur(over * w1) + .5) / (wideblur(f * w1) + .5); mean = ((over * w1).sum((0, 1)) / (f * w1).sum((0, 1)))[None, None]; t = np.clip(den * 2.5, 0, 1); gain = ga * t + mean * (1 - t); f2 = f * gain
d = cv2.distanceTransform((mask > 250).astype(np.uint8), cv2.DIST_L2, 5); pad = np.zeros_like(d); a = np.clip(d / 110, 0, 1)
b = np.pad((mask > 250).astype(np.uint8), 1, constant_values=1); d = cv2.distanceTransform(b, cv2.DIST_L2, 5)[1:-1, 1:-1]; a = np.clip((d - 4) / 110, 0, 1); a = (a * a * (3 - 2 * a))[..., None]
out = f2 * (1 - a) + over * a; cv2.imwrite('img/glow.jpg', out.clip(0, 255).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 90])
if '--look' in sys.argv: cv2.imwrite('/tmp/w/dawnview.png', np.hstack([cv2.resize(x.clip(0, 255).astype(np.uint8), (640, 767), interpolation=cv2.INTER_AREA) for x in (full, f2, out)]))
