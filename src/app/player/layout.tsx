import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Shield, Home, Calendar, Bell, LogOut } from "lucide-react";

export default async function PlayerLayout({ children }: { children: React.ReactNode }) {
  const session = await getServerSession(authOptions);
  if (!session?.user) redirect("/login");

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Top nav */}
      <header className="bg-[#003087] text-white sticky top-0 z-40 shadow">
        <div className="max-w-4xl mx-auto px-4 flex items-center justify-between h-14">
          <Link href="/" className="flex items-center gap-1.5 text-sm font-semibold">
            <Shield className="h-5 w-5 text-yellow-400" />
            <span>Mumbai FC</span>
          </Link>
          <div className="flex items-center gap-1">
            {[
              { href: "/player", icon: Home, label: "Home" },
              { href: "/player/applications", icon: Calendar, label: "Applications" },
              { href: "/player/notifications", icon: Bell, label: "Notices" },
            ].map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs text-blue-200 hover:text-white hover:bg-blue-700 transition-colors"
              >
                <item.icon className="h-3.5 w-3.5" />
                {item.label}
              </Link>
            ))}
            <a href="/api/auth/signout" className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs text-blue-300 hover:text-white hover:bg-blue-700 transition-colors ml-1">
              <LogOut className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-4xl mx-auto w-full px-4 py-6">
        {children}
      </main>
    </div>
  );
}
