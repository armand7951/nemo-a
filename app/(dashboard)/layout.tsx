import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { signOut } from "@/lib/auth";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session) redirect("/login");

  return (
    <div className="flex h-screen bg-zinc-950 text-white">
      {/* Sidebar */}
      <aside className="w-56 border-r border-zinc-800 flex flex-col py-4 px-3 gap-1 shrink-0">
        <div className="px-2 pb-4 mb-2 border-b border-zinc-800">
          <h1 className="text-lg font-bold">
            Nemo<span className="text-green-400">Claw</span>
          </h1>
          <p className="text-xs text-zinc-500 mt-0.5">AI Workforce System</p>
        </div>

        <NavLink href="/" icon="⚡">Dashboard</NavLink>
        <NavLink href="/inbox" icon="📥">Inbox</NavLink>
        <NavLink href="/clients" icon="👥">Clients</NavLink>
        <NavLink href="/projects" icon="📋">Projects</NavLink>
        <NavLink href="/followups" icon="🔔">Follow-ups</NavLink>
        <NavLink href="/employees" icon="🤖">AI Employees</NavLink>
        <NavLink href="/workflows" icon="⚙️">Workflows</NavLink>
        <NavLink href="/memory" icon="🧠">Memory</NavLink>
        <NavLink href="/reports" icon="📊">Reports</NavLink>
        <NavLink href="/settings/line" icon="💬">LINE 設定</NavLink>

        <div className="mt-auto pt-4 border-t border-zinc-800">
          <div className="flex items-center gap-2 px-2 py-1.5 rounded-lg">
            {session.user.image && (
              <img src={session.user.image} className="w-7 h-7 rounded-full" alt="" />
            )}
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium truncate">{session.user.name}</p>
              <p className="text-xs text-zinc-500 truncate">{session.user.email}</p>
            </div>
          </div>
          <form action={async () => { "use server"; await signOut({ redirectTo: "/login" }); }}>
            <button className="w-full text-left text-xs text-zinc-500 hover:text-zinc-300 px-2 py-1 mt-1">
              登出
            </button>
          </form>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-y-auto">{children}</main>
    </div>
  );
}

function NavLink({ href, icon, children }: { href: string; icon: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="flex items-center gap-2.5 px-2 py-2 rounded-lg text-sm text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors"
    >
      <span>{icon}</span>
      <span>{children}</span>
    </Link>
  );
}
