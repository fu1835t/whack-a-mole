# 草地打地鼠大作戰（Whack-a-Mole）

本專案採用 React 與 Vite 開發，整合 Google Apps Script 與 Google Sheets「打地鼠」工作表作為無伺服器雲端後端。

---

## 核心功能

- **玩家 ID 登入與追蹤**：首頁需輸入玩家 ID 才可開始 45 秒打地鼠挑戰。
- **日系手繪草地樂園風格**：原創 SVG 普通地鼠（+10 分）、黃金地鼠（+30 分）、炸彈（-20 分與重置連擊）、木槌敲擊動畫、Web Audio 合成音效與通關彩帶特效。
- **動態節奏與 Combo 連擊**：45 秒分為「暖身草地」、「節奏加速」與「狂熱衝刺」三階段；連續擊中每 5 連擊額外加 5 分。
- **後端計分與防覆蓋保護**：遊戲結束後將完整擊中明細送交 Google Apps Script 逐筆重算成績與驗證上限，再寫入「打地鼠」工作表；若同 ID 已通關過，後續遊玩不會覆蓋「第一次通關分數」與「花了幾次通關」。
- **Top 10 排行榜與離線模擬**：提供即時 Top 10 最高分排行榜；未設定 Apps Script 網址時自動切換為 LocalStorage 本機模擬模式。

---

## Google Sheets 與 Apps Script 設定步驟

1. 開啟您的 Google Sheets「遊戲紀錄」試算表。
2. 點選上方功能表 **「擴充功能」>「Apps Script」**。
3. 將本專案 `google-apps-script/Code.gs` 的完整內容貼入編輯器並儲存。
4. 於函式下拉選單選擇 `setupSheets` 並執行一次（會安全檢查並建立 **「打地鼠」** 工作表與 7 個欄位，絕不清空既有資料與其他工作表）。
5. 點選右上角 **「部署」>「新增部署作業」**：
   - 類型：**網頁應用程式**
   - 執行身分：**我自己**
   - 誰可以存取：**所有人 (Anyone)**
6. 複製部署後的 **網頁應用程式網址**（`https://script.google.com/macros/s/.../exec`），填入 `.env` 的 `GOOGLE_APP_SCRIPT_URL` 與 `VITE_GOOGLE_APP_SCRIPT_URL`。

---

## 本地開發與建置

```bash
cd D:\Antigravity-JF\Game\WhackAMole
npm.cmd install
npm.cmd run dev
npm.cmd run build
```

建置完成後，可直接將 `dist` 資料夾拖曳部署至 Netlify，或推送至 GitHub Pages。
