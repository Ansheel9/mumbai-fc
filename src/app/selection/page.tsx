export const revalidate = 60;
import { prisma } from "@/lib/db";
import { Navbar } from "@/components/public/Navbar";
import { Footer } from "@/components/public/Footer";
import { formatDate, formatCurrency } from "@/lib/utils";
import Link from "next/link";
import Image from "next/image";
import { Calendar, MapPin, Clock, Users, ChevronDown, IndianRupee } from "lucide-react";
import { ApplyButton } from "@/components/public/ApplyButton";

async function getData() {
  const slug = process.env.NEXT_PUBLIC_CLUB_SLUG ?? "mumbai-fc";
  const club = await prisma.club.findUnique({ where: { slug } });
  if (!club) return null;

  const [openEvents, completedEvents] = await Promise.all([
    prisma.selectionEvent.findMany({
      where: { clubId: club.id, status: { in: ["OPEN", "CLOSED"] } },
      include: { formSchema: true, _count: { select: { submissions: true } } },
      orderBy: { eventStartDate: "asc" },
    }),
    prisma.selectionEvent.findMany({
      where: { clubId: club.id, status: "COMPLETED" },
      include: { selectedAthletes: { include: { user: true } } },
      orderBy: { concludedAt: "desc" },
      take: 10,
    }),
  ]);

  return { club, openEvents, completedEvents };
}

