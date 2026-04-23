"use client";
import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Plus, Trash2, Eye, EyeOff, Loader2, ChevronDown, ChevronUp, IndianRupee } from "lucide-react";

type LineItem = { label: string; amount: number };

function LineItemEditor({
  items,
  onChange,
}: {
  items: LineItem[];
  onChange: (items: LineItem[]) => void;
}) {
  function update(idx: number, field: keyof LineItem, value: string) {
    const next = items.map((it, i) =>
      i === idx ? { ...it, [field]: field === "amount" ? Number(value) : value } : it
    );
    onChange(next);
  }
  function add() {
    onChange([...items, { label: "", amount: 0 }]);
  }
  function remove(idx: number) {
    onChange(items.filter((_, i) => i !== idx));
  }

  return (
    <div className="space-y-2">
      {items.map((it, idx) => (
        <div key={idx} className="flex gap-2">
          <input
            value={it.label}
            onChange={(e) => update(idx, "label", e.target.value)}
            placeholder="Label"
            className="flex-1 border border-gray-300 rounded-lg px-3 py-1.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#003087]"
          />
          <input
            type="number"
            value={it.amount}
            onChange={(e) => update(idx, "amount", e.target.value)}
            placeholder="Amount"
            className="w-32 border border-gray-300 rounded-lg px-3 py-1.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#003087]"
          />
          <button onClick={() => remove(idx)} className="text-gray-400 hover:text-red-500 transition-colors">
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ))}
      <button
        onClick={add}
        className="flex items-center gap-1 text-xs text-[#003087] hover:underline font-medium"
      >
        <Plus className="h-3.5 w-3.5" /> Add line
      </button>
    </div>
  );
}

