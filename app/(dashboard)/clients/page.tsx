import { auth } from "@/lib/auth";
import { db } from "@/lib/prisma";
import Link from "next/link";
import { revalidatePath } from "next/cache";
import BusinessCardUpload from "./BusinessCardUpload";

export default async function ClientsPage() {
  const session = await auth();
  if (!session) return null;

  const clients = await db.client.findMany({
    where: { userId: session.user.id },
    orderBy: { updatedAt: "desc" },
    include: {
      _count: { select: { memories: true, interactions: true, drafts: true } },
    },
  });

  async function createClient(formData: FormData) {
    "use server";
    const sess = await auth();
    if (!sess) return;
    await db.client.create({
      data: {
        userId: sess.user.id,
        name: formData.get("name") as string,
        email: formData.get("email") as string || undefined,
        company: formData.get("company") as string || undefined,
      },
    });
    revalidatePath("/clients");
  }

  const statusColor: Record<string, string> = {
    ACTIVE: "bg-green-500/10 text-green-400",
    VIP: "bg-purple-500/10 text-purple-400",
    PROSPECT: "bg-blue-500/10 text-blue-400",
    INACTIVE: "bg-zinc-500/10 text-zinc-400",
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">客戶管理</h2>
        <div className="flex items-center gap-4">
          <BusinessCardUpload />
          <span className="text-sm text-zinc-500">{clients.length} 位客戶</span>
        </div>
      </div>

      {/* Quick add form */}
      <form action={createClient} className="bg-zinc-900 border border-zinc-800 rounded-xl p-4">
        <p className="text-sm font-medium mb-3 text-zinc-300">快速新增客戶</p>
        <div className="flex gap-3">
          <input name="name" placeholder="姓名 *" required
            className="flex-1 bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-green-500" />
          <input name="email" placeholder="Email"
            className="flex-1 bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-green-500" />
          <input name="company" placeholder="公司"
            className="flex-1 bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-green-500" />
          <button type="submit"
            className="px-4 py-2 bg-green-600 hover:bg-green-500 text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap">
            + 新增
          </button>
        </div>
      </form>

      {/* Client list */}
      <div className="grid gap-3">
        {clients.length === 0 ? (
          <div className="text-center py-12 text-zinc-500 text-sm">尚無客戶，從上方新增開始</div>
        ) : (
          clients.map((client) => (
            <Link key={client.id} href={`/clients/${client.id}`}
              className="flex items-center justify-between bg-zinc-900 border border-zinc-800 hover:border-zinc-700 rounded-xl p-4 transition-colors">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-full bg-zinc-700 flex items-center justify-center text-lg font-bold">
                  {client.name[0]}
                </div>
                <div>
                  <p className="font-medium">{client.name}</p>
                  <p className="text-sm text-zinc-500">
                    {client.company ?? ""}
                    {client.position ? (client.company ? ` · ${client.position}` : client.position) : ""}
                    {(client.company || client.position) && client.email ? " · " : ""}
                    {client.email ?? ""}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <div className="text-right text-xs text-zinc-500">
                  <p>🧠 {client._count.memories} 記憶</p>
                  <p>📧 {client._count.interactions} 互動</p>
                </div>
                <span className={`text-xs px-2 py-0.5 rounded-full ${statusColor[client.status]}`}>
                  {client.status}
                </span>
              </div>
            </Link>
          ))
        )}
      </div>
    </div>
  );
}
