# 部署檢查清單（fix/issues ＋ fix/auth-tokens）

前端 PR：ChangChiao/task-board#22
後端 PR：ChangChiao/task-board-backend#4

前端的登入、註冊、忘記密碼、無限捲動都依賴後端這次的改動，而且後端要從 Vercel 搬到 Render，請照下面第 0 節的順序**連續做完**（中間舊前端配新後端，登入、註冊可能暫時不正常）。

## 0. 部署順序：後端搬到 Render（#30）

後端原本部署在 Vercel serverless，沒有一直開著的程式，**聊天室（socket.io）連不上、排程不可靠**。這次改成部署到 Render，前端維持在 Vercel。

0. **合併前先檢查 Vercel 上的後端專案**有設 `FRONTEND_URL_PRD`、`CALLBACK_URL_PRD`（新版在正式環境沒有這兩個就不會啟動，合併後 Vercel 自動部署的後端會每個請求都 500，整站在換到 Render 前都不能用）
1. **合併後端 PR**（`fix/auth-tokens` → `main`）：`render.yaml` 在這個 PR 裡，要先進 `main` Render 才讀得到。Vercel 上的後端會照常自動部署，先繼續服務
2. Render 後台 → **New → Blueprint** → 選 `task-board-backend` repo 的 `main`，會讀 `render.yaml` 建立服務（新加坡、免費方案、Node 22、`NODE_ENV=production`、`TRUST_PROXY=1`）
3. 建立時填 `sync: false` 的變數（下面第 1、2 節），`MONGODB_URL` 用原本的資料庫；用不到的（例如還沒申請的 LINE Pay）可以留空
   - **`FRONTEND_URL_PRD`、`CALLBACK_URL_PRD` 一定要填**，沒填伺服器不會啟動
   - `CALLBACK_URL_PRD` 是 Render 給這個服務的網址，例如 `https://task-board-backend.onrender.com`（結尾不加 `/`）。建立前不確定的話先照服務名稱填，建好後到服務頁面看實際網址，不一樣就改掉再 Manual Deploy
   - `JWT_SECRET` 會自動產生新的：所有人要重新登入一次。想保留登入狀態就改成和 Vercel 上一樣的值
4. 第三方後台把回呼網址改成 Render 的網址：
   - Google OAuth：`<Render 網址>/v1/auth/google/callback`
   - Facebook 登入：`<Render 網址>/v1/auth/facebook/callback`
   - LINE Pay 不用設定（每次建單都會帶上 `CALLBACK_URL_PRD`）
5. **前端的 Vercel 專案設 `NEXT_PUBLIC_BACKEND_URL=<Render 網址>`**（以 Render 服務頁面顯示的為準）。沒設的話前端 build 會失敗（Vercel 會保留上一版，不會壞掉）；結尾多一個 `/` 沒關係
6. **合併前端 PR**：Vercel 重新部署後前端就改連 Render
7. 跑完第 5 節的上線後檢查，再刪掉後端的 Vercel 專案（不然兩邊都在跑排程）

**免費方案的限制**：閒置 15 分鐘會休眠，休眠後第一個請求要等約一分鐘；休眠期間排程不會跑，但讀任務列表時會更新過期狀態（#27），聊天室會自己重新連線。要避免休眠可以升級成付費方案。

## 1. 後端環境變數

可以從後端的 `sample.env` 開始填，裡面的 JWT 設定已經和程式一致。

### 要確認的

| 變數 | 要怎麼設 | 為什麼 |
|---|---|---|
| `NODE_ENV` | `production` | 決定用 `*_PRD` 還是 `*_DEV` 的網址 |
| `FRONTEND_URL_PRD` | 前端正式網址，結尾加 `/`，例如 `https://task-board.vercel.app/` | 驗證信、重設密碼信、Google／Facebook 登入、LinePay 付款完成都會導回這個網址 |
| `CALLBACK_URL_PRD` | 後端自己的正式網址（Render 網址，結尾不加 `/`） | Google／Facebook 登入、LINE Pay 付款完成／取消都會導回這裡 |
| `JWT_SECRET` | 正式環境自己的隨機字串，不要用 `sample.env` 的 | 必填 |
| `JWT_ACCESS_EXPIRATION_MINUTES` | 建議 `1440`（一天），或不設（預設就是 1440） | 目前沒有自動換 token，過期就要重新登入；舊版 `sample.env` 寫的 `30` 會讓使用者每 30 分鐘被登出，正式環境如果照抄過要改 |

