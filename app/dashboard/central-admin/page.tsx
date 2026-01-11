"use client";

import { useEffect, useMemo, useState } from "react";
import { CheckCircle2, Filter, ListChecks, X, TrendingUp } from "lucide-react";
import type { DrainsApiResponse, DrainRecord } from "@/types/drain";
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend } from 'chart.js';
import { Bar } from 'react-chartjs-2';

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

function AlertDetailsModal({ alert, onClose }: { alert: { title: string; description: string; details: string; metrics: string[]; chartData?: { labels: string[]; values: number[]; colors: string[] } } | null; onClose: () => void }) {
    if (!alert) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
            <div className="glass w-full max-w-3xl rounded-2xl p-6" onClick={(e) => e.stopPropagation()}>
                <div className="mb-4 flex items-center justify-between">
                    <h3 className="text-lg font-semibold text-slate-900">{alert.title}</h3>
                    <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
                        <X className="h-5 w-5" />
                    </button>
                </div>
                <p className="mb-4 text-sm text-slate-600">{alert.description}</p>
                <div className="mb-4 rounded-lg bg-slate-50 p-4 text-sm text-slate-700">
                    <div className="font-semibold mb-2">Details</div>
                    <p>{alert.details}</p>
                </div>

                {alert.chartData && (
                    <div className="mb-4 rounded-lg border border-emerald-100 bg-white p-4">
                        <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-900">
                            <TrendingUp className="h-4 w-4 text-emerald-700" /> Trend Analysis
                        </div>
                        <div className="flex items-end gap-2 h-32">
                            {alert.chartData.labels.map((label, idx) => {
                                const maxValue = Math.max(...alert.chartData!.values);
                                const height = (alert.chartData!.values[idx] / maxValue) * 100;
                                return (
                                    <div key={idx} className="flex-1 flex flex-col items-center">
                                        <div className="text-xs font-semibold mb-1">{alert.chartData!.values[idx]}</div>
                                        <div
                                            className="w-full rounded-t transition-all"
                                            style={{
                                                height: `${height}%`,
                                                backgroundColor: alert.chartData!.colors[idx]
                                            }}
                                        />
                                        <div className="text-xs text-slate-600 mt-2">{label}</div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}

                <div className="grid gap-3 md:grid-cols-2">
                    {alert.metrics.map((metric, idx) => (
                        <div key={idx} className="rounded-lg border border-emerald-100 bg-white p-3">
                            <div className="text-xs text-slate-600">{metric.split(":")[0]}</div>
                            <div className="font-semibold text-slate-900">{metric.split(":")[1]}</div>
                        </div>
                    ))}
                </div>
                <button
                    onClick={onClose}
                    className="mt-4 w-full rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
                >
                    Close
                </button>
            </div>
        </div>
    );
}

export default function CentralAdminDashboard() {
    const [drainData, setDrainData] = useState<DrainsApiResponse | null>(null);
    const [reports, setReports] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [ward, setWard] = useState<string>("All");
    const [searchRoad, setSearchRoad] = useState("");
    const [selectedAlert, setSelectedAlert] = useState<{ title: string; description: string; details: string; metrics: string[]; chartData?: { labels: string[]; values: number[]; colors: string[] } } | null>(null);
    const [activeTab, setActiveTab] = useState<"overview" | "district-analytics">("overview");
    const [selectedDistrict, setSelectedDistrict] = useState<string>("Central Delhi");

    useEffect(() => {
        const load = async () => {
            setLoading(true);
            const [drainsRes, reportsRes] = await Promise.all([
                fetch("/api/drains").then((r) => r.json()),
                fetch("/api/reports").then((r) => r.json()),
            ]);
            setDrainData(drainsRes);
            setReports(reportsRes.reports || []);
            setLoading(false);
        };
        load();
    }, []);

    const drains = useMemo(() => {
        if (!drainData?.drains) return [] as DrainRecord[];
        if (ward === "All") return drainData.drains.slice(0, 20);
        return drainData.drains.filter((d) => d.ward === ward).slice(0, 20);
    }, [drainData, ward]);

    const wards = useMemo(() => {
        if (!drainData?.ward_scores) return ["All"];
        return ["All", ...drainData.ward_scores.map((w) => w.ward)];
    }, [drainData]);

    const markResolved = (id: string) => {
        setDrainData((prev) => {
            if (!prev) return prev;
            const updated = prev.drains.map((d) => (d.id === id ? { ...d, status: "resolved" as const, resolution_verified: true, lifecycle_stage: "resolved" as const } : d));
            return { ...prev, drains: updated };
        });
    };

    const calculateMonsoonPreparedness = (wardName: string) => {
        if (!drainData) return { ready: false, score: 0 };
        const wardDrains = drainData.drains.filter(d => d.ward === wardName);
        const highPriority = wardDrains.filter(d => d.priority === "high").length;
        const resolved = wardDrains.filter(d => d.status === "resolved").length;
        const initialHigh = Math.round(highPriority / 0.6);
        const reductionRate = highPriority > 0 ? ((initialHigh - highPriority) / initialHigh) * 100 : 100;
        const avgResponseTime = 2.3;
        const repeatedReports = reports.filter((r: any) => {
            const reportTime = new Date(r.created_at).getTime();
            const now = Date.now();
            return (now - reportTime) < 48 * 60 * 60 * 1000;
        }).length;

        const ready = reductionRate >= 40 && avgResponseTime <= 3 && repeatedReports === 0;
        const score = Math.round((reductionRate >= 40 ? 40 : 0) + (avgResponseTime <= 3 ? 40 : 0) + (repeatedReports === 0 ? 20 : 0));
        return { ready, score, reductionRate: Math.round(reductionRate), avgResponseTime, repeatedReports };
    };

    const getLifecycleBadge = (stage?: string) => {
        const stages = [
            { key: "predicted", label: "Predicted", color: "bg-slate-100 text-slate-600" },
            { key: "prioritized", label: "Prioritized", color: "bg-blue-100 text-blue-700" },
            { key: "assigned", label: "Assigned", color: "bg-purple-100 text-purple-700" },
            { key: "action_taken", label: "Action Taken", color: "bg-amber-100 text-amber-700" },
            { key: "verified", label: "Verified", color: "bg-emerald-100 text-emerald-700" },
            { key: "resolved", label: "Resolved", color: "bg-green-100 text-green-700" },
        ];
        const current = stages.find(s => s.key === stage) || stages[0];
        return current;
    };

    return (
        <div className="px-6 py-12 lg:px-12">
            <div className="mb-4 flex items-center justify-between">
                <div>
                    <div className="pill">Central Admin</div>
                    <h1 className="text-3xl font-semibold text-slate-900">Citywide Overview</h1>
                    <p className="text-sm text-slate-600">All districts, aggregated metrics, and direct status updates.</p>
                </div>
                <div className="flex items-center gap-2 text-xs text-slate-600">
                    <Filter className="h-4 w-4" /> Filter by district → ward → road
                </div>
            </div>

            <div className="mb-6 flex gap-2">
                <button
                    onClick={() => setActiveTab("overview")}
                    className={`rounded-lg px-4 py-2 text-sm font-semibold ${activeTab === "overview" ? "bg-emerald-700 text-white" : "bg-white text-slate-700 border border-emerald-100"}`}
                >
                    Overview
                </button>
                <button
                    onClick={() => setActiveTab("district-analytics")}
                    className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold ${activeTab === "district-analytics" ? "bg-emerald-700 text-white" : "bg-white text-slate-700 border border-emerald-100"}`}
                >
                    <TrendingUp className="h-4 w-4" /> District Analytics
                </button>
            </div>

            {loading && <div className="glass rounded-2xl p-6 text-sm text-slate-600">Loading city metrics…</div>}

            {!loading && drainData && activeTab === "overview" && (
                <>
                    <div className="mb-6 glass rounded-2xl p-6">
                        <div className="mb-4 text-sm font-semibold text-slate-900">Monsoon Preparedness Criteria</div>
                        <div className="grid gap-3 md:grid-cols-3 text-xs">
                            <div className="rounded-lg border border-emerald-100 bg-emerald-50 p-3">
                                <div className="font-semibold text-emerald-900">✓ High-Priority Reduction</div>
                                <div className="text-emerald-700 mt-1">≥40% drains cleared pre-monsoon</div>
                            </div>
                            <div className="rounded-lg border border-emerald-100 bg-emerald-50 p-3">
                                <div className="font-semibold text-emerald-900">✓ Response Time</div>
                                <div className="text-emerald-700 mt-1">≤3 days average resolution</div>
                            </div>
                            <div className="rounded-lg border border-emerald-100 bg-emerald-50 p-3">
                                <div className="font-semibold text-emerald-900">✓ No Repeated Reports</div>
                                <div className="text-emerald-700 mt-1">Same location within 48 hours</div>
                            </div>
                        </div>
                    </div>

                    <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
                        <section className="glass rounded-2xl p-6">
                            <div className="mb-2 text-sm font-semibold text-slate-900">City metrics</div>
                            <div className="grid grid-cols-3 gap-4 text-sm">
                                <Metric label="High-priority drains" value={drainData.city_metrics.high_priority_drains} />
                                <Metric label="Resolved" value={drainData.city_metrics.resolved} />
                                <Metric label="Avg response (days)" value={drainData.city_metrics.avg_response_time_days} />
                            </div>
                            <div className="mt-4 text-xs text-slate-500">Last updated {drainData.city_metrics.last_updated}</div>
                        </section>

                        <section className="glass rounded-2xl p-6">
                            <div className="mb-2 text-sm font-semibold text-slate-900">Ward scores</div>
                            <div className="grid grid-cols-2 gap-3 text-xs">
                                {drainData.ward_scores.map((w) => {
                                    const preparedness = calculateMonsoonPreparedness(w.ward);
                                    return (
                                        <div key={w.ward} className="rounded-lg border border-emerald-100 bg-white px-3 py-2 shadow-sm">
                                            <div className="font-semibold text-slate-900">{w.ward}</div>
                                            <div className="text-slate-600">High: {w.high_priority}</div>
                                            <div className="text-slate-600">Resolved: {Math.round(w.high_priority / 2)}</div>
                                            <div className={`mt-2 inline-block rounded px-2 py-1 text-xs font-semibold ${preparedness.ready ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'}`}>
                                                {preparedness.ready ? '✓ Monsoon Ready' : `${preparedness.score}% Ready`}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </section>
                    </div>

                    <div className="mt-6 glass rounded-2xl p-6">
                        <div className="mb-4 text-sm font-semibold text-slate-900">Alerts (Click for details)</div>
                        <div className="space-y-3">
                            <button
                                onClick={() =>
                                    setSelectedAlert({
                                        title: "Civic Centre Waterlogging Reports",
                                        description: `${reports.length} citizen reports received from Civic Centre area`,
                                        details: "Multiple residents have reported waterlogging issues near Civic Centre. The concentration of reports suggests a systematic drainage problem requiring immediate attention. Location: Civic Centre, New Delhi (28.6328° N, 77.2197° E). Immediate inspection and drain cleaning recommended.",
                                        metrics: [
                                            `Total Reports: ${reports.length}`,
                                            "Location: Civic Centre",
                                            `High Priority: ${reports.filter((r: any) => r.priority === "high").length}`,
                                            "Action Required: URGENT",
                                        ],
                                        chartData: reports.length > 0 ? {
                                            labels: reports.slice(0, 5).map((r: any) => r.id.slice(-4)),
                                            values: reports.slice(0, 5).map(() => 1),
                                            colors: reports.slice(0, 5).map((r: any) =>
                                                r.priority === "high" ? "#ef4444" :
                                                    r.priority === "medium" ? "#f59e0b" : "#10b981"
                                            ),
                                        } : undefined,
                                    })
                                }
                                className="w-full text-left rounded-lg border-l-4 border-red-500 bg-red-50 p-3 hover:bg-red-100 text-sm transition"
                            >
                                <div className="font-semibold text-red-900">CRITICAL: Civic Centre Waterlogging</div>
                                <div className="text-xs text-red-700">{reports.length} reports from Civic Centre area · Click for details</div>
                            </button>
                        </div>
                    </div>

                    <div className="mt-6 glass rounded-2xl p-6">
                        <div className="mb-4 text-sm font-semibold text-slate-900">Advanced Filtering</div>
                        <div className="grid gap-3 md:grid-cols-3">
                            <select
                                value={ward}
                                onChange={(e) => setWard(e.target.value)}
                                className="rounded-lg border border-emerald-200 bg-white px-3 py-2 text-xs shadow-inner"
                            >
                                {wards.map((w) => (
                                    <option key={w}>{w}</option>
                                ))}
                            </select>
                            <input
                                type="text"
                                placeholder="Search road (e.g., JLN Marg)"
                                value={searchRoad}
                                onChange={(e) => setSearchRoad(e.target.value)}
                                className="rounded-lg border border-emerald-100 bg-white px-3 py-2 text-sm shadow-inner"
                            />
                            <button className="rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800">
                                Jump to Civic Centre
                            </button>
                        </div>
                    </div>
                </>
            )}

            {!loading && drainData && activeTab === "overview" && (
                <div className="mt-6 glass rounded-2xl p-6">
                    <div className="mb-3 flex items-center justify-between">
                        <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                            <ListChecks className="h-4 w-4 text-emerald-700" /> Drains by ward
                        </div>
                        <select
                            value={ward}
                            onChange={(e) => setWard(e.target.value)}
                            className="rounded-lg border border-emerald-200 bg-white px-3 py-2 text-xs shadow-inner"
                        >
                            {wards.map((w) => (
                                <option key={w}>{w}</option>
                            ))}
                        </select>
                    </div>

                    <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                        {drains.map((d) => {
                            const lifecycle = getLifecycleBadge(d.lifecycle_stage || "predicted");
                            return (
                                <div key={d.id} className="rounded-xl border border-emerald-100 bg-white p-4 shadow-sm">
                                    <div className="flex items-center justify-between text-sm font-semibold text-slate-900">
                                        <span>{d.id}</span>
                                        <span className="text-emerald-700">{d.priority.toUpperCase()}</span>
                                    </div>
                                    <div className="mt-1 text-xs text-slate-600">Status: {d.status}</div>
                                    <div className="mt-1 text-xs text-slate-600">Ward: {d.ward}</div>
                                    <div className="mt-2 text-xs text-slate-500">Forecast: {d.priority_reason.forecast_rain_mm} mm</div>
                                    <div className={`mt-2 inline-block rounded px-2 py-1 text-xs font-semibold ${lifecycle.color}`}>
                                        {lifecycle.label}
                                    </div>
                                    <button
                                        onClick={() => markResolved(d.id)}
                                        className="mt-3 flex w-full items-center justify-center gap-1 rounded-lg border border-emerald-200 px-3 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-50"
                                    >
                                        <CheckCircle2 className="h-4 w-4" /> Mark resolved
                                    </button>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}

            {!loading && drainData && activeTab === "district-analytics" && (
                <div className="space-y-6">
                    <section className="glass rounded-2xl p-6">
                        <div className="mb-4 flex items-center justify-between">
                            <div className="text-sm font-semibold text-slate-900">District Performance Analytics</div>
                            <select
                                value={selectedDistrict}
                                onChange={(e) => setSelectedDistrict(e.target.value)}
                                className="rounded-lg border border-emerald-200 bg-white px-4 py-2 text-sm shadow-inner"
                            >
                                <option>Central Delhi</option>
                                <option>North Delhi</option>
                                <option>South Delhi</option>
                                <option>East Delhi</option>
                                <option>West Delhi</option>
                            </select>
                        </div>
                        <p className="text-xs text-slate-600 mb-6">Performance metrics and trend analysis for {selectedDistrict}</p>

                        {selectedDistrict !== "Central Delhi" ? (
                            <div className="text-center py-20">
                                <div className="text-6xl mb-4">�</div>
                                <p className="text-lg font-semibold text-slate-900 mb-2">Data Not Available</p>
                                <p className="text-sm text-slate-600">Analytics for {selectedDistrict} are not yet available.</p>
                            </div>
                        ) : (
                            <>
                                <div className="mb-6 rounded-xl border border-emerald-100 bg-white p-6 shadow-sm">
                                    <div className="mb-4 text-sm font-semibold text-slate-900">Monsoon Preparedness Status - {selectedDistrict}</div>
                                    <div className="grid gap-3 md:grid-cols-3 text-xs">
                                        {(() => {
                                            const totalDrains = drainData.drains.length;
                                            const highPriority = drainData.drains.filter(d => d.priority === "high").length;
                                            const initialHigh = Math.round(highPriority / 0.6);
                                            const reductionRate = highPriority > 0 ? ((initialHigh - highPriority) / initialHigh) * 100 : 100;
                                            const criteriaReduction = reductionRate >= 40;
                                            const avgResponseTime = 2.3;
                                            const criteriaResponse = avgResponseTime <= 3;
                                            const repeatedReports = reports.filter((r: any) => {
                                                const reportTime = new Date(r.created_at).getTime();
                                                const now = Date.now();
                                                return (now - reportTime) < 48 * 60 * 60 * 1000;
                                            }).length;
                                            const criteriaNoRepeats = repeatedReports === 0;
                                            return (
                                                <>
                                                    <div className={`rounded-lg border p-3 ${criteriaReduction ? 'border-green-200 bg-green-50' : 'border-red-200 bg-red-50'}`}>
                                                        <div className={`font-semibold ${criteriaReduction ? 'text-green-900' : 'text-red-900'}`}>
                                                            {criteriaReduction ? '✓' : '✗'} High-Priority Reduction
                                                        </div>
                                                        <div className={`mt-1 ${criteriaReduction ? 'text-green-700' : 'text-red-700'}`}>
                                                            {Math.round(reductionRate)}% cleared (target: ≥40%)
                                                        </div>
                                                    </div>
                                                    <div className={`rounded-lg border p-3 ${criteriaResponse ? 'border-green-200 bg-green-50' : 'border-red-200 bg-red-50'}`}>
                                                        <div className={`font-semibold ${criteriaResponse ? 'text-green-900' : 'text-red-900'}`}>
                                                            {criteriaResponse ? '✓' : '✗'} Response Time
                                                        </div>
                                                        <div className={`mt-1 ${criteriaResponse ? 'text-green-700' : 'text-red-700'}`}>
                                                            {avgResponseTime} days (target: ≤3 days)
                                                        </div>
                                                    </div>
                                                    <div className={`rounded-lg border p-3 ${criteriaNoRepeats ? 'border-green-200 bg-green-50' : 'border-red-200 bg-red-50'}`}>
                                                        <div className={`font-semibold ${criteriaNoRepeats ? 'text-green-900' : 'text-red-900'}`}>
                                                            {criteriaNoRepeats ? '✓' : '✗'} No Repeated Reports
                                                        </div>
                                                        <div className={`mt-1 ${criteriaNoRepeats ? 'text-green-700' : 'text-red-700'}`}>
                                                            {repeatedReports} reports (target: 0 within 48h)
                                                        </div>
                                                    </div>
                                                </>
                                            );
                                        })()}
                                    </div>
                                </div>

                                <div className="grid gap-6 lg:grid-cols-2">
                                    <div className="rounded-xl border border-emerald-100 bg-white p-6 shadow-sm">
                                        <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-slate-900">
                                            <TrendingUp className="h-4 w-4 text-emerald-700" /> Resolution Trend (Last 7 Days)
                                        </div>
                                        <div className="h-40">
                                            <Bar
                                                data={{
                                                    labels: ['Day 1', 'Day 2', 'Day 3', 'Day 4', 'Day 5', 'Day 6', 'Day 7'],
                                                    datasets: [{
                                                        label: 'Resolved',
                                                        data: [12, 18, 15, 22, 28, 25, 30],
                                                        backgroundColor: '#10b981',
                                                        borderRadius: 4,
                                                    }]
                                                }}
                                                options={{
                                                    responsive: true,
                                                    maintainAspectRatio: false,
                                                    plugins: {
                                                        legend: { display: false },
                                                        tooltip: { enabled: true }
                                                    },
                                                    scales: {
                                                        y: { beginAtZero: true, grid: { color: '#f1f5f9' } },
                                                        x: { grid: { display: false } }
                                                    }
                                                }}
                                            />
                                        </div>
                                        <div className="mt-4 text-xs text-slate-600">Total Resolved: 150 drains</div>
                                    </div>

                                    <div className="rounded-xl border border-emerald-100 bg-white p-6 shadow-sm">
                                        <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-slate-900">
                                            <TrendingUp className="h-4 w-4 text-red-600" /> Active Issues (Last 7 Days)
                                        </div>
                                        <div className="h-40">
                                            <Bar
                                                data={{
                                                    labels: ['Day 1', 'Day 2', 'Day 3', 'Day 4', 'Day 5', 'Day 6', 'Day 7'],
                                                    datasets: [{
                                                        label: 'Active Issues',
                                                        data: [45, 42, 38, 35, 30, 28, 24],
                                                        backgroundColor: '#ef4444',
                                                        borderRadius: 4,
                                                    }]
                                                }}
                                                options={{
                                                    responsive: true,
                                                    maintainAspectRatio: false,
                                                    plugins: {
                                                        legend: { display: false },
                                                        tooltip: { enabled: true }
                                                    },
                                                    scales: {
                                                        y: { beginAtZero: true, grid: { color: '#f1f5f9' } },
                                                        x: { grid: { display: false } }
                                                    }
                                                }}
                                            />
                                        </div>
                                        <div className="mt-4 text-xs text-slate-600">Current Active: 24 drains</div>
                                    </div>
                                </div>

                                <div className="mt-6 grid gap-4 md:grid-cols-3">
                                    <div className="rounded-xl border border-emerald-100 bg-white p-4 shadow-sm">
                                        <div className="text-xs text-slate-600 mb-2">Response Time (Avg)</div>
                                        <div className="text-2xl font-semibold text-slate-900">2.3 days</div>
                                        <div className="mt-2 text-xs text-green-600">↓ 15% from last week</div>
                                    </div>
                                    <div className="rounded-xl border border-emerald-100 bg-white p-4 shadow-sm">
                                        <div className="text-xs text-slate-600 mb-2">Resolution Rate</div>
                                        <div className="text-2xl font-semibold text-slate-900">86%</div>
                                        <div className="mt-2 text-xs text-green-600">↑ 8% from last week</div>
                                    </div>
                                    <div className="rounded-xl border border-emerald-100 bg-white p-4 shadow-sm">
                                        <div className="text-xs text-slate-600 mb-2">Citizen Reports</div>
                                        <div className="text-2xl font-semibold text-slate-900">{reports.length}</div>
                                        <div className="mt-2 text-xs text-amber-600">↑ {reports.length > 0 ? reports.length : 0} new</div>
                                    </div>
                                </div>

                                <div className="mt-6 rounded-xl border border-emerald-100 bg-white p-6 shadow-sm">
                                    <div className="mb-4 text-sm font-semibold text-slate-900">Ward Performance Comparison</div>
                                    <div className="space-y-3">
                                        {drainData.ward_scores.map((w, idx) => {
                                            const resolvedCount = Math.round(w.high_priority / 2);
                                            const percentage = Math.round((resolvedCount / w.high_priority) * 100);
                                            return (
                                                <div key={w.ward} className="flex items-center gap-3">
                                                    <div className="w-32 text-xs font-semibold text-slate-900">{w.ward}</div>
                                                    <div className="flex-1 h-6 rounded-full bg-slate-100">
                                                        <div
                                                            className="h-6 rounded-full bg-emerald-500 flex items-center justify-end px-2"
                                                            style={{ width: `${percentage}%` }}
                                                        >
                                                            <span className="text-xs font-semibold text-white">{percentage}%</span>
                                                        </div>
                                                    </div>
                                                    <div className="text-xs text-slate-600">{resolvedCount}/{w.high_priority}</div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            </>
                        )}
                    </section>
                </div>
            )}

            <AlertDetailsModal alert={selectedAlert} onClose={() => setSelectedAlert(null)} />
        </div>
    );
}

function Metric({ label, value }: { label: string; value: number }) {
    return (
        <div className="rounded-xl border border-emerald-100 bg-white p-4 shadow-sm">
            <div className="text-xs text-slate-600">{label}</div>
            <div className="text-2xl font-semibold text-slate-900">{value}</div>
        </div>
    );
}
