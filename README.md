# 雲端記帳本

本分支對應 https://moneynote.garylins.com/ 的 Cloudflare Worker 與 D1。main 分支保留原先的 Google Sheets 版本。兩邊不會自動同步，請在新站記帳。

## 使用

- 用原帳本擁有者的 Google 帳號登入。登入狀態最長 30 天，登出會撤銷當前裝置的工作階段。
- 點明細可編輯或刪除。刪除只隱藏紀錄，資料庫保留原始資料。
- 編輯分類會儲存到 D1，其他裝置重新整理後載入。舊帳目的分類不跟著更名。替換照片留在目前瀏覽器。
- 匯出 CSV 包含全部未刪除的帳目。匯入使用六欄格式，也接受舊版七欄 CSV，每批上限 500 筆，重複 ID 會略過，包含已刪除的紀錄。請妥善保存匯出檔。

## 維護

使用 Node.js 24。執行 npm ci、npm test 和 npm run build。從乾淨的分支開始時，將 wrangler.example.json 複製為 wrangler.jsonc，填入 Cloudflare moneynote 資料庫的 ID。執行 npx wrangler login 完成授權。npm run deploy 會建置並發布到正式子網域。推送分支本身不會發布。

本機開發使用 npx wrangler d1 execute DB --local --file schema.sql 和 npx wrangler dev --local。正式庫已初始化，請勿重複匯入舊帳。新資料庫需設定 settings 表的 owner 值為擁有者經確認的 Google sub 字串，未設定會拒絕登入。Google 網頁用戶端需授權正式來源。client.js 只放公開的 OAuth 用戶端 ID，帳目、工作階段和擁有者識別碼均不得提交。

## iPhone 快速記帳

最簡單的方式是在「捷徑」使用「打開 URL」，網址填 https://moneynote.garylins.com/#quick 。網站登入後，輸入金額、點選支出或收入分類、填備註並確認。使用台灣日期，一分鐘內相同快速紀錄不會重複新增。

在 https://moneynote.garylins.com/#iphone 展開原生捷徑設定，可在捷徑 App 內依序設定以下動作。

1. 要求輸入數字金額。
2. 取得 URL 內容，向 /api/iphone 送出 POST JSON，欄位為 token 和 action，action 填 categories。回傳即時的分類字串陣列。
3. 從列表中選擇一個項目，保留支出或收入前綴。
4. 要求輸入文字備註，可留空。
5. 取得 URL 內容，送到同一網址，POST JSON 欄位為 token、action（add）、amount（步驟 1）、choice（步驟 3）、note（步驟 4）。新增前會重新核對分類。
6. 顯示結果。

金鑰只能讀取分類和新增帳目，D1 只儲存雜湊。一次只支援一把金鑰，重新產生或停用會讓舊金鑰失效。網頁登出不會停用捷徑，請勿分享捷徑或將金鑰放進網址。舊版 text 仍可使用，但不再記錄付款方式。
