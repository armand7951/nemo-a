import type { AIDraft, Client } from "@prisma/client";

export type RiskLevel = "LOW" | "MEDIUM" | "HIGH";

export interface PolicyResult {
  autoSend: boolean;
  requireApproval: boolean;
  riskLevel: RiskLevel;
  reason: string;
}

const SENSITIVE_KEYWORDS = [
  "報價", "合約", "付款", "退款", "法律", "取消", "終止", "訴訟",
  "price", "contract", "payment", "refund", "legal", "cancel",
];

function daysSince(date: Date | null): number {
  if (!date) return 9999;
  return Math.floor((Date.now() - date.getTime()) / (1000 * 60 * 60 * 24));
}

export function evaluatePolicy(
  draft: Pick<AIDraft, "type" | "content" | "subject">,
  client: Pick<Client, "status" | "lastContactAt" | "createdAt">
): PolicyResult {
  // Policy 1: VIP 客戶 → 永遠人工審核
  if (client.status === "VIP") {
    return {
      autoSend: false,
      requireApproval: true,
      riskLevel: "HIGH",
      reason: "VIP 客戶需人工把關",
    };
  }

  // Policy 2: 新客戶（< 30 天）→ 人工審核
  const daysSinceCreated = daysSince(client.createdAt);
  if (daysSinceCreated < 30) {
    return {
      autoSend: false,
      requireApproval: true,
      riskLevel: "MEDIUM",
      reason: "新客戶關係建立中（< 30 天）",
    };
  }

  // Policy 3: 含敏感關鍵字 → 人工審核
  const contentLower = (draft.content + (draft.subject ?? "")).toLowerCase();
  const hasSensitive = SENSITIVE_KEYWORDS.some((kw) =>
    contentLower.includes(kw.toLowerCase())
  );
  if (hasSensitive) {
    return {
      autoSend: false,
      requireApproval: true,
      riskLevel: "HIGH",
      reason: "包含敏感商業內容（金額/合約/法律）",
    };
  }

  // Policy 4: 提案類型 → 永遠人工審核
  if (draft.type === "PROPOSAL") {
    return {
      autoSend: false,
      requireApproval: true,
      riskLevel: "MEDIUM",
      reason: "提案草稿需人工確認後送出",
    };
  }

  // Policy 5: 一般跟進信 + 老客戶（> 90 天關係）→ 可自動送出
  if (draft.type === "EMAIL_FOLLOWUP" && daysSinceCreated > 90) {
    return {
      autoSend: true,
      requireApproval: false,
      riskLevel: "LOW",
      reason: "常規跟進信，老客戶關係穩定",
    };
  }

  // Default: 進 queue 等審核
  return {
    autoSend: false,
    requireApproval: true,
    riskLevel: "MEDIUM",
    reason: "預設審核機制",
  };
}
