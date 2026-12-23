# Splits Lin's title picture into its parts: the lace without its grey background, the black letters as outlines, and a mask of where they are.
#   python3 tools/title.py <picture 1920x1080>  ->  img/titlelace.webp  img/titlemask.webp  title.js
import sys, json, cv2, numpy as np, maxflow
g = cv2.imread(sys.argv[1], 0); H, W = g.shape; MPP = 4.2 / H; WW = 2572; X0 = (WW - W) // 2  # the picture fills the wall's 4.2 m height; the wall is 10 m wide
blur = lambda a, s: cv2.GaussianBlur(a, (0, 0), s)
# ---- letters: pure black, inside one block of the picture
zone = np.zeros_like(g); zone[60:960, 425:790] = 1
core = ((g < 13) & (zone > 0)).astype(np.uint8); n, l, s, _ = cv2.connectedComponentsWithStats(core, connectivity=8)
core = np.isin(l, [i for i in range(1, n) if s[i, 4] >= 4]).astype(np.uint8)
hole = cv2.dilate(core, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (13, 13)))
bg = cv2.inpaint(g, hole, 5, cv2.INPAINT_TELEA).astype(np.float32)
near = cv2.dilate(core, np.ones((5, 5))) > 0
ink = np.where(near, np.clip(1 - g.astype(np.float32) / np.maximum(bg, 30), 0, 1), 0)
Z = 6; x0, y0, x1, y1 = 425, 60, 790, 960; big = blur(cv2.resize(ink[y0:y1, x0:x1], None, fx=Z, fy=Z, interpolation=cv2.INTER_CUBIC), 2.6); bw = (big > .5).astype(np.uint8)
cs, hi = cv2.findContours(bw, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE); shapes = []
def path(c):
    p = c[:, 0].astype(np.float32); k = 9; q = np.concatenate([p[-k:], p, p[:k]]); q = np.stack([np.convolve(q[:, i], np.ones(7) / 7, 'same') for i in (0, 1)], 1)[k:-k].astype(np.float32)
    p = cv2.approxPolyDP(q[:, None], .8, True)[:, 0]; px = (p + .5) / Z + [x0, y0]; return np.round(np.stack([(px[:, 0] - W / 2) * MPP, (H - px[:, 1]) * MPP], 1), 4).ravel().tolist()
for i, c in enumerate(cs):
    if hi[0][i][3] >= 0 or cv2.contourArea(c) < 60: continue
    holes = []; j = hi[0][i][2]
    while j >= 0:
        if cv2.contourArea(cs[j]) > 30: holes.append(path(cs[j]))
        j = hi[0][j][0]
    x, y, w, h = cv2.boundingRect(c); shapes.append([1 if 505 < x / Z + x0 < 705 else 0, path(c), *holes])
