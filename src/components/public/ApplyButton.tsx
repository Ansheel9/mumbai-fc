"use client";
import { useSession } from "next-auth/react";
import Link from "next/link";

export function ApplyButton({ eventId }: { eventId: string }) {
  const { data: session } = useSession();
  return (
    <Link
      href={session ? `/player/apply/${eventId}` : `/login?redirect=/player`}
      className="mt-5 inline-block px-6 py-2.5 bg-[#003087] text-white font-semibold rounded-lg hover:bg-[#002060] transition-colors text-sm"
    >
      {session ? "Apply Now →" : "Register / Sign In →"}
    </Link>
  );
}
