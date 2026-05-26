import { auth } from "@/lib/auth";
import { db } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

const EMPLOYEE_TYPES = [
  { value: "PM", label: "PM 專案經理", icon: "📋", desc: "撰寫提案、產出專案規劃" },
  { value: "RELATIONSHIP", label: "客戶關係", icon: "🤝", desc: "管理客戶互動、發送跟進郵件" },
  { value: "FOLLOWUP", label: "跟進助理", icon: "📧", desc: "自動化郵件回覆與提醒" },
  { value: "SEO", label: "SEO 顧問", icon: "🔍", desc: "內容優化與關鍵字研究" },
  { value: "CUSTOM", label: "自訂員工", icon: "⚡", desc: "自訂角色與工作職責" },
];

export default async function EmployeesPage() {
  const session = await auth();
  if (!session) return null;

  const employees = await db.aIEmployee.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { drafts: true, workflowRuns: true } } },
  });

  async function createEmployee(formData: FormData) {
    "use server";
    const sess = await auth();
    if (!sess) return;
    await db.aIEmployee.create({
      data: {
        userId: sess.user.id,
        name: formData.get("name") as string,
        type: formData.get("type") as string as any,
        persona: formData.get("persona") as string || undefined,
      },
    });
    revalidatePath("/employees");
  }

  async function toggleEmployee(id: string, _: FormData) {
    "use server";
    const emp = await db.aIEmployee.findUnique({ where: { id } });
    if (!emp) return;
    await db.aIEmployee.update({ where: { id }, data: { isActive: !emp.isActive } });
    revalidatePath("/employees");
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold">AI 員工</h2>
          <p className="text-zinc-500 text-sm mt-0.5">管理你的 AI 工作人員</p>
        </div>
        <span className="text-sm text-zinc-500">{employees.length} 位員工</span>
      </div>

      {/* Create form */}
      <form action={createEmployee} className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 space-y-4">
        <p className="text-sm font-medium text-zinc-300">招募新 AI 員工</p>
        <div className="grid grid-cols-2 gap-3">
          <input name="name" placeholder="員工名稱 *" required
            className="bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-green-500" />
          <select name="type" required
            className="bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-green-500">
            {EMPLOYEE_TYPES.map(t => (
              <option key={t.value} value={t.value}>{t.icon} {t.label}</option>
            ))}
          </select>
        </div>
        <textarea name="persona" placeholder="自訂人格設定（選填）..." rows={2}
          className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-green-500 resize-none" />
        <button type="submit"
          className="px-4 py-2 bg-green-600 hover:bg-green-500 text-white text-sm font-medium rounded-lg transition-colors">
          + 招募員工
        </button>
      </form>

      {/* Employee type cards */}
      {employees.length === 0 && (
        <div className="grid grid-cols-3 gap-3">
          {EMPLOYEE_TYPES.slice(0, 3).map(t => (
            <div key={t.value} className="bg-zinc-900/50 border border-zinc-800/50 rounded-xl p-4 text-center opacity-50">
              <div className="text-2xl mb-2">{t.icon}</div>
              <p className="text-sm font-medium text-zinc-300">{t.label}</p>
              <p className="text-xs text-zinc-600 mt-1">{t.desc}</p>
            </div>
          ))}
        </div>
      )}

      {/* Employee list */}
      <div className="space-y-3">
        {employees.map((emp) => {
          const typeInfo = EMPLOYEE_TYPES.find(t => t.value === emp.type);
          return (
            <div key={emp.id} className={`bg-zinc-900 border rounded-xl p-5 ${emp.isActive ? "border-zinc-800" : "border-zinc-800/30 opacity-60"}`}>
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-zinc-800 flex items-center justify-center text-xl">
                    {typeInfo?.icon ?? "🤖"}
                  </div>
                  <div>
                    <p className="font-medium">{emp.name}</p>
                    <p className="text-xs text-zinc-500">{typeInfo?.label} · 產出 {emp._count.drafts} 份草稿</p>
                  </div>
                </div>
                <form action={toggleEmployee.bind(null, emp.id)}>
                  <button type="submit" className={`text-xs px-3 py-1.5 rounded-lg transition-colors ${
                    emp.isActive
                      ? "bg-green-500/10 text-green-400 hover:bg-red-500/10 hover:text-red-400"
                      : "bg-zinc-800 text-zinc-500 hover:bg-green-500/10 hover:text-green-400"
                  }`}>
                    {emp.isActive ? "● 上班中" : "○ 休息中"}
                  </button>
                </form>
              </div>
              {emp.persona && (
                <p className="mt-3 text-xs text-zinc-500 bg-zinc-950 rounded-lg p-3 border border-zinc-800">
                  {emp.persona}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
