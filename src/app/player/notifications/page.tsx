"use client";
import { trpc } from "@/lib/trpc";
import { formatDate } from "@/lib/utils";
import Link from "next/link";
import { ArrowLeft, Bell, Loader2 } from "lucide-react";

export default function NotificationsPage() {
  const { data: profile } = trpc.player.getMyProfile.useQuery();
  const { data: notifications, isLoading } = trpc.player.getNotifications.useQuery();

  const isSelectedPlayer = profile?.memberships?.some((m: { role: string }) => m.role === "SELECTED_PLAYER");

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-6 w-6 animate-spin text-[#003087]" />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <Link href="/player" className="text-gray-400 hover:text-gray-600">
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-xl font-bold text-gray-900">Notices</h1>
      </div>

      {!isSelectedPlayer ? (
        <div className="text-center py-14 bg-white rounded-2xl border border-gray-100">
          <Bell className="h-8 w-8 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-800 font-medium">Club notices are for selected players</p>
          <p className="text-sm text-gray-600 mt-1">Apply for a selection trial to get started.</p>
          <Link href="/player" className="mt-3 inline-block text-sm text-[#003087] font-medium hover:underline">
            Browse open events →
          </Link>
        </div>
      ) : !notifications || notifications.length === 0 ? (
        <div className="text-center py-14 bg-white rounded-2xl border border-gray-100">
          <Bell className="h-8 w-8 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-800 font-medium">No notices yet</p>
          <p className="text-sm text-gray-600 mt-1">Club announcements will appear here.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {notifications.map((n: { id: string; title: string; body: string; createdAt: Date | string; target: string }) => (
            <div key={n.id} className="bg-white border border-gray-200 rounded-xl p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <div className="mt-0.5 w-7 h-7 rounded-full bg-[#003087]/10 flex items-center justify-center shrink-0">
                    <Bell className="h-3.5 w-3.5 text-[#003087]" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold text-sm text-gray-900">{n.title}</p>
                    <p className="text-sm text-gray-600 mt-1 leading-relaxed">{n.body}</p>
                    <p className="text-xs text-gray-600 mt-2">{formatDate(n.createdAt)}</p>
                  </div>
                </div>
                {n.target === "SELECTED_PLAYERS" && (
                  <span className="shrink-0 text-xs bg-yellow-50 text-yellow-700 border border-yellow-200 px-2 py-0.5 rounded-full font-medium">
                    Selected Players
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
