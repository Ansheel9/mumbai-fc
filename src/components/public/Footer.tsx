import Link from "next/link";
import { Shield, Mail, Phone, MapPin } from "lucide-react";

interface FooterProps {
  club?: {
    name: string;
    fullName: string;
    address?: string | null;
    email?: string | null;
    phone?: string | null;
    affiliatedUnit?: string | null;
  };
}

export function Footer({ club }: FooterProps) {
  return (
    <footer className="bg-gray-900 text-gray-300 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Brand */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <Shield className="h-6 w-6 text-yellow-400" />
              <span className="font-bold text-white text-lg">{club?.name ?? "Mumbai FC"}</span>
            </div>
            <p className="text-sm leading-relaxed">{club?.fullName}</p>
            {club?.affiliatedUnit && (
              <p className="text-xs mt-2 text-gray-500">
                Affiliated with: {club.affiliatedUnit}
              </p>
            )}
            <p className="text-xs mt-3 text-gray-500 border-t border-gray-700 pt-3">
              This organisation is recognised by the All India Football Federation (AIFF) and the
              Ministry of Youth Affairs and Sports, Government of India. It is not part of the
              Government of India.
            </p>
          </div>

          {/* Quick links */}
          <div>
            <h3 className="font-semibold text-white mb-3">Quick Links</h3>
            <ul className="space-y-2 text-sm">
              {[
                { href: "/", label: "Home" },
                { href: "/financial", label: "Financial Transparency" },
                { href: "/selection", label: "Selection & Events" },
                { href: "/governance", label: "Governance" },
                { href: "/login", label: "Player Portal" },
                { href: "/admin", label: "Admin Login" },
              ].map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="hover:text-white transition-colors">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h3 className="font-semibold text-white mb-3">Contact</h3>
            <ul className="space-y-2 text-sm">
              {club?.address && (
                <li className="flex gap-2 items-start">
                  <MapPin className="h-4 w-4 mt-0.5 shrink-0 text-gray-500" />
                  {club.address}
                </li>
              )}
              {club?.email && (
                <li className="flex gap-2 items-center">
                  <Mail className="h-4 w-4 shrink-0 text-gray-500" />
                  <a href={`mailto:${club.email}`} className="hover:text-white">{club.email}</a>
                </li>
              )}
              {club?.phone && (
                <li className="flex gap-2 items-center">
                  <Phone className="h-4 w-4 shrink-0 text-gray-500" />
                  {club.phone}
                </li>
              )}
            </ul>
          </div>
        </div>

        <div className="mt-8 pt-6 border-t border-gray-700 text-xs text-gray-500 flex flex-col sm:flex-row justify-between gap-2">
          <span>© {new Date().getFullYear()} {club?.fullName ?? "Mumbai FC"}. All rights reserved.</span>
          <span>Information published in accordance with the National Sports Development Code of India.</span>
        </div>
      </div>
    </footer>
  );
}
