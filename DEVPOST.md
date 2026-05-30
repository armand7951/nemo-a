# 📋 Devpost / Luma Submission Copy

> Copy-paste-ready text for each field. Adjust as you feel.

---

## Project name

```
NemoClaw PM
```

---

## Tagline (1 line, < 100 chars)

```
24/7 AI Project Manager that handles clients while you sleep, only wakes you for real decisions.
```

Alternative:

```
Your AI PM owns the inbound, you own the decisions. Powered by Nemotron + NemoClaw guardrails.
```

---

## Elevator pitch / Short description (300-500 chars)

```
NemoClaw PM is an autonomous AI Project Manager that handles inbound client chats 24/7. It auto-answers 90% of routine traffic (progress updates, FAQ), files everything to a local Obsidian vault, and uses 14 policy-based guardrails to escalate ONLY the decisions a human must make — pricing, timelines, contracts. The owner gets a Discord DM with a one-tap mobile decision page. Built on Nemotron Super 49B + Nano 30B, Hermes framework, and NemoClaw-style policy guardrails.
```

---

## Long description (the "Inspiration / What it does / How we built it" page)

### Inspiration

I'm a solo consultant. Every day inbound client messages drown me — 90% are routine ("how's progress?", "when's our next meeting?"), but the 10% that matter (price, scope, contracts) hide in the noise. I can't sleep with a clear head. I tested existing AI chatbots and they either auto-committed to things they shouldn't (a chatbot agreed to a 30% discount once — disaster), or just forwarded everything to me (useless).

When NVIDIA released **NemoClaw** with policy-based guardrails, I realized: this is the missing piece. Aggressive automation + surgical escalation.

### What it does

1. Clients open `your-domain.com/chat/[token]` and chat freely (web, mobile, tablet — works anywhere)
2. **Nemotron Super 49B** reads each message and classifies it
3. Routine traffic → auto-reply + file to Obsidian vault as structured client card + dialogue transcript
4. Touches one of 14 trigger rules → "稍後回覆您" placeholder + Discord DM to owner's phone
5. Owner taps the DM, sees a mobile-optimized decision page (client message + PM's brief + 3 buttons)
6. Owner approves / rejects / writes instruction → **Nemotron Nano 30B** composes the client reply
7. Client's browser displays the reply within 4 seconds via long-polling
8. Vault gets a git-versioned audit log

**The owner controls the rules.** `PM決策規則.md` lives in their Obsidian vault. They can add, modify, or remove escalation rules anytime — bridge re-reads on every message. Zero redeploy.

### How we built it

- **AI brain (local Python FastAPI):** classification, fact extraction, policy gate, dialogue logging
- **Web UI (Vercel + Next.js 16):** client chat, owner dashboard, decision page
- **Cloudflare Tunnel with launchd watchdog:** auto-restart + auto-sync URL changes to Vercel env (solves quick-tunnel instability)
- **Obsidian vault as source of truth:** privacy-first (data never leaves user's Mac), git auto-commit watcher provides full history
- **Discord bot DM push:** because DMs ALWAYS push to mobile (unlike channel webhooks)
- **Hermes profile system:** custom `pm` profile under owner's existing Hermes install — co-exists with their other agents
- **Long-polling on client browser:** avoids websocket complexity, works through any firewall

### Challenges

- Discord webhook messages don't reliably trigger mobile push notifications. **Solved** by switching to Discord Bot DM, which always pushes.
- Hermes default agent kept responding to PM decision DMs with hallucinated chat. **Solved** by giving the owner a clean "click link → mobile decision page" path that bypasses Hermes entirely for the relay loop.
- Cloudflare quick tunnels die randomly. **Solved** with a launchd watchdog that auto-restarts cloudflared and syncs new URLs to Vercel env in <30s.
- Nemotron Super 49B truncates JSON responses when `max_tokens` is too small (reasoning blocks eat budget). **Solved** by raising max_tokens to 3000 and adding a JSON repair fallback.

### Accomplishments

- Full autonomous loop working: client message → AI classification → escalation → mobile decision → AI composition → client reply, in under 10 seconds
- 100% policy gate accuracy in testing — no false auto-commits on price/scope questions
- User-editable rule file means non-technical owners can tune behavior without code

### What we learned

- LLMs are great at composition, terrible at deterministic relay. The escalation gate must be **rule-based**, not LLM-based, for safety.
- Local-first architecture (Obsidian vault) gives both privacy AND demo-ability — owner can show file changes happening live.
- Quick tunnels are a great prototype tool but unstable; watchdog wrappers are essential.

### What's next

- Voice input for client chat (Whisper)
- Multi-PM mode (different rule files per client tier)
- Slack / Telegram alongside Discord
- Auto-summarize the day's escalations into a morning briefing

---

## Built with

```
Nemotron Super 49B
Nemotron Nano 30B
NVIDIA NIM API
Hermes Agent (Nous Research)
Next.js 16
TypeScript
Tailwind CSS 4
Prisma 5
Supabase Postgres
pgvector
FastAPI
Python 3.14
Cloudflare Tunnel
Obsidian
Discord Bot API
NextAuth.js v5
Vercel
launchd
```

---

## Demo video URL

```
[Add YouTube unlisted link here after recording]
```

Recommended: upload to YouTube as "Unlisted" so judges can view without it being public.

---

## "Try it out" links

```
🌐 Live app:        https://nemoclaw-orcin.vercel.app
👥 Client chat demo: https://nemoclaw-orcin.vercel.app/chat/demo-public-001
📦 GitHub:          https://github.com/armand7951/nemo-a
📺 Demo video:      [YouTube link]
```

> Note: client chat at `/chat/demo-public-001` is live and reachable. Visitors can try sending messages; the PM will respond. They won't be able to escalate to a real owner, but they can experience the AI conversation.

---

## Team

```
Armand (armand7951@gmail.com)
Solo founder & developer
GitHub: armand7951
```

---

## Hackathon track

```
Framework: Hermes (Nous Research) — accepted framework #2
Required model: Nemotron — ✅ Super 49B + Nano 30B
Bonus track: NemoClaw with policy-based guardrails — ✅ 14-rule gate + owner-editable rule file
```

---

## Screenshots to include (5 recommended)

1. **Client chat in action** — `/chat/[token]` showing a multi-turn conversation including the blue "Armand 確認後回覆" badge
2. **Mobile decision page** — phone view of `/decisions/[esc_id]` with the 3 action buttons
3. **Owner dashboard** — `/` with KPI cards + active projects + pending decisions
4. **Project detail page** — `/projects/[id]` showing the PM 決策事件 section with mix of pending + resolved
5. **Obsidian vault** — file tree with `客戶/`, `對話/`, `PM決策日誌.md` populated; one client card opened to show structured data

---

## Submission checklist

- [ ] Devpost project page filled
- [ ] All "Built with" tags added
- [ ] 5 screenshots uploaded
- [ ] Demo video link added (YouTube unlisted)
- [ ] GitHub repo public + README polished
- [ ] Live app reachable + tunnel running
- [ ] Luma registration confirmed
- [ ] Team member info added
- [ ] Submitted before May 28, 12:00 PM PDT
