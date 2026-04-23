"use client";
import { useSession } from "next-auth/react";
import { trpc } from "@/lib/trpc";
import { formatDate } from "@/lib/utils";
import Link from "next/link";
import {
  Shield, Calendar, Clock, CheckCircle, XCircle, AlertCircle,
  ChevronRight, Star, MapPin, Bell, Trophy,
} from "lucide-react";
import { MembershipCardView } from "@/components/player/MembershipCardView";

const statusConfig = {
  PENDING: { label: "Under Review", icon: Clock, cls: "text-orange-600 bg-orange-50 border-orange-200", desc: "Your application has been received and is being reviewed by the selection committee." },
  APPROVED: { label: "Approved", icon: CheckCircle, cls: "text-green-600 bg-green-50 border-green-200", desc: "Congratulations! Your application has been approved. You have been selected for this event." },
  REJECTED: { label: "Not Selected", icon: XCircle, cls: "text-red-600 bg-red-50 border-red-200", desc: "We regret to inform you that you were not selected for this event. We encourage you to apply for future events." },
  WAITLISTED: { label: "Waitlisted", icon: AlertCircle, cls: "text-blue-600 bg-blue-50 border-blue-200", desc: "You have been placed on the waitlist. You may be selected if a spot becomes available." },
};

export default function PlayerHomePage() {
  const { data: session } = useSession();
  const { data: profile } = trpc.player.getMyProfile.useQuery();
  const { data: submissions } = trpc.player.getMySelectionStatus.useQuery();
  const { data: card } = trpc.player.getMembershipCard.useQuery();
  const { data: openEvents } = trpc.selection.listEvents.useQuery();
  const { data: schedule } = trpc.player.getMySchedule.useQuery();

  const isSelectedPlayer = profile?.memberships?.some((m: { role: string }) => m.role === "SELECTED_PLAYER");
  const activeSubs = submissions?.filter((s) => s.status !== "REJECTED") ?? [];

  return (
    <div className="space-y-6">
      {/* Welcome */}
      <div className="bg-[#003087] rounded-2xl p-6 text-white">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-blue-200 text-sm">Welcome back</p>
            <h1 className="text-2xl font-bold mt-0.5">{profile?.displayName ?? session?.user?.name}</h1>
            {isSelectedPlayer && (
              <span className="inline-flex items-center gap-1.5 mt-2 bg-yellow-400 text-gray-900 text-xs font-bold px-2.5 py-1 rounded-full">
                <Star className="h-3 w-3" /> Selected Player
              </span>
            )}
          </div>
          <Shield className="h-10 w-10 text-yellow-400 opacity-80" />
        </div>
      </div>

      {/* ── SELECTED PLAYER VIEW ──────────────────────────────── */}
      {isSelectedPlayer && (
        <>
          {/* Membership Card */}
          {card && (
            <section>
              <h2 className="text-sm font-semibold text-gray-600 uppercase tracking-wider mb-3">Your Membership Card</h2>
              <MembershipCardView card={card} playerName={profile?.displayName ?? ""} />
            </section>
          )}

          {/* Schedule */}
          <section>
            <h2 className="text-sm font-semibold text-gray-600 uppercase tracking-wider mb-3">My Schedule</h2>
            {schedule && schedule.length > 0 ? (
              <div className="space-y-3">
                {schedule.map((entry) => {
                  const event = entry.event;
                  const now = new Date();
                  const eventStart = new Date(event.eventStartDate);
                  const eventEnd = new Date(event.eventEndDate);
                  const isUpcoming = eventStart > now;
                  const isOngoing = eventStart <= now && eventEnd >= now;
                  const isPast = eventEnd < now;

                  const statusLabel = isOngoing ? "Ongoing" : isUpcoming ? "Upcoming" : "Completed";
                  const statusCls = isOngoing
                    ? "bg-green-100 text-green-700"
                    : isUpcoming
                    ? "bg-blue-100 text-blue-700"
                    : "bg-gray-100 text-gray-600";

                  return (
                    <div key={entry.id} className="bg-white border border-gray-200 rounded-xl p-5">
                      <div className="flex items-start justify-between gap-3 flex-wrap">
                        <div className="flex items-start gap-3">
                          <div className="bg-[#003087] rounded-xl p-2.5 shrink-0">
                            <Trophy className="h-5 w-5 text-yellow-400" />
                          </div>
                          <div>
                            <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${statusCls}`}>{statusLabel}</span>
                            <h3 className="font-semibold text-gray-900 mt-1">{event.title}</h3>
                            <p className="text-xs text-gray-600 mt-0.5 capitalize">
                              {event.eventType.toLowerCase().replace(/_/g, " ")} · Role: {entry.role}
                            </p>
                          </div>
                        </div>
                        {entry.idCardNumber && (
                          <span className="text-xs font-mono bg-gray-100 text-gray-700 px-2 py-1 rounded-lg">
                            {entry.idCardNumber}
                          </span>
                        )}
                      </div>

                      <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                        {event.trialDate && !isPast && (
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
                          <span>
                            <strong>Event:</strong> {formatDate(event.eventStartDate)} – {formatDate(event.eventEndDate)}
                          </span>
                        </div>
                        {entry.idCardValidity && (
                          <div className="flex items-center gap-2 text-gray-700">
                            <Clock className="h-4 w-4 text-[#003087] shrink-0" />
                            <span><strong>Card valid until:</strong> {formatDate(entry.idCardValidity)}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="bg-white border border-gray-200 rounded-xl p-6 text-center">
                <Calendar className="h-8 w-8 text-gray-300 mx-auto mb-2" />
                <p className="text-gray-600 text-sm">No scheduled events yet. Check back after selection results.</p>
              </div>
            )}
          </section>

          {/* Club Notices shortcut */}
          <section>
            <Link
              href="/player/notifications"
              className="flex items-center justify-between bg-blue-50 border border-blue-200 rounded-xl px-5 py-4 hover:bg-blue-100 transition-colors"
            >
              <div className="flex items-center gap-3">
                <Bell className="h-5 w-5 text-[#003087]" />
                <div>
                  <p className="font-semibold text-sm text-gray-900">Club Notices</p>
                  <p className="text-xs text-gray-600">Practice schedules and team announcements</p>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 text-gray-500" />
            </Link>
          </section>
        </>
      )}

      {/* ── REGULAR PLAYER VIEW ───────────────────────────────── */}
      {!isSelectedPlayer && (
        <>
          {/* Active applications */}
          {activeSubs.length > 0 && (
            <section>
              <h2 className="text-sm font-semibold text-gray-600 uppercase tracking-wider mb-3">Application Status</h2>
              <div className="space-y-3">
                {activeSubs.map((sub: { id: string; status: string; event: { title: string; trialDate?: Date | null; eventStartDate: Date }; submittedAt: Date }) => {
                  const cfg = statusConfig[sub.status as keyof typeof statusConfig] ?? statusConfig.PENDING;
                  const Icon = cfg.icon;
                  return (
                    <div key={sub.id} className={`rounded-xl border p-4 ${cfg.cls}`}>
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3">
                          <Icon className="h-5 w-5 shrink-0 mt-0.5" />
                          <div>
                            <p className="font-semibold text-sm">{sub.event.title}</p>
                            <p className="text-xs mt-1 opacity-75">
                              Applied {formatDate(sub.submittedAt)} · Event starts {formatDate(sub.event.eventStartDate)}
                            </p>
                            <p className="text-sm mt-2 leading-relaxed">{cfg.desc}</p>
                          </div>
                        </div>
                        <span className="shrink-0 text-xs font-bold px-2 py-0.5 rounded-full bg-white/60 border border-current/20">
                          {cfg.label}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Open events to register */}
          {openEvents && openEvents.filter((e: { status: string }) => e.status === "OPEN").length > 0 && (
            <section>
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-semibold text-gray-600 uppercase tracking-wider">Open Registrations</h2>
                <Link href="/selection" className="text-xs text-[#003087] font-medium hover:underline">View all →</Link>
              </div>
              <div className="space-y-3">
                {openEvents
                  .filter((e: { id: string; status: string }) =>
                    e.status === "OPEN" &&
                    !submissions?.some((s: { eventId?: string; event?: { id: string } }) =>
                      (s as unknown as { eventId: string }).eventId === e.id || s.event?.id === e.id
                    )
                  )
                  .slice(0, 3)
                  .map((event: { id: string; title: string; deadline?: Date | null; trialDate?: Date | null; eventStartDate: Date }) => (
                    <Link
                      key={event.id}
                      href={`/player/apply/${event.id}`}
                      className="flex items-center justify-between bg-white border border-gray-200 rounded-xl p-4 hover:border-[#003087] hover:shadow-sm transition-all"
                    >
                      <div>
                        <p className="font-medium text-sm text-gray-900">{event.title}</p>
                        <p className="text-xs text-gray-600 mt-0.5">
                          {event.trialDate && `Trial: ${formatDate(event.trialDate)} · `}
                          Event: {formatDate(event.eventStartDate)}
                        </p>
                        {event.deadline && (
                          <p className="text-xs text-red-600 mt-0.5 font-medium">Deadline: {formatDate(event.deadline)}</p>
                        )}
                      </div>
                      <ChevronRight className="h-4 w-4 text-gray-500 shrink-0" />
                    </Link>
                  ))}
              </div>
            </section>
          )}

          {activeSubs.length === 0 && (!openEvents || openEvents.filter((e: { status: string }) => e.status === "OPEN").length === 0) && (
            <div className="text-center py-10 bg-white rounded-2xl border border-gray-100">
              <Calendar className="h-8 w-8 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-700 font-medium">No active applications</p>
              <p className="text-sm text-gray-600 mt-1">Check back when new selection trials are announced.</p>
              <Link href="/selection" className="mt-3 inline-block text-sm text-[#003087] font-medium hover:underline">Browse all events →</Link>
            </div>
          )}
        </>
      )}
    </div>
  );
}
