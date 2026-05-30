# 🧠 NemoClaw PM — Autonomous 24/7 AI Project Manager

> **You sleep. Your AI PM keeps your clients happy. It only wakes you for decisions that truly need you.**

Built for the [**NVIDIA Agent Hackathon**](https://luma.com/agent-challenge) · May 28, 2026

[**🌐 Live**](https://nemoclaw-orcin.vercel.app) · [**🎥 Demo video**](#) · **Powered by Nemotron · Hermes · NemoClaw guardrails**

---

## The problem

Solo founders and freelancers drown in inbound client chat. 90% is FAQ-able ("how's progress?", "when's our meeting?"). The 10% that matters (price, scope, contract) hides in the noise. Existing chatbots either auto-commit to things they shouldn't, or forward everything — useless either way.

NemoClaw PM solves this with **policy-gated autonomy**: the AI handles routine traffic but ALWAYS escalates the 14 decisions a human must make.

---

## How it works

```
1. Client opens https://your-app/chat/[token]  →  chats freely
2. PM (Nemotron Super 49B) classifies the message
        ├── Routine question     → auto-reply + file to vault
        ├── New facts revealed   → update client card
        └── Hits one of 14 rules → "稍後回覆您" + push Armand
3. Armand's phone vibrates: Discord DM with one-tap link
4. Tap → mobile decision page → "approve" / "reject" / write instruction
5. Nemotron Nano composes the client reply
6. Client's browser auto-displays it within 4s (long-poll)
7. Vault gets full audit log, git-versioned
```

**The user owns the rules.** `PM決策規則.md` lives in their Obsidian vault — they can add, modify, or remove escalation rules at any time. The bridge re-reads the file on every message. Zero redeploy.

---

## Architecture

```
┌──────────────────────────────────────────────────────────────┐
│  Client browser  (anywhere on the internet)                  │
│  /chat/[token]   ← long-polls every 4s for new PM replies    │
└───────────────────────┬──────────────────────────────────────┘
                        │
                        ▼
┌──────────────────────────────────────────────────────────────┐
│  Vercel (Next.js 16)                                         │
│  • Public:  /chat/[token]  /decisions/[esc_id]               │
│  • Owner:   /(dashboard)/*                                   │
│  • API:     /api/pm-chat   /api/decisions/*   /api/poll/[t]  │
└───────────────────────┬──────────────────────────────────────┘
                        │  Cloudflare Tunnel  (auto-restart watchdog)
                        ▼
┌──────────────────────────────────────────────────────────────┐
│  Local Bridge  (FastAPI · Python · :8421)                    │
│  • POST /chat       — classify → file → escalate-or-reply   │
│  • GET  /pending    — list escalations                       │
│  • POST /decision   — owner resolves an escalation           │
│  • GET  /poll/<t>   — drain pending replies for a client     │
│                                                              │
│  Hot-reloads PM決策規則.md on every message                  │
└────────┬─────────────────────────┬────────────┬──────────────┘
         │                         │            │
         ▼                         ▼            ▼
┌──────────────────┐  ┌──────────────────┐  ┌────────────────┐
│ NVIDIA NIM       │  │ Obsidian Vault   │  │ Discord Bot    │
│ ─────────        │  │ (privacy-first)  │  │ Direct Message │
│ • Nemotron-Super │  │ ├ 客戶/          │  │ to owner       │
│   (reasoning)    │  │ ├ 專案/          │  │                │
│ • Nemotron-Nano  │  │ ├ 對話/          │  │ Triggered only │
│   (composition)  │  │ ├ PM決策日誌.md  │  │ on escalation  │
│                  │  │ └ PM決策規則.md★ │  │                │
└──────────────────┘  └──────────────────┘  └────────────────┘
                          ★ User-editable rules file
                            (no redeploy needed)
```

---

## 🛡️ The 14 escalation rules

These are the rules PM ships with. **Owner edits them anytime via Obsidian** — bridge re-reads on every message.

| # | Trigger | Severity | What PM tells the client |
|---|---|---|---|
| 1 | Price, quote, discount, payment terms | 🔴 HIGH | 報價部分我需要跟 Armand 確認後回覆您 |
| 2 | Timeline / delivery date commitments | 🔴 HIGH | 交付時程我需要跟 Armand 對齊後確認 |
| 3 | Contract clauses / SOW / IP terms | 🔴 HIGH | 合約條款的部分我請 Armand 親自跟您討論 |
| 4 | Complaints / frustration / anger | 🔴 HIGH | 我了解您的感受，會立刻請 Armand 跟您聯繫 |
| 5 | Refund / cancellation / termination | 🔴 HIGH | 這部分需要 Armand 親自處理 |
| 6 | First-time contact (vault empty) | 🟡 MEDIUM | Armand 會在 24 小時內親自跟您聯繫 |
| 7 | NDA / confidential / sensitive | 🔴 HIGH | 我請 Armand 跟您單獨討論 |
| 8 | Topic not in vault (unknown) | 🟡 MEDIUM | 讓我先確認一下，稍後回覆您 |
| 9 | New stakeholder / contact change | 🟡 MEDIUM | 我會通知 Armand |
| 10 | Competitor / comparison shopping | 🟡 MEDIUM | 我請 Armand 跟您深入聊聊 |
| 11 | F2F meeting / video call request | 🔴 HIGH | 會議時間我需要跟 Armand 對日曆 |
| 12 | Portfolio / case studies / demo | 🟡 MEDIUM | 我請 Armand 整理適合的案例 |
| 13 | Referral / introducing a friend | 🔴 HIGH | 太感謝！我立刻通知 Armand 接觸 |
| 14 | PM unable to answer 2× in a row | 🟡 MEDIUM | (internal — fills knowledge gap) |

---

## 🛠️ Tech stack

| Layer | Stack |
|---|---|
| AI | NVIDIA Nemotron Super 49B (reasoning) + Nano 30B (composition) via NVIDIA NIM |
| Agent framework | Hermes (Nous Research) — custom `pm` profile |
| Web | Next.js 16 (App Router · Server Components · Server Actions) · TypeScript · Tailwind 4 |
| DB | Supabase Postgres · Prisma 5 · pgvector (1024-dim NVIDIA embeddings) |
| Local brain | FastAPI · Python 3.14 · Uvicorn |
| Tunneling | Cloudflare Tunnel + launchd watchdog (auto-restart + URL sync) |
| Vault | Obsidian + git auto-commit watcher |
| Owner notify | Discord Bot DM |
| Auth | NextAuth.js v5 (Google OAuth) |
| Deploy | Vercel (cloud) + launchd (local services) |

---

## 🚀 Quick start (local dev)

```bash
# 1. Vercel app
cd nemoclaw
cp .env.local.example .env.local           # fill NVIDIA_API_KEY, DATABASE_URL, etc.
npm install && npx prisma generate
npm run dev                                # → http://localhost:3000

# 2. Local bridge
cd ../nemoclaw-bridge
pip install fastapi uvicorn openai
python3 server.py                          # → http://127.0.0.1:8421

# 3. Tunnel (watchdog, keeps URL synced to Vercel env)
brew install cloudflared
./run-tunnel.sh

# 4. Seed demo data
cd ../nemoclaw
npx tsx scripts/seed-projects.ts           # 7 clients × 9 projects
npx tsx scripts/seed-interactions.ts       # 32 interaction history
```

---

## 🎬 Demo flow (3-min video script)

See [DEMO_SCRIPT.md](./DEMO_SCRIPT.md).

---

## 🏆 Hackathon submission

**Event:** NVIDIA Agent Hackathon · May 28, 2026 · [Luma](https://luma.com/agent-challenge)

| Requirement | How we meet it |
|---|---|
| ✅ Run autonomously | 90% of client traffic auto-resolved without human touch |
| ✅ Use Nemotron core | Super 49B + Nano 30B, both via NVIDIA NIM |
| ✅ Solve real problem | Solo-founder client comm overload — quantified pain |
| ✅ Deployable + persistent | Vercel + Obsidian vault + git history |
| ✅ Retrieval / Automation / Analysis / Orchestration | Vault search · cron-able · sentiment · multi-tool pipeline |
| 🎁 NemoClaw policy guardrails | 14-rule gate + user-editable rule file = HITL where it matters |
| 🎁 Hermes framework | Custom `pm` profile under Hermes default install |

---

## 📜 License

MIT — see [LICENSE](./LICENSE)

---

**Built by [Armand](https://github.com/armand7951) · 5/26-28, 2026** · with [Nemotron](https://build.nvidia.com/nemotron) · [Hermes](https://github.com/NousResearch/Hermes-Agent) · [Obsidian](https://obsidian.md) · [Cloudflare Tunnel](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/) · [Vercel](https://vercel.com)
