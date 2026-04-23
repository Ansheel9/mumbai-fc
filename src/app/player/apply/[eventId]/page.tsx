"use client";
import { use } from "react";
import { trpc } from "@/lib/trpc";
import { useState } from "react";
import { formatDate } from "@/lib/utils";
import { ArrowLeft, Calendar, MapPin, CheckCircle, Loader2 } from "lucide-react";
import Link from "next/link";

type Field = { id: string; type: string; label: string; placeholder?: string; required: boolean; order: number; options?: string[]; helpText?: string; section?: string };

export default function ApplyPage({ params }: { params: Promise<{ eventId: string }> }) {
  const { eventId } = use(params);
  const { data: event, isLoading } = trpc.selection.getEvent.useQuery({ eventId });
  const { data: existing } = trpc.form.getMySubmission.useQuery({ eventId });
  const submitMutation = trpc.form.submit.useMutation();

  const [formData, setFormData] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  if (isLoading) return <div className="flex items-center justify-center py-20"><Loader2 className="h-6 w-6 animate-spin text-[#003087]" /></div>;
  if (!event) return <div className="py-10 text-center text-gray-600">Event not found.</div>;

  const fields: Field[] = (event.formSchema?.fields as Field[]) ?? [];

  if (existing || done) {
    const statusConfig = {
      PENDING: { label: "Under Review", cls: "text-orange-700 bg-orange-50" },
      APPROVED: { label: "Approved", cls: "text-green-700 bg-green-50" },
      REJECTED: { label: "Not Selected", cls: "text-red-700 bg-red-50" },
      WAITLISTED: { label: "Waitlisted", cls: "text-blue-700 bg-blue-50" },
    };
    const status = (existing?.status ?? "PENDING") as keyof typeof statusConfig;
    const cfg = statusConfig[status];
    return (
      <div className="max-w-lg mx-auto">
        <Link href="/player" className="flex items-center gap-2 text-gray-600 hover:text-gray-800 mb-5 text-sm">
          <ArrowLeft className="h-4 w-4" /> Back to Dashboard
        </Link>
        <div className={`rounded-2xl p-8 text-center ${cfg.cls}`}>
          <CheckCircle className="h-12 w-12 mx-auto mb-3" />
          <h2 className="text-xl font-bold">Application Submitted</h2>
          <p className="mt-2 font-medium">{event.title}</p>
          <p className="mt-1 text-sm opacity-80">Status: {cfg.label}</p>
          <p className="mt-4 text-sm">You'll be notified when the selection committee reviews your application.</p>
        </div>
      </div>
    );
  }

  if (event.status !== "OPEN") {
    return (
      <div className="max-w-lg mx-auto text-center py-12">
        <p className="text-gray-600">Registration for this event is not currently open.</p>
        <Link href="/player" className="mt-3 inline-block text-[#003087] font-medium hover:underline">← Back to Dashboard</Link>
      </div>
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      await submitMutation.mutateAsync({
        eventId,
        formSchemaId: event!.formSchema!.id,
        data: formData,
      });
      setDone(true);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Submission failed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  const sections = fields.reduce<Record<string, Field[]>>((acc, f) => {
    const key = f.section ?? "Details";
    acc[key] = [...(acc[key] ?? []), f];
    return acc;
  }, {});

  return (
    <div className="max-w-lg mx-auto">
      <Link href="/player" className="flex items-center gap-2 text-gray-600 hover:text-gray-800 mb-5 text-sm">
        <ArrowLeft className="h-4 w-4" /> Back to Dashboard
      </Link>

      <div className="bg-[#003087] text-white rounded-xl p-5 mb-6">
        <h1 className="text-lg font-bold">{event.title}</h1>
        <div className="flex flex-wrap gap-3 mt-3 text-sm text-blue-200">
          {event.trialDate && (
            <span className="flex items-center gap-1"><Calendar className="h-3.5 w-3.5" /> Trial: {formatDate(event.trialDate)}</span>
          )}
          {event.trialVenue && (
            <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" /> {event.trialVenue}</span>
          )}
        </div>
      </div>

      {error && (
        <div className="mb-4 bg-red-50 border border-red-200 rounded-lg px-4 py-3 text-sm text-red-700">{error}</div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {Object.entries(sections).map(([sectionName, sectionFields]) => (
          <div key={sectionName}>
            <h3 className="text-xs font-semibold text-gray-700 uppercase tracking-wider mb-3">{sectionName}</h3>
            <div className="bg-white border border-gray-200 rounded-xl p-4 space-y-4">
              {sectionFields.sort((a, b) => a.order - b.order).map((field) => (
                <div key={field.id}>
                  <label className="block text-sm font-medium text-gray-800 mb-1">
                    {field.label} {field.required && <span className="text-red-500">*</span>}
                  </label>
                  {field.helpText && <p className="text-xs text-gray-600 mb-1">{field.helpText}</p>}
                  {field.type === "textarea" ? (
                    <textarea
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#003087] resize-none h-20"
                      placeholder={field.placeholder}
                      required={field.required}
                      value={formData[field.id] ?? ""}
                      onChange={(e) => setFormData((prev) => ({ ...prev, [field.id]: e.target.value }))}
                    />
                  ) : field.type === "select" && field.options ? (
                    <select
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#003087]"
                      required={field.required}
                      value={formData[field.id] ?? ""}
                      onChange={(e) => setFormData((prev) => ({ ...prev, [field.id]: e.target.value }))}
                    >
                      <option value="">Select...</option>
                      {field.options.map((o) => <option key={o} value={o}>{o}</option>)}
                    </select>
                  ) : (
                    <input
                      type={field.type === "phone" ? "tel" : field.type === "number" ? "number" : field.type === "date" ? "date" : field.type === "email" ? "email" : "text"}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#003087]"
                      placeholder={field.placeholder}
                      required={field.required}
                      value={formData[field.id] ?? ""}
                      onChange={(e) => setFormData((prev) => ({ ...prev, [field.id]: e.target.value }))}
                    />
                  )}
                </div>
              ))}
            </div>
          </div>
        ))}

        <button
          type="submit"
          disabled={submitting}
          className="w-full py-3 bg-[#003087] text-white font-bold rounded-xl hover:bg-[#002060] transition-colors disabled:opacity-60 flex items-center justify-center gap-2"
        >
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
          Submit Application
        </button>
      </form>
    </div>
  );
}
