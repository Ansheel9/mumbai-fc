export const dynamic = "force-dynamic";
import { prisma } from "@/lib/db";
import { notFound } from "next/navigation";
import { formatDate } from "@/lib/utils";
import { SubmissionReviewPanel } from "./SubmissionReviewPanel";
import Link from "next/link";
import { ArrowLeft, Calendar, MapPin, Clock } from "lucide-react";

async function getEventData(eventId: string) {
  const slug = process.env.NEXT_PUBLIC_CLUB_SLUG ?? "mumbai-fc";
  const club = await prisma.club.findUnique({ where: { slug } });
  if (!club) return null;

  const event = await prisma.selectionEvent.findUnique({
    where: { id: eventId, clubId: club.id },
    include: { formSchema: true },
  });
  if (!event) return null;

  const submissions = await prisma.formSubmission.findMany({
    where: { eventId: event.id },
    include: { user: true, formSchema: true },
    orderBy: { submittedAt: "desc" },
  });

  const stats = {
    total: submissions.length,
    pending: submissions.filter((s) => s.status === "PENDING").length,
    approved: submissions.filter((s) => s.status === "APPROVED").length,
    rejected: submissions.filter((s) => s.status === "REJECTED").length,
    waitlisted: submissions.filter((s) => s.status === "WAITLISTED").length,
  };

  return { club, event, submissions, stats };
}

export default async function EventDetailPage({ params }: { params: Promise<{ eventId: string }> }) {
  const { eventId } = await params;
  const data = await getEventData(eventId);
  if (!data) notFound();
  const { event, submissions, stats } = data;

  const statusColors: Record<string, string> = {
    DRAFT: "bg-gray-100 text-gray-600",
    OPEN: "bg-green-100 text-green-700",
    CLOSED: "bg-yellow-100 text-yellow-700",
    COMPLETED: "bg-blue-100 text-blue-700",
  };

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="flex items-center gap-3 mb-5">
        <Link href="/admin/events" className="text-gray-600 hover:text-gray-800">
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <div className="flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-xl font-bold text-gray-900">{event.title}</h1>
            <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${statusColors[event.status]}`}>
              {event.status}
            </span>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-5 mb-6 grid md:grid-cols-2 gap-4 text-sm">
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
          <div className="flex items-center gap-2 text-gray-700">
            <Clock className="h-4 w-4 text-[#003087] shrink-0" />
            <span><strong>Deadline:</strong> {formatDate(event.deadline)}</span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-6">
        {[
          { label: "Total", value: stats.total, cls: "text-gray-800 bg-gray-50 border-gray-200" },
          { label: "Pending", value: stats.pending, cls: "text-orange-700 bg-orange-50 border-orange-200" },
          { label: "Approved", value: stats.approved, cls: "text-green-700 bg-green-50 border-green-200" },
          { label: "Rejected", value: stats.rejected, cls: "text-red-700 bg-red-50 border-red-200" },
          { label: "Waitlisted", value: stats.waitlisted, cls: "text-blue-700 bg-blue-50 border-blue-200" },
        ].map((s) => (
          <div key={s.label} className={`rounded-xl border px-4 py-3 text-center ${s.cls}`}>
            <div className="text-2xl font-bold">{s.value}</div>
            <div className="text-xs font-medium mt-0.5">{s.label}</div>
          </div>
        ))}
      </div>

      <SubmissionReviewPanel
        eventId={event.id}
        submissions={submissions.map((s) => ({
          id: s.id,
          status: s.status,
          submittedAt: s.submittedAt.toISOString(),
          reviewNotes: s.reviewNotes,
          data: s.data as Record<string, unknown>,
          user: { id: s.user.id, displayName: s.user.displayName, email: s.user.email },
          formSchema: s.formSchema ? { fields: s.formSchema.fields as { id: string; label: string }[] } : null,
        }))}
      />
    </div>
  );
}
