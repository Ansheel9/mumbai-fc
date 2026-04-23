"use client";
import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { CheckCircle, XCircle, Clock, Download, ChevronDown, ChevronUp, Loader2 } from "lucide-react";
import { formatDate } from "@/lib/utils";

interface Submission {
  id: string;
  status: string;
  submittedAt: string;
  reviewNotes: string | null;
  data: Record<string, unknown>;
  user: { id: string; displayName: string; email: string };
  formSchema: { fields: { id: string; label: string }[] } | null;
}

const statusConfig = {
  PENDING: { label: "Pending", cls: "bg-orange-50 text-orange-700 border-orange-200", icon: Clock },
  APPROVED: { label: "Approved", cls: "bg-green-50 text-green-700 border-green-200", icon: CheckCircle },
  REJECTED: { label: "Rejected", cls: "bg-red-50 text-red-700 border-red-200", icon: XCircle },
  WAITLISTED: { label: "Waitlisted", cls: "bg-blue-50 text-blue-700 border-blue-200", icon: Clock },
};

export function SubmissionReviewPanel({ eventId, submissions: initial }: { eventId: string; submissions: Submission[] }) {
  const [submissions, setSubmissions] = useState(initial);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [filter, setFilter] = useState<string>("ALL");

  const reviewMutation = trpc.selection.reviewSubmission.useMutation();

  async function handleReview(submissionId: string, status: "APPROVED" | "REJECTED" | "WAITLISTED") {
    setLoadingId(submissionId);
    try {
      await reviewMutation.mutateAsync({ submissionId, status, reviewNotes: notes[submissionId] });
      setSubmissions((prev) => prev.map((s) => s.id === submissionId ? { ...s, status } : s));
      setExpanded(null);
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingId(null);
    }
  }

  async function handleExport() {
    const res = await fetch(`/api/admin/export?eventId=${eventId}`);
    if (!res.ok) return;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `submissions-${eventId}.xlsx`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const filtered = filter === "ALL" ? submissions : submissions.filter((s) => s.status === filter);

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <h2 className="font-semibold text-gray-800">Registrations</h2>
          <span className="text-xs text-gray-600 bg-gray-100 px-2 py-0.5 rounded-full">{filtered.length}</span>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="text-sm border border-gray-200 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-[#003087]"
          >
            <option value="ALL">All</option>
            <option value="PENDING">Pending</option>
            <option value="APPROVED">Approved</option>
            <option value="REJECTED">Rejected</option>
            <option value="WAITLISTED">Waitlisted</option>
          </select>
          <button
            onClick={handleExport}
            className="flex items-center gap-1.5 text-sm border border-gray-200 rounded-lg px-3 py-1.5 text-gray-700 hover:bg-gray-50 transition-colors"
          >
            <Download className="h-4 w-4" /> Export XLSX
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-xl border border-gray-200 text-gray-700 text-sm">
          No registrations yet.
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map((sub) => {
            const cfg = statusConfig[sub.status as keyof typeof statusConfig] ?? statusConfig.PENDING;
            const isExpanded = expanded === sub.id;

            return (
              <div key={sub.id} className="bg-white border border-gray-200 rounded-xl overflow-hidden">
                <div
                  className="flex items-center justify-between px-4 py-3.5 cursor-pointer hover:bg-gray-50 transition-colors"
                  onClick={() => setExpanded(isExpanded ? null : sub.id)}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-[#003087] rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0">
                      {sub.user.displayName.charAt(0)}
                    </div>
                    <div>
                      <p className="font-medium text-sm">{sub.user.displayName}</p>
                      <p className="text-xs text-gray-600">{sub.user.email} · {formatDate(sub.submittedAt)}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`text-xs font-semibold px-2 py-0.5 rounded-full border ${cfg.cls}`}>
                      {cfg.label}
                    </span>
                    {isExpanded ? <ChevronUp className="h-4 w-4 text-gray-500" /> : <ChevronDown className="h-4 w-4 text-gray-500" />}
                  </div>
                </div>

                {isExpanded && (
                  <div className="border-t border-gray-100 p-4">
                    <div className="bg-gray-50 rounded-lg p-4 mb-4">
                      <h4 className="text-xs font-semibold text-gray-600 uppercase tracking-wider mb-3">Application Data</h4>
                      <div className="grid grid-cols-2 gap-3">
                        {sub.formSchema?.fields.map((field) => (
                          <div key={field.id}>
                            <p className="text-xs text-gray-600">{field.label}</p>
                            <p className="text-sm font-medium">{String(sub.data[field.id] ?? "—")}</p>
                          </div>
                        )) ?? Object.entries(sub.data).map(([k, v]) => (
                          <div key={k}>
                            <p className="text-xs text-gray-600 capitalize">{k.replace(/_/g, " ")}</p>
                            <p className="text-sm font-medium">{String(v)}</p>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="mb-4">
                      <label className="text-xs font-medium text-gray-700 mb-1 block">Review Notes (optional)</label>
                      <textarea
                        value={notes[sub.id] ?? sub.reviewNotes ?? ""}
                        onChange={(e) => setNotes((prev) => ({ ...prev, [sub.id]: e.target.value }))}
                        className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-900 resize-none h-16 focus:outline-none focus:ring-2 focus:ring-[#003087]"
                        placeholder="Add notes for this applicant..."
                      />
                    </div>

                    <div className="flex gap-2">
                      <button
                        onClick={() => handleReview(sub.id, "APPROVED")}
                        disabled={loadingId === sub.id}
                        className="flex items-center gap-1.5 px-4 py-2 bg-green-600 text-white text-sm font-medium rounded-lg hover:bg-green-700 disabled:opacity-50"
                      >
                        {loadingId === sub.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle className="h-3.5 w-3.5" />}
                        Approve
                      </button>
                      <button
                        onClick={() => handleReview(sub.id, "WAITLISTED")}
                        disabled={loadingId === sub.id}
                        className="flex items-center gap-1.5 px-4 py-2 bg-blue-500 text-white text-sm font-medium rounded-lg hover:bg-blue-600 disabled:opacity-50"
                      >
                        Waitlist
                      </button>
                      <button
                        onClick={() => handleReview(sub.id, "REJECTED")}
                        disabled={loadingId === sub.id}
                        className="flex items-center gap-1.5 px-4 py-2 bg-red-50 text-red-700 border border-red-200 text-sm font-medium rounded-lg hover:bg-red-100 disabled:opacity-50"
                      >
                        <XCircle className="h-3.5 w-3.5" /> Reject
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
