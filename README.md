# 無光之境 Where Light Dissolves

詹世淳個展的 3D 展廳網站。訪客可以用第一人稱走動，看作品、珠珠和藝術家的工作室。

用 Three.js 寫成的靜態網站，不需要安裝套件或建置。推送到 `main` 之後，Vercel 會自動更新網站。

## 在自己的電腦上看

```sh
python3 -m http.server 8000
```

然後打開 http://localhost:8000 。直接點開 `index.html` 會看不到畫面，因為瀏覽器不允許這樣載入模組。

## 要改什麼，看哪個檔案

| 想改的東西 | 檔案 |
| --- | --- |
| 文字、作品資料、履歷、聯絡方式 | `content.js` |
| 房間、掛畫位置、家具、燈光 | `layout.js` |
| 工作室的家具形狀 | `studio.js` |
| 牆面的蕾絲與星光 | `trim.js`、`stars.js` |
| 走動與視角 | `walk.js` |
| 選單與面板的樣式 | `style.css` |

## 重新計算光影

光影是預先算好的。改了 `layout.js` 或 `studio.js` 之後要重算一次，大約需要 5 分鐘，並且要有 Node.js、gcc、Python（numpy、Pillow）：

```sh
mkdir -p /tmp/w
node tools/bake.mjs 200
```

會更新 `img/light.webp`、`lightmap.js` 和 `studiolight.js`。
