# YRoom — 代理進場須知

YRoom 是 **私人觀看** 的 Fami Pages 門面：GitHub Pages 靜態殼 → `config.js` 的 `VAULT_ORIGIN` 隧道 → 家裡 YRoom 保險庫。內容與鑰匙不得上公開 Pages。

## 隔離是最高優先（Weslie）

**其他門面（Famiphoto、FamiBook 等）因 bug 絕不可誤連、誤讀 YRoom 內容。**

以下必須 **硬隔離**，不得與其他 Fami app 共用或混用：

| 層 | YRoom 現況 | 禁止 |
|---|---|---|
| **Gate 模組** | `window.YRoomGate`（本 repo `gate.js`） | 引入共用 `FamiGate`、從其他門複製 gate 核心、把 `YRoomGate` 改名成通用 Fami 名稱 |
| **Vault 來源** | `config.js` → `window.VAULT_ORIGIN`（YRoom 專用隧道） | 沿用其他門的 `VAULT_ORIGIN`、共用 origin 解析邏輯到跨 app 模組 |
| **Auth / 鑰匙** | 個人觀看鑰匙 `yroom.viewKey`、邀請碼 gate、`/api/gate` 等 YRoom API | 讀寫其他門的 token／cookie 前綴、共用 auth 儲存 |
| **Storage 鍵** | 一律 `yroom.*` 前綴（見下表） | `fami.*`、`famiphoto.*`、`mybook.*` 等兄弟 app 前綴；共用 localStorage 抽象層 |
| **Vault 資料** | YRoom 保險庫 API 與媒體 | 假設與書櫃／相簿 vault 互通；跨產品 catalog 合併 |

唯一共用的程式是**書桌與閱讀器** `desk/`：來源在 `D:\Mybook\web\desk`，改那一份再跑 `D:\Mybook\tools\sync_desk.ps1`，不要直接改這裡的 `desk/`。它不含任何一邊的書、鑰匙、狀態。其餘畫面依 YRoom 自己的設計，不必跟別的門面一樣。

## 儲存鍵（勿改前綴、勿與他門合併）

| 鍵 | 用途 | 儲存 |
|---|---|---|
| `yroom.viewKey` | 個人觀看鑰匙 | localStorage + cookie |
| `yroom.installed` | 已加入主畫面 | localStorage |
| `yroom.layout` | 格／列表 | localStorage |
| `yroom.gateLock` | 邀請碼鎖定 | localStorage |
| `yroom.gateOk` | 本 session 已過 gate | sessionStorage |
| `yroom.reading` | 閱讀／播放中狀態 | sessionStorage |
| `yroom-thumbs-v1` | 縮圖 Cache API | caches |

新增鍵必須維持 `yroom.` 或 `yroom-` 命名空間，並在 commit 訊息說明為何不會誤讀他門資料。

## 架構速覽

```
index.html / hey.html  →  gate.js (YRoomGate)  →  VAULT_ORIGIN (config.js)
                              ↓
                         app.js / watch.js / read.html（產品 UI；鑰匙仍走 yroom.*）
```

- **入口**：GitHub Pages（桌機／iPad／iPhone 同一網址）。禁止把 exe／bat 當交付入口。
- **隧道**：僅 `config.js` 的 `VAULT_ORIGIN`；換隧道只改此檔並提高 `?v=`。
- **產品標誌與色票**：YRoom 自有；「專案色」只改本 repo 的 `:root`，不動其他門。

## 與其他 Fami 門的差異

- Gate：獨立的 `YRoomGate`，不併入別的門面的核心。
- 鑰匙與儲存：硬隔離。
- 功能可以比別的門面少（例如沒有「家人」），照館主一人使用來設計。

## 代理開工前

1. 讀本檔、**`.cursor/rules/always-push-github.mdc`**（硬規則、always-on）與 `.cursor/rules/yroom-isolation.mdc`。
2. 若動到畫面，讀 skill `web-ui-craft`。
3. 若動 Pages／隧道／三端表面／子視窗，讀 skill `ios-home-web`。
4. 確認改動不會讓他門讀寫 `yroom.*` 或連到 YRoom vault。
5. 會上 GitHub Pages 的門面檔：驗證後 **commit + push `main`**，提高 `?v=`。**禁止只留本機**；不要問「要不要推」。Pages：https://weslie4436.github.io/yroom/

## 只改文件時

只被要求改 AGENTS.md 或 Cursor 規則時，不得順手改 `gate.js`、`hey.html`、`app.js`、`app.css` 或任何執行期行為，除非使用者明確要求功能變更。
