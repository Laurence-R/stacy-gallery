# The sculpted fingers and nails on the three reliefs. Every part is traced on Lin's photo as a line of points
# (x, y, half width, in photo pixels) from the tip to the root, then the end point. The page turns each line into a solid shape
# and lays the same photo over it. Here: the traces, the photo cut-outs for them, and the boards with the fingers taken away.
import sys, json, glob, cv2, numpy as np
UP, OUT = '/mnt/project-files/uploads/hearth/*', '/home/user/gallery/'
SRC = {'cover': 'e3ce560624bb', 'petal': 'c3ea5e468ebe', 'blind': 'c3ea5e468ebe'}
QUAD = {'petal': [(62,130),(705,140),(700,983),(63,981)], 'blind': [(799,139),(1436,146),(1414,987),(789,979)]}
BOARD = {'petal': [(121,213),(630,215),(630,911),(126,911)], 'blind': [(868,219),(1376,223),(1362,916),(861,911)]}
# s: finger (or fingertip) · n: nail
T = {
'cover': [
 dict(s=[(431.5,702,6.5),(429.5,719,10.5),(425.5,738,10.7),(421,757,11.2),(416,776,12.2),(413.5,793,13.5)], e=(412,807), n=[(431.5,698.5,4.8),(430,707,6.6),(429,715,6.6),(429,718.5,5)], ne=(429,722)),
 dict(s=[(453,692,7),(451,712,10),(448,730,10),(445.5,748,10.5),(442,770,12.5),(440,788,13)], e=(440,802), n=[(454,690.5,4.8),(452,701,6.6),(450.5,709,6.6),(450,712,5)], ne=(450,714.5)),
 dict(s=[(474.5,709,6.5),(472.5,728,8.5),(469.5,750,9.5),(468,770,11),(464.5,795,11.5)], e=(464,816.5), n=[(475,708.5,4.8),(473.5,718,6),(472,725,5.8),(471.8,728,4.4)], ne=(472,730.5)),
 dict(s=[(486.5,733,5.5),(487.5,752,7.5),(486.5,770,7.5),(485,790,8),(482,811,8.5)], e=(480.5,825), n=[(486.3,731,3.8),(486.5,740,5),(486.7,748,5),(486.6,750.5,3.8)], ne=(486.5,753)),
 dict(s=[(351,787,6),(355,797,8),(358.5,808,10),(360,820,10)], e=(360,832.5), n=[(343.4,785.5,2.6),(344.2,795,3),(345.2,804,2.6)], ne=(345.6,809.5)),
 dict(s=[(574,658,8.5),(567,676,11),(557,696,12.5),(547,716,13),(539,734,13.5)], e=(532.5,751), n=[(578,653.5,4.8),(576.4,658,7),(574.6,664,7.4),(573,668,5.4)], ne=(572.2,671)),
 dict(s=[(611,650,10),(602,670,12),(591,690,12),(581,709,12),(572,727,12.5),(564,744,13)], e=(558.5,760), n=[(614.6,645.5,5.4),(612.6,650,8),(610.4,656,8.3),(609.2,660.3,5.8)], ne=(608.6,663)),
 dict(s=[(625,663,9.5),(618,680,11),(610,699,12),(602,717,12),(594,736,11.5),(590,754,10)], e=(591.5,769), n=[(627,658,5),(625.6,663,7.8),(624.2,668,7.8),(623.4,672.5,5)], ne=(623,675)),
 dict(s=[(632.5,697,7.5),(627.5,712,9.5),(621,728,10.5),(614,744,11.5),(609,760,11)], e=(606,775.5), n=[(634.4,691,4.2),(633,695,6.2),(631.4,700,6.2),(630.6,702.7,4)], ne=(630.2,704.7)),
 dict(s=[(641,674,9),(648,688,11),(659,704,12),(670,719,12.5),(681,734,13),(689,746,11.5)], e=(694,757), n=[(639.6,669,5.2),(640.6,673,7.6),(641.9,678,7.4),(642.8,681,5)], ne=(643.3,683)),
 dict(s=[(652,662,10),(665,676,11.5),(677,690,12),(690,705,13.5),(703,720,14.5),(714,735,14)], e=(721,750), n=[(647.4,655.6,5.4),(650,660,8.7),(653,665,8.4),(655,668.3,5.4)], ne=(656,670)),
 dict(s=[(689,667,10),(700,681,11.5),(712,695,12),(724,709,13),(735,724,13.5),(743,738,12.5)], e=(747,752), n=[(683.4,659.6,5.4),(685.9,663.5,8.6),(688.8,669,8.3),(690.8,672.8,5.2)], ne=(691.8,674.8)),
 dict(s=[(648,717,8.5),(655,730,10),(663,745,11),(672,759,12),(678.5,769,11.5)], e=(682,780), n=[(645,711,5),(646.5,715.5,7.2),(648.6,720,6.8),(650,723,4.4)], ne=(650.8,725)),
 dict(s=[(540,957.3,5),(553,958,7.5),(566,960.5,8.5),(577,965,9.5),(584,970,9)], e=(589,978), n=[(534,956.4,4),(543,956.8,5.7),(551,957.6,6.2),(556,957.8,4.6)], ne=(559.5,957.8)),
 dict(s=[(508,1017,7.5),(525,1011.5,10),(543,1007.5,10.5),(560,1002.5,10.5),(577,998,9.5)], e=(588,995), n=[(500,1020.5,4.2),(507,1017.6,6.2),(514,1015,6.9),(519,1013.4,5.4)], ne=(522.4,1012.6)),
 dict(s=[(506,1058,7.5),(523,1053.5,9.5),(540,1048.5,10.5),(556,1044,11),(567,1040.5,10.5)], e=(576,1038), n=[(498,1060.5,4.4),(505,1058.6,6.2),(512,1057,6.4),(518,1055.6,5.2)], ne=(521.5,1055)),
 dict(s=[(495,1092,6.5),(512,1089.5,9),(530,1087,10.5),(548,1084.5,12),(565,1082,11.5)], e=(577,1081), n=[(486,1093,4),(493,1092.4,5.2),(500,1092,5.3),(504,1092,4.2)], ne=(507,1092)),
],
'petal': [
 dict(s=[(306,518,7.5),(306.5,530,8.3),(307,540,8)], e=(307,549), n=[(302,453,1.6),(302.5,465,4.5),(303,480,5.5),(303,497,6.2),(303.5,515,6.5),(303.7,528,5.8)], ne=(304,533.5)),
 dict(s=[(328,508,8),(329,520,9.5),(330,527,9)], e=(330,534.5), n=[(322,441,1.8),(323,450,3.8),(323.5,465,4.8),(323.7,480,5.6),(324,500,6.5),(325,515,6.5)], ne=(326,523)),
 dict(s=[(346,512,7.5),(347,522,8.2),(348,532,8.5)], e=(349,543), n=[(338.5,442,2),(339,450,3.6),(340,465,4.8),(341,480,5.2),(342.5,500,6),(344,515,6.2),(345.2,524,5.2)], ne=(345.5,529.5)),
 dict(s=[(365.5,548,7),(367,558,8),(368,566,8)], e=(369,575.5), n=[(357.3,496,1.8),(358,503,3.4),(359.5,515,4.1),(361,530,4.6),(362.5,545,5.3),(364,557,5.2)], ne=(364.5,566)),
 dict(s=[(383,545,7.5),(384.5,556,8.5),(386,568,8.5)], e=(387,581), n=[(376,491,1.8),(377,500,3.3),(378,515,4.3),(379.5,530,4.7),(381,545,5.3),(382,555,5)], ne=(382.5,562)),
 dict(s=[(403,516,7.5),(403.5,527,8.5),(405,537,8.5)], e=(406,548), n=[(400,447,2),(400,453,3.7),(400.5,465,5.4),(401,480,5.8),(401.5,500,6.6),(402,515,6.8),(402.2,525,5.6)], ne=(402.5,530.5)),
 dict(s=[(424,505,8),(425,515,9),(425.7,525,9)], e=(427,534.5), n=[(416,436,1.8),(416.5,443,3.6),(417,458,5.1),(417.7,475,5.6),(419,495,6.1),(420.5,510,6.3),(421.5,517,5.3)], ne=(422,521.5)),
 dict(s=[(450,510,7.5),(451,520,8.5),(451,529,8.3)], e=(451,538.5), n=[(436.5,439,1.8),(437,446,3.1),(437.5,458,4.6),(439.5,475,5.4),(442,495,5.7),(444.5,512,5.9),(446,522,5)], ne=(447,528)),
 dict(s=[(246,607,8),(252,616,12),(257,624,12.5)], e=(263,635.5), n=[(203,552,1.5),(208,562,3.4),(214,573,5),(220,584,5.8),(227,596,6.2),(233,606,5.8),(238.5,615.5,4.6)], ne=(244,625)),
 dict(s=[(529,626,9),(521,634.5,11.3),(516,641,11.3)], e=(510,650), n=[(574,581.5,1.8),(569,587.5,3.2),(562,596,4.5),(554,606,5.2),(546,616,5.8),(538,626.5,6.5),(531.5,635,5.8)], ne=(526,641.5)),
],
'blind': [
 dict(s=[(1015,475,9),(1008,487,10.7),(1001.5,496,10.3)], e=(995,507), n=[(1055.5,417,2),(1050,424,3.8),(1043,434,5.2),(1036,445,6.2),(1029,456,6.9),(1022,468,7.3),(1015,479,6.8)], ne=(1011,487)),
 dict(s=[(1036,477,8.5),(1031,487,9.5),(1029,492,9)], e=(1026,499.5), n=[(1076.5,406,1.8),(1072,414,3.5),(1066,424,5),(1059,436,6.3),(1052,449,7),(1045,462,7),(1039.5,472,6.3)], ne=(1036,480.5)),
 dict(s=[(1053,496,8.5),(1048,507,9.7),(1045,513,9)], e=(1041.5,521), n=[(1085,426,2),(1081,434,4),(1076,445,5.5),(1071,457,6.3),(1065,470,6.8),(1060,482,6.5),(1055.5,491,5.5)], ne=(1053.5,498)),
 dict(s=[(1056,532,7.7),(1053,541,8.2),(1051,547,7.7)], e=(1049,554.5), n=[(1085.5,462,2),(1082,470,4),(1077.5,480,5.1),(1073,490,5.2),(1068,502,5.4),(1063.5,514,5.8),(1059,525,6.1),(1056.5,532,5.3)], ne=(1055,538)),
 dict(s=[(1170,580,8),(1171.5,592,8.6),(1173,599,8)], e=(1174,608), n=[(1153.5,512,3),(1156,522,5),(1159,535,5.4),(1162,550,5.7),(1165,564,6),(1167,576,6),(1168,582,5)], ne=(1168.5,588)),
 dict(s=[(1175,540,9),(1178.5,550,9.3),(1181,556,8.6)], e=(1183.5,564), n=[(1152.5,473,2),(1155,481,4),(1158.5,491,5),(1162.5,502,5.7),(1166.5,513,6.3),(1171,525,6.8),(1175.5,536,6.4)], ne=(1179,546.5)),
 dict(s=[(1194.5,528,9.5),(1198.5,539,10),(1200,546,9.4)], e=(1201.5,554.5), n=[(1168,460,3.2),(1171,468,5),(1176,481,6),(1181.5,495,6.4),(1187,509,6.6),(1192,521,6.5),(1195,529,5.5)], ne=(1197,535.5)),
 dict(s=[(1217,530,8.7),(1220,540,9.2),(1221,546,8.4)], e=(1222.5,553), n=[(1185,463,2.8),(1188.5,471,4.8),(1193.5,483,6),(1199,497,6.4),(1205,511,6.8),(1211,524,7),(1214,531,6)], ne=(1216,537)),
 dict(s=[(941,525,8.5),(940,536,10),(939.5,541,9.3)], e=(939,549), n=[(965,451,1.6),(961.5,459,3),(957.5,467,3.8),(953,479,4.5),(948.5,494,5),(944,508,5.8),(940,521,6.3),(938.5,528,5.5)], ne=(937.5,534.5)),
 dict(s=[(1346,614,8.5),(1338,618.5,10.3),(1330,622.5,10.3)], e=(1319.5,628), n=[(1404,557,1.6),(1397.5,565,3.2),(1390,574,4.4),(1382,584,5.2),(1374,594,5.6),(1366,603,5.8),(1358,611.5,6.2),(1350.5,619.5,5.4)], ne=(1344,626)),
]}
EXTRA = {'petal': [(322,480,12),(315,494,8),(330,494,8),(323,509,15),(399,490,8),(400,505,9),(398,520,8)]}  # petals that reach past the nail
GEMS = {1: (.05, .85, 26), 2: (.12, .6, 16), 3: (.12, .95, 24), 5: (.15, .95, 26), 6: (.02, .72, 30), 4: (.8, .95, 5)}  # glitter and small stones: nail, from, to, how many
# x, y, radius, which nail, petals, colour outside, colour inside, heart, lean
FLOWERS = {'petal': [(322,480,11.5,1,14,0xd987bd,0xa82a78,0x5c1740,.1), (317,494.5,10.5,1,14,0xf0dfa0,0xc99a2a,0x8a5a18,.8), (330,494.5,8.5,1,12,0xf0a050,0xdf5a1c,0x7a3010,.8), (323.5,510,13.5,1,14,0xf3efe2,0xd8cc9c,0x5a1622,.12),
  (401.5,489.5,8.6,5,16,0xe9b85c,0xc97f2c,0x1b1a24,.1), (402,505.5,8.8,5,16,0xe8843a,0xc85f1e,0x1b1a24,.1), (399.5,519.5,8,5,16,0xe07a34,0xb9581c,0x1b1a24,.1)]}