### 選填（不設就用預設值）

| 變數 | 預設 | 用途 |
|---|---|---|
| `JWT_REFRESH_EXPIRATION_DAYS` | `30` | 登入 cookie 保留幾天 |
| `JWT_RESET_PASSWORD_EXPIRATION_MINUTES` | `30` | 重設密碼連結幾分鐘內有效 |
| `TRUST_PROXY` | `render.yaml` 已設成 `1`；Vercel 上不設會自動用 `1`；其他地方的正式環境**一定要設**，沒設會啟動失敗 | 前面有幾層 proxy，登入、寄信的次數限制才認得出使用者的 IP。設錯（在 proxy 後面卻填 `0`）會讓所有人共用同一個次數，一個人打錯密碼就鎖住全站 |

### 可以刪掉

藍新金流已經移除，這幾個沒有程式在讀了：

- `HASHKEY`
- `HASHIV`
- `MERCHANTID`
- `VERSION`

`JWT_EXPIRES_DAY`、`JWT_VERIFY_EMAIL_EXPIRATION_MINUTES` 也沒有程式在讀，留著或刪掉都可以。

## 2. 外部服務

- **imgur**：`IMGUR_CLIENTID`、`IMGUR_CLIENT_SECRET`、`IMGUR_REFRESH_TOKEN`、`IMGUR_ALBUM_ID` 要換成有效的。沒有有效憑證就不能發任務、換大頭貼。本機測試是用假的 imgur，正式上傳還沒試過。
- **寄信**：`SMTP_USERNAME`、`EMAIL_FROM`、`GOOGLE_CLIENT_ID`、`GOOGLE_CLIENT_SECRET`、`GOOGLE_REFRESH_TOKEN` 要能正常寄信。註冊驗證和忘記密碼都靠寄信；本機測試是用假的寄信，正式寄送還沒試過。
- **MongoDB**：本機用 6.0 測試；查詢只用到 3.6 以後就支援的語法。

## 3. 前端

- 裝套件請用 **yarn 1**：`npx yarn@1.22.22 install`
  - 電腦上的 yarn 4 會把專案改成 PnP，`node_modules` 會不見
  - npm 會卡在 `@types/react` 的 override
- 不再使用 next-auth：Vercel 上的 `NEXTAUTH_URL`、`NEXTAUTH_SECRET` 之類的變數可以刪掉

## 4. 上線後使用者會遇到的事

- **還沒驗證信箱的帳號不能登入**，會看到「請先至信箱點選驗證連結；沒收到信可以到「註冊」重新寄送」。到「註冊」重新輸入信箱就會再寄一次驗證信（一分鐘內只寄一封）
- **之前用 Google／Facebook 登入的人要再登入一次**：舊的登入 cookie 不會被接受
- **登入、寄信有次數限制**：同一個 IP 15 分鐘內密碼打錯 10 次、或註冊／忘記密碼寄信 5 次，就要等 15 分鐘（次數存在 MongoDB 的 `ratelimits` collection，會自己過期）
- **部署前就建立、還沒付款的 VIP 訂單不能再完成付款**：要重新按一次「成為 VIP」

## 5. 上線後檢查

- [ ] 首頁任務牆載得出來，往下捲會載入更多
- [ ] 用新信箱註冊 → 收到驗證信 → 點連結設定密碼 → 自動登入
- [ ] 忘記密碼 → 收到信 → 重設後能用新密碼登入
- [ ] Google／Facebook 登入後回到前端，右上角顯示使用者
- [ ] 發任務（含封面上傳）、編輯任務、刪除任務
- [ ] 申請任務、取消申請；刊登者選人後，被選上的人看得到聯絡方式
- [ ] 聊天室能收發訊息（搬到 Render 前在 Vercel 上是連不上的）
- [ ] 成為 VIP → LinePay 付款 → 回到「付款完成」頁；VIP 刊登的任務排在前面、有 VIP 標記
- [ ] 建議先在 LINE Pay sandbox 實際付一次款（本機只用假的 LINE Pay 測過）；後端 log 出現 `[linepay]` 開頭的錯誤要到 LINE Pay 後台對帳
- [ ] 連續打錯密碼 11 次會看到「嘗試太多次，請 15 分鐘後再試」，換一個網路（例如手機熱點）還能登入：確認 `TRUST_PROXY` 設對

## 6. 還沒處理的問題

目前沒有。VIP 不會到期（付一次就一直是 VIP），彈窗和首頁橫幅都沒有寫期限。
