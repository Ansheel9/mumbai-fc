export const revalidate = 300;
import { prisma } from "@/lib/db";
import { Navbar } from "@/components/public/Navbar";
import { Footer } from "@/components/public/Footer";
import { formatCurrency, formatDate } from "@/lib/utils";
import { Download, FileText } from "lucide-react";

async function getData() {
  const slug = process.env.NEXT_PUBLIC_CLUB_SLUG ?? "mumbai-fc";
  const club = await prisma.club.findUnique({ where: { slug } });
  if (!club) return null;

  const [records, funds] = await Promise.all([
    prisma.financialRecord.findMany({
      where: { clubId: club.id, isPublished: true },
      orderBy: { fiscalYear: "desc" },
    }),
    prisma.fundsReceived.findMany({
      where: { clubId: club.id },
      orderBy: { dateReceived: "desc" },
    }),
  ]);

  return { club, records, funds };
}

export default async function FinancialPage() {
  const data = await getData();
  if (!data) return null;
  const { club, records, funds } = data;

  const fiscalYears = [...new Set(records.map((r) => r.fiscalYear))].sort((a, b) => b.localeCompare(a));
  const balanceSheet = records.find((r) => r.recordType === "BALANCE_SHEET");
  const incomeExp = records.find((r) => r.recordType === "INCOME_EXPENDITURE");

  return (
    <>
      <Navbar clubName={club.name} />

      <div className="bg-[#003087] text-white py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h1 className="text-3xl font-bold">Financial Transparency</h1>
          <p className="text-blue-200 mt-2">
            Audited accounts and financial details published in accordance with the National Sports Development Code of India.
          </p>
        </div>
      </div>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
        {/* Fiscal Year Selector */}
        {fiscalYears.length > 1 && (
          <div className="flex items-center gap-3 flex-wrap">
            <span className="text-sm font-medium text-gray-700">Fiscal Year:</span>
            {fiscalYears.map((y) => (
              <span key={y} className="px-3 py-1 bg-blue-50 text-[#003087] text-sm font-medium rounded-full border border-blue-200">
                {y}
              </span>
            ))}
          </div>
        )}

        {/* Balance Sheet */}
        {balanceSheet && (
          <section>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-xl font-bold">Balance Sheet — FY {balanceSheet.fiscalYear}</h2>
                {balanceSheet.publishedAt && (
                  <p className="text-sm text-gray-600 mt-0.5">Published: {formatDate(balanceSheet.publishedAt)}</p>
                )}
              </div>
              {balanceSheet.documentUrl && (
                <a href={balanceSheet.documentUrl} target="_blank" rel="noopener noreferrer"
                  className="flex items-center gap-1.5 text-sm text-[#003087] border border-[#003087] px-3 py-1.5 rounded-lg hover:bg-blue-50">
                  <Download className="h-4 w-4" /> Download PDF
                </a>
              )}
            </div>
            <FinancialTable data={balanceSheet.data as BalanceSheetData} />
          </section>
        )}

        {/* Income & Expenditure */}
        {incomeExp && (
          <section>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-xl font-bold">Income & Expenditure — FY {incomeExp.fiscalYear}</h2>
                {incomeExp.publishedAt && (
                  <p className="text-sm text-gray-600 mt-0.5">Published: {formatDate(incomeExp.publishedAt)}</p>
                )}
              </div>
            </div>
            <IETable data={incomeExp.data as IEData} />
          </section>
        )}

        {/* Funds Received */}
        {funds.length > 0 && (
          <section>
            <h2 className="text-xl font-bold mb-4">Funds Received</h2>
            <div className="overflow-x-auto rounded-xl border border-gray-200">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 text-gray-700 text-xs uppercase tracking-wider font-semibold">
                  <tr>
                    <th className="px-4 py-3 text-left">Date</th>
                    <th className="px-4 py-3 text-left">Source</th>
                    <th className="px-4 py-3 text-left">Fiscal Year</th>
                    <th className="px-4 py-3 text-right">Amount</th>
                    <th className="px-4 py-3 text-left">Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {funds.map((f) => (
                    <tr key={f.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 text-gray-700">{formatDate(f.dateReceived)}</td>
                      <td className="px-4 py-3 font-medium">{f.source}</td>
                      <td className="px-4 py-3 text-gray-700">{f.fiscalYear}</td>
                      <td className="px-4 py-3 text-right font-semibold text-green-700">{formatCurrency(Number(f.amount))}</td>
                      <td className="px-4 py-3 text-gray-700">{f.notes ?? "—"}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="bg-gray-50 border-t-2 border-gray-200">
                  <tr>
                    <td colSpan={3} className="px-4 py-3 font-semibold">Total</td>
                    <td className="px-4 py-3 text-right font-bold text-green-700">
                      {formatCurrency(funds.reduce((sum, f) => sum + Number(f.amount), 0))}
                    </td>
                    <td />
                  </tr>
                </tfoot>
              </table>
            </div>
          </section>
        )}

        <div className="bg-blue-50 rounded-xl p-4 text-sm text-gray-700 flex gap-2">
          <FileText className="h-5 w-5 text-blue-400 shrink-0 mt-0.5" />
          <p>
            All financial information is published in accordance with the National Sports Development Code of India and the guidelines issued by the Ministry of Youth Affairs and Sports.
            Audited accounts are prepared by a certified public accountant.
          </p>
        </div>
      </main>

      <Footer club={club} />
    </>
  );
}

// ── Sub-components ─────────────────────────────────────────────────────────────

type BalanceSheetData = {
  assets: { label: string; amount: number }[];
  liabilities: { label: string; amount: number }[];
  totalAssets: number;
  totalLiabilities: number;
};

type IEData = {
  income: { label: string; amount: number }[];
  expenditure: { label: string; amount: number }[];
  totalIncome: number;
  totalExpenditure: number;
};

function FinancialTable({ data }: { data: BalanceSheetData }) {
  return (
    <div className="grid md:grid-cols-2 gap-6">
      <TableSection title="Assets" rows={data.assets} total={data.totalAssets} totalLabel="Total Assets" />
      <TableSection title="Liabilities & Reserves" rows={data.liabilities} total={data.totalLiabilities} totalLabel="Total Liabilities" />
    </div>
  );
}

function IETable({ data }: { data: IEData }) {
  return (
    <div className="grid md:grid-cols-2 gap-6">
      <TableSection title="Income" rows={data.income} total={data.totalIncome} totalLabel="Total Income" />
      <TableSection title="Expenditure" rows={data.expenditure} total={data.totalExpenditure} totalLabel="Total Expenditure" />
    </div>
  );
}

function TableSection({ title, rows, total, totalLabel }: { title: string; rows: { label: string; amount: number }[]; total: number; totalLabel: string }) {
  return (
    <div className="rounded-xl border border-gray-200 overflow-hidden">
      <div className="bg-[#003087] text-white px-4 py-2.5 font-semibold text-sm">{title}</div>
      <table className="w-full text-sm">
        <tbody className="divide-y divide-gray-100">
          {rows.map((r, i) => (
            <tr key={i} className="hover:bg-gray-50">
              <td className="px-4 py-2.5 text-gray-700">{r.label}</td>
              <td className="px-4 py-2.5 text-right font-medium">{formatCurrency(r.amount)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot className="bg-gray-50 border-t-2 border-gray-200">
          <tr>
            <td className="px-4 py-2.5 font-bold">{totalLabel}</td>
            <td className="px-4 py-2.5 text-right font-bold">{formatCurrency(total)}</td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
