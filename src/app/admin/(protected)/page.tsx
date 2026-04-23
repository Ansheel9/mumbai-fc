export const dynamic = "force-dynamic";
import { prisma } from "@/lib/db";
import Link from "next/link";
import { CalendarDays, Users, CheckCircle, Clock } from "lucide-react";
import { formatDate } from "@/lib/utils";

async function getOverview() {
  const slug = process.env.NEXT_PUBLIC_CLUB_SLUG ?? "mumbai-fc";
  const club = await prisma.club.findUnique({ where: { slug } });
  if (!club) return null;

  const [eventCount, openEvents, pendingSubmissions, memberCount] = await Promise.all([
    prisma.selectionEvent.count({ where: { clubId: club.id } }),
    prisma.selectionEvent.findMany({
      where: { clubId: club.id, status: "OPEN" },
      include: { _count: { select: { submissions: true } } },
    }),
    prisma.formSubmission.count({ where: { clubId: club.id, status: "PENDING" } }),
    prisma.clubMembership.count({ where: { clubId: club.id, isActive: true } }),
  ]);

  return { club, eventCount, openEvents, pendingSubmissions, memberCount };
}

export default async function AdminOverviewPage() {
  const data = await getOverview();
  if (!data) return <div className="p-8 text-red-600">Club not found.</div>;
  const { club, eventCount, openEvents, pendingSubmissions, memberCount } = data;

  const daysAgo = club.lastContentUpdatedAt
    ? Math.floor((Date.now() - new Date(club.lastContentUpdatedAt).getTime()) / (1000 * 60 * 60 * 24))
    : null;

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Welcome back</h1>
        <p className="text-gray-600 text-sm mt-0.5">{club.fullName}</p>
      </div>

      {/* Compliance banner */}
      {daysAgo !== null && daysAgo >= 12 && (
        <div className={`rounded-xl p-4 mb-6 flex items-center justify-between gap-4 ${daysAgo >= 14 ? "bg-red-50 border border-red-200" : "bg-yellow-50 border border-yellow-200"}`}>
          <div className="flex items-center gap-2 text-sm">
            <Clock className={`h-4 w-4 shrink-0 ${daysAgo >= 14 ? "text-red-500" : "text-yellow-500"}`} />
            <span className={daysAgo >= 14 ? "text-red-700" : "text-yellow-700"}>
              <strong>Website last updated {daysAgo} days ago.</strong>
              {daysAgo >= 14 ? " Government guidelines require updates at least once a fortnight. Please publish new content." : " Consider updating soon to stay compliant."}
            </span>
          </div>
          <Link href="/admin/content" className={`shrink-0 text-xs font-medium px-3 py-1.5 rounded-lg ${daysAgo >= 14 ? "bg-red-600 text-white hover:bg-red-700" : "bg-yellow-400 text-gray-900 hover:bg-yellow-300"}`}>
            Update Now
          </Link>
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {[
          { icon: CalendarDays, label: "Total Events", value: eventCount, color: "text-blue-600 bg-blue-50" },
          { icon: Clock, label: "Open Events", value: openEvents.length, color: "text-green-600 bg-green-50" },
          { icon: Clock, label: "Pending Reviews", value: pendingSubmissions, color: "text-orange-600 bg-orange-50" },
          { icon: Users, label: "Club Members", value: memberCount, color: "text-purple-600 bg-purple-50" },
        ].map((s) => (
          <div key={s.label} className="bg-white rounded-xl border border-gray-200 p-5">
            <div className={`inline-flex p-2 rounded-lg mb-3 ${s.color}`}>
              <s.icon className="h-5 w-5" />
            </div>
            <div className="text-2xl font-bold text-gray-900">{s.value}</div>
            <div className="text-sm text-gray-600 mt-0.5">{s.label}</div>
          </div>
        ))}
      </div>

      {/* Open events */}
      {openEvents.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
            <h2 className="font-semibold text-gray-800">Open Events</h2>
            <Link href="/admin/events" className="text-[#003087] text-sm font-medium hover:underline">View all →</Link>
          </div>
          <div className="divide-y divide-gray-50">
            {openEvents.map((e) => (
              <Link key={e.id} href={`/admin/events/${e.id}`} className="flex items-center justify-between px-5 py-3.5 hover:bg-gray-50 transition-colors">
                <div>
                  <p className="font-medium text-sm">{e.title}</p>
                  <p className="text-xs text-gray-600 mt-0.5">Starts {formatDate(e.eventStartDate)}</p>
                </div>
                <div className="text-right">
                  <div className="text-sm font-semibold text-gray-800">{e._count.submissions}</div>
                  <div className="text-xs text-gray-600">registrations</div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Quick links */}
      <div className="mt-6 grid grid-cols-2 md:grid-cols-3 gap-3">
        {[
          { href: "/admin/events/new", label: "Create New Event" },
          { href: "/admin/events", label: "Review Submissions" },
          { href: "/admin/settings", label: "Manage Admin Access" },
        ].map((l) => (
          <Link key={l.href} href={l.href} className="bg-white border border-gray-200 rounded-xl px-4 py-3 text-sm font-medium text-gray-700 hover:bg-gray-50 hover:border-[#003087] transition-colors">
            {l.label} →
          </Link>
        ))}
      </div>
    </div>
  );
}
