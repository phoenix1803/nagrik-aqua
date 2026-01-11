"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Lock } from "lucide-react";

export default function LoginPage() {
    const router = useRouter();
    const [form, setForm] = useState({ username: "ndmc_central", password: "test1234", role: "municipal" });
    const [status, setStatus] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);

    const submit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setStatus("Authenticating…");
        const res = await fetch("/api/auth", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action: "login", ...form }),
        });
        const data = await res.json();
        if (data?.user) {
            setStatus(`Welcome ${data.user.username} (${data.user.role})`);
            // Redirect to appropriate dashboard
            setTimeout(() => {
                if (data.user.role === "municipal") {
                    router.push("/dashboard/ndmc");
                } else if (data.user.role === "central-admin") {
                    router.push("/dashboard/central-admin");
                }
            }, 1000);
        } else {
            setStatus(data.error || "Login failed");
        }
        setLoading(false);
    };

    return (
        <div className="px-6 py-12 lg:px-12">
            <div className="mx-auto max-w-xl glass rounded-2xl p-8">
                <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-900">
                    <Lock className="h-4 w-4" /> Authority Login
                </div>
                <p className="text-sm text-slate-600">
                    Login for Municipal Authorities (NDMC) and Central Administration.
                </p>
                <form onSubmit={submit} className="mt-6 space-y-4">
                    <input
                        className="w-full rounded-lg border border-emerald-100 bg-white px-3 py-2 text-sm shadow-inner"
                        placeholder="Username"
                        value={form.username}
                        onChange={(e) => setForm({ ...form, username: e.target.value })}
                        required
                    />
                    <input
                        className="w-full rounded-lg border border-emerald-100 bg-white px-3 py-2 text-sm shadow-inner"
                        placeholder="Password"
                        type="password"
                        value={form.password}
                        onChange={(e) => setForm({ ...form, password: e.target.value })}
                        required
                    />
                    <div className="grid grid-cols-2 gap-3 text-sm">
                        <button
                            type="button"
                            onClick={() => setForm({ ...form, role: "municipal", username: "ndmc_central", password: "test1234" })}
                            className={`rounded-lg border px-3 py-2 ${form.role === "municipal" ? "border-emerald-500 bg-emerald-50" : "border-emerald-100"}`}
                        >
                            Municipal
                        </button>
                        <button
                            type="button"
                            onClick={() => setForm({ ...form, role: "central-admin", username: "admin_central", password: "admin1234" })}
                            className={`rounded-lg border px-3 py-2 ${form.role === "central-admin" ? "border-emerald-500 bg-emerald-50" : "border-emerald-100"}`}
                        >
                            Central Admin
                        </button>
                    </div>
                    <button
                        type="submit"
                        disabled={loading}
                        className="flex w-full items-center justify-center rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-emerald-800 disabled:opacity-70"
                    >
                        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Login"}
                    </button>
                </form>
                {status && <div className="mt-3 text-xs text-emerald-800">{status}</div>}
            </div>
        </div>
    );
}
