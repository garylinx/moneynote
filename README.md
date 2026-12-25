# 雲端記帳本 V2.1

Cloudflare 分支使用 Vue 3、Vite、Cloudflare Vite plugin v1、Worker 和 D1。每個獲准使用的 Google 帳號有獨立的帳目、自訂分類及匯入範圍。尚無共同帳本或邀請功能。首頁固定顯示 Lulu 抱錢包插畫。R2 僅存放加密備份。

## 本機開發

建議 Node.js 24。使用 Google Cloud 的網頁應用程式用戶端 ID，將以下來源加入「已授權的 JavaScript 來源」。

- `http://localhost`
- `http://localhost:5173`
- `https://moneynote.garylins.com`（自行部署時換成自己的網域）

```sh
npm ci
cp .env.example .env
```

在 .env 填入 GOOGLE_CLIENT_ID 和 ALLOWED_EMAILS。後者只填管理員信箱，既有站台還會核對 settings.owner。首次空白安裝由該信箱第一次登入時綁定。一般使用者一律由管理員在頭像選單的「使用者與備份」授權。無須 Google client secret。僅公開用戶端 ID 會編入前端。請勿提交環境檔、備份、建置產物或部署日誌。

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

Cloudflare 組建命令為 `npm run build`，部署命令為 `npx wrangler deploy`。在組建環境設定上述兩個變數。只有 dist/client 是公開資源，Worker 設定位於 dist/moneynote，由 Wrangler 自動選用。網站內新增、停用或重新啟用一般帳號立即生效。

0002 依 settings.owner 複製舊帳目與分類，保留原表供驗證。0003 將舊登入併入裝置清單，保留有效期。正式切換後資料寫入 entries 和 user_settings，若要還原舊版，須先備份並核對切換後的新增與修改。

Worker 驗證 Google ID token、nonce 和已驗證信箱，以 Google sub 作為 owner_id。登入後使用最多 30 天的 HttpOnly 安全 Cookie。Worker 每次存取帳本都檢查白名單與帳號範圍。移除帳號後會拒絕其存取，仍保留其資料。

## V2.1 安全維護

- 頭像選單可撤銷個別登入或登出所有裝置。已開啟的畫面需等下一次要求才會得知登入失效。裝置名稱由瀏覽器推測，升級前的登入統一顯示「舊版登入」。近 90 天活動最多顯示 100 筆。
- 垃圾桶保留 30 天，舊刪除項目從升級日起算。到期後無法還原，每日排程清除，既有備份仍依各自期限保存。
- Workers Rate Limiting 依 Cloudflare 節點近似計數。每分鐘登入每 IP 10 次，讀取每帳號 120 次、寫入 60 次、匯入 5 次、管理 10 次。五個 namespace_id 不應與同帳戶其他服務重用。
- GitHub 預設分支的 Dependabot 設定每週向 cloudflare 分支提出相容版本更新。合併前執行 npm audit、npm test 及 npm run build。
- 獨立部署需先建立私有 R2 bucket，綁定 BACKUPS，設定 daily/ 物件 30 天過期。使用密碼管理器保存 32 個隨機位元組的 Base64 金鑰，首次部署用 Wrangler 的 --secrets-file 帶入 BACKUP_KEY。請勿覆蓋舊金鑰或將其放進 Git、R2、公開檔案或前端。
- 每天 UTC 19:00 清理後執行 AES-GCM 加密備份，包含帳目、使用者、分類、白名單與登入活動，排除工作階段。上次排程成功時間在「使用者與備份」內。首次升級的備份為 daily/upgrade-v21.bin。此方式適用於小型帳本，資料量增加時應監看 Worker 資源和排程錯誤。
- 還原演練時先建立全新的離線 SQLite 檔案，依序套用 migrations 下所有 SQL，再執行下列命令。key.json 是只含 BACKUP_KEY 欄位的 JSON。還原工具拒絕覆蓋非空帳本，請核對筆數與管理員後再安排正式復原。

```sh
npx wrangler r2 object get moneynote-v21-backups/daily/YYYY-MM-DD.bin --remote --file private/copy.bin
node scripts/restore.mjs private/copy.bin private/key.json private/empty.db
```
