# 數位策展

「教育之路」數位策展的主要入口。進場自動顯示「教師，如何成為教師？」引導視窗，關閉後在同頁參觀 Expoblocks 主大廳。

- 主站名稱：數位策展
- 主站路徑：`/digital-curation/`
- 子頁名稱：教學筆記
- 子頁路徑：`/digital-curation/teaching-notes/`

## 進場與參觀

主要入口：<https://heidilee2324.github.io/digital-curation/>。按「帶著問題，開始參觀」、右上角×或Esc關閉引導；可隨時按「重讀參觀提問」重新閱讀。

大廳以iframe（網頁內嵌視窗）載入Expoblocks，三館跳轉、模型與阻擋設定由CC平台管理。首頁另保留「教學筆記」及「獨立開啟大廳」連結，均另開分頁。每次重新載入主要入口會再顯示引導，不記錄訪客身分或操作資料。

主頁檔案為 `index.html`、`welcome.css`、`entry.css`、`welcome.js`。原有 `teaching-notes/` 與筆記資料儲存方式保留；`landing.css` 為先前首頁樣式。

## 驗證與限制

入口頁的引導開關及CC嵌入須以瀏覽器測試；本機預覽不等同正式HTTPS環境。若平台阻擋嵌入、無法登入或第三人稱攝影機受到屋頂遮擋，可使用「獨立開啟大廳」。正式網站的載入與按鈕測試結果記錄於製作專案，不將參展者筆記或測試截圖放入公開儲存庫。

## 功能與資料

五區筆記、瀏覽器自動儲存、文字檔下載及自願分享。筆記內容存在參展者的瀏覽器，不會提交到此儲存庫；沒有分析追蹤或登入要求。

`teaching-notes/receiver-config.json` 的收件網址目前留白。Google Apps Script 收件功能仍需另行設定與實際驗證；網站發布本身不代表已能收到筆記。

## 發布

使用 GitHub Pages：Settings → Pages → Deploy from a branch → main → /(root)。這是純靜態網站，不需要安裝套件或建置；`.nojekyll` 關閉 Jekyll 處理。

## 本機預覽

以任一靜態網頁伺服器提供此資料夾，再開啟首頁或 `teaching-notes/`。原專案的 `preview-server.cjs` 與測試保留於本機，不包含在公開網站。

所有網頁資源使用相對路徑，支援 GitHub Pages 子目錄。更換網址會使用另一組瀏覽器儲存空間；本機既有筆記不會自動搬到正式網站，可先下載備份。
