# 雲端記帳本

本分支對應 https://moneynote.garylins.com/ 的 Cloudflare Worker 與 D1。main 分支保留原先的 Google Sheets 版本。兩邊不會自動同步，請在新站記帳。

## 使用

- 用原帳本擁有者的 Google 帳號登入。登入狀態最長 30 天，登出會撤銷當前裝置的工作階段。
- 點明細可編輯或刪除。刪除只隱藏紀錄，資料庫保留原始資料。
- 編輯分類會儲存到 D1，其他裝置重新整理後載入。舊帳目的分類不跟著更名。替換照片及上次付款方式留在目前瀏覽器。
- 匯出 CSV 包含全部未刪除的帳目。匯入使用同樣的七欄格式，每批上限 500 筆，重複 ID 會略過，包含已刪除的紀錄。請妥善保存匯出檔。

## 維護

使用 Node.js 24。執行 npm ci、npm test 和 npm run build。從乾淨的分支開始時，將 wrangler.example.json 複製為 wrangler.jsonc，填入 Cloudflare moneynote 資料庫的 ID。執行 npx wrangler login 完成授權。npm run deploy 會建置並發布到正式子網域。推送分支本身不會發布。

本機開發使用 npx wrangler d1 execute DB --local --file schema.sql 和 npx wrangler dev --local。正式庫已初始化，請勿重複匯入舊帳。新資料庫需設定 settings 表的 owner 值為擁有者經確認的 Google sub 字串，未設定會拒絕登入。payments 值為 JSON 付款方式陣列。Google 網頁用戶端需授權正式來源。client.js 只放公開的 OAuth 用戶端 ID，帳目、工作階段和擁有者識別碼均不得提交。

## iPhone 快速記帳

在 https://moneynote.garylins.com/#iphone 登入並依畫面建立三個捷徑動作。POST /api/iphone 接受 JSON 文字欄位 token 和 text，回傳純文字。金鑰只會顯示一次，D1 settings 僅存雜湊值。一次只支援一把金鑰，重新產生或停用會讓舊金鑰失效。登出網頁不會停用捷徑，請勿分享捷徑或將金鑰放進網址。

輸入「測試」只檢查連線。每次輸入一筆，以台灣時間為準。未指定付款方式時優先使用現金。分類優先比對開頭的自訂分類名稱，再以常用關鍵字判斷。金額請使用阿拉伯數字。相同捷徑紀錄 60 秒內不重複新增。
