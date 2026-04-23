"use client";
import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Plus, Trash2, Loader2, Edit2, Check, X } from "lucide-react";

type Bearer = {
  id: string;
  name: string;
  role: string;
  email: string | null;
  termStart: Date;
  termEnd: Date | null;
  isCurrent: boolean;
};

function BearerRow({
  bearer,
  onDelete,
  onSaved,
}: {
  bearer: Bearer;
  onDelete: (id: string) => void;
  onSaved: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({
    name: bearer.name,
    role: bearer.role,
    email: bearer.email ?? "",
    termStart: bearer.termStart ? new Date(bearer.termStart).toISOString().split("T")[0] : "",
    termEnd: bearer.termEnd ? new Date(bearer.termEnd).toISOString().split("T")[0] : "",
    isCurrent: bearer.isCurrent,
  });

  const upsert = trpc.club.upsertOfficialBearer.useMutation({ onSuccess: () => { onSaved(); setEditing(false); } });

  if (!editing) {
    return (
      <tr className="hover:bg-gray-50">
        <td className="px-3 py-3 text-gray-900 font-medium">{bearer.name}</td>
        <td className="px-3 py-3 text-gray-700">{bearer.role}</td>
        <td className="px-3 py-3 text-gray-700 text-xs">{bearer.email ?? "—"}</td>
        <td className="px-3 py-3 text-gray-700 text-xs">
          {new Date(bearer.termStart).toLocaleDateString("en-IN")}
          {bearer.termEnd && ` – ${new Date(bearer.termEnd).toLocaleDateString("en-IN")}`}
        </td>
        <td className="px-3 py-3">
          <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${bearer.isCurrent ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-600"}`}>
            {bearer.isCurrent ? "Current" : "Former"}
          </span>
        </td>
        <td className="px-3 py-3 text-right">
          <div className="flex items-center justify-end gap-1">
            <button onClick={() => setEditing(true)} className="text-gray-400 hover:text-[#003087] p-1 transition-colors">
              <Edit2 className="h-3.5 w-3.5" />
            </button>
            <button onClick={() => onDelete(bearer.id)} className="text-gray-400 hover:text-red-500 p-1 transition-colors">
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </td>
      </tr>
    );
  }

  return (
    <tr className="bg-blue-50">
      <td className="px-3 py-2">
        <input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
          className="w-full border border-gray-300 rounded px-2 py-1 text-sm text-gray-900 focus:outline-none focus:ring-1 focus:ring-[#003087]" />
      </td>
      <td className="px-3 py-2">
        <input value={form.role} onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))}
          className="w-full border border-gray-300 rounded px-2 py-1 text-sm text-gray-900 focus:outline-none focus:ring-1 focus:ring-[#003087]" />
      </td>
      <td className="px-3 py-2">
        <input value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
          className="w-full border border-gray-300 rounded px-2 py-1 text-sm text-gray-900 focus:outline-none focus:ring-1 focus:ring-[#003087]" />
      </td>
      <td className="px-3 py-2">
        <div className="flex gap-1">
          <input type="date" value={form.termStart} onChange={(e) => setForm((f) => ({ ...f, termStart: e.target.value }))}
            className="border border-gray-300 rounded px-2 py-1 text-xs text-gray-900 focus:outline-none focus:ring-1 focus:ring-[#003087]" />
          <input type="date" value={form.termEnd} onChange={(e) => setForm((f) => ({ ...f, termEnd: e.target.value }))}
            className="border border-gray-300 rounded px-2 py-1 text-xs text-gray-900 focus:outline-none focus:ring-1 focus:ring-[#003087]" />
        </div>
      </td>
      <td className="px-3 py-2">
        <label className="flex items-center gap-1.5 text-xs text-gray-700 cursor-pointer">
          <input type="checkbox" checked={form.isCurrent} onChange={(e) => setForm((f) => ({ ...f, isCurrent: e.target.checked }))} />
          Current
        </label>
      </td>
      <td className="px-3 py-2 text-right">
        <div className="flex items-center justify-end gap-1">
          <button
            onClick={() => upsert.mutate({ id: bearer.id, ...form })}
            disabled={upsert.isPending}
            className="text-green-600 hover:text-green-700 p-1"
          >
            {upsert.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
          </button>
          <button onClick={() => setEditing(false)} className="text-gray-400 hover:text-gray-600 p-1">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </td>
    </tr>
  );
}