open('title.js', 'w').write('// made by tools/title.py: outlines of the title letters in metres (x from the middle of the wall, y from the floor). First number: 1 = large title, 0 = small type; then the outline, then its holes\nexport const title = ' + json.dumps(shapes, separators=(',', ':')) + ';\n')
print(len(shapes), 'letters,', sum(len(p) // 2 for s_ in shapes for p in s_[1:]), 'points')
# ---- lace: sew cloth under the letters and out to both ends of the wall
B = 380; can = np.zeros((H, WW), np.float32); have = np.zeros((H, WW), bool); can[:, X0:X0 + W] = g; have[:, X0:X0 + W] = hole == 0
src = g[:, 790:].astype(np.float32); low = cv2.resize(blur(src, 1.2), None, fx=.5, fy=.5, interpolation=cv2.INTER_AREA); used = []
dark = cv2.blur((low < 62).astype(np.float32), (B // 2, B // 2), anchor=(0, 0), borderType=cv2.BORDER_CONSTANT)  # how much printed flower a piece holds
def sew(y, x, plain, B=B):
    ix = np.ix_(np.arange(y, y + B), np.arange(x, x + B)); T, M = can[ix], have[ix]
    if M.all(): return
    t = cv2.resize(blur(T, 1.2), (B // 2, B // 2), interpolation=cv2.INTER_AREA); q = M[::2, ::2] * (1 + 5 * (t < 62).astype(np.float32)) if not plain else M[::2, ::2].astype(np.float32); e = cv2.matchTemplate(low, t, cv2.TM_SQDIFF, mask=q) / q.sum()
    yy, xx = np.mgrid[:e.shape[0], :e.shape[1]]
    for uy, ux in used[-3:] + [((y) // 2, (x - X0 - 790) // 2)]: e = e + 500 * np.exp(-((yy - uy) ** 2 + (xx - ux) ** 2) / 70 ** 2)
    e = e + plain * dark[:e.shape[0], :e.shape[1]]
    b, a = np.unravel_index(np.argmin(e), e.shape); used.append((b, a)); P = src[2 * b:2 * b + B, 2 * a:2 * a + B]
    G = maxflow.Graph[float](); nn = G.add_grid_nodes((B, B)); d = np.where(M, np.abs(blur(np.where(M, T, P), .8) - blur(P, .8)) + .5, 1e5)
    G.add_grid_edges(nn, d, structure=np.array([[0, 0, 0], [0, 0, 1], [0, 1, 0]]), symmetric=True); edge = M.copy(); edge[2:-2, 2:-2] = False
    G.add_grid_tedges(nn, np.where(~M, 1e7, 0), np.where(edge, 1e7, 0)); G.maxflow(); new = ~G.get_grid_segments(nn); al = blur(new.astype(np.float32), 1.); al[~M] = 1
    can[ix] = T * (1 - al) * M + P * np.where(M, al, 1); have[ix] = True
for y in (60, 270, 480, 600):
    for x in (400, 440): sew(y, X0 + x, 60000)
for y in (0, 270, 560):  # the strips past the photo's ends, with a wide overlap so that the seam can go round the printed flowers
    sew(y, 0, 0, 520); sew(y, WW - 520, 0, 520)
print('uncovered', (~have).sum()); cv2.imwrite('/tmp/w/cloth.png', can.clip(0, 255).astype(np.uint8))
# ---- cut the lace out: evened against the photo's own shading, the gaps in the net fall away, threads and petals stay, printed flowers stay black
Zm = 1.4; c = cv2.resize(can, None, fx=Zm, fy=Zm, interpolation=cv2.INTER_CUBIC); f0 = (blur(c, 4) < 70).astype(np.uint8); fl = cv2.dilate(f0, np.ones((19, 19))).astype(np.float32); w = 1 - fl
loc = lambda q, sg: cv2.resize(blur(cv2.resize(q, None, fx=.25, fy=.25, interpolation=cv2.INTER_AREA), sg / 4), (c.shape[1], c.shape[0]))
m = loc(c * w, 70) / (loc(w, 70) + 1e-3); sd = np.sqrt(np.maximum(loc((c - m) ** 2 * w, 70) / (loc(w, 70) + 1e-3), 30)); z = (c - m) / sd
fine = (c - blur(c, 5)) / sd; st = lambda q, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((q - a) / (b - a), 0, 1))
white = st(z + fine * 1.1, -1.25, 1.35); ratio = c / m; black = 1 - st(ratio, .46, .74)
black *= blur(cv2.dilate(f0, np.ones((13, 13))).astype(np.float32), 3); a = np.maximum(white * (1 - black), black); tone = (.74 + .26 * np.clip((z + 1) / 3.2, 0, 1)) * (1 - black) + black * np.clip(.17 + (ratio - .2) * .55, .16, .40)
rgba = np.dstack([tone * 255] * 3 + [a * 255]).clip(0, 255).astype(np.uint8)
from PIL import Image
Image.fromarray(rgba[..., [0, 1, 2, 3]], 'RGBA').save('img/titlelace.webp', quality=55, alpha_quality=45, method=5)
# ---- where the letters are, for the shadow they throw on the lace and the wall (the page works out its direction from the lamp)
m = np.zeros((H, WW), np.float32); m[:, X0:X0 + W] = np.clip(ink * 1.15, 0, 1); Image.fromarray((blur(m, .9) * 255).astype(np.uint8)).resize((WW * 3 // 4, H * 3 // 4), Image.LANCZOS).save('img/titlemask.webp', quality=80)
if '--look' in sys.argv:
    s2 = blur(np.roll(a, (6, 2), (0, 1)), 2.5); v = 150 * (1 - .4 * s2) * (1 - a) + tone * 225 * a
    cv2.imwrite('/tmp/w/titleview.png', cv2.resize(v.astype(np.float32), None, fx=.6, fy=.6, interpolation=cv2.INTER_AREA).clip(0, 255).astype(np.uint8)); cv2.imwrite('/tmp/w/titlezoom.png', v[450:1150, 1100:2300].clip(0, 255).astype(np.uint8))
