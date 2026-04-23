export const revalidate = 300;
import { prisma } from "@/lib/db";
import { Navbar } from "@/components/public/Navbar";
import { Footer } from "@/components/public/Footer";
import { formatDate } from "@/lib/utils";
import { AlertTriangle, CheckCircle, FileText, Download } from "lucide-react";

async function getData() {
  const slug = process.env.NEXT_PUBLIC_CLUB_SLUG ?? "mumbai-fc";
  const club = await prisma.club.findUnique({ where: { slug } });
  if (!club) return null;

  const [bearers, nationalAthletes, contentBlocks] = await Promise.all([
    prisma.officialBearer.findMany({
      where: { clubId: club.id, isCurrent: true },
      orderBy: { role: "asc" },
    }),
    prisma.nationalAthlete.findMany({
      where: { clubId: club.id },
      orderBy: { name: "asc" },
    }),
    prisma.contentBlock.findMany({
      where: { clubId: club.id, page: "GOVERNANCE" },
    }),
  ]);

  const content = Object.fromEntries(contentBlocks.map((b) => [b.sectionKey, b.value]));
  const committee: { name: string; role: string; qualification: string }[] = content.selection_committee
    ? JSON.parse(content.selection_committee)
    : [];

  return { club, bearers, nationalAthletes, committee };
}

