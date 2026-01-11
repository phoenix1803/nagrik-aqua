"use client";

import Link from "next/link";
import { useState, type ChangeEvent } from "react";
import { MapPin, AlertTriangle, Users, TrendingDown, CheckCircle2, BarChart3, Shield, Droplet, UploadCloud } from "lucide-react";

function ReportModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [form, setForm] = useState({ caption: "", landmark: "", traffic: false });
  const [coords, setCoords] = useState<[number, number] | null>(null);
  const [loading, setLoading] = useState(false);
  const [posted, setPosted] = useState(false);
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  const reset = () => {
    setPosted(false);
    setForm({ caption: "", landmark: "", traffic: false });
    setCoords(null);
    setImagePreview(null);
    setLoading(false);
    onClose();
  };

  const requestLocation = async () => {
    setLoading(true);
    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition((pos) => {
        setCoords([pos.coords.longitude, pos.coords.latitude]);
        setLoading(false);
      }, () => {
        setCoords([77.21, 28.63]); // Fallback to Delhi center
        setLoading(false);
      });
    }
  };

  const handleImageChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const submit = async () => {
    if (!coords) return;
    setLoading(true);
    const res = await fetch("/api/reports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, coords }),
    });
    if (res.ok) {
      setPosted(true);
      setTimeout(() => {
        reset();
      }, 2000);
    }
    setLoading(false);
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={reset}>
      <div className="glass w-full max-w-md rounded-2xl p-6" onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-slate-900">Report Waterlogging</h3>
          <button onClick={reset} className="text-slate-400 hover:text-slate-600">✕</button>
        </div>

        {!coords && (
          <div className="mb-4 space-y-2">
            <div className="text-xs text-slate-600">We need your location to prioritize the report.</div>
            <button
              onClick={requestLocation}
              disabled={loading}
              className="w-full rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-70"
            >
              {loading ? "Fetching location..." : "📍 Fetch Location"}
            </button>
          </div>
        )}

        {coords && !posted && (
          <div className="mb-4 grid grid-cols-2 gap-2 text-xs">
            <input
              className="rounded-lg border border-emerald-100 bg-white px-3 py-2 shadow-inner"
              value={coords[1].toFixed(5)}
              readOnly
              aria-label="Latitude"
            />
            <input
              className="rounded-lg border border-emerald-100 bg-white px-3 py-2 shadow-inner"
              value={coords[0].toFixed(5)}
              readOnly
              aria-label="Longitude"
            />
          </div>
        )}

        {posted ? (
          <div className="text-center">
            <div className="text-4xl mb-2">✓</div>
            <p className="text-sm text-emerald-700 font-semibold">Report submitted! Drains notified.</p>
          </div>
        ) : (
          <form onSubmit={(e) => { e.preventDefault(); submit(); }} className="space-y-3">
            <div className="rounded-lg border-2 border-dashed border-emerald-200 p-4">
              <input
                type="file"
                accept="image/*"
                onChange={handleImageChange}
                className="hidden"
                id="home-image-upload"
              />
              <label htmlFor="home-image-upload" className="cursor-pointer text-xs text-slate-600">
                {imagePreview ? (
                  <img src={imagePreview} alt="Preview" className="h-28 w-full rounded-lg object-cover" />
                ) : (
                  <div className="flex flex-col items-center">
                    <UploadCloud className="h-6 w-6 mb-2" />
                    <span>Attach photo (optional)</span>
                  </div>
                )}
              </label>
            </div>
            <input
              className="w-full rounded-lg border border-emerald-100 bg-white px-3 py-2 text-sm"
              placeholder="Caption (optional)"
              value={form.caption}
              onChange={(e) => setForm({ ...form, caption: e.target.value })}
            />
            <input
              className="w-full rounded-lg border border-emerald-100 bg-white px-3 py-2 text-sm"
              placeholder="Nearest landmark (optional)"
              value={form.landmark}
              onChange={(e) => setForm({ ...form, landmark: e.target.value })}
            />
            <label className="flex items-center gap-2 text-xs text-slate-700">
              <input type="checkbox" checked={form.traffic} onChange={(e) => setForm({ ...form, traffic: e.target.checked })} />
              Traffic disruption
            </label>
            <button
              type="submit"
              disabled={loading || !coords}
              className="w-full rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-70"
            >
              {loading ? "Submitting..." : "Submit Report"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

const features = [
  {
    icon: MapPin,
    title: "Comprehensive Mapping",
    desc: "Unified drains and roads GIS for Central Delhi with real-time status tracking.",
  },
  {
    icon: AlertTriangle,
    title: "Pre-monsoon Risk Assessment",
    desc: "AI-powered priority scoring with explainable reasons and confidence levels.",
  },
  {
    icon: Users,
    title: "Citizen Reporting",
    desc: "Public uploads with auto-captioning, priority bumping, and drain tagging.",
  },
  {
    icon: TrendingDown,
    title: "Live Monitoring",
    desc: "Real-time water level tracking with sensor data and public report integration.",
  },
];

const stats = [
  { value: "268K+", label: "Road segments" },
  { value: "1.6K+", label: "Drain segments" },
  { value: "879", label: "Central Delhi drains" },
  { value: "100%", label: "Coverage" },
];

const process = [
  { step: "1", title: "Pre-monsoon Planning", desc: "Historical data + forecast = priority drains" },
  { step: "2", title: "Authority Action", desc: "Municipal teams clean, test, and verify drains" },
  { step: "3", title: "Live Monitoring", desc: "Track water levels and public reports during monsoon" },
  { step: "4", title: "Rapid Response", desc: "Alert system triggers when thresholds exceeded" },
];

export default function Home() {
  const [showReportModal, setShowReportModal] = useState(false);

  const openReportModal = () => setShowReportModal(true);
  const closeReportModal = () => setShowReportModal(false);

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-emerald-100 bg-white/80 backdrop-blur-lg">
        <div className="mx-auto max-w-7xl px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Droplet className="h-6 w-6 text-emerald-700" />
              <span className="text-xl font-semibold text-slate-900">NAGRIK AQUA</span>
            </div>
            <nav className="hidden items-center gap-6 text-sm font-medium md:flex">
              <Link href="/map" className="text-slate-600 hover:text-emerald-700">
                Public Map
              </Link>
              <Link href="/login" className="text-slate-600 hover:text-emerald-700">
                Login
              </Link>
              <button
                type="button"
                onClick={openReportModal}
                className="rounded-full bg-emerald-700 px-4 py-2 text-white hover:bg-emerald-800"
              >
                Report Waterlogging Now
              </button>
            </nav>
          </div>
        </div>
      </header>

      <main>
        {/* Hero Section */}
        <section className="relative isolate px-6 py-20 lg:py-32">
          <div className="absolute inset-0 grid-lines pointer-events-none" aria-hidden />
          <div className="mx-auto max-w-7xl">
            <div className="grid gap-12 lg:grid-cols-2 lg:items-center">
              <div>
                <div className="pill mb-4 inline-flex">Monsoon Preparedness Platform</div>
                <h1 className="text-5xl font-bold leading-tight text-slate-900 lg:text-6xl">
                  Data-Driven Solutions for Delhi's Waterlogging
                </h1>
                <p className="mt-6 text-lg text-slate-700 lg:text-xl">
                  Mapping infrastructure, predicting risks, and enabling proactive monsoon management through
                  integrated GIS, citizen reporting, and administrative workflows.
                </p>
                <div className="mt-8 flex flex-wrap gap-4">
                  <Link
                    href="/map"
                    className="flex items-center gap-2 rounded-full bg-emerald-700 px-6 py-3 font-semibold text-white shadow-lg hover:bg-emerald-800"
                  >
                    <MapPin className="h-5 w-5" /> View Public Map
                  </Link>
                  <Link
                    href="/login"
                    className="flex items-center gap-2 rounded-full border-2 border-slate-900 px-6 py-3 font-semibold text-slate-900 hover:bg-slate-900 hover:text-white"
                  >
                    <Shield className="h-5 w-5" /> Authority Login
                  </Link>
                </div>
              </div>

              <div className="glass rounded-3xl p-8">
                <div className="mb-4 text-xs font-semibold uppercase tracking-wider text-emerald-700">
                  System Capabilities
                </div>
                <div className="space-y-3">
                  {features.map((feat) => (
                    <div key={feat.title} className="flex items-start gap-3 rounded-xl bg-white/80 p-4 shadow-sm">
                      <feat.icon className="h-5 w-5 text-emerald-700 mt-0.5 shrink-0" />
                      <div>
                        <div className="text-sm font-semibold text-slate-900">{feat.title}</div>
                        <div className="text-xs text-slate-600">{feat.desc}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Stats Section */}
        <section className="bg-emerald-50 px-6 py-16">
          <div className="mx-auto max-w-7xl">
            <div className="text-center">
              <h2 className="text-3xl font-bold text-slate-900">Comprehensive Coverage</h2>
              <p className="mt-2 text-slate-600">Complete infrastructure mapping for effective monsoon management</p>
            </div>
            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {stats.map((stat) => (
                <div key={stat.label} className="glass rounded-2xl p-6 text-center">
                  <div className="text-4xl font-bold text-emerald-700">{stat.value}</div>
                  <div className="mt-2 text-sm text-slate-600">{stat.label}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Process Section */}
        <section className="px-6 py-16">
          <div className="mx-auto max-w-7xl">
            <div className="text-center">
              <h2 className="text-3xl font-bold text-slate-900">How It Works</h2>
              <p className="mt-2 text-slate-600">End-to-end workflow from planning to response</p>
            </div>
            <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
              {process.map((item) => (
                <div key={item.step} className="glass rounded-2xl p-6">
                  <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-700 text-xl font-bold text-white">
                    {item.step}
                  </div>
                  <h3 className="text-lg font-semibold text-slate-900">{item.title}</h3>
                  <p className="mt-2 text-sm text-slate-600">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Features Detail */}
        <section className="bg-slate-50 px-6 py-16">
          <div className="mx-auto max-w-7xl">
            <div className="grid gap-12 lg:grid-cols-2 lg:items-center">
              <div>
                <h2 className="text-3xl font-bold text-slate-900">Built for Accountability</h2>
                <p className="mt-4 text-slate-600">
                  Every priority decision includes explainable reasoning, confidence scores, and verification methods.
                  Municipal authorities and citizens work together through transparent data and clear workflows.
                </p>
                <div className="mt-6 space-y-3">
                  <div className="flex items-center gap-3">
                    <CheckCircle2 className="h-5 w-5 text-emerald-700" />
                    <span className="text-sm text-slate-700">Explainable AI priority scoring</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <CheckCircle2 className="h-5 w-5 text-emerald-700" />
                    <span className="text-sm text-slate-700">Historical waterlogging analysis</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <CheckCircle2 className="h-5 w-5 text-emerald-700" />
                    <span className="text-sm text-slate-700">7-day rainfall forecast integration</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <CheckCircle2 className="h-5 w-5 text-emerald-700" />
                    <span className="text-sm text-slate-700">Real-time status verification</span>
                  </div>
                </div>
              </div>
              <div className="glass rounded-3xl p-8">
                <BarChart3 className="h-12 w-12 text-emerald-700" />
                <h3 className="mt-4 text-xl font-semibold text-slate-900">Dashboard Analytics</h3>
                <p className="mt-2 text-sm text-slate-600">
                  Municipal authorities access district-specific dashboards with pre-monsoon priorities, live
                  monitoring, and retest workflows. Central admins view citywide metrics and ward-level breakdowns.
                </p>
                <div className="mt-6">
                  <Link
                    href="/login"
                    className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-700 hover:text-emerald-800"
                  >
                    Access Dashboard →
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Report Section */}
        <section className="bg-emerald-50 px-6 py-16">
          <div className="mx-auto max-w-4xl">
            <div className="text-center mb-10">
              <h2 className="text-3xl font-bold text-slate-900">See Waterlogging?</h2>
              <p className="mt-2 text-slate-600">Report issues in real-time. Your report helps prioritize drain cleaning.</p>
            </div>
            <div className="flex justify-center">
              <button
                onClick={openReportModal}
                className="inline-flex items-center gap-3 rounded-full bg-red-600 px-8 py-4 font-semibold text-white shadow-lg hover:bg-red-700"
              >
                <UploadCloud className="h-5 w-5" /> Report Waterlogging Now
              </button>
            </div>
            <ReportModal open={showReportModal} onClose={closeReportModal} />
          </div>
        </section>

        {/* CTA Section */}
        <section className="px-6 py-20">
          <div className="mx-auto max-w-4xl text-center">
            <h2 className="text-4xl font-bold text-slate-900">Ready to Get Started?</h2>
            <p className="mt-4 text-lg text-slate-600">
              View live drain status, report waterlogging issues, or login as a municipal authority.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-4">
              <Link
                href="/map"
                className="rounded-full bg-emerald-700 px-8 py-4 font-semibold text-white shadow-lg hover:bg-emerald-800"
              >
                Explore Public Map
              </Link>
              <Link
                href="/signup"
                className="rounded-full border-2 border-slate-900 px-8 py-4 font-semibold text-slate-900 hover:bg-slate-900 hover:text-white"
              >
                Register Authority
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-emerald-100 bg-slate-50 px-6 py-12">
        <div className="mx-auto max-w-7xl">
          <div className="grid gap-8 md:grid-cols-4">
            <div>
              <div className="flex items-center gap-2">
                <Droplet className="h-6 w-6 text-emerald-700" />
                <span className="text-lg font-semibold text-slate-900">NAGRIK AQUA</span>
              </div>
              <p className="mt-3 text-sm text-slate-600">
                Citizen-centric monsoon preparedness and drainage intelligence for Delhi.
              </p>
            </div>
            <div>
              <div className="text-sm font-semibold text-slate-900">Platform</div>
              <div className="mt-3 space-y-2 text-sm text-slate-600">
                <div>
                  <Link href="/map" className="hover:text-emerald-700">
                    Public Map
                  </Link>
                </div>
                <div>
                  <Link href="/login" className="hover:text-emerald-700">
                    Authority Login
                  </Link>
                </div>
                <div>
                  <Link href="/signup" className="hover:text-emerald-700">
                    Register
                  </Link>
                </div>
              </div>
            </div>
            <div>
              <div className="text-sm font-semibold text-slate-900">Resources</div>
              <div className="mt-3 space-y-2 text-sm text-slate-600">
                <div>Data Sources</div>
                <div>API Documentation</div>
                <div>Coverage Map</div>
              </div>
            </div>
            <div>
              <div className="text-sm font-semibold text-slate-900">Contact</div>
              <div className="mt-3 space-y-2 text-sm text-slate-600">
                <div>Delhi Municipal Corporation</div>
                <div>support@nagrikaqua.gov.in</div>
                <div>Emergency: 1916</div>
              </div>
            </div>
          </div>
          <div className="mt-8 border-t border-emerald-100 pt-8 text-center text-sm text-slate-600">
            © 2026 NAGRIK AQUA. Built for accountable urban flood management.
          </div>
        </div>
      </footer>
    </div>
  );
}
