export const dynamic = "force-dynamic";
import { prisma } from "@/lib/db";
import Link from "next/link";
import { Plus, Calendar, Users } from "lucide-react";
import { formatDate } from "@/lib/utils";

const statusColors: Record<string, string> = {
  DRAFT: "bg-gray-100 text-gray-600",
  OPEN: "bg-green-100 text-green-700",
  CLOSED: "bg-yellow-100 text-yellow-700",
  COMPLETED: "bg-blue-100 text-blue-700",
};

async function getEvents() {
  const slug = process.env.NEXT_PUBLIC_CLUB_SLUG ?? "mumbai-fc";
  const club = await prisma.club.findUnique({ where: { slug } });
  if (!club) return null;

  const events = await prisma.selectionEvent.findMany({
    where: { clubId: club.id },
    include: { _count: { select: { submissions: true } } },
    orderBy: { createdAt: "desc" },
  });

  return { events };
}

export default async function EventsListPage() {
  const data = await getEvents();
  if (!data) return null;
  const { events } = data;

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Selection & Events</h1>
          <p className="text-sm text-gray-600 mt-0.5">{events.length} total</p>
        </div>
        <Link href="/admin/events/new" className="flex items-center gap-2 px-4 py-2.5 bg-[#003087] text-white text-sm font-semibold rounded-lg hover:bg-[#002060] transition-colors">
          <Plus className="h-4 w-4" /> New Event
        </Link>
      </div>

      {events.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-2xl border border-gray-200">
          <Calendar className="h-10 w-10 text-gray-300 mx-auto mb-3" />
          <h3 className="font-semibold text-gray-700">No events yet</h3>
          <p className="text-sm text-gray-700 mt-1">Create your first selection trial or event.</p>
          <Link href="/admin/events/new" className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 bg-[#003087] text-white text-sm font-medium rounded-lg hover:bg-[#002060]">
            <Plus className="h-4 w-4" /> Create Event
          </Link>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-700 text-xs uppercase tracking-wider font-semibold">
              <tr>
                <th className="px-4 py-3 text-left">Event</th>
                <th className="px-4 py-3 text-left">Type</th>
                <th className="px-4 py-3 text-left">Start Date</th>
                <th className="px-4 py-3 text-left">Status</th>
                <th className="px-4 py-3 text-right">Registrations</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {events.map((e) => (
                <tr key={e.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3.5">
                    <Link href={`/admin/events/${e.id}`} className="font-medium hover:text-[#003087] hover:underline line-clamp-1">
                      {e.title}
                    </Link>
                  </td>
                  <td className="px-4 py-3.5 text-gray-700 capitalize">{e.eventType.toLowerCase().replace(/_/g, " ")}</td>
                  <td className="px-4 py-3.5 text-gray-700">{formatDate(e.eventStartDate)}</td>
                  <td className="px-4 py-3.5">
                    <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${statusColors[e.status] ?? "bg-gray-100 text-gray-600"}`}>
                      {e.status}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    <span className="flex items-center gap-1 justify-end text-gray-700">
                      <Users className="h-3.5 w-3.5 text-gray-500" /> {e._count.submissions}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    <Link href={`/admin/events/${e.id}`} className="text-xs text-[#003087] font-medium hover:underline">
                      Review →
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
