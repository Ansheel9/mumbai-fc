export const revalidate = 60;
import { prisma } from "@/lib/db";
import { Navbar } from "@/components/public/Navbar";
import { Footer } from "@/components/public/Footer";
import Link from "next/link";
import Image from "next/image";
import { Calendar, Users, Trophy, ChevronRight, MapPin, Clock, Shield } from "lucide-react";
import { formatDate } from "@/lib/utils";

async function getHomeData() {
  const slug = process.env.NEXT_PUBLIC_CLUB_SLUG ?? "mumbai-fc";
  const club = await prisma.club.findUnique({ where: { slug } });
  if (!club) return null;

  const [events, bearers] = await Promise.all([
    prisma.selectionEvent.findMany({
      where: { clubId: club.id, status: { in: ["OPEN", "CLOSED"] } },
      orderBy: { eventStartDate: "asc" },
      take: 3,
    }),
    prisma.officialBearer.findMany({
      where: { clubId: club.id, isCurrent: true },
      take: 6,
    }),
  ]);

  return { club, events, bearers };
}

export default async function HomePage() {
  const data = await getHomeData();

  if (!data) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center p-8">
          <Shield className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <h1 className="text-xl font-semibold text-gray-700">Club not configured</h1>
          <p className="text-gray-600 mt-2">Set up your database and run the seed script to get started.</p>
        </div>
      </div>
    );
  }

  const { club, events, bearers } = data;

  return (
    <>
      <Navbar clubName={club.name} />

      {/* ── Hero ──────────────────────────────────────────────────────────── */}
      <section className="relative min-h-[92vh] flex items-center justify-center overflow-hidden bg-[#003087]">
        {club.heroImageUrl && (
          <Image
            src={club.heroImageUrl}
            alt="Hero"
            fill
            className="object-cover opacity-25"
            priority
            unoptimized
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-[#003087]/60 to-[#001a4d]/80" />
        <div className="relative z-10 text-center text-white px-4 max-w-4xl mx-auto">
          <Shield className="h-16 w-16 text-yellow-400 mx-auto mb-6" />
          <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight mb-4 leading-tight">
            {club.name}
          </h1>
          <p className="text-xl md:text-2xl text-blue-200 mb-3">
            {club.tagline}
          </p>
          {club.foundedYear && (
            <p className="text-blue-300 text-sm mb-8">Est. {club.foundedYear} · {club.affiliatedUnit}</p>
          )}
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              href="/selection"
              className="px-8 py-3.5 bg-yellow-400 text-gray-900 font-bold rounded-lg hover:bg-yellow-300 transition-colors text-base"
            >
              View Open Trials
            </Link>
            <Link
              href="/login"
              className="px-8 py-3.5 border-2 border-white/60 text-white font-bold rounded-lg hover:bg-white hover:text-[#003087] transition-colors text-base"
            >
              Player Portal
            </Link>
          </div>
        </div>
        {/* Scroll hint */}
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 animate-bounce text-white/50">
          <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </div>
      </section>

      {/* ── Stats Bar ─────────────────────────────────────────────────────── */}
      <section className="bg-yellow-400 text-gray-900">
        <div className="max-w-7xl mx-auto px-4 py-6 grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
          {[
            { icon: Trophy, label: "Founded", value: String(club.foundedYear ?? 1987) },
            { icon: Users, label: "Active Players", value: "500+" },
            { icon: Calendar, label: "Events/Year", value: "12+" },
            { icon: Shield, label: "Affiliation", value: "AIFF" },
          ].map((s) => (
            <div key={s.label} className="flex flex-col items-center py-2">
              <s.icon className="h-6 w-6 mb-1 text-[#003087]" />
              <div className="text-2xl font-extrabold">{s.value}</div>
              <div className="text-sm font-medium text-gray-700">{s.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ── About ─────────────────────────────────────────────────────────── */}
      <section className="py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid md:grid-cols-2 gap-12 items-center">
          <div>
            <span className="text-sm font-semibold text-[#003087] uppercase tracking-wider">About Us</span>
            <h2 className="text-3xl font-bold mt-2 mb-4">{club.fullName}</h2>
            <p className="text-gray-700 leading-relaxed">
              {club.fullName} is the premier football governing body for Mumbai District, affiliated with the All India Football Federation (AIFF). Founded in {club.foundedYear ?? 1987}, we have been nurturing football talent across Mumbai for decades, producing players who have represented Maharashtra at national competitions.
            </p>
            <Link href="/governance" className="mt-4 inline-flex items-center text-[#003087] font-medium hover:underline">
              Our governance & constitution <ChevronRight className="h-4 w-4 ml-1" />
            </Link>
          </div>
          <div className="bg-blue-50 rounded-2xl p-8 space-y-3">
            <h3 className="font-semibold text-gray-800">Recognition & Affiliation</h3>
            <p className="text-sm text-gray-700">Recognised by the All India Football Federation (AIFF) and operates in accordance with the National Sports Development Code of India.</p>
            <p className="text-sm text-gray-700"><span className="font-medium">Reg. No.:</span> {club.registrationNumber}</p>
            <p className="text-sm text-gray-700"><span className="font-medium">Affiliated to:</span> {club.affiliatedUnit}</p>
            <p className="text-xs text-gray-600 border-t border-blue-200 pt-3">
              This organisation is not part of the Government of India. Any reference to recognition by the Ministry of Youth Affairs and Sports is provided for informational purposes only.
            </p>
          </div>
        </div>
      </section>

      {/* ── Open Events ───────────────────────────────────────────────────── */}
      {events.length > 0 && (
        <section className="bg-gray-50 py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between mb-8">
              <div>
                <span className="text-sm font-semibold text-[#003087] uppercase tracking-wider">Open Now</span>
                <h2 className="text-3xl font-bold mt-1">Trials & Events</h2>
              </div>
              <Link href="/selection" className="text-[#003087] font-medium hover:underline flex items-center gap-1 text-sm">
                View all <ChevronRight className="h-4 w-4" />
              </Link>
            </div>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {events.map((event) => (
                <div key={event.id} className="bg-white rounded-xl border border-gray-200 overflow-hidden hover:shadow-md transition-shadow">
                  {event.coverImageUrl && (
                    <Image src={event.coverImageUrl} alt={event.title} width={400} height={200} className="w-full h-40 object-cover" unoptimized />
                  )}
                  <div className="p-5">
                    <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${event.status === "OPEN" ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-600"}`}>
                      {event.status}
                    </span>
                    <h3 className="font-semibold mt-2 leading-snug line-clamp-2 text-gray-900">{event.title}</h3>
                    {event.trialDate && (
                      <p className="text-sm text-gray-700 mt-2 flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 shrink-0" /> Trial: {formatDate(event.trialDate)}
                      </p>
                    )}
                    {event.trialVenue && (
                      <p className="text-sm text-gray-700 flex items-center gap-1.5 mt-1">
                        <MapPin className="h-3.5 w-3.5 shrink-0" /> {event.trialVenue}
                      </p>
                    )}
                    {event.deadline && (
                      <p className="text-sm text-red-600 flex items-center gap-1.5 mt-1">
                        <Clock className="h-3.5 w-3.5 shrink-0" /> Register by {formatDate(event.deadline)}
                      </p>
                    )}
                    <Link
                      href={`/selection#${event.id}`}
                      className="mt-3 block text-center py-2 bg-[#003087] text-white text-sm font-medium rounded-lg hover:bg-[#002060] transition-colors"
                    >
                      View Details & Register
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ── Office Bearers ─────────────────────────────────────────────────── */}
      {bearers.length > 0 && (
        <section className="py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <span className="text-sm font-semibold text-[#003087] uppercase tracking-wider">Leadership</span>
          <h2 className="text-3xl font-bold mt-1 mb-8">Office Bearers</h2>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {bearers.map((b) => (
              <div key={b.id} className="text-center p-4 bg-white border border-gray-100 rounded-xl hover:border-blue-200 transition-colors">
                <div className="w-14 h-14 bg-[#003087] rounded-full flex items-center justify-center mx-auto mb-3 text-white font-bold text-xl">
                  {b.name.charAt(0)}
                </div>
                <p className="font-semibold text-sm text-gray-900">{b.name}</p>
                <p className="text-xs text-gray-600 mt-0.5">{b.role}</p>
              </div>
            ))}
          </div>
          <Link href="/governance" className="mt-6 inline-flex items-center text-[#003087] font-medium hover:underline text-sm">
            Full governance details <ChevronRight className="h-4 w-4 ml-1" />
          </Link>
        </section>
      )}

      {/* ── Transparency CTA ──────────────────────────────────────────────── */}
      <section className="bg-blue-50 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid md:grid-cols-3 gap-6">
          {[
            { title: "Financial Transparency", desc: "Audited accounts, balance sheets and fund details published annually.", href: "/financial", cta: "View financials" },
            { title: "Selection Criteria", desc: "All selection criteria published at least 6 months in advance.", href: "/selection", cta: "View selections" },
            { title: "Governance", desc: "Constitution, office bearers, and anti-doping compliance published.", href: "/governance", cta: "View governance" },
          ].map((c) => (
            <div key={c.title} className="bg-white rounded-xl p-6 border border-blue-100">
              <h3 className="font-semibold text-gray-800 mb-2">{c.title}</h3>
              <p className="text-sm text-gray-700 mb-4">{c.desc}</p>
              <Link href={c.href} className="text-[#003087] text-sm font-medium hover:underline flex items-center gap-1">
                {c.cta} <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* ── Final CTA ─────────────────────────────────────────────────────── */}
      <section className="bg-[#003087] text-white py-16">
        <div className="max-w-3xl mx-auto text-center px-4">
          <h2 className="text-3xl font-bold mb-4">Ready to Represent Mumbai?</h2>
          <p className="text-blue-200 mb-8">Register as a player and apply for upcoming selection trials.</p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/login" className="px-8 py-3 bg-yellow-400 text-gray-900 font-bold rounded-lg hover:bg-yellow-300 transition-colors">
              Register as Player
            </Link>
            <Link href="/selection" className="px-8 py-3 border-2 border-blue-400 text-white font-bold rounded-lg hover:bg-blue-800 transition-colors">
              View Trials
            </Link>
          </div>
        </div>
      </section>

      <Footer club={club} />
    </>
  );
}