export default function AdminGovernancePage() {
  const { data, refetch } = trpc.club.getGovernanceAdminData.useQuery();
  const upsertBearer = trpc.club.upsertOfficialBearer.useMutation({ onSuccess: () => refetch() });
  const deleteBearer = trpc.club.deleteOfficialBearer.useMutation({ onSuccess: () => refetch() });
  const updateCompliance = trpc.club.updateClubCompliance.useMutation();

  const [compForm, setCompForm] = useState({
    wadaComplianceText: "",
    ageFraudMeasuresText: "",
    constitutionUrl: "",
  });
  const [compLoaded, setCompLoaded] = useState(false);
  const [compSaving, setCompSaving] = useState(false);
  const [compMsg, setCompMsg] = useState("");

  const [newBearer, setNewBearer] = useState({
    name: "", role: "", email: "", termStart: "", termEnd: "", isCurrent: true,
  });
  const [addingBearer, setAddingBearer] = useState(false);

  if (data && !compLoaded) {
    setCompForm({
      wadaComplianceText: data.club?.wadaComplianceText ?? "",
      ageFraudMeasuresText: data.club?.ageFraudMeasuresText ?? "",
      constitutionUrl: data.club?.constitutionUrl ?? "",
    });
    setCompLoaded(true);
  }

  async function handleSaveCompliance(e: React.FormEvent) {
    e.preventDefault();
    setCompSaving(true);
    try {
      await updateCompliance.mutateAsync(compForm);
      setCompMsg("Saved.");
      setTimeout(() => setCompMsg(""), 2000);
    } finally {
      setCompSaving(false);
    }
  }

  async function handleAddBearer(e: React.FormEvent) {
    e.preventDefault();
    setAddingBearer(true);
    try {
      await upsertBearer.mutateAsync(newBearer);
      setNewBearer({ name: "", role: "", email: "", termStart: "", termEnd: "", isCurrent: true });
    } finally {
      setAddingBearer(false);
    }
  }

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 mb-1">Governance</h1>
        <p className="text-sm text-gray-600">Manage governance content shown on the public Governance page.</p>
      </div>

      {/* Compliance Texts */}
      <section className="bg-white border border-gray-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100">
          <h2 className="font-semibold text-gray-800">Compliance Information</h2>
        </div>
        <form onSubmit={handleSaveCompliance} className="p-5 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">WADA Compliance Statement</label>
            <textarea
              rows={4}
              value={compForm.wadaComplianceText}
              onChange={(e) => setCompForm((f) => ({ ...f, wadaComplianceText: e.target.value }))}
              placeholder="Describe the club's WADA compliance measures..."
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#003087] resize-y"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Age Fraud Prevention Measures</label>
            <textarea
              rows={4}
              value={compForm.ageFraudMeasuresText}
              onChange={(e) => setCompForm((f) => ({ ...f, ageFraudMeasuresText: e.target.value }))}
              placeholder="Describe age verification and fraud prevention measures..."
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#003087] resize-y"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Constitution / Bye-laws URL</label>
            <input
              type="url"
              value={compForm.constitutionUrl}
              onChange={(e) => setCompForm((f) => ({ ...f, constitutionUrl: e.target.value }))}
              placeholder="https://..."
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#003087]"
            />
          </div>
          <div className="flex items-center gap-3">
            <button
              type="submit"
              disabled={compSaving}
              className="flex items-center gap-1.5 px-4 py-2 bg-[#003087] text-white text-sm font-medium rounded-lg hover:bg-[#002060] disabled:opacity-50"
            >
              {compSaving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Save
            </button>
            {compMsg && <span className="text-sm text-green-600 font-medium">{compMsg}</span>}
          </div>
        </form>
      </section>

      {/* Office Bearers */}
      <section className="bg-white border border-gray-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100">
          <h2 className="font-semibold text-gray-800">Office Bearers</h2>
        </div>
        <div className="p-5 space-y-4">
          {/* Add form */}
          <form onSubmit={handleAddBearer} className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <input
              required
              value={newBearer.name}
              onChange={(e) => setNewBearer((f) => ({ ...f, name: e.target.value }))}
              placeholder="Full Name"
              className="border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#003087]"
            />
            <input
              required
              value={newBearer.role}
              onChange={(e) => setNewBearer((f) => ({ ...f, role: e.target.value }))}
              placeholder="Role / Designation"
              className="border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#003087]"
            />
            <input
              type="email"
              value={newBearer.email}
              onChange={(e) => setNewBearer((f) => ({ ...f, email: e.target.value }))}
              placeholder="Email (optional)"
              className="border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#003087]"
            />
            <div>
              <label className="block text-xs text-gray-600 mb-1">Term Start</label>
              <input
                required
                type="date"
                value={newBearer.termStart}
                onChange={(e) => setNewBearer((f) => ({ ...f, termStart: e.target.value }))}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#003087]"
              />
            </div>
            <div>
              <label className="block text-xs text-gray-600 mb-1">Term End (optional)</label>
              <input
                type="date"
                value={newBearer.termEnd}
                onChange={(e) => setNewBearer((f) => ({ ...f, termEnd: e.target.value }))}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#003087]"
              />
            </div>
            <div className="flex items-end gap-3">
              <label className="flex items-center gap-1.5 text-sm text-gray-700 cursor-pointer mb-2">
                <input
                  type="checkbox"
                  checked={newBearer.isCurrent}
                  onChange={(e) => setNewBearer((f) => ({ ...f, isCurrent: e.target.checked }))}
                />
                Current
              </label>
              <button
                type="submit"
                disabled={addingBearer}
                className="flex items-center gap-1.5 px-4 py-2 bg-[#003087] text-white text-sm font-medium rounded-lg hover:bg-[#002060] disabled:opacity-50 mb-0"
              >
                {addingBearer ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                Add
              </button>
            </div>
          </form>

          {/* Table */}
          {data?.bearers && data.bearers.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm border border-gray-200 rounded-lg overflow-hidden">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-3 py-2.5 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Name</th>
                    <th className="px-3 py-2.5 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Role</th>
                    <th className="px-3 py-2.5 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Email</th>
                    <th className="px-3 py-2.5 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Term</th>
                    <th className="px-3 py-2.5 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Status</th>
                    <th />
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {data.bearers.map((b) => (
                    <BearerRow
                      key={b.id}
                      bearer={b as Bearer}
                      onDelete={(id) => deleteBearer.mutate({ id })}
                      onSaved={refetch}
                    />
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-sm text-gray-600">No office bearers added yet.</p>
          )}
        </div>
      </section>
    </div>
  );
}