def outline(st, end, n=14, blunt=False):  # smooth outline polygon of a traced part
    st = np.array(st, float); P = np.vstack([st[:, :2], end]); R = np.r_[st[:, 2], 0]
    d = np.r_[0, np.cumsum(np.hypot(*np.diff(P, axis=0).T))]; t0 = P[0] - (P[1] - P[0]) / np.hypot(*(P[1] - P[0])) * R[0] * .8
    s = np.linspace(0, d[-1], 60); from scipy.interpolate import PchipInterpolator as I
    c = np.c_[I(d, P[:, 0])(s), I(d, P[:, 1])(s)]; r = np.interp(s, d[:-1], R[:-1]); q = (s - d[-2]) / (d[-1] - d[-2]); r = np.where(q > 0, r * np.sqrt(np.clip(1 - q ** 2, 0, 1)), r)
    g = np.gradient(c, axis=0); g /= np.hypot(*g.T)[:, None]; nrm = np.c_[-g[:, 1], g[:, 0]]
    return np.vstack([[t0], c + nrm * r[:, None], (c - nrm * r[:, None])[::-1]])
def load(k):
    f = [x for x in glob.glob(UP + SRC[k] + '*')][0]; return cv2.imread(f)
def hom(quad, w, h): return cv2.getPerspectiveTransform(np.float32(quad), np.float32([(0, 0), (w, 0), (w, h), (0, h)]))
if __name__ == '__main__':
    data = {}; view = '--view' in sys.argv
    for k, parts in T.items():
        im = load(k); H, W = im.shape[:2]; mask = np.zeros((H, W), np.uint8); nm = mask.copy(); fm = mask.copy(); vis = cv2.resize(im, None, fx=3, fy=3, interpolation=cv2.INTER_CUBIC)
        for p in parts:
            for a, b, col in ((p['s'], p['e'], (0, 160, 0)), (p['n'], p['ne'], (0, 0, 255))):
                o = outline(a, b); [cv2.fillPoly(q, [np.int32(np.round(o * 8))], 255, shift=3) for q in (mask, nm if a is p['n'] else fm)]; cv2.polylines(vis, [np.int32(o * 24 + 12)], True, col, 1, cv2.LINE_AA, 3)
        ys, xs = np.where(mask); x0, x1, y0, y1 = xs.min() - 8, xs.max() + 9, ys.min() - 8, ys.max() + 9
        if view: cv2.imwrite(f'/tmp/w/f/{k}.png', vis[y0 * 3:y1 * 3, x0 * 3:x1 * 3]); print(k, x0, x1, y0, y1); continue
        # the board without its fingers: painted over from the edges, then the soft shade a finger casts on what is under it
        for x, y, r in EXTRA.get(k, []): cv2.circle(mask, (x, y), r, 255, -1)
        m = cv2.dilate(mask, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7))); base = cv2.inpaint(im, m, 5, cv2.INPAINT_TELEA).astype(np.float32)
        soft = cv2.GaussianBlur(base, (0, 0), 5); mm = cv2.GaussianBlur(m.astype(np.float32) / 255, (0, 0), 1.5)[..., None]; inner = cv2.GaussianBlur(cv2.erode(m, np.ones((5, 5))).astype(np.float32) / 255, (0, 0), 3)[..., None]
        rng = np.random.default_rng(3); g = cv2.GaussianBlur(rng.normal(0, 1, (H, W)).astype(np.float32), (0, 0), .9)[..., None] * 3.2
        base = base * (1 - inner) + (soft + g) * inner; sb = lambda q, dy, s: cv2.GaussianBlur(np.roll(q, (dy, 1), (0, 1)).astype(np.float32) / 255, (0, 0), s); sh = np.maximum(sb(fm, 3, 3.2), (.95 if k == 'cover' else .5) * sb(nm, 4, 3.8))[..., None]
        base = (base * (1 - .36 * sh * np.clip(mm * 1.1, 0, 1))).clip(0, 255).astype(np.uint8)
        # photo cut-out laid over the solid parts
        z = 2.6; cut = cv2.resize(im[y0:y1, x0:x1], None, fx=z, fy=z, interpolation=cv2.INTER_LANCZOS4); b = cv2.GaussianBlur(cut, (0, 0), 2.2); cut = cv2.addWeighted(cut, 1.28, b, -.28, 0)
        # the same cut-out with the nails painted over in skin colour, for the fingers underneath
        nd = cv2.dilate(nm, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7))); skin = im.copy(); hole = ((nd > 0) | (fm == 0)).astype(np.uint8) * 255
        cvx = cv2.erode(fm, np.ones((3, 3))); hole[(cvx == 0)] = 255; skin = cv2.inpaint(skin[y0:y1, x0:x1], hole[y0:y1, x0:x1], 4, cv2.INPAINT_TELEA); keep = cv2.GaussianBlur((hole[y0:y1, x0:x1] > 0).astype(np.float32), (0, 0), 1)[..., None]; skin = (skin + cv2.GaussianBlur(rng.normal(0, 1, skin.shape[:2]).astype(np.float32), (0, 0), .8)[..., None] * 6 * keep).clip(0, 255).astype(np.uint8)
        skin = cv2.resize(skin, None, fx=z, fy=z, interpolation=cv2.INTER_LANCZOS4); b = cv2.GaussianBlur(skin, (0, 0), 2.2); cv2.imwrite(OUT + f'img/{k}-skin.jpg', cv2.addWeighted(skin, 1.28, b, -.28, 0), [cv2.IMWRITE_JPEG_QUALITY, 86])
        cv2.imwrite(OUT + f'img/{k}-parts.jpg', cut, [cv2.IMWRITE_JPEG_QUALITY, 88])
        if k == 'cover':
            cx, cy, R = 549, 757, 464 * .995; Hm = np.array([[1 / (2 * R), 0, .5 - cx / (2 * R)], [0, 1 / (2 * R), .5 - cy / (2 * R)], [0, 0, 1.]]); asp = 1
            M = cv2.getPerspectiveTransform(np.float32([(cx - R, cy - R), (cx + R, cy - R), (cx + R, cy + R), (cx - R, cy + R)]), np.float32([(0, 0), (1024, 0), (1024, 1024), (0, 1024)]))
            cv2.imwrite(OUT + 'img/cover-base.jpg', cv2.warpPerspective(base, M, (1024, 1024), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE), [cv2.IMWRITE_JPEG_QUALITY, 90])
        else:
            q = np.float32(QUAD[k]); Hm = hom(q, 1, 1).astype(float); w, h = np.hypot(*(q[1] - q[0])), np.hypot(*(q[3] - q[0])); asp = h / w; s = 1.5
            bq = np.float32(BOARD[k]); bw, bh = int(np.hypot(*(bq[1] - bq[0])) * s), int(np.hypot(*(bq[3] - bq[0])) * s)
            cv2.imwrite(OUT + f'img/{k}-board.jpg', cv2.warpPerspective(base, hom(bq, bw, bh), (bw, bh), flags=cv2.INTER_CUBIC), [cv2.IMWRITE_JPEG_QUALITY, 90])
            if k == 'blind': cv2.imwrite(OUT + 'img/blind-back.jpg', cv2.warpPerspective(base, hom(q, int(w * s), int(h * s)), (int(w * s), int(h * s)), flags=cv2.INTER_CUBIC), [cv2.IMWRITE_JPEG_QUALITY, 88])
        # traces in units of the work's width, centre of the work = 0, y up; and the flat map from there to the cut-out
        def to(p): v = Hm @ np.array([p[0], p[1], 1.]); return np.array([v[0] / v[2] - .5, (.5 - v[1] / v[2]) * asp])
        pts = np.array([(x, y) for x in (x0, (x0 + x1) / 2, x1) for y in (y0, (y0 + y1) / 2, y1)]); W3 = np.array([[*to(p), 1] for p in pts]); uv = np.c_[(pts[:, 0] - x0) / (x1 - x0), 1 - (pts[:, 1] - y0) / (y1 - y0)]
        A, *_ = np.linalg.lstsq(W3, uv, rcond=None); err = np.abs(W3 @ A - uv).max(0) * [x1 - x0, y1 - y0]
        px = np.hypot(*(to(((x0 + x1) / 2 + 50, y0)) - to(((x0 + x1) / 2 - 50, y0)))) / 100; r5 = lambda v: round(float(v), 5)
        line = lambda st, e: [[r5(a) for a in to(p)] + [r5(p[2] * px)] for p in st] + [[r5(a) for a in to(e)] + [0]]
        rng = np.random.default_rng(11); out = []; hsv = cv2.cvtColor(im, cv2.COLOR_BGR2HSV)
        for i, p in enumerate(parts):
            o = dict(s=line(p['s'], p['e']), n=line(p['n'], p['ne']))
            if k == 'blind' and i in GEMS:
                N = np.array([(*q[:2], q[2]) for q in p['n']] + [(*p['ne'], 4)], float); d = np.r_[0, np.cumsum(np.hypot(*np.diff(N[:, :2], axis=0).T))]; d /= d[-1]; o['g'] = []
                lo, hi, cnt = GEMS[i]
                for _ in range(cnt):
                    best = None
                    for _ in range(12):
                        t, c = rng.uniform(lo, hi), rng.uniform(-.72, .72); cxy = [np.interp(t, d, N[:, a]) for a in (0, 1, 2)]; t2 = min(1, t + .02); dx = np.interp(t2, d, N[:, 0]) - cxy[0]; dy = np.interp(t2, d, N[:, 1]) - cxy[1]; l = np.hypot(dx, dy) + 1e-6
                        X, Y = cxy[0] - dy / l * c * cxy[2], cxy[1] + dx / l * c * cxy[2]; col = im[int(round(Y)), int(round(X))]; sc = float(hsv[int(round(Y)), int(round(X)), 1]) + rng.uniform(0, 60)
                        if best is None or sc > best[0]: best = (sc, t, c, col)
                    _, t, c, col = best; o['g'].append([round(t, 3), round(c, 2), round(float(rng.uniform(.75, 1.35) * px), 5), int(col[2]) << 16 | int(col[1]) << 8 | int(col[0])])
            out.append(o)
        data[k] = dict(px=r5(px), uv=[[round(float(v), 6) for v in r] for r in A.T], parts=out, lie=k == 'cover', flowers=[[*map(r5, to(f[:2])), r5(f[2] * px), *f[3:]] for f in FLOWERS.get(k, [])])
        print(k, 'cut-out', cut.shape, 'map error px', err.round(2), 'px', px)
    if not view: open(OUT + 'fingers.js', 'w').write('// Generated by tools/fingers.py: the outline of every sculpted finger and nail, traced on the photos. Lengths in units of the work\'s width.\nexport const fingers = ' + json.dumps(data, separators=(',', ':')) + ';\n')
