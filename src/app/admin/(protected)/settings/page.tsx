"use client";
import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Plus, Trash2, Shield, Users, Loader2 } from "lucide-react";

export default function AdminSettingsPage() {
  const { data: admins, refetch: refetchAdmins } = trpc.club.getAdminPermissions.useQuery();
  const { data: members } = trpc.player.listMembers.useQuery();

  const addAdmin = trpc.club.addAdminPermission.useMutation({ onSuccess: () => refetchAdmins() });
  const removeAdmin = trpc.club.removeAdminPermission.useMutation({ onSuccess: () => refetchAdmins() });
  const upgradePlayer = trpc.player.upgradeToSelected.useMutation();

  const [newAdminEmail, setNewAdminEmail] = useState("");
  const [selectedUserId, setSelectedUserId] = useState("");
  const [addingAdmin, setAddingAdmin] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");

  async function handleAddAdmin(e: React.FormEvent) {
    e.preventDefault();
    setAddingAdmin(true);
    try {
      await addAdmin.mutateAsync({ email: newAdminEmail });
      setNewAdminEmail("");
      setSuccessMsg("Admin added successfully.");
      setTimeout(() => setSuccessMsg(""), 3000);
    } finally {
      setAddingAdmin(false);
    }
  }

  async function handleUpgrade() {
    if (!selectedUserId) return;
    await upgradePlayer.mutateAsync({ userId: selectedUserId });
    setSuccessMsg("Player upgraded to Selected Player.");
    setTimeout(() => setSuccessMsg(""), 3000);
  }

  return (
    <div className="p-6 max-w-3xl mx-auto">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Settings & Access Control</h1>

      {successMsg && (
        <div className="mb-4 bg-green-50 border border-green-200 rounded-lg px-4 py-3 text-sm text-green-700">
          {successMsg}
        </div>
      )}

      {/* Admin Access */}
      <section className="bg-white border border-gray-200 rounded-xl overflow-hidden mb-6">
        <div className="px-5 py-4 border-b border-gray-100 flex items-center gap-2">
          <Shield className="h-4 w-4 text-[#003087]" />
          <h2 className="font-semibold text-gray-800">Admin Access List</h2>
        </div>
        <div className="p-5 space-y-3">
          <p className="text-sm text-gray-600">Emails on this list can log in via Google OAuth to access the admin dashboard.</p>

          <form onSubmit={handleAddAdmin} className="flex gap-2">
            <input
              type="email"
              value={newAdminEmail}
              onChange={(e) => setNewAdminEmail(e.target.value)}
              placeholder="admin@example.com"
              className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#003087]"
              required
            />
            <button type="submit" disabled={addingAdmin} className="flex items-center gap-1.5 px-4 py-2 bg-[#003087] text-white text-sm font-medium rounded-lg hover:bg-[#002060] disabled:opacity-50">
              {addingAdmin ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
              Add
            </button>
          </form>

          <div className="divide-y divide-gray-50">
            {admins?.map((a) => (
              <div key={a.id} className="flex items-center justify-between py-2.5">
                <span className="text-sm text-gray-700">{a.email}</span>
                <button
                  onClick={() => removeAdmin.mutate({ email: a.email })}
                  className="text-gray-400 hover:text-red-500 transition-colors p-1"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
            {admins?.length === 0 && <p className="text-sm text-gray-700 py-2">No admins configured.</p>}
          </div>
        </div>
      </section>

      {/* Selected Players */}
      <section className="bg-white border border-gray-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100 flex items-center gap-2">
          <Users className="h-4 w-4 text-[#003087]" />
          <h2 className="font-semibold text-gray-800">Selected Players</h2>
        </div>
        <div className="p-5 space-y-3">
          <p className="text-sm text-gray-600">
            Upgrade a registered player to "Selected Player" — they'll get access to their membership card and club notices.
          </p>
          <div className="flex gap-2">
            <select
              value={selectedUserId}
              onChange={(e) => setSelectedUserId(e.target.value)}
              className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#003087]"
            >
              <option value="">Select a player...</option>
              {members?.filter((m) => m.role === "PLAYER").map((m) => (
                <option key={m.userId} value={m.userId}>{m.user.displayName} ({m.user.email})</option>
              ))}
            </select>
            <button
              onClick={handleUpgrade}
              disabled={!selectedUserId || upgradePlayer.isPending}
              className="px-4 py-2 bg-green-600 text-white text-sm font-medium rounded-lg hover:bg-green-700 disabled:opacity-50"
            >
              Upgrade
            </button>
          </div>

          <div className="mt-3 divide-y divide-gray-50">
            {members?.filter((m) => m.role === "SELECTED_PLAYER").map((m) => (
              <div key={m.id} className="flex items-center gap-2 py-2.5">
                <div className="w-7 h-7 bg-green-600 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0">
                  {m.user.displayName.charAt(0)}
                </div>
                <div>
                  <p className="text-sm font-medium">{m.user.displayName}</p>
                  <p className="text-xs text-gray-600">{m.user.email}</p>
                </div>
                <span className="ml-auto text-xs bg-green-50 text-green-700 px-2 py-0.5 rounded-full font-medium">Selected</span>
              </div>
            ))}
            {members?.filter((m) => m.role === "SELECTED_PLAYER").length === 0 && (
              <p className="text-sm text-gray-700 py-2">No selected players yet.</p>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
