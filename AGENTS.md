# 2ndstreet-tracker（精品包爬蟲）— 專案規則

版本：2026-12-28。開工前先讀全域偏好，再讀本檔；衝突時本檔優先。

## 專案
- 公開 repo（2026-12-28 帳號由 playhere888-cat 改名）：haocorner/2ndstreet-tracker；核心在私人 repo。
- 監測 2nd STREET／ECO 等二手精品上架，撿漏評分＋Telegram／Discord 通知，往訂閱變現走。

## 鐵則
- 速度與撿漏評分是付費差距：免費／付費分層（付費即時、圖鑑延遲、免費再延遲）不可隨意拿掉。
- 公開邀請連結先維持公開招募，正式收費前才堵，不要提前封鎖。
- 收費前先確認穩定運作滿一週；付款方式未定前不自行串接收款。
- 排程存在不等于有執行：用實際 commit／通知時間戳判斷健康，間隔異常先查根源。
- 設計觸發與輪詢先算免費額度；秘密（PAT、bot token）只放服務端 secret，不進 repo、不進聊天。
- 標題缺型號導致評分覆蓋低是已知限制，改善先驗證再宣稱。

## 驗證
- 改完看連續多次實際執行與通知送達才回報恢復；分清備好／已推送／已上線。

## 上線方式（2026-12-28）
- 爬蟲：`crawl.yml` 固定讀私人專案的 `live` 分支。改爬蟲推到私人專案 `main` → 自動測試全過才推進 `live` → 下一輪掃描生效。不要手動改 `live`，也不要把 `ref: live` 拿掉。
- 推完要看私人專案的 Actions 綠燈、`live` 等於 `main`，才能說「已上線」。測試沒過時爬蟲照跑上一個版本，連續兩輪沒上線看門狗會私訊。退版用 `git revert` 推 `main`。
- 網頁、流程、觸發器：開 PR，等「上線前檢查」綠燈再合併。**直接推 `main` 會馬上上線，測試擋不住**（網頁和 Cloudflare 都是推 `main` 自動部署）。
- 本機可先跑：`node tools/test-trigger.mjs`、`python3 .github/scripts/test_watchdog.py`、`node tools/sweep.mjs --local`、`node tools/sweep-proof.mjs --local`。
- 掃描頻率文案寫「約每 10 分鐘」（2026-12-28 起觸發器 10 分鐘一次），不寫「即時」。改頻率時，觸發器、爬蟲間隔、`index.html`、`proof.html`、兩支 sweep 要一起改。
- 觸發器網址是公開的，打開不能有任何動作；手動掃描走 GitHub Actions 的 Run workflow。

## 共通 skills（2026-12-20）
- `skills/verify-before-claim/SKILL.md`：宣稱完成前附證據，分清備好／推送／上線。
- `skills/systematic-debugging/SKILL.md`：先找根源附數字，不從查不到推論。
- `skills/plan-first/SKILL.md`：多步驟先列計畫、驗證方式與紅線。

## Token 用量（2026-12-21）
- 排程／輪詢先算每日 AI 輪數與免費額度，套用「腳本先擋、AI 後判」；監控與降低方法見同步包 `02-token用量監控與降低使用.md`，不複製全文到本檔。

## 跨 AI 交接（2026-12-22）
- 與其他 AI 接力用任務包格式：目標、負責 AI、輸入、限制、交付、驗收、回寫；詳見同步包 `03-跨AI交接格式.md`，不複製全文到本檔。接手先 pull 最新版、結果寫回任務包、驗收方實測才算完成。
