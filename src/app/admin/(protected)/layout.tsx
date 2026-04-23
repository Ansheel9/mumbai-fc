import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Shield, CalendarDays, BarChart3, Settings, LogOut, IndianRupee, Building2 } from "lucide-react";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) redirect("/admin/login");

  const slug = process.env.NEXT_PUBLIC_CLUB_SLUG ?? "mumbai-fc";
  const club = await prisma.club.findUnique({ where: { slug } });

  // Verify admin permission
  if (club) {
    const perm = await prisma.adminPermission.findFirst({
      where: { clubId: club.id, email: session.user.email, isActive: true },
    });
    if (!perm) redirect("/admin/login?error=unauthorized");
  }

  return (
    <div className="min-h-screen flex bg-gray-100">
      {/* Sidebar */}
      <aside className="w-64 bg-[#003087] text-white flex flex-col">
        <div className="px-5 py-5 border-b border-blue-700">
          <div className="flex items-center gap-2">
            <Shield className="h-6 w-6 text-yellow-400" />
            <div>
              <div className="font-bold text-sm leading-tight">{club?.name ?? "Mumbai FC"}</div>
              <div className="text-xs text-blue-300">Admin Dashboard</div>
            </div>
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1">
          {[
            { href: "/admin", icon: BarChart3, label: "Overview" },
            { href: "/admin/events", icon: CalendarDays, label: "Selection & Events" },
            { href: "/admin/financial", icon: IndianRupee, label: "Financial" },
            { href: "/admin/governance", icon: Building2, label: "Governance" },
            { href: "/admin/settings", icon: Settings, label: "Settings" },
          ].map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-blue-100 hover:text-white hover:bg-blue-700 transition-colors"
            >
              <item.icon className="h-4 w-4" />
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="px-3 py-3 border-t border-blue-700 space-y-1">
          <Link href="/" className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-blue-300 hover:text-white hover:bg-blue-700 transition-colors">
            ← View Public Site
          </Link>
          <a href="/api/auth/signout" className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-blue-300 hover:text-white hover:bg-blue-700 transition-colors">
            <LogOut className="h-3.5 w-3.5" /> Sign Out
          </a>
        </div>

        {/* User info */}
        <div className="px-5 py-3 bg-blue-900/40 text-xs text-blue-300 truncate">
          {session.user.email}
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-auto">
        {children}
      </main>
    </div>
  );
}
