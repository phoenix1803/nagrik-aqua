"use client";

import { useState } from "react";
import { Loader2, UserPlus } from "lucide-react";

const districts = ["Central Delhi", "New Delhi", "South Delhi", "East Delhi"];

export default function SignupPage() {
    const [form, setForm] = useState({ username: "municipal_demo", password: "demo1234", district: "Central Delhi" });
    const [status, setStatus] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);

    const submit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setStatus("Creating account…");
        const res = await fetch("/api/auth", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action: "signup", ...form }),
        });
        const data = await res.json();
        if (data?.user) {
            setStatus(`Created ${data.user.username} for ${data.user.district}`);
        } else {
            setStatus(data.error || "Could not create user");
        }
        setLoading(false);
    };

    return (
        <div className="px-6 py-12 lg:px-12">
            <div className="mx-auto max-w-xl glass rounded-2xl p-8">
                <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-900">
                    <UserPlus className="h-4 w-4" /> Municipal Signup
                </div>
                <p className="text-sm text-slate-600">Role is auto-set to Municipal. District is required.</p>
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
                    <select
                        className="w-full rounded-lg border border-emerald-100 bg-white px-3 py-2 text-sm shadow-inner"
                        value={form.district}
                        onChange={(e) => setForm({ ...form, district: e.target.value })}
                    >
                        {districts.map((d) => (
                            <option key={d}>{d}</option>
                        ))}
                    </select>
                    <button
                        type="submit"
                        disabled={loading}
                        className="flex w-full items-center justify-center rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-emerald-800 disabled:opacity-70"
                    >
                        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Create account"}
                    </button>
                </form>
                {status && <div className="mt-3 text-xs text-emerald-800">{status}</div>}
            </div>
        </div>
    );
}