function FinancialRecordCard({
  fiscalYear,
  recordType,
  existingId,
  existingData,
  isPublished,
  onSaved,
}: {
  fiscalYear: string;
  recordType: "BALANCE_SHEET" | "INCOME_EXPENDITURE";
  existingId?: string;
  existingData?: Record<string, LineItem[]>;
  isPublished?: boolean;
  onSaved: () => void;
}) {
  const isBS = recordType === "BALANCE_SHEET";

  const initData = (): Record<string, LineItem[]> => {
    if (existingData) return existingData;
    return isBS
      ? { assets: [], liabilities: [] }
      : { income: [], expenditure: [] };
  };

  const [data, setData] = useState<Record<string, LineItem[]>>(initData);
  const [open, setOpen] = useState(!existingId);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");

  const upsert = trpc.club.upsertFinancialRecord.useMutation();
  const togglePublish = trpc.club.toggleFinancialPublish.useMutation();

  function updateSection(key: string, items: LineItem[]) {
    setData((d) => ({ ...d, [key]: items }));
  }

  function buildPayload() {
    const sections = isBS
      ? { assets: data.assets ?? [], liabilities: data.liabilities ?? [] }
      : { income: data.income ?? [], expenditure: data.expenditure ?? [] };
    const totalAssets = (sections as { assets?: LineItem[] }).assets?.reduce((s, x) => s + x.amount, 0) ?? 0;
    const totalLiabilities = (sections as { liabilities?: LineItem[] }).liabilities?.reduce((s, x) => s + x.amount, 0) ?? 0;
    const totalIncome = (sections as { income?: LineItem[] }).income?.reduce((s, x) => s + x.amount, 0) ?? 0;
    const totalExpenditure = (sections as { expenditure?: LineItem[] }).expenditure?.reduce((s, x) => s + x.amount, 0) ?? 0;
    return isBS
      ? { ...sections, totalAssets, totalLiabilities }
      : { ...sections, totalIncome, totalExpenditure, surplus: totalIncome - totalExpenditure };
  }

  async function handleSave() {
    setSaving(true);
    try {
      await upsert.mutateAsync({
        id: existingId,
        fiscalYear,
        recordType,
        data: buildPayload(),
      });
      setMsg("Saved.");
      onSaved();
    } finally {
      setSaving(false);
      setTimeout(() => setMsg(""), 2000);
    }
  }

  async function handleTogglePublish() {
    if (!existingId) return;
    await togglePublish.mutateAsync({ id: existingId, publish: !isPublished });
    onSaved();
  }

  const title = isBS ? "Balance Sheet" : "Income & Expenditure";

  return (
    <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
      <button
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-between px-5 py-4 text-left hover:bg-gray-50 transition-colors"
      >
        <div className="flex items-center gap-3">
          <span className="font-semibold text-gray-900">{title}</span>
          {existingId && (
            <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${isPublished ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-600"}`}>
              {isPublished ? "Published" : "Draft"}
            </span>
          )}
        </div>
        {open ? <ChevronUp className="h-4 w-4 text-gray-500" /> : <ChevronDown className="h-4 w-4 text-gray-500" />}
      </button>

      {open && (
        <div className="px-5 pb-5 space-y-5 border-t border-gray-100">
          {isBS ? (
            <>
              <div className="pt-4">
                <p className="text-xs font-semibold text-gray-700 uppercase tracking-wider mb-2">Assets</p>
                <LineItemEditor items={data.assets ?? []} onChange={(v) => updateSection("assets", v)} />
              </div>
              <div>
                <p className="text-xs font-semibold text-gray-700 uppercase tracking-wider mb-2">Liabilities</p>
                <LineItemEditor items={data.liabilities ?? []} onChange={(v) => updateSection("liabilities", v)} />
              </div>
            </>
          ) : (
            <>
              <div className="pt-4">
                <p className="text-xs font-semibold text-gray-700 uppercase tracking-wider mb-2">Income</p>
                <LineItemEditor items={data.income ?? []} onChange={(v) => updateSection("income", v)} />
              </div>
              <div>
                <p className="text-xs font-semibold text-gray-700 uppercase tracking-wider mb-2">Expenditure</p>
                <LineItemEditor items={data.expenditure ?? []} onChange={(v) => updateSection("expenditure", v)} />
              </div>
            </>
          )}

          <div className="flex items-center gap-3 pt-1">
            <button
              onClick={handleSave}
              disabled={saving}
              className="flex items-center gap-1.5 px-4 py-2 bg-[#003087] text-white text-sm font-medium rounded-lg hover:bg-[#002060] disabled:opacity-50"
            >
              {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Save
            </button>
            {existingId && (
              <button
                onClick={handleTogglePublish}
                disabled={togglePublish.isPending}
                className={`flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg border transition-colors ${
                  isPublished
                    ? "border-gray-300 text-gray-700 hover:bg-gray-50"
                    : "border-green-300 text-green-700 hover:bg-green-50"
                }`}
              >
                {isPublished ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                {isPublished ? "Unpublish" : "Publish"}
              </button>
            )}
            {msg && <span className="text-sm text-green-600 font-medium">{msg}</span>}
          </div>
        </div>
      )}
    </div>
  );
}

export default function AdminFinancialPage() {
  const [fiscalYear, setFiscalYear] = useState("2024-25");
  const [customYear, setCustomYear] = useState("");

  const activeYear = customYear.trim() || fiscalYear;

  const { data: records, refetch: refetchRecords } = trpc.club.getAllFinancialRecords.useQuery({ fiscalYear: activeYear });
  const { data: funds, refetch: refetchFunds } = trpc.club.getAllFundsReceived.useQuery({ fiscalYear: activeYear });

  const addFund = trpc.club.addFundReceived.useMutation({ onSuccess: () => refetchFunds() });
  const deleteFund = trpc.club.deleteFundReceived.useMutation({ onSuccess: () => refetchFunds() });

  const [fundForm, setFundForm] = useState({ source: "", amount: "", dateReceived: "", notes: "" });
  const [addingFund, setAddingFund] = useState(false);
  const [fundMsg, setFundMsg] = useState("");

  const bsRecord = records?.find((r) => r.recordType === "BALANCE_SHEET");
  const ieRecord = records?.find((r) => r.recordType === "INCOME_EXPENDITURE");

  const years = ["2024-25", "2023-24", "2022-23", "2021-22"];

  async function handleAddFund(e: React.FormEvent) {
    e.preventDefault();
    setAddingFund(true);
    try {
      await addFund.mutateAsync({
        fiscalYear: activeYear,
        amount: Number(fundForm.amount),
        currency: "INR",
        source: fundForm.source,
        dateReceived: fundForm.dateReceived,
        notes: fundForm.notes || undefined,
      });
      setFundForm({ source: "", amount: "", dateReceived: "", notes: "" });
      setFundMsg("Added.");
      setTimeout(() => setFundMsg(""), 2000);
    } finally {
      setAddingFund(false);
    }
  }

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <h1 className="text-2xl font-bold text-gray-900 mb-1">Financial Transparency</h1>
      <p className="text-sm text-gray-600 mb-6">Manage financial records published on the public website.</p>

      {/* Fiscal Year Selector */}
      <div className="flex flex-wrap items-center gap-2 mb-8">
        <span className="text-sm font-medium text-gray-700">Fiscal Year:</span>
        {years.map((y) => (
          <button
            key={y}
            onClick={() => { setFiscalYear(y); setCustomYear(""); }}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium border transition-colors ${
              activeYear === y ? "bg-[#003087] text-white border-[#003087]" : "border-gray-300 text-gray-700 hover:bg-gray-50"
            }`}
          >
            {y}
          </button>
        ))}
        <input
          value={customYear}
          onChange={(e) => setCustomYear(e.target.value)}
          placeholder="YYYY-YY"
          className="w-24 border border-gray-300 rounded-lg px-3 py-1.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#003087]"
        />
      </div>

      {/* Financial Records */}
      <section className="space-y-4 mb-10">
        <h2 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
          <IndianRupee className="h-5 w-5 text-[#003087]" />
          {activeYear} Financial Statements
        </h2>

        <FinancialRecordCard
          key={`bs-${activeYear}`}
          fiscalYear={activeYear}
          recordType="BALANCE_SHEET"
          existingId={bsRecord?.id}
          existingData={bsRecord?.data as Record<string, LineItem[]> | undefined}
          isPublished={bsRecord?.isPublished}
          onSaved={refetchRecords}
        />

        <FinancialRecordCard
          key={`ie-${activeYear}`}
          fiscalYear={activeYear}
          recordType="INCOME_EXPENDITURE"
          existingId={ieRecord?.id}
          existingData={ieRecord?.data as Record<string, LineItem[]> | undefined}
          isPublished={ieRecord?.isPublished}
          onSaved={refetchRecords}
        />
      </section>

      {/* Funds Received */}
      <section className="bg-white border border-gray-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100">
          <h2 className="font-semibold text-gray-800">Funds Received — {activeYear}</h2>
        </div>
        <div className="p-5 space-y-4">
          {/* Add form */}
          <form onSubmit={handleAddFund} className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <input
              required
              value={fundForm.source}
              onChange={(e) => setFundForm((f) => ({ ...f, source: e.target.value }))}
              placeholder="Source / Sponsor"
              className="col-span-2 sm:col-span-1 border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#003087]"
            />
            <input
              required
              type="number"
              value={fundForm.amount}
              onChange={(e) => setFundForm((f) => ({ ...f, amount: e.target.value }))}
              placeholder="Amount (INR)"
              className="border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#003087]"
            />
            <input
              required
              type="date"
              value={fundForm.dateReceived}
              onChange={(e) => setFundForm((f) => ({ ...f, dateReceived: e.target.value }))}
              className="border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#003087]"
            />
            <div className="flex gap-2 col-span-2 sm:col-span-1">
              <input
                value={fundForm.notes}
                onChange={(e) => setFundForm((f) => ({ ...f, notes: e.target.value }))}
                placeholder="Notes (optional)"
                className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#003087]"
              />
              <button
                type="submit"
                disabled={addingFund}
                className="flex items-center gap-1 px-3 py-2 bg-[#003087] text-white text-sm font-medium rounded-lg hover:bg-[#002060] disabled:opacity-50"
              >
                {addingFund ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
              </button>
            </div>
          </form>
          {fundMsg && <p className="text-sm text-green-600 font-medium">{fundMsg}</p>}

          {/* Table */}
          {funds && funds.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-200">
                    <th className="text-left py-2 text-gray-700 font-semibold">Source</th>
                    <th className="text-right py-2 text-gray-700 font-semibold">Amount</th>
                    <th className="text-left py-2 text-gray-700 font-semibold pl-4">Date</th>
                    <th className="text-left py-2 text-gray-700 font-semibold pl-4">Notes</th>
                    <th />
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {funds.map((f) => (
                    <tr key={f.id} className="hover:bg-gray-50">
                      <td className="py-2.5 text-gray-900 font-medium">{f.source}</td>
                      <td className="py-2.5 text-right text-gray-800">₹{Number(f.amount).toLocaleString("en-IN")}</td>
                      <td className="py-2.5 text-gray-700 pl-4">{new Date(f.dateReceived).toLocaleDateString("en-IN")}</td>
                      <td className="py-2.5 text-gray-600 pl-4 text-xs">{f.notes ?? "—"}</td>
                      <td className="py-2.5 text-right">
                        <button
                          onClick={() => deleteFund.mutate({ id: f.id })}
                          className="text-gray-400 hover:text-red-500 transition-colors"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-sm text-gray-600 py-2">No funds recorded for {activeYear}.</p>
          )}
        </div>
      </section>
    </div>
  );
}
