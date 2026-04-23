"use client";
import { Shield, Download } from "lucide-react";
import { formatDate } from "@/lib/utils";

interface Card {
  cardNumber: string;
  issuedAt: Date | string;
  validUntil: Date | string;
  cardData: {
    clubName?: string;
    clubFullName?: string;
    playerName?: string;
  } | unknown;
}

export function MembershipCardView({ card, playerName }: { card: Card; playerName: string }) {
  const data = card.cardData as { clubName?: string; clubFullName?: string };

  function handleDownload() {
    // In a full build this would use html2canvas; for now opens a print dialog
    window.print();
  }

  return (
    <div>
      {/* Card UI */}
      <div
        id="membership-card"
        className="relative w-full max-w-sm rounded-2xl overflow-hidden shadow-lg bg-gradient-to-br from-[#003087] via-[#0050c8] to-[#001a4d] text-white p-6"
        style={{ aspectRatio: "1.586 / 1" }}
      >
        {/* Background pattern */}
        <div className="absolute inset-0 opacity-10">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="absolute border border-white rounded-full" style={{ width: `${(i + 1) * 15}%`, height: `${(i + 1) * 30}%`, top: "50%", left: "50%", transform: "translate(-50%,-50%)" }} />
          ))}
        </div>

        <div className="relative z-10 h-full flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Shield className="h-7 w-7 text-yellow-400" />
              <div>
                <div className="font-bold text-sm leading-tight">{data?.clubName ?? "Mumbai FC"}</div>
                <div className="text-xs text-blue-200">Member Card</div>
              </div>
            </div>
            <div className="text-xs text-blue-200 text-right">
              <div>Valid Until</div>
              <div className="font-semibold text-white">{formatDate(card.validUntil)}</div>
            </div>
          </div>

          <div>
            <div className="text-lg font-bold tracking-wide">{playerName}</div>
            <div className="text-xs text-blue-200 mt-0.5">SELECTED PLAYER</div>
          </div>

          <div className="flex items-end justify-between">
            <div>
              <div className="text-xs text-blue-300">Card Number</div>
              <div className="font-mono font-semibold text-sm tracking-widest">{card.cardNumber}</div>
            </div>
            <div className="text-xs text-blue-300 text-right">
              <div>Issued</div>
              <div className="text-white">{formatDate(card.issuedAt)}</div>
            </div>
          </div>
        </div>
      </div>

      <button
        onClick={handleDownload}
        className="mt-3 flex items-center gap-1.5 text-sm text-[#003087] font-medium hover:underline"
      >
        <Download className="h-4 w-4" /> Download Card
      </button>
    </div>
  );
}
