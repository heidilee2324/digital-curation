# 數位策展

數位展間的網頁入口，目前提供「教學筆記」。

- 主站名稱：數位策展
- 主站路徑：`/digital-curation/`
- 子頁名稱：教學筆記
- 子頁路徑：`/digital-curation/teaching-notes/`

## 功能與資料

五區筆記、瀏覽器自動儲存、文字檔下載及自願分享。筆記內容存在參展者的瀏覽器，不會提交到此儲存庫；沒有分析追蹤或登入要求。

`teaching-notes/receiver-config.json` 的收件網址目前留白。Google Apps Script 收件功能仍需另行設定與實際驗證；網站發布本身不代表已能收到筆記。

## 發布

使用 GitHub Pages：Settings → Pages → Deploy from a branch → main → /(root)。這是純靜態網站，不需要安裝套件或建置；`.nojekyll` 關閉 Jekyll 處理。

## 本機預覽

以任一靜態網頁伺服器提供此資料夾，再開啟首頁或 `teaching-notes/`。原專案的 `preview-server.cjs` 與測試保留於本機，不包含在公開網站。

所有網頁資源使用相對路徑，支援 GitHub Pages 子目錄。更換網址會使用另一組瀏覽器儲存空間；本機既有筆記不會自動搬到正式網站，可先下載備份。
