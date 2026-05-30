# 🎬 NemoClaw PM — Demo Script (3 minutes)

> Goal: show the **autonomous PM loop** end-to-end. Speak naturally, don't read robotically. Mandarin or English — match your comfort.

---

## 🎯 Tools you need open before recording

| App | Purpose |
|---|---|
| **Chrome window A** | `https://nemoclaw-orcin.vercel.app/chat/demo-client-001` — pretending to be a new client |
| **Chrome window B** | `https://nemoclaw-orcin.vercel.app/` — Armand's dashboard |
| **Obsidian** | Vault open, file tree visible, `客戶/` and `對話/` folders expanded |
| **Phone** | Discord open, ready for DM |
| **Discord desktop** | `#pm-alerts` channel + 小小喵 DM |
| **Terminal (optional)** | `tail -f /tmp/nemoclaw-bridge.log` running |

Pre-clean: `python3 /tmp/cleanup-mocks.py` to clear pending so demo escalation is the only one.

---

## 🎞️ Script

### **00:00 – 00:15** · Hook

> "I'm a solo consultant. Every day clients hit me with questions — 90% are routine: how's progress, when's our meeting. But the 10% that matter — pricing, deadlines, contracts — hide in the noise. I can't sleep, can't focus.
>
> So I built **NemoClaw PM** — my AI handles inbound 24/7, and only wakes me when a real decision is needed."

*(Show NemoClaw logo on dashboard)*

---

### **00:15 – 00:55** · Scene 1 — Client chats, PM auto-resolves

*(Switch to Chrome window A, blank chat)*

> "Here's a client opening my chat link. They could be on any device — laptop, phone."

**Type as client:** `你好，我是周大哥，做餐飲連鎖的，想問你們上次的提案進度`

*(Wait ~5s for PM reply)*

> "PM reads the message, knows this is a progress question — not an escalation trigger. It auto-looks up the project in my vault, answers based on the latest update."

*(Highlight the PM reply showing project status)*

*(Switch to Obsidian briefly — point at `客戶/周大哥.md` file appearing in real time)*

> "And behind the scenes, my Obsidian vault just got a new client card and a dialogue transcript. All locally, no cloud DB for sensitive client data."

---

### **00:55 – 01:35** · Scene 2 — Sensitive question → escalation

*(Back to Chrome A)*

**Type as client:** `對了我預算 80 萬可以做嗎？11/30 前要上線`

*(PM responds with "稍後回覆您" placeholder)*

> "Now they ask about price AND deadline — two of my 14 escalation rules just fired. PM doesn't commit. It politely holds the client and pushes a Discord DM to my phone."

*(Show phone Discord notification appearing — 5s wait)*

*(Pick up phone, show DM card)*

> "I'm AFK, but my phone just got an escalation card — client name, the exact question, PM's brief, and a one-tap link."

---

### **01:35 – 02:15** · Scene 3 — Mobile decision → client auto-receives

*(Tap link on phone, decision page loads)*

> "Mobile-optimized decision page. I can approve PM's suggestion, reject, or write a custom instruction."

**Tap "✏️ 給指示讓 AI 寫"** → type: `報價 80 萬可以，要分兩期付款，11/30 前可交付`

**Tap 「AI 幫我寫回覆」**

*(Wait ~3s)*

*(Switch back to Chrome A — client view)*

> "And the client's browser just got the reply within 4 seconds. Note the blue badge — 'Armand 確認後回覆' — they know it came from a human decision, not a vending machine."

---

### **02:15 – 02:45** · Scene 4 — Audit & memory

*(Switch to Chrome B — dashboard)*

> "Back on my control panel: live KPIs, project board across stages, and every escalation logged."

*(Click into 案件 board → click 周大哥's project → scroll to show 'PM 決策事件' section with the just-resolved entry)*

> "Each project page shows all PM escalations for that client — pending in red, resolved in green. Full audit trail."

*(Switch to Obsidian — open PM決策日誌.md)*

> "And in my Obsidian vault: every escalation, every decision, every reply — git-versioned. I own this data. If I close my Vercel account tomorrow, my entire client history is still on my Mac."

---

### **02:45 – 03:00** · Closing

> "Built on **Nemotron Super 49B** for reasoning, **Nemotron Nano 30B** for composition, **Hermes** framework, and **NemoClaw-style policy guardrails**.
>
> The owner-editable rule file in my vault means I add new escalation triggers in 10 seconds — no redeploy.
>
> This is what a 24/7 AI PM should look like: aggressive automation, surgical escalation."

*(End on dashboard view + a final "Thank you" overlay)*

---

## ⏱️ Timing cheatsheet

| Time | Action | Key shot |
|---|---|---|
| 0:00 | Hook + logo | Dashboard hero |
| 0:15 | Open chat window | URL bar |
| 0:25 | Client asks about progress | Message bubble |
| 0:35 | PM replies (auto) | Reply bubble |
| 0:45 | Show Obsidian vault file appearing | File tree zoom |
| 0:55 | Client asks about price + deadline | Message bubble |
| 1:05 | PM holds + Discord notification | Phone screen |
| 1:25 | Pick up phone, show DM | Phone Discord |
| 1:35 | Tap link → mobile decision page | Phone browser |
| 1:50 | Write Armand's instruction | Phone input |
| 2:00 | Tap "AI 幫我寫" | Submit |
| 2:05 | Switch back to client view | Reply appearing |
| 2:15 | Open dashboard | Stats |
| 2:25 | Open project detail page | PM 決策事件 section |
| 2:35 | Open Obsidian audit log | git log |
| 2:45 | Closing voiceover | Outro card |

---

## 🎚️ Recording tips

1. **Pre-trigger one escalation** before hitting record so the DM is already there for Scene 2
2. Use a **clean Chrome profile** (no bookmarks bar / no extensions visible)
3. Hide Obsidian's left sidebar pane initially; reveal it dramatically when filing happens
4. **Mute system notifications** except Discord
5. Record at **1080p, 30fps** minimum; export as MP4 H.264
6. Upload to YouTube (unlisted is fine) — Devpost accepts the link

---

## 🎙️ Voiceover word count

Target: ~430 words for 3 minutes (~140 wpm conversational pace). Current script is ~415 words — good buffer.

---

## ✅ Pre-flight checklist

- [ ] Bridge running (`curl http://127.0.0.1:8421/` returns ok)
- [ ] Tunnel running (`launchctl list | grep nemoclaw`)
- [ ] Discord bot online + DM reachable
- [ ] Demo client token has NO pending escalations (clean state)
- [ ] Obsidian vault has the 7 demo clients
- [ ] Phone WiFi + Discord notifications ON, DND OFF
- [ ] Screen recorder ready (QuickTime + iPhone mirror or Loom)
- [ ] Practice run-through done once
