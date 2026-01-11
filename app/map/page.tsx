"use client";

import dynamic from "next/dynamic";
import { useEffect, useState, type ChangeEvent } from "react";
import { Loader2, MapPinned, UploadCloud } from "lucide-react";
import type { DelhiMapClientProps } from "../../components/map/DelhiMapClient";
import type { DrainsApiResponse } from "@/types/drain";

const DelhiMap = dynamic<DelhiMapClientProps>(() => import("../../components/map/DelhiMapClient"), {
    ssr: false,
    loading: () => (
        <div className="flex h-135 w-full items-center justify-center rounded-2xl border border-emerald-100 bg-white shadow-sm">
            <div className="spinner" />
            <span className="ml-3 text-sm text-slate-600">Loading map…</span>
        </div>
    ),
});

type Report = {
    id: string;
    caption: string;
    coords: [number, number];
    priority: string;
    created_at: string;
};

export default function MapPage() {
    const [drainData, setDrainData] = useState<DrainsApiResponse | null>(null);
    const [drainsGeoJson, setDrainsGeoJson] = useState<any[]>([]);
    const [reports, setReports] = useState<Report[]>([]);
    const [loading, setLoading] = useState(true);
    const [posting, setPosting] = useState(false);
    const [form, setForm] = useState({ caption: "", lat: "", lng: "", traffic: false, landmark: "", notes: "" });
    const [toast, setToast] = useState<string | null>(null);
    const [showReportModal, setShowReportModal] = useState(false);
    const [imageFile, setImageFile] = useState<File | null>(null);
    const [imagePreview, setImagePreview] = useState<string | null>(null);
    const [captioning, setCaptioning] = useState(false);

    useEffect(() => {
        const load = async () => {
            setLoading(true);
            const [drainsRes, reportsRes, drainsGeoRes] = await Promise.all([
                fetch("/api/drains").then((r) => r.json() as Promise<DrainsApiResponse>),
                fetch("/api/reports").then((r) => r.json()),
                fetch("/drains_data.json").then((r) => r.json()),
            ]);
            setDrainData(drainsRes);
            setReports(reportsRes.reports || []);
            setDrainsGeoJson(drainsGeoRes.features || []);
            setLoading(false);
        };
        load();
    }, []);

    const handleImageChange = (e: ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            setImageFile(file);
            setImagePreview(URL.createObjectURL(file));
            // Simulate AI captioning
            setCaptioning(true);
            setTimeout(() => {
                const captions = [
                    "Severe waterlogging near drainage outlet, vehicles partially submerged",
                    "Standing water accumulation blocking road access",
                    "Drain overflow causing street flooding",
                    "Water ponding at intersection, traffic disruption visible",
                ];
                setForm(f => ({ ...f, caption: captions[Math.floor(Math.random() * captions.length)] }));
                setCaptioning(false);
            }, 3000);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setPosting(true);
        setToast("Uploading report…");
        const fd = new FormData();
        fd.append("caption", form.caption || "Citizen report");
        fd.append("lat", form.lat);
        fd.append("lng", form.lng);
        fd.append("traffic_issue", String(form.traffic));
        if (form.notes) fd.append("notes", form.notes);
        if (imageFile) fd.append("image", imageFile);

        const res = await fetch("/api/reports", {
            method: "POST",
            body: fd,
        });
        const data = await res.json();
        if (data.report) {
            setReports((prev) => [data.report, ...prev]);
            setToast("Report stored and visible publicly.");
            setForm((f) => ({ ...f, caption: "" }));
            setTimeout(() => {
                setShowReportModal(false);
                setToast(null);
            }, 2000);
        } else {
            setToast("Could not save report");
        }
        setPosting(false);
    };

    return (
        <div className="px-6 py-12 lg:px-12">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                <div>
                    <div className="pill">Public Map</div>
                    <h1 className="text-3xl font-semibold text-slate-900">Waterlogging & Drain Status</h1>
                    <p className="text-sm text-slate-600">Live visibility for citizens. No editing rights required.</p>
                </div>
                <div className="flex items-center gap-2 text-sm text-emerald-800">
                    <MapPinned className="h-4 w-4" /> Central Delhi focus with live statuses
                </div>
            </div>

            {loading || !drainData ? (
                <div className="glass flex items-center gap-3 rounded-2xl p-6">
                    <Loader2 className="h-5 w-5 animate-spin text-emerald-700" />
                    <span className="text-sm text-slate-600">Loading map data…</span>
                </div>
            ) : (
                <DelhiMap
                    drainsGeo={drainsGeoJson.length > 0 ? drainsGeoJson : drainData.drains_geo}
                    roadsGeo={drainData.roads_geo}
                    hotspots={drainData.waterlogging_hotspots}
                    priorityAreas={drainData.drains.filter((d) => d.priority === "high").map((d) => ({
                        id: d.id,
                        coords: d.coords,
                        radius: 400,
                    }))}
                />
            )}

            <div className="mt-8 grid gap-6 lg:grid-cols-[1.4fr_0.8fr]">
                <div className="glass rounded-2xl p-6">
                    <div className="mb-2 text-sm font-semibold text-slate-800">Public visibility</div>
                    <p className="text-sm text-slate-600">Active issues, resolutions, and under-observation drains are visible to everyone.</p>
                    <div className="mt-4 flex flex-wrap gap-3">
                        {drainData?.drains?.slice(0, 6).map((d) => (
                            <div key={d.id} className="rounded-xl border border-emerald-100 bg-white px-4 py-3 text-sm shadow-sm">
                                <div className="font-semibold text-slate-900">{d.id}</div>
                                <div className="text-xs text-slate-600">Priority: {d.priority}</div>
                                <div className="text-xs text-slate-600">Status: {d.status}</div>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="glass rounded-2xl p-6">
                    <div className="mb-1 flex items-center gap-2 text-sm font-semibold text-slate-900">
                        <UploadCloud className="h-4 w-4" /> Report waterlogging
                    </div>
                    <p className="text-xs text-slate-600 mb-4">Reports are auto-prioritized based on location and severity.</p>
                    <button
                        onClick={() => setShowReportModal(true)}
                        className="flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-700 px-4 py-3 text-sm font-semibold text-white shadow-sm hover:bg-emerald-800"
                    >
                        <UploadCloud className="h-4 w-4" />
                        Submit new report
                    </button>
                </div>
            </div>

            {showReportModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setShowReportModal(false)}>
                    <div className="glass w-full max-w-md rounded-2xl p-6" onClick={(e) => e.stopPropagation()}>
                        <div className="mb-3 flex items-center justify-between">
                            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                                <UploadCloud className="h-4 w-4" /> Report waterlogging
                            </div>
                            <button onClick={() => setShowReportModal(false)} className="text-slate-400 hover:text-slate-600">
                                ✕
                            </button>
                        </div>
                        <p className="text-xs text-slate-600 mb-4">Reports are auto-prioritized based on location and severity. Upload photo for AI captioning.</p>
                        <form onSubmit={handleSubmit} className="space-y-3">
                            <div className="rounded-lg border-2 border-dashed border-emerald-200 p-4">
                                <input
                                    type="file"
                                    accept="image/*"
                                    onChange={handleImageChange}
                                    className="hidden"
                                    id="image-upload"
                                />
                                <label htmlFor="image-upload" className="cursor-pointer">
                                    {imagePreview ? (
                                        <img src={imagePreview} alt="Preview" className="w-full h-32 object-cover rounded-lg" />
                                    ) : (
                                        <div className="flex flex-col items-center text-slate-600">
                                            <UploadCloud className="h-8 w-8 mb-2" />
                                            <span className="text-xs">Click to upload photo</span>
                                        </div>
                                    )}
                                </label>
                            </div>
                            {captioning && (
                                <div className="flex items-center gap-2 text-xs text-emerald-700">
                                    <div className="spinner" /> Generating AI caption…
                                </div>
                            )}
                            <input
                                className="w-full rounded-lg border border-emerald-100 bg-white px-3 py-2 text-sm shadow-inner"
                                placeholder="AI-generated caption (optional)"
                                value={form.caption}
                                onChange={(e) => setForm({ ...form, caption: e.target.value })}
                            />
                            <input
                                className="w-full rounded-lg border border-emerald-100 bg-white px-3 py-2 text-sm shadow-inner"
                                placeholder="Landmark (optional)"
                                value={form.landmark}
                                onChange={(e) => setForm({ ...form, landmark: e.target.value })}
                            />
                            <textarea
                                className="w-full rounded-lg border border-emerald-100 bg-white px-3 py-2 text-sm shadow-inner"
                                placeholder="Additional notes (optional)"
                                value={form.notes}
                                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                                rows={2}
                            />
                            <div className="space-y-2 text-sm">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setToast("Requesting location…");
                                        if ("geolocation" in navigator) {
                                            navigator.geolocation.getCurrentPosition(
                                                (pos) => {
                                                    setForm((f) => ({ ...f, lat: pos.coords.latitude.toFixed(5), lng: pos.coords.longitude.toFixed(5) }));
                                                    setToast("Location locked");
                                                },
                                                () => {
                                                    setForm((f) => ({ ...f, lat: "28.63000", lng: "77.21000" }));
                                                    setToast("Using fallback coordinates");
                                                }
                                            );
                                        } else {
                                            setForm((f) => ({ ...f, lat: "28.63000", lng: "77.21000" }));
                                            setToast("Using fallback coordinates");
                                        }
                                    }}
                                    className="w-full rounded-lg border border-emerald-200 px-3 py-2 font-semibold text-emerald-800 hover:bg-emerald-50"
                                >
                                    📍 Fetch Location
                                </button>
                                <div className="grid grid-cols-2 gap-2">
                                    <input
                                        className="rounded-lg border border-emerald-100 bg-white px-3 py-2 shadow-inner"
                                        value={form.lat}
                                        readOnly
                                        placeholder="Latitude"
                                    />
                                    <input
                                        className="rounded-lg border border-emerald-100 bg-white px-3 py-2 shadow-inner"
                                        value={form.lng}
                                        readOnly
                                        placeholder="Longitude"
                                    />
                                </div>
                            </div>
                            <label className="flex items-center gap-2 text-xs text-slate-700">
                                <input
                                    type="checkbox"
                                    checked={form.traffic}
                                    onChange={(e) => setForm({ ...form, traffic: e.target.checked })}
                                />
                                Traffic issue
                            </label>
                            <button
                                type="submit"
                                disabled={posting || !form.lat || !form.lng}
                                className="flex w-full items-center justify-center rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-emerald-800 disabled:opacity-70"
                            >
                                {posting ? "Uploading…" : "Submit report"}
                            </button>
                        </form>
                        {toast && <div className="mt-3 text-xs text-emerald-800">{toast}</div>}
                    </div>
                </div>
            )}

            <div className="mt-8 glass rounded-2xl p-6">
                <div className="mb-2 text-sm font-semibold text-slate-900">Recent public reports</div>
                <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                    {reports.slice(0, 6).map((r) => (
                        <div key={r.id} className="rounded-xl border border-emerald-100 bg-white p-4 shadow-sm">
                            <div className="text-xs font-semibold text-emerald-700">{r.id}</div>
                            <div className="text-sm text-slate-900">{r.caption}</div>
                            <div className="mt-1 text-xs text-slate-600">Priority: {r.priority}</div>
                            <div className="text-xs text-slate-500">{new Date(r.created_at).toLocaleString()}</div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