export default async function SelectionPage() {
  const data = await getData();
  if (!data) return null;
  const { club, openEvents, completedEvents } = data;

  return (
    <>
      <Navbar clubName={club.name} />

      <div className="bg-[#003087] text-white py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h1 className="text-3xl font-bold">Selection & Events</h1>
          <p className="text-blue-200 mt-2">
            All selection criteria are published at least 6 months in advance. Register for upcoming trials below.
          </p>
        </div>
      </div>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-16">

        {/* ── Open / Upcoming Events ──────────────────────────────────────── */}
        {openEvents.length > 0 ? (
          <section>
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Open Registrations</h2>
            <div className="space-y-8">
              {openEvents.map((event) => (
                <div key={event.id} id={event.id} className="bg-white border border-gray-200 rounded-2xl overflow-hidden shadow-sm">
                  <div className="grid md:grid-cols-3">
                    {event.coverImageUrl && (
                      <div className="relative h-48 md:h-auto">
                        <Image src={event.coverImageUrl} alt={event.title} fill className="object-cover" unoptimized />
                      </div>
                    )}
                    <div className={event.coverImageUrl ? "md:col-span-2 p-6" : "col-span-3 p-6"}>
                      <div className="flex items-start justify-between gap-4 flex-wrap">
                        <div>
                          <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${event.status === "OPEN" ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-700"}`}>
                            {event.status}
                          </span>
                          <h3 className="text-xl font-bold text-gray-900 mt-2">{event.title}</h3>
                        </div>
                        <div className="text-sm font-medium text-gray-700">{event._count.submissions} registrations</div>
                      </div>

                      <p className="text-gray-700 mt-3 text-sm leading-relaxed line-clamp-3">{event.description}</p>

                      <div className="grid grid-cols-2 gap-3 mt-4 text-sm">
                        {event.trialDate && (
                          <div className="flex items-center gap-2 text-gray-700">
                            <Calendar className="h-4 w-4 text-[#003087] shrink-0" />
                            <span><strong>Trial:</strong> {formatDate(event.trialDate)}</span>
                          </div>
                        )}
                        {event.trialVenue && (
                          <div className="flex items-center gap-2 text-gray-700">
                            <MapPin className="h-4 w-4 text-[#003087] shrink-0" />
                            <span>{event.trialVenue}</span>
                          </div>
                        )}
                        <div className="flex items-center gap-2 text-gray-700">
                          <Calendar className="h-4 w-4 text-[#003087] shrink-0" />
                          <span><strong>Event:</strong> {formatDate(event.eventStartDate)} – {formatDate(event.eventEndDate)}</span>
                        </div>
                        {event.deadline && (
                          <div className="flex items-center gap-2 text-red-600 font-medium">
                            <Clock className="h-4 w-4 shrink-0" />
                            <span><strong>Deadline:</strong> {formatDate(event.deadline)}</span>
                          </div>
                        )}
                      </div>

                      {event.selectionCriteria && (
                        <details className="mt-4">
                          <summary className="cursor-pointer text-sm font-semibold text-[#003087] hover:underline flex items-center gap-1">
                            <ChevronDown className="h-4 w-4" /> View Selection Criteria
                          </summary>
                          <div className="mt-2 bg-blue-50 rounded-lg p-4 text-sm text-gray-800 whitespace-pre-line leading-relaxed">
                            {event.selectionCriteria}
                          </div>
                        </details>
                      )}

                      {event.status === "OPEN" && <ApplyButton eventId={event.id} />}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        ) : (
          <section className="text-center py-12 bg-gray-50 rounded-2xl">
            <Calendar className="h-10 w-10 text-gray-400 mx-auto mb-3" />
            <h3 className="font-semibold text-gray-800">No open registrations currently</h3>
            <p className="text-sm text-gray-600 mt-1">Check back soon or register to receive notifications.</p>
          </section>
        )}

        {/* ── Event History ─────────────────────────────────────────────── */}
        {completedEvents.length > 0 && (
          <section>
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Event History</h2>
            <div className="space-y-6">
              {completedEvents.map((event) => (
                <div key={event.id} className="bg-white border border-gray-200 rounded-xl p-6">
                  <div className="flex items-start justify-between gap-4 flex-wrap">
                    <div>
                      <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-gray-100 text-gray-700">COMPLETED</span>
                      <h3 className="font-bold text-gray-900 mt-1.5">{event.title}</h3>
                      <p className="text-sm text-gray-600 mt-0.5">
                        {formatDate(event.eventStartDate)} – {formatDate(event.eventEndDate)}
                        {event.concludedAt && ` · Concluded ${formatDate(event.concludedAt)}`}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 text-sm font-medium text-gray-700">
                      <Users className="h-4 w-4" />
                      {event.selectedAthletes.length} selected
                    </div>
                  </div>

                  {event.selectedAthletes.length > 0 && (
                    <div className="mt-4">
                      <h4 className="text-sm font-semibold text-gray-800 mb-2">Selected Athletes</h4>
                      <div className="flex flex-wrap gap-2">
                        {event.selectedAthletes.map((a) => (
                          <span key={a.id} className="text-xs bg-blue-50 text-[#003087] font-medium px-2.5 py-1 rounded-full border border-blue-100">
                            {a.user.displayName} ({a.role})
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {event.expenditurePublishedAt && event.selectedAthletes.some((a) => a.airfareInr || a.boardingInr || a.lodgingInr) && (
                    <details className="mt-4">
                      <summary className="cursor-pointer text-sm font-semibold text-[#003087] hover:underline flex items-center gap-1">
                        <IndianRupee className="h-3.5 w-3.5" /> View Expenditure Details
                        <span className="text-gray-600 font-normal ml-1">(published {formatDate(event.expenditurePublishedAt)})</span>
                      </summary>
                      <div className="mt-3 overflow-x-auto">
                        <table className="w-full text-xs border border-gray-200 rounded-lg overflow-hidden">
                          <thead className="bg-gray-100 text-gray-800 uppercase tracking-wider font-semibold">
                            <tr>
                              <th className="px-3 py-2.5 text-left">Athlete</th>
                              <th className="px-3 py-2.5 text-right">Airfare</th>
                              <th className="px-3 py-2.5 text-right">Boarding</th>
                              <th className="px-3 py-2.5 text-right">Lodging</th>
                              <th className="px-3 py-2.5 text-right">DA</th>
                              <th className="px-3 py-2.5 text-right">Total</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-100">
                            {event.selectedAthletes.map((a) => {
                              const total = [a.airfareInr, a.boardingInr, a.lodgingInr, a.daInr, a.otherInr]
                                .reduce((s, v) => s + Number(v ?? 0), 0);
                              return (
                                <tr key={a.id} className="hover:bg-gray-50">
                                  <td className="px-3 py-2.5 font-medium text-gray-900">{a.user.displayName}</td>
                                  <td className="px-3 py-2.5 text-right text-gray-800">{formatCurrency(Number(a.airfareInr ?? 0))}</td>
                                  <td className="px-3 py-2.5 text-right text-gray-800">{formatCurrency(Number(a.boardingInr ?? 0))}</td>
                                  <td className="px-3 py-2.5 text-right text-gray-800">{formatCurrency(Number(a.lodgingInr ?? 0))}</td>
                                  <td className="px-3 py-2.5 text-right text-gray-800">{formatCurrency(Number(a.daInr ?? 0))}</td>
                                  <td className="px-3 py-2.5 text-right font-bold text-gray-900">{formatCurrency(total)}</td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </details>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}
      </main>

      <Footer club={club} />
    </>
  );
}
