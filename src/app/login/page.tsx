"use client";
import { Suspense, useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Shield, User, Settings, Eye, EyeOff, Loader2 } from "lucide-react";
import { trpc } from "@/lib/trpc";

function LoginForm() {
  const searchParams = useSearchParams();
  const defaultTab = (searchParams.get("tab") as "login" | "register") ?? "login";
  const redirect = searchParams.get("redirect") ?? "/player";

  const [tab, setTab] = useState<"login" | "register">(defaultTab);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [regName, setRegName] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");

  const router = useRouter();
  const registerMutation = trpc.player.register.useMutation();

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const res = await signIn("credentials", { email: loginEmail, password: loginPassword, redirect: false });
    setLoading(false);
    if (res?.ok) {
      router.push(redirect);
    } else {
      setError("Invalid email or password.");
    }
  }

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      await registerMutation.mutateAsync({ email: regEmail, password: regPassword, displayName: regName });
      const res = await signIn("credentials", { email: regEmail, password: regPassword, redirect: false });
      if (res?.ok) router.push("/player");
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Registration failed";
      setError(message.includes("CONFLICT") ? "Email already registered. Please log in." : message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex-1 max-w-md mx-auto w-full px-4 py-8">
      <div className="grid grid-cols-2 gap-4 mb-6">
        <button
          onClick={() => { setTab("login"); setError(""); }}
          className="bg-white border-2 border-[#003087] rounded-xl p-4 text-left hover:bg-blue-50 transition-colors"
        >
          <User className="h-6 w-6 text-[#003087] mb-2" />
          <div className="font-semibold text-sm text-gray-900">Player Portal</div>
          <div className="text-xs text-gray-700 mt-0.5">Log in or register as a player</div>
        </button>
        <a
          href="/admin"
          className="bg-white border-2 border-gray-200 rounded-xl p-4 text-left hover:bg-gray-50 transition-colors"
        >
          <Settings className="h-6 w-6 text-gray-600 mb-2" />
          <div className="font-semibold text-sm text-gray-900">Admin Login</div>
          <div className="text-xs text-gray-700 mt-0.5">Google OAuth for club admins</div>
        </a>
      </div>

      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="flex border-b border-gray-100">
          {(["login", "register"] as const).map((t) => (
            <button
              key={t}
              onClick={() => { setTab(t); setError(""); }}
              className={`flex-1 py-3 text-sm font-medium transition-colors capitalize ${
                tab === t ? "text-[#003087] border-b-2 border-[#003087] bg-blue-50/50" : "text-gray-600 hover:text-gray-800"
              }`}
            >
              {t === "login" ? "Sign In" : "Create Account"}
            </button>
          ))}
        </div>

        <div className="p-6">
          {error && (
            <div className="mb-4 bg-red-50 border border-red-200 rounded-lg px-3 py-2.5 text-sm text-red-700">{error}</div>
          )}

          {tab === "login" ? (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                <input type="email" value={loginEmail} onChange={(e) => setLoginEmail(e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#003087] focus:border-transparent"
                  placeholder="your@email.com" required />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
                <div className="relative">
                  <input type={showPassword ? "text" : "password"} value={loginPassword} onChange={(e) => setLoginPassword(e.target.value)}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#003087] focus:border-transparent pr-10"
                    placeholder="••••••••" required />
                  <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
              <button type="submit" disabled={loading}
                className="w-full py-2.5 bg-[#003087] text-white font-semibold rounded-lg hover:bg-[#002060] transition-colors disabled:opacity-60 flex items-center justify-center gap-2">
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                Sign In
              </button>
            </form>
          ) : (
            <form onSubmit={handleRegister} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
                <input type="text" value={regName} onChange={(e) => setRegName(e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#003087]"
                  placeholder="Your full name" required />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                <input type="email" value={regEmail} onChange={(e) => setRegEmail(e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#003087]"
                  placeholder="your@email.com" required />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
                <div className="relative">
                  <input type={showPassword ? "text" : "password"} value={regPassword} onChange={(e) => setRegPassword(e.target.value)}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#003087] pr-10"
                    placeholder="Min. 8 characters" minLength={8} required />
                  <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
              <button type="submit" disabled={loading}
                className="w-full py-2.5 bg-[#003087] text-white font-semibold rounded-lg hover:bg-[#002060] transition-colors disabled:opacity-60 flex items-center justify-center gap-2">
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                Create Account
              </button>
            </form>
          )}
        </div>
      </div>

      <p className="text-center text-xs text-gray-600 mt-4">
        <Link href="/" className="hover:underline">← Back to Mumbai FC Website</Link>
      </p>
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <div className="bg-[#003087] text-white py-8">
        <div className="max-w-md mx-auto px-4 text-center">
          <Shield className="h-10 w-10 text-yellow-400 mx-auto mb-2" />
          <h1 className="text-2xl font-bold">Mumbai FC Portal</h1>
          <p className="text-blue-200 text-sm mt-1">Player & Admin Access</p>
        </div>
      </div>
      <Suspense fallback={<div className="flex-1 flex items-center justify-center"><Loader2 className="h-6 w-6 animate-spin text-[#003087]" /></div>}>
        <LoginForm />
      </Suspense>
    </div>
  );
}
