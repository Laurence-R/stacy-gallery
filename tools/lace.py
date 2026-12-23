# Turns Lin's photo of the floral lace into a seamless piece of cloth: evens out the light, then sews overlapping
# pieces of the photo together along the seams where they match best (image quilting with a graph cut, wrapping at the edges).
import sys, cv2, numpy as np, maxflow
SRC, OUT = sys.argv[1], sys.argv[2]
S, B, O = 2048, 400, 144; STEP = B - O
g = cv2.imread(SRC, 0).astype(np.float32); H, W = g.shape
dark = cv2.dilate((cv2.GaussianBlur(g, (0, 0), 3) < 78).astype(np.uint8), np.ones((17, 17))) > 0; w = (~dark).astype(np.float32)
blur = lambda a, s: cv2.GaussianBlur(a, (0, 0), s)
m = blur(g * w, 60) / (blur(w, 60) + 1e-3); sd = np.sqrt(blur((g - m) ** 2 * w, 60) / (blur(w, 60) + 1e-3))
flat = 128 + (g - m) / sd * 22; k = 128 / m; fl = np.where(blur(dark.astype(np.float32), 4) > .5, g * k, flat); a = blur(dark.astype(np.float32), 5); src = (flat * (1 - a) + g * k * a).clip(0, 255).astype(np.float32)
srcs = [src]; low = [cv2.resize(blur(s, 1.2), None, fx=.5, fy=.5, interpolation=cv2.INTER_AREA) for s in srcs]
out = np.zeros((S, S), np.float32); have = np.zeros((S, S), bool); rng = np.random.default_rng(4); used = []
for j in range(S // STEP):
    for i in range(S // STEP):
        ys = (j * STEP + np.arange(B)) % S; xs = (i * STEP + np.arange(B)) % S; ix = np.ix_(ys, xs); T, M = out[ix], have[ix]
        best = []
        for f, s in enumerate(low):
            if M.any():
                t = cv2.resize(blur(T, 1.2), None, fx=.5, fy=.5, interpolation=cv2.INTER_AREA); q = M[::2, ::2].astype(np.float32)
                e = cv2.matchTemplate(s, t, cv2.TM_SQDIFF, mask=q) / q.sum()
            else: e = rng.random((s.shape[0] - B // 2 + 1, s.shape[1] - B // 2 + 1)).astype(np.float32) * 100
            for (uf, uy, ux, uj, ui) in used:
                if uf != f: continue
                dj, di = min((j - uj) % 8, (uj - j) % 8), min((i - ui) % 8, (ui - i) % 8); near = np.hypot(dj, di)
                if near > 4: continue
                yy, xx = np.ogrid[:e.shape[0], :e.shape[1]]; r = np.hypot(yy - (uy - (0)) , xx - ux); e = e + 420 * np.exp(-(r / 60) ** 2)
            y, x = np.unravel_index(np.argmin(e), e.shape); best.append((float(e[y, x]), f, int(y), int(x)))
        e, f, y, x = min(best); used.append((f, y, x, j, i)); P = srcs[f][2 * y:2 * y + B, 2 * x:2 * x + B]
        if P.shape != (B, B): P = srcs[f][H - B:H, :][:, min(2 * x, W - B):][:, :B] if P.shape[0] < B else srcs[f][2 * y:2 * y + B, W - B:]
        if not M.any(): out[ix] = P; have[ix] = True; continue
        G = maxflow.Graph[float](); n = G.add_grid_nodes((B, B)); d = np.where(M, np.abs(blur(np.where(M, T, P), .8) - blur(P, .8)) + .5, 1e5)
        G.add_grid_edges(n, d, structure=np.array([[0, 0, 0], [0, 0, 1], [0, 1, 0]]), symmetric=True)
        core = ~M; core[B // 2 - 30:B // 2 + 30, B // 2 - 30:B // 2 + 30] = True
        edge = M.copy(); edge[2:-2, 2:-2] = False; big = 1e7
        G.add_grid_tedges(n, np.where(core, big, 0), np.where(edge & ~core, big, 0)); G.maxflow(); new = ~G.get_grid_segments(n)
        al = blur(new.astype(np.float32), 1.0); al[~M] = 1; out[ix] = T * (1 - al) * M + P * np.where(M, al, 1); have[ix] = True
    print(j, round(e, 1), flush=True)
cv2.imwrite(OUT, out.clip(0, 255).astype(np.uint8))
