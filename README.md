# 雲端記帳本 V2

Cloudflare 分支使用 Vue 3、Vite、Cloudflare Vite plugin v1、Worker 和 D1。每個獲准使用的 Google 帳號有獨立的帳目、自訂分類及匯入範圍。尚無共同帳本或邀請功能。自訂首頁圖片只存在該裝置的瀏覽器，無需 R2。

## 本機開發

建議 Node.js 24。使用 Google Cloud 的網頁應用程式用戶端 ID，將以下來源加入「已授權的 JavaScript 來源」。

- `http://localhost`
- `http://localhost:5173`
- `https://moneynote.garylins.com`（自行部署時換成自己的網域）

```sh
npm ci
cp .env.example .env
```

在 .env 填入 GOOGLE_CLIENT_ID 和 ALLOWED_EMAILS。後者使用逗號分隔，空白會拒絕所有人。無須 Google client secret。僅公開用戶端 ID 會編入前端。請勿提交環境檔、備份、建置產物或部署日誌。

```sh
npm run db:local
npm test
npm run dev
```

開啟 http://localhost:5173 。開發伺服器綁定 localhost，連接埠使用中時會停止。本機 D1 位於 .wrangler/v2，與正式資料分開。測試兩個帳號時可用不同瀏覽器設定檔，分別新增、編輯、匯入相同 ID、檢查分類及統計，登出後確認 /api/book 回傳 401。

## 部署與維護

wrangler.jsonc 指向既有的 moneynote Worker 和 D1，綁定名稱為 DB。若另建站台，先換成自己的 Worker 名稱、網域及 D1 ID。用 npx wrangler login 授權並核對帳號。舊站升級前先暫停寫入並備份。

```sh
umask 077
mkdir -p private
npx wrangler d1 export DB --remote --output "private/backup-$(date +%Y%m%d-%H%M%S).sql"
npm run db:remote
npm run build
npx wrangler deploy
```

Cloudflare 組建命令為 `npm run build`，部署命令為 `npx wrangler deploy`。在組建環境設定上述兩個變數。只有 dist/client 是公開資源，Worker 設定位於 dist/moneynote，由 Wrangler 自動選用。更新白名單後需重新組建和部署。

0002 依 settings.owner 複製舊帳目與分類，保留原表供驗證。舊登入只在原期限內且擁有者 email 已驗證並填入 users 時有效，否則請重新登入。正式切換後資料寫入 entries 和 user_settings，若要還原舊版，須先備份並核對切換後的新增與修改。

Worker 驗證 Google ID token、nonce 和已驗證信箱，以 Google sub 作為 owner_id。登入後使用最多 30 天的 HttpOnly 安全 Cookie。Worker 每次存取帳本都檢查白名單與帳號範圍。移除帳號後會拒絕其存取，仍保留其資料。
