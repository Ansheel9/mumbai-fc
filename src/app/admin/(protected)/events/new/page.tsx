"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { trpc } from "@/lib/trpc";
import { Plus, Trash2, GripVertical, ArrowLeft, Loader2 } from "lucide-react";

type FieldType = "text" | "textarea" | "number" | "date" | "select" | "phone" | "email" | "checkbox";

interface FormField {
  id: string;
  type: FieldType;
  label: string;
  placeholder?: string;
  required: boolean;
  order: number;
  options?: string[];
  helpText?: string;
  section?: string;
}

const fieldTypes: { value: FieldType; label: string }[] = [
  { value: "text", label: "Short Text" },
  { value: "textarea", label: "Long Text" },
  { value: "number", label: "Number" },
  { value: "date", label: "Date" },
  { value: "select", label: "Dropdown" },
  { value: "phone", label: "Phone" },
  { value: "email", label: "Email" },
  { value: "checkbox", label: "Checkbox" },
];

export default function NewEventPage() {
  const router = useRouter();
  const createEvent = trpc.selection.createEvent.useMutation();
  const createSchema = trpc.form.createSchema.useMutation();
  const updateEvent = trpc.selection.updateEvent.useMutation();

  const [step, setStep] = useState<"details" | "form">("details");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [title, setTitle] = useState("");
  const [eventType, setEventType] = useState<"SELECTION_TRIAL" | "COMPETITION" | "TRAINING_CAMP" | "OTHER">("SELECTION_TRIAL");
  const [description, setDescription] = useState("");
  const [criteria, setCriteria] = useState("");
  const [trialDate, setTrialDate] = useState("");
  const [trialVenue, setTrialVenue] = useState("");
  const [trialVenueAddress, setTrialVenueAddress] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [deadline, setDeadline] = useState("");

  const [fields, setFields] = useState<FormField[]>([
    { id: crypto.randomUUID(), type: "text", label: "Full Name", placeholder: "As per Aadhaar card", required: true, order: 1, section: "Personal Details" },
    { id: crypto.randomUUID(), type: "date", label: "Date of Birth", required: true, order: 2, section: "Personal Details" },
    { id: crypto.randomUUID(), type: "phone", label: "Mobile Number", required: true, order: 3, section: "Contact Details" },
  ]);

  function addField() {
    setFields((prev) => [
      ...prev,
      { id: crypto.randomUUID(), type: "text", label: "New Field", required: false, order: prev.length + 1 },
    ]);
  }

  function updateField(id: string, updates: Partial<FormField>) {
    setFields((prev) => prev.map((f) => (f.id === id ? { ...f, ...updates } : f)));
  }

  function removeField(id: string) {
    setFields((prev) => prev.filter((f) => f.id !== id).map((f, i) => ({ ...f, order: i + 1 })));
  }

  async function handleSubmit(publish: boolean) {
    if (!title || !description || !startDate || !endDate) {
      setError("Please fill in all required fields.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const event = await createEvent.mutateAsync({
        title, eventType, description,
        selectionCriteria: criteria || undefined,
        trialDate: trialDate || undefined,
        trialVenue: trialVenue || undefined,
        trialVenueAddress: trialVenueAddress || undefined,
        eventStartDate: startDate,
        eventEndDate: endDate,
        deadline: deadline || undefined,
      });

      if (fields.length > 0) {
        const schema = await createSchema.mutateAsync({ name: `${title} Form`, fields });
        await updateEvent.mutateAsync({ eventId: event.id, formSchemaId: schema.id, status: publish ? "OPEN" : "DRAFT" });
      } else if (publish) {
        await updateEvent.mutateAsync({ eventId: event.id, status: "OPEN" });
      }

      router.push(`/admin/events/${event.id}`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to create event");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="p-6 max-w-3xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => router.back()} className="text-gray-600 hover:text-gray-800">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div>
          <h1 className="text-2xl font-bold">New Selection / Event</h1>
          <p className="text-sm text-gray-600 mt-0.5">Step {step === "details" ? "1" : "2"} of 2</p>
        </div>
      </div>

      <div className="flex border-b border-gray-200 mb-6">
        {(["details", "form"] as const).map((s) => (
          <button
            key={s}
            onClick={() => step === "form" && setStep(s)}
            className={`px-4 py-2.5 text-sm font-medium capitalize transition-colors border-b-2 -mb-px ${
              step === s ? "border-[#003087] text-[#003087]" : "border-transparent text-gray-600"
            }`}
          >
            {s === "details" ? "1. Event Details" : "2. Registration Form"}
          </button>
        ))}
      </div>

      {error && (
        <div className="mb-4 bg-red-50 border border-red-200 rounded-lg px-4 py-3 text-sm text-red-700">{error}</div>
      )}

      {step === "details" && (
        <div className="space-y-5">
          <div>
            <label className="label">Event Title *</label>
            <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g., U-19 State Championship Trials" required />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Event Type</label>
              <select className="input" value={eventType} onChange={(e) => setEventType(e.target.value as typeof eventType)}>
                <option value="SELECTION_TRIAL">Selection Trial</option>
                <option value="COMPETITION">Competition</option>
                <option value="TRAINING_CAMP">Training Camp</option>
                <option value="OTHER">Other</option>
              </select>
            </div>
            <div>
              <label className="label">Registration Deadline</label>
              <input type="datetime-local" className="input" value={deadline} onChange={(e) => setDeadline(e.target.value)} />
            </div>
          </div>

          <div>
            <label className="label">Description *</label>
            <textarea className="input h-24 resize-none" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Describe this event..." required />
          </div>

          <div>
            <label className="label">Selection Criteria</label>
            <textarea className="input h-32 resize-none" value={criteria} onChange={(e) => setCriteria(e.target.value)} placeholder="List all selection criteria (age, residence, physical requirements, etc.)" />
            <p className="text-xs text-gray-600 mt-1">Government guidelines: criteria should be published at least 6 months before the event.</p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Trial Date</label>
              <input type="datetime-local" className="input" value={trialDate} onChange={(e) => setTrialDate(e.target.value)} />
            </div>
            <div>
              <label className="label">Trial Venue</label>
              <input className="input" value={trialVenue} onChange={(e) => setTrialVenue(e.target.value)} placeholder="e.g., Cooperage Football Ground" />
            </div>
          </div>

          <div>
            <label className="label">Venue Address</label>
            <input className="input" value={trialVenueAddress} onChange={(e) => setTrialVenueAddress(e.target.value)} placeholder="Full address" />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Event Start Date *</label>
              <input type="date" className="input" value={startDate} onChange={(e) => setStartDate(e.target.value)} required />
            </div>
            <div>
              <label className="label">Event End Date *</label>
              <input type="date" className="input" value={endDate} onChange={(e) => setEndDate(e.target.value)} required />
            </div>
          </div>

          <div className="pt-2">
            <button onClick={() => setStep("form")} disabled={!title || !description || !startDate || !endDate}
              className="px-6 py-2.5 bg-[#003087] text-white font-semibold rounded-lg hover:bg-[#002060] disabled:opacity-50 disabled:cursor-not-allowed">
              Next: Build Registration Form →
            </button>
          </div>
        </div>
      )}

      {step === "form" && (
        <div>
          <p className="text-sm text-gray-700 mb-4">Design the registration form players will fill out.</p>

          <div className="space-y-3 mb-4">
            {fields.map((field) => (
              <div key={field.id} className="bg-white border border-gray-200 rounded-xl p-4">
                <div className="flex items-center gap-3">
                  <GripVertical className="h-4 w-4 text-gray-300 cursor-grab" />
                  <div className="flex-1 grid grid-cols-3 gap-3">
                    <div>
                      <label className="text-xs text-gray-600 mb-1 block">Field Label</label>
                      <input className="input text-sm py-1.5" value={field.label} onChange={(e) => updateField(field.id, { label: e.target.value })} />
                    </div>
                    <div>
                      <label className="text-xs text-gray-600 mb-1 block">Type</label>
                      <select className="input text-sm py-1.5" value={field.type} onChange={(e) => updateField(field.id, { type: e.target.value as FieldType })}>
                        {fieldTypes.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="text-xs text-gray-600 mb-1 block">Section</label>
                      <input className="input text-sm py-1.5" value={field.section ?? ""} onChange={(e) => updateField(field.id, { section: e.target.value })} placeholder="e.g., Personal Details" />
                    </div>
                  </div>
                  <label className="flex items-center gap-1.5 text-xs text-gray-600 cursor-pointer">
                    <input type="checkbox" checked={field.required} onChange={(e) => updateField(field.id, { required: e.target.checked })} className="rounded" />
                    Required
                  </label>
                  <button onClick={() => removeField(field.id)} className="text-gray-400 hover:text-red-500 transition-colors">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                {field.type === "select" && (
                  <div className="mt-3 ml-7">
                    <label className="text-xs text-gray-600 mb-1 block">Options (comma separated)</label>
                    <input className="input text-sm py-1.5" value={field.options?.join(", ") ?? ""} onChange={(e) => updateField(field.id, { options: e.target.value.split(",").map((o) => o.trim()).filter(Boolean) })} placeholder="Option 1, Option 2, Option 3" />
                  </div>
                )}
              </div>
            ))}
          </div>

          <button onClick={addField} className="flex items-center gap-2 text-sm text-[#003087] font-medium hover:underline mb-6">
            <Plus className="h-4 w-4" /> Add Field
          </button>

          <div className="flex gap-3 pt-2">
            <button onClick={() => setStep("details")} className="px-4 py-2.5 border border-gray-200 text-gray-700 text-sm font-medium rounded-lg hover:bg-gray-50">
              ← Back
            </button>
            <button onClick={() => handleSubmit(false)} disabled={loading} className="px-5 py-2.5 border border-gray-300 text-gray-700 text-sm font-medium rounded-lg hover:bg-gray-50 disabled:opacity-50">
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Save as Draft"}
            </button>
            <button onClick={() => handleSubmit(true)} disabled={loading} className="px-6 py-2.5 bg-[#003087] text-white text-sm font-semibold rounded-lg hover:bg-[#002060] disabled:opacity-50 flex items-center gap-2">
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              Publish & Open Registration
            </button>
          </div>
        </div>
      )}

      <style jsx>{`
        .label { display: block; font-size: 0.875rem; font-weight: 500; color: #374151; margin-bottom: 0.25rem; }
        .input { width: 100%; border: 1px solid #d1d5db; border-radius: 0.5rem; padding: 0.625rem 0.75rem; font-size: 0.875rem; outline: none; color: #111827; }
        .input:focus { ring: 2px; ring-color: #003087; border-color: transparent; }
      `}</style>
    </div>
  );
}
