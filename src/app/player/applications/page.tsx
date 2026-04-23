"use client";
import { trpc } from "@/lib/trpc";
import { formatDate } from "@/lib/utils";
import Link from "next/link";
import { ArrowLeft, Clock, CheckCircle, XCircle, AlertCircle, Calendar, Loader2 } from "lucide-react";

const statusConfig = {
  PENDING: { label: "Under Review", icon: Clock, cls: "text-orange-600 bg-orange-50 border-orange-200" },
  APPROVED: { label: "Approved", icon: CheckCircle, cls: "text-green-600 bg-green-50 border-green-200" },
  REJECTED: { label: "Not Selected", icon: XCircle, cls: "text-red-600 bg-red-50 border-red-200" },
  WAITLISTED: { label: "Waitlisted", icon: AlertCircle, cls: "text-blue-600 bg-blue-50 border-blue-200" },
};

export default function ApplicationsPage() {
  const { data: submissions, isLoading } = trpc.form.listMySubmissions.useQuery();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-6 w-6 animate-spin text-[#003087]" />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <Link href="/player" className="text-gray-400 hover:text-gray-600">
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-xl font-bold text-gray-900">My Applications</h1>
      </div>

      {!submissions || submissions.length === 0 ? (
        <div className="text-center py-14 bg-white rounded-2xl border border-gray-100">
          <Calendar className="h-8 w-8 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-800 font-medium">No applications yet</p>
          <p className="text-sm text-gray-600 mt-1">Register for an upcoming selection trial to get started.</p>
          <Link href="/player" className="mt-3 inline-block text-sm text-[#003087] font-medium hover:underline">
            Browse open events →
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {submissions.map((sub) => {
            const cfg = statusConfig[sub.status as keyof typeof statusConfig] ?? statusConfig.PENDING;
            const Icon = cfg.icon;
            return (
              <div key={sub.id} className={`rounded-xl border p-4 ${cfg.cls}`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <Icon className="h-5 w-5 shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <p className="font-semibold text-sm truncate">{sub.event.title}</p>
                      <p className="text-xs mt-1 opacity-70">
                        Applied {formatDate(sub.submittedAt)}
                        {sub.event.trialDate && ` · Trial: ${formatDate(sub.event.trialDate)}`}
                      </p>
                      {sub.reviewNotes && (
                        <p className="text-xs mt-2 italic opacity-80">"{sub.reviewNotes}"</p>
                      )}
                    </div>
                  </div>
                  <span className="shrink-0 text-xs font-bold px-2 py-0.5 rounded-full bg-white/60 border border-current/20 whitespace-nowrap">
                    {cfg.label}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
