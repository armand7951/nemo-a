# NemoClaw PM — Personal Version Design Doc

> Date: 2026-05-30
> Status: Approved for build
> Owner: Armand

## 戰略決定

**不賣 SaaS、自己 web agency 內部用、有人問就整套複製**。

省下所有 SaaS scaffolding（billing / license / onboarding wizard / multi-tenant），專注：
1. 對 Armand 最大 leverage
2. 對 Armand 客戶最佳體驗

## 客戶結構

- 90% 既有 + 新餐飲客戶 → **LINE-first**
- 10% 既有 + 未來國際 tech 客戶 → **Discord-friendly**
- 月底正式報表 → **Email PDF**
- 客戶看歷史 → **chat.armand.tw**（cross-device）

## 架構（Hybrid: Cloud 主 + Vault 備份）

```
客戶 [LINE / Discord / Web]
  ↓
Cloud (Vercel + Supabase)
  ├─ Postgres: Client / Dialogue / Decision (source of truth)
  ├─ /api/webhook/line  /api/webhook/discord
  └─ chat.armand.tw (LIFF + web fallback)
  ↕ HTTPS (Named Tunnel)
Mac Bridge (FastAPI + Hermes + Nemotron)
  ↓ 14 rules → Discord DM (Armand 升級推播)
  ↓ daily 3am export
Vault (Mac + GitHub private 異地備份)
```

## 14 條規則來源

`/Users/aimand/Obsidian/meow/PM決策規則-WebAgency.md`（已建立）

涵蓋：網站打不開自動診斷 / 砍價 retention / 介紹獎 / 半夜緊急 / 自動報價 / 12個月健康巡檢 etc.

## 月成本

| 項目 | NTD/mo |
|------|--------|
| Domain | 40 |
| LINE 中用量 | 880 |
| NVIDIA NIM | ~30 |
| Mac 電費 | 100 |
| 其他 | 0 |
| **總計** | **~1,050** |

對比節省 PM 人力（~NT$40K/mo）→ **ROI 38x**

## 2.5 週執行計畫

### Week 1：基礎 + LINE
- D1: 砍 hackathon legacy（Gmail/Employee/Workflow/Business Card OCR/sentiment）
- D2: 切規則檔到 web agency 版
- D3-4: LINE OA webhook + reply API
- D5: Schema 加 Dialogue / DialogueMessage / Decision

### Week 2：客戶體驗 + 你的 Cockpit
- D6: ChatClient 改 server-backed history（cross-device）
- D7: Cloudflare Named Tunnel + buy armand.tw
- D8: LINE LIFF + chat.armand.tw
- D9: Owner Cockpit dashboard
- D10: 自動報價邏輯

### Week 2.5：自動化 + 上線
- D11: 月底報表 PDF generator + Email
- D12: 健康巡檢 cron + 週 KPI Email
- D13: 10 個既有客戶導入 vault + LINE 加好友
- D14-15: 跑 3 天修 bug

## 優先排序的 5 個核心 feature（這次 workflow 完成）

| # | Feature | 為什麼這 5 個先 |
|---|---------|------------|
| 1 | **Cleanup legacy code** | 釐清出空間，避免 maintenance noise |
| 2 | **Schema: Dialogue/Decision tables** | 所有 cross-device feature 的基礎 |
| 3 | **LINE webhook + reply** | 90% 客戶要用，最關鍵 |
| 4 | **ChatClient cross-device history** | 客戶最痛點解掉 |
| 5 | **Owner Cockpit dashboard** | 你打開電腦看 retention warning 一眼吃完 |

W2.5 的 cron / PDF / LIFF / domain 設定下個 workflow 跑。

## 不在這次範圍內

- Multi-user / Team management
- Stripe billing
- License phone-home
- Docker pack distribution
- WhatsApp / Slack / WeChat 整合
- 中國市場
- 國際擴張

## 後續：朋友想要複製怎麼辦

1. Fork GitHub repo 給他
2. 他自己買 Mac mini + 申請 LINE / NVIDIA / Cloudflare account
3. 改 env vars
4. 跑 `docker-compose up`（W3 補）
5. 收 NT$30K 安裝費 + NT$5K/mo 顧問費

## 風險 mitigation 已內建

- Hermes coupling → AgentRuntime adapter（D3 LINE 那層順手抽象）
- NVIDIA 漲價 → LLM client 抽象，可換 OpenAI / Anthropic
- 法律風險 → 自動報價時觸發升級規則白名單（規則 4, 7, 9 強制升級）
- 客戶資料外洩 → cloud 用 RLS + 每日 vault export 異地備份