export default async function GovernancePage() {
  const data = await getData();
  if (!data) return null;
  const { club, bearers, nationalAthletes, committee } = data;

  const today = new Date();

  return (
    <>
      <Navbar clubName={club.name} />

      <div className="bg-[#003087] text-white py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h1 className="text-3xl font-bold">Governance & Affiliation</h1>
          <p className="text-blue-200 mt-2">Constitution, office bearers, compliance details, and affiliated units — all published for public transparency.</p>
        </div>
      </div>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-14">
        {/* ── Affiliation ─────────────────────────────────────────────────── */}
        <section>
          <h2 className="text-xl font-bold mb-4">Affiliation & Registration</h2>
          <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
            <table className="w-full text-sm">
              <tbody className="divide-y divide-gray-100">
                <tr className="hover:bg-gray-50">
                  <td className="px-5 py-3 font-medium text-gray-700 w-48">Affiliated Unit</td>
                  <td className="px-5 py-3 font-semibold">{club.affiliatedUnit ?? "—"}</td>
                </tr>
                <tr className="hover:bg-gray-50">
                  <td className="px-5 py-3 font-medium text-gray-700">Registration No.</td>
                  <td className="px-5 py-3">{club.registrationNumber ?? "—"}</td>
                </tr>
                <tr className="hover:bg-gray-50">
                  <td className="px-5 py-3 font-medium text-gray-700">National Body</td>
                  <td className="px-5 py-3">{club.nationalBody ?? "—"}</td>
                </tr>
                <tr className="hover:bg-gray-50">
                  <td className="px-5 py-3 font-medium text-gray-700">Founded</td>
                  <td className="px-5 py-3">{club.foundedYear ?? "—"}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="text-xs text-gray-600 mt-2">
            Note: This organisation is not part of the Government of India. Textual references to government recognition are for informational purposes only. No government logos, emblems, or marks of the Ministry of Youth Affairs and Sports (MYAS) or Sports Authority of India (SAI) are used on this website.
          </p>
        </section>

        {/* ── Constitution ────────────────────────────────────────────────── */}
        <section>
          <h2 className="text-xl font-bold mb-4">Constitution & By-Laws</h2>
          {club.constitutionUrl ? (
            <a href={club.constitutionUrl} target="_blank" rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-3 bg-[#003087] text-white rounded-lg hover:bg-[#002060] text-sm font-medium">
              <Download className="h-4 w-4" /> Download Constitution (PDF)
            </a>
          ) : (
            <div className="bg-gray-50 border border-gray-200 rounded-xl p-6 flex items-center gap-3 text-gray-700">
              <FileText className="h-5 w-5 shrink-0" />
              <span className="text-sm">Constitution document will be uploaded shortly.</span>
            </div>
          )}
        </section>

        {/* ── Office Bearers ──────────────────────────────────────────────── */}
        {bearers.length > 0 && (
          <section>
            <h2 className="text-xl font-bold mb-4">Current Office Bearers</h2>
            <div className="overflow-x-auto rounded-xl border border-gray-200">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 text-gray-700 text-xs uppercase tracking-wider font-semibold">
                  <tr>
                    <th className="px-4 py-3 text-left">Name</th>
                    <th className="px-4 py-3 text-left">Role</th>
                    <th className="px-4 py-3 text-left">Term</th>
                    <th className="px-4 py-3 text-left">Email</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {bearers.map((b) => (
                    <tr key={b.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 font-medium">{b.name}</td>
                      <td className="px-4 py-3 text-gray-700">{b.role}</td>
                      <td className="px-4 py-3 text-gray-700">
                        {formatDate(b.termStart)} – {b.termEnd ? formatDate(b.termEnd) : "Present"}
                      </td>
                      <td className="px-4 py-3">
                        {b.email ? <a href={`mailto:${b.email}`} className="text-[#003087] hover:underline">{b.email}</a> : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* ── Selection Committee ─────────────────────────────────────────── */}
        {committee.length > 0 && (
          <section>
            <h2 className="text-xl font-bold mb-4">National Selection Committee</h2>
            <div className="grid md:grid-cols-3 gap-4">
              {committee.map((c, i) => (
                <div key={i} className="bg-white border border-gray-200 rounded-xl p-4">
                  <p className="font-semibold">{c.name}</p>
                  <p className="text-sm text-gray-700">{c.role}</p>
                  <p className="text-xs text-gray-600 mt-1">{c.qualification}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* ── National Athletes ───────────────────────────────────────────── */}
        {nationalAthletes.length > 0 && (
          <section>
            <h2 className="text-xl font-bold mb-4">National Athletes</h2>
            <div className="overflow-x-auto rounded-xl border border-gray-200">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 text-gray-700 text-xs uppercase tracking-wider font-semibold">
                  <tr>
                    <th className="px-4 py-3 text-left">Name</th>
                    <th className="px-4 py-3 text-left">Sport / Speciality</th>
                    <th className="px-4 py-3 text-left">ID Card No.</th>
                    <th className="px-4 py-3 text-left">Validity</th>
                    <th className="px-4 py-3 text-left">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {nationalAthletes.map((a) => {
                    const expired = new Date(a.idCardValidity) < today;
                    const expiringSoon = !expired && (new Date(a.idCardValidity).getTime() - today.getTime()) < 30 * 24 * 60 * 60 * 1000;
                    return (
                      <tr key={a.id} className="hover:bg-gray-50">
                        <td className="px-4 py-3 font-medium">{a.name}</td>
                        <td className="px-4 py-3 text-gray-700">{a.sport}</td>
                        <td className="px-4 py-3 font-mono text-xs">{a.idCardNumber}</td>
                        <td className="px-4 py-3 text-gray-700">{formatDate(a.idCardValidity)}</td>
                        <td className="px-4 py-3">
                          {expired ? (
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-red-600 bg-red-50 px-2 py-0.5 rounded-full">
                              <AlertTriangle className="h-3 w-3" /> Expired
                            </span>
                          ) : expiringSoon ? (
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-orange-600 bg-orange-50 px-2 py-0.5 rounded-full">
                              <AlertTriangle className="h-3 w-3" /> Expiring Soon
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-green-600 bg-green-50 px-2 py-0.5 rounded-full">
                              <CheckCircle className="h-3 w-3" /> Active
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* ── WADA/NADA ───────────────────────────────────────────────────── */}
        <section>
          <h2 className="text-xl font-bold mb-4">Anti-Doping Compliance (WADA/NADA)</h2>
          <div className="bg-green-50 border border-green-200 rounded-xl p-6">
            <div className="flex gap-3">
              <CheckCircle className="h-5 w-5 text-green-600 shrink-0 mt-0.5" />
              <p className="text-sm text-gray-700 leading-relaxed">
                {club.wadaComplianceText ?? "Compliance statement pending."}
              </p>
            </div>
          </div>
        </section>

        {/* ── Age Fraud Prevention ─────────────────────────────────────────── */}
        <section>
          <h2 className="text-xl font-bold mb-4">Age Fraud Prevention</h2>
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-6">
            <p className="text-sm text-gray-700 leading-relaxed">
              {club.ageFraudMeasuresText ?? "Age verification details pending."}
            </p>
          </div>
        </section>
      </main>

      <Footer club={club} />
    </>
  );
}
