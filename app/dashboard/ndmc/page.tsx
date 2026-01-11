"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { AlertTriangle, Loader2, RefreshCw, ShieldCheck, MapPin, Activity } from "lucide-react";
import { DELAYS } from "@/utils/delay";
import type { DrainsApiResponse, DrainRecord } from "@/types/drain";
import AlertRainfallModal from "@/components/AlertRainfallModal";
import ComplaintsSection from "@/components/ComplaintsSection";
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend } from 'chart.js';
import { Bar } from 'react-chartjs-2';

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

// View Rainfall Alert button and modal removed as requested

const DelhiMap = dynamic(() => import("@/components/map/DelhiMapClient"), {
    ssr: false,
    loading: () => (
        <div className="flex h-96 w-full items-center justify-center rounded-2xl border border-emerald-100 bg-white shadow-sm">
            <div className="spinner" />
            <span className="ml-3 text-sm text-slate-600">Loading map…</span>
        </div>
    ),
});

const sampleComplaints = [
    {
        id: "COMP-001",
        drainId: "DRN-002",
        caption: "Severe waterlogging at Civic Centre junction, traffic blocked",
        priority: "high" as const,
        nearestDrain: "DRN-001 (Civic Centre)",
        nearestRoad: "JLN Stadium Road",
        createdAt: new Date(Date.now() - 1800000).toISOString(),
    },
    {
        id: "COMP-002",
        drainId: "DRN-003",
        caption: "Water pooling near the main gate",
        priority: "medium" as const,
        nearestDrain: "DRN-002 (200m away)",
        nearestRoad: "JLN Stadium Road",
        createdAt: new Date(Date.now() - 3600000).toISOString(),
    },
];

export default function NdmcDashboard() {
    const [drainData, setDrainData] = useState<DrainsApiResponse | null>(null);
    const [weather, setWeather] = useState<{ forecast: Array<{ date: string; rain_mm: number; risk: string }> } | null>(
        null,
    );
    const [reports, setReports] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [alerting, setAlerting] = useState(false);
    const [alertMessage, setAlertMessage] = useState<string | null>(null);
    const [retesting, setRetesting] = useState<string | null>(null);
    const [showSystemAlert, setShowSystemAlert] = useState(false);
    const [mode, setMode] = useState<"live" | "simulated">("simulated");
    const [activeTab, setActiveTab] = useState<"pre-monsoon" | "live" | "map" | "complaints">("pre-monsoon");
    const [refreshing, setRefreshing] = useState(false);
    const [showRainfallAlert, setShowRainfallAlert] = useState(false);
    const [sensorConnected, setSensorConnected] = useState(false);
    const [sensorLevelMm, setSensorLevelMm] = useState<number | null>(null);
    const [thresholdMm, setThresholdMm] = useState<number | null>(null);
    const [connecting, setConnecting] = useState(false);

    useEffect(() => {
        const load = async () => {
            setLoading(true);
            const [drainsRes, weatherRes, reportsRes] = await Promise.all([
                fetch("/api/drains").then((r) => r.json() as Promise<DrainsApiResponse>),
                fetch("/api/weather").then((r) => r.json()),
                fetch("/api/reports").then((r) => r.json()),
            ]);
            setDrainData(drainsRes);
            setWeather(weatherRes);
            setReports(reportsRes.reports || []);
            setLoading(false);
        };
        load();
    }, []);

    // Simulated mode override: ensure 2026-01-18 shows 180mm
    useEffect(() => {
        if (mode === "simulated") {
            setWeather((prev) => {
                const existing = prev?.forecast || [];
                let updated = existing.map((d) =>
                    d.date === "2026-01-18" ? { ...d, rain_mm: 180, risk: "high" } : d
                );
                if (!updated.some((d) => d.date === "2026-01-18")) {
                    updated = [...existing, { date: "2026-01-18", rain_mm: 180, risk: "high" }];
                }
                return { forecast: updated } as any;
            });
        }
    }, [mode]);

    const triggerAlert = async () => {
        setAlerting(true);
        const res = await fetch("/api/simulate-delay").then((r) => r.json());
        setAlertMessage(`Alert: Rainfall predicted in 7 days. High-priority drains: ${res.high_priority_drains}`);
        setAlerting(false);
        setShowSystemAlert(true);
    };

    const manualRefresh = async () => {
        setRefreshing(true);
        await new Promise(resolve => setTimeout(resolve, DELAYS.manualRefresh));
        // Update sensor level after refresh completes
        if (sensorConnected) {
            setSensorLevelMm(0.8);
        }
        // Simulate water level reduction for drain data
        setDrainData((prev) => {
            if (!prev) return prev;
            const updated = prev.drains.map((d) => ({
                ...d,
                water_level: Math.max(0, (d.water_level || 50) - Math.random() * 20),
            }));
            return { ...prev, drains: updated };
        });
        setRefreshing(false);
    };

    const retest = (id: string) => {
        setRetesting(id);
        setTimeout(() => {
            setDrainData((prev) => {
                if (!prev) return prev;
                const updated = prev.drains.map((d) =>
                    d.id === id ? { ...d, status: "under_observation" as const, resolution_verified: true, verification_method: "sensor" } : d,
                );
                return { ...prev, drains: updated };
            });
            setRetesting(null);
        }, DELAYS.retest);
    };

    const highPriority: DrainRecord[] = drainData?.drains?.filter((d) => d.priority === "high").slice(0, 6) || [];

    useEffect(() => {
        // Auto-popup logic: show rainfall alert when forecast has medium/high risk
        const hasRisk = weather?.forecast?.some((d) => d.risk === "medium" || d.risk === "high");
        if (hasRisk && (activeTab === "live" || activeTab === "pre-monsoon")) {
            setShowRainfallAlert(true);
        }
    }, [weather, activeTab]);

    return (
        <div className="px-6 py-12 lg:px-12">
            <div className="mb-4 flex items-center justify-between">
                <div>
                    <div className="pill">Municipal</div>
                    <h1 className="text-3xl font-semibold text-slate-900">District Operations</h1>
                    <p className="text-sm text-slate-600">Central Delhi drains, roads, and live monitoring.</p>
                </div>
                <div className="flex items-center gap-3">
                    <div className="text-xs text-slate-600">Mode:</div>
                    <button
                        onClick={() => setMode("live")}
                        className={`rounded-lg px-3 py-1 text-xs font-semibold ${mode === "live" ? "bg-emerald-700 text-white" : "bg-slate-200 text-slate-600"}`}
                    >
                        Live
                    </button>
                    <button
                        onClick={() => {
                            setMode("simulated");
                            if (activeTab === "live") {
                                setShowRainfallAlert(true);
                            }
                        }}
                        className={`rounded-lg px-3 py-1 text-xs font-semibold ${mode === "simulated" ? "bg-emerald-700 text-white" : "bg-slate-200 text-slate-600"}`}
                    >
                        Simulated
                    </button>
                </div>
            </div>

            <div className="mb-6 flex gap-2">
                <button
                    onClick={() => setActiveTab("pre-monsoon")}
                    className={`rounded-lg px-4 py-2 text-sm font-semibold ${activeTab === "pre-monsoon" ? "bg-emerald-700 text-white" : "bg-white text-slate-700 border border-emerald-100"}`}
                >
                    Pre-Monsoon
                </button>
                <button
                    onClick={() => setActiveTab("live")}
                    className={`rounded-lg px-4 py-2 text-sm font-semibold ${activeTab === "live" ? "bg-emerald-700 text-white" : "bg-white text-slate-700 border border-emerald-100"}`}
                >
                    Live Monitoring
                </button>
                <button
                    onClick={() => setActiveTab("map")}
                    className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold ${activeTab === "map" ? "bg-emerald-700 text-white" : "bg-white text-slate-700 border border-emerald-100"}`}
                >
                    <MapPin className="h-4 w-4" /> Map View
                </button>
                <button
                    onClick={() => setActiveTab("complaints")}
                    className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold ${activeTab === "complaints" ? "bg-emerald-700 text-white" : "bg-white text-slate-700 border border-emerald-100"}`}
                >
                    <AlertTriangle className="h-4 w-4" /> Complaints
                </button>
            </div>

            {loading && (
                <div className="glass flex items-center gap-3 rounded-2xl p-6">
                    <Loader2 className="h-5 w-5 animate-spin text-emerald-700" />
                    <span className="text-sm text-slate-600">Loading drains and weather data…</span>
                </div>
            )}

            {/* Removed the "View Rainfall Alert" button/modal in pre-monsoon simulated mode */}
            {!loading && activeTab === "pre-monsoon" && (
                <div className="mt-6 grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
                    <section className="glass rounded-2xl p-6">
                        <div className="mb-3 flex items-center justify-between">
                            <div className="text-sm font-semibold text-slate-900">Pre-monsoon priority</div>
                            <div className="text-xs text-slate-600">AI-powered risk assessment</div>
                        </div>
                        <div className="grid gap-3 md:grid-cols-2">
                            {highPriority.map((d) => (
                                <div key={d.id} className="rounded-xl border border-emerald-100 bg-white p-4 shadow-sm">
                                    <div className="flex items-center justify-between text-sm font-semibold text-slate-900">
                                        <span>{d.id}</span>
                                        <span className={d.priority === "high" ? "text-red-600" : d.priority === "medium" ? "text-amber-600" : "text-green-600"}>{d.priority.toUpperCase()}</span>
                                    </div>
                                    <div className="mt-1 text-xs text-slate-600">Confidence: {d.confidence}</div>
                                    <div className="mt-2 rounded-lg bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
                                        Distance {d.priority_reason.distance_to_hotspot_m}m · Historical {d.priority_reason.historical_frequency}x
                                    </div>
                                    <div className="mt-3 flex items-center gap-2 text-xs text-slate-600">
                                        <ShieldCheck className="h-4 w-4 text-emerald-600" /> Status: {d.status}
                                    </div>
                                    <button
                                        onClick={() => retest(d.id)}
                                        disabled={retesting === d.id}
                                        className="mt-3 flex w-full items-center justify-center rounded-lg border border-emerald-200 px-3 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-50 disabled:opacity-60"
                                    >
                                        {retesting === d.id ? "Retesting…" : "Retest"}
                                    </button>
                                </div>
                            ))}
                        </div>
                    </section>

                    <section className="space-y-4">
                        {mode === "simulated" && (
                            <div className="glass rounded-2xl p-6">
                                <div className="mb-2 flex items-center justify-between text-sm font-semibold text-slate-900">
                                    <span>Alert System</span>
                                    <span className="text-xs text-slate-500">Simulated</span>
                                </div>
                                <button
                                    onClick={triggerAlert}
                                    disabled={alerting}
                                    className="flex w-full items-center justify-center rounded-lg bg-amber-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-amber-700 disabled:opacity-70"
                                >
                                    {alerting ? "Processing…" : "Trigger rainfall alert"}
                                </button>
                                {/* Pop-up modal replaces inline alert message */}
                            </div>
                        )}

                        <div className="glass rounded-2xl p-6">
                            <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-900">
                                <AlertTriangle className="h-4 w-4 text-amber-600" /> 7-day rainfall forecast
                            </div>

                            {/* Rainfall Chart */}
                            <div className="mb-4 rounded-lg border border-emerald-100 bg-white p-4">
                                <div className="h-24">
                                    <Bar
                                        data={{
                                            labels: weather?.forecast?.map(d => d.date.slice(5)) || [],
                                            datasets: [{
                                                label: 'Rainfall (mm)',
                                                data: weather?.forecast?.map(d => d.rain_mm) || [],
                                                backgroundColor: weather?.forecast?.map(d =>
                                                    d.risk === "high" ? "#ef4444" : d.risk === "medium" ? "#f59e0b" : "#10b981"
                                                ) || [],
                                                borderRadius: 4,
                                            }]
                                        }}
                                        options={{
                                            responsive: true,
                                            maintainAspectRatio: false,
                                            plugins: {
                                                legend: { display: false },
                                                tooltip: {
                                                    callbacks: {
                                                        label: (context) => `${context.parsed.y}mm`
                                                    }
                                                }
                                            },
                                            scales: {
                                                y: { beginAtZero: true, grid: { color: '#f1f5f9' } },
                                                x: { grid: { display: false } }
                                            }
                                        }}
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-3 text-xs">
                                {weather?.forecast?.map((d) => {
                                    const riskColor = d.risk === "high" ? "bg-red-50 border-red-200 text-red-900" : d.risk === "medium" ? "bg-amber-50 border-amber-200 text-amber-900" : "bg-emerald-50 border-emerald-200 text-emerald-900";
                                    return (
                                        <div key={d.date} className={`rounded-lg border ${riskColor} px-3 py-2 shadow-sm`}>
                                            <div className="font-semibold">{d.date}</div>
                                            <div>Rain: {d.rain_mm} mm</div>
                                            <div className="flex items-center gap-1 mt-1">
                                                <span className="font-semibold">{d.risk}</span>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </section>
                </div>
            )}

            {!loading && activeTab === "live" && (
                <div className="space-y-6">
                    <div className="flex items-center gap-3 mb-6">
                        <div className="text-xs text-slate-600">Live Mode:</div>
                        <button
                            onClick={() => setMode("live")}
                            className={`rounded-lg px-3 py-1 text-xs font-semibold ${mode === "live" ? "bg-emerald-700 text-white" : "bg-slate-200 text-slate-600"}`}
                        >
                            Live Data
                        </button>
                        <button
                            onClick={() => setMode("simulated")}
                            className={`rounded-lg px-3 py-1 text-xs font-semibold ${mode === "simulated" ? "bg-emerald-700 text-white" : "bg-slate-200 text-slate-600"}`}
                        >
                            Simulated
                        </button>
                    </div>
                    <div className="glass rounded-2xl p-6">
                        <div className="mb-4 flex items-center justify-between">
                            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                                <Activity className="h-4 w-4 text-emerald-700" /> DRN-001
                            </div>
                            <div className="flex items-center gap-2">
                                <button
                                    onClick={async () => {
                                        setConnecting(true);
                                        await new Promise(resolve => setTimeout(resolve, DELAYS.manualRefresh));
                                        setSensorConnected(true);
                                        setSensorLevelMm(10);
                                        setThresholdMm(7);
                                        setConnecting(false);
                                    }}
                                    disabled={sensorConnected || connecting}
                                    className="rounded-lg border border-emerald-200 px-3 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-50 disabled:opacity-60"
                                >
                                    {connecting ? "Connecting…" : sensorConnected ? "Connected" : "Connect"}
                                </button>
                                <button
                                    onClick={() => {
                                        manualRefresh();
                                    }}
                                    disabled={refreshing}
                                    className="flex items-center gap-2 rounded-lg border border-emerald-200 px-3 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-50 disabled:opacity-60"
                                >
                                    <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
                                    {refreshing ? "Refreshing…" : "Refresh"}
                                </button>
                            </div>
                        </div>
                        <div className="rounded-lg border border-emerald-100 bg-white p-6">
                            <div className="grid gap-6 md:grid-cols-2">
                                <div>
                                    <div className="text-xs text-slate-600 mb-2">Location (coords)</div>
                                    <div className="text-sm font-semibold text-slate-900 mb-3">28.6328° N, 77.2197° E</div>
                                    <div className="text-xs text-slate-600 mb-4">Sensor distance: ~1m</div>
                                    <div className="mt-4">
                                        <div className="text-xs text-slate-600 mb-2">Water Level</div>
                                        {sensorConnected ? (
                                            <div className="space-y-2">
                                                <div className="flex items-center gap-3">
                                                    <div className="flex-1 h-4 rounded-full bg-slate-200">
                                                        <div
                                                            className={`h-4 rounded-full ${sensorLevelMm !== null && sensorLevelMm < (thresholdMm || 7) ? 'bg-green-500' : 'bg-amber-500'}`}
                                                            style={{ width: sensorLevelMm !== null && sensorLevelMm < 1 ? "10%" : "35%" }}
                                                        />
                                                    </div>
                                                    <span className="text-sm font-semibold text-slate-900">{sensorLevelMm !== null && sensorLevelMm < 1 ? "less than 1mm" : `${sensorLevelMm}mm`}</span>
                                                </div>
                                                <div className="text-xs text-slate-600">Threshold: {thresholdMm}mm</div>
                                            </div>
                                        ) : (
                                            <div className="flex items-center gap-3">
                                                <div className="flex-1 h-4 rounded-full bg-slate-200">
                                                    <div className="h-4 rounded-full bg-amber-500" style={{ width: "55%" }} />
                                                </div>
                                                <span className="text-sm font-semibold text-slate-900">55%</span>
                                            </div>
                                        )}
                                    </div>
                                </div>
                                <div>
                                    <div className="text-xs text-slate-600 mb-2">Nearby Sensors</div>
                                    <div className="space-y-2">
                                        <div className="rounded-lg bg-slate-50 p-3 text-xs">
                                            <div className="font-semibold text-slate-900">DRN-002 (~500m)</div>
                                            <div className="text-slate-400">Status: Not Connected</div>
                                        </div>
                                        <div className="rounded-lg bg-slate-50 p-3 text-xs">
                                            <div className="font-semibold text-slate-900">DRN-003 (~500m)</div>
                                            <div className="text-slate-400">Status: Inactive</div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {!loading && activeTab === "map" && drainData && (
                <div className="space-y-6">
                    <div className="glass rounded-2xl p-6">
                        <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-slate-900">
                            <MapPin className="h-4 w-4 text-emerald-700" /> Central Delhi Infrastructure
                        </div>
                        <DelhiMap
                            drainsGeo={drainData.drains_geo || []}
                            roadsGeo={drainData.roads_geo?.slice(0, 1000) || []}
                            hotspots={drainData.waterlogging_hotspots || []}
                            extraDrains={drainData.drains.slice(0, 400).map((d) => d.coords)}
                        />
                    </div>
                    <div className="glass rounded-2xl p-6">
                        <div className="text-sm font-semibold text-slate-900 mb-3">High Priority Drains</div>
                        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                            {highPriority.map((d) => (
                                <div key={d.id} className="rounded-lg border border-emerald-100 bg-white p-3 shadow-sm">
                                    <div className="text-xs font-semibold text-slate-900">{d.id}</div>
                                    <div className="mt-1 text-xs text-slate-600">
                                        Coords: [{d.coords[1].toFixed(4)}, {d.coords[0].toFixed(4)}]
                                    </div>
                                    <div className="mt-1 text-xs text-emerald-700">Priority: {d.priority}</div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}

            {!loading && (
                <div className="mt-6 glass rounded-2xl p-6">
                    <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-900">
                        <RefreshCw className="h-4 w-4 text-emerald-700" /> Quick Actions
                    </div>
                    <button
                        onClick={() => window.location.reload()}
                        className="rounded-lg border border-emerald-200 px-4 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-50"
                    >
                        Full Page Refresh
                    </button>
                    <p className="mt-2 text-xs text-slate-600">Live water level readings auto-refresh every 2 minutes.</p>
                </div>
            )}

            {!loading && activeTab === "live" && (
                <div className="mt-6">
                    <ComplaintsSection complaints={sampleComplaints} />
                </div>
            )}

            {!loading && activeTab === "complaints" && (
                <div className="space-y-6">
                    <section className="glass rounded-2xl p-6">
                        <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-slate-900">
                            <AlertTriangle className="h-4 w-4 text-amber-600" /> Citizen Complaints & Reports
                        </div>
                        <p className="text-xs text-slate-600 mb-4">All waterlogging reports submitted by citizens with photos and locations</p>

                        {reports.length === 0 ? (
                            <div className="text-center py-12">
                                <div className="text-4xl mb-2">📋</div>
                                <p className="text-sm text-slate-600">No complaints yet</p>
                            </div>
                        ) : (
                            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                                {reports.map((report) => (
                                    <div key={report.id} className="rounded-lg border border-emerald-100 bg-white p-4 shadow-sm">
                                        {report.image && (
                                            <img
                                                src={report.image}
                                                alt="Report"
                                                className="w-full h-40 rounded-lg object-cover mb-3"
                                            />
                                        )}
                                        <div className="mb-2 flex items-start justify-between">
                                            <div className="text-xs font-semibold text-slate-900">{report.id}</div>
                                            <div className={`text-xs font-semibold ${report.priority === "high" ? "text-red-600" :
                                                    report.priority === "medium" ? "text-amber-600" : "text-green-600"
                                                }`}>
                                                {report.priority.toUpperCase()}
                                            </div>
                                        </div>
                                        <p className="text-xs text-slate-700 mb-3 line-clamp-2">{report.caption}</p>
                                        <div className="space-y-2 text-xs text-slate-600 border-t border-slate-100 pt-3 mt-3">
                                            <div className="flex items-center gap-2">
                                                <MapPin className="h-3 w-3 text-emerald-600" />
                                                <span className="font-semibold">Location:</span> {report.coords[1].toFixed(4)}, {report.coords[0].toFixed(4)}
                                            </div>
                                            {report.nearest_road && (
                                                <div className="flex items-center gap-2">
                                                    <MapPin className="h-3 w-3 text-slate-400" />
                                                    <span className="font-semibold">Nearest Road:</span> {report.nearest_road}
                                                </div>
                                            )}
                                            {Array.isArray(report.nearby_drains) && report.nearby_drains.length > 0 && (
                                                <div className="text-xs text-slate-600">
                                                    <span className="font-semibold">Nearby Drains:</span> {report.nearby_drains.map((d: any) => `${d.id} (${d.distance_m}m)`).join(", ")}
                                                </div>
                                            )}
                                            {report.traffic_issue && (
                                                <div className="flex items-center gap-2">
                                                    <AlertTriangle className="h-3 w-3 text-red-600" />
                                                    <span className="font-semibold text-red-600">Traffic Issue Reported</span>
                                                </div>
                                            )}
                                            {report.notes && (
                                                <div className="text-xs text-slate-600 mt-2">
                                                    <span className="font-semibold">Notes:</span> {report.notes}
                                                </div>
                                            )}
                                        </div>
                                        <div className="mt-3 text-xs text-slate-500">{new Date(report.created_at).toLocaleString()}</div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </section>
                </div>
            )}

            <AlertRainfallModal open={showRainfallAlert} onClose={() => setShowRainfallAlert(false)} />

            {showSystemAlert && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setShowSystemAlert(false)}>
                    <div className="glass w-full max-w-md rounded-2xl p-6" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="text-lg font-semibold text-slate-900">Alert System</h3>
                            <button onClick={() => setShowSystemAlert(false)} className="text-slate-400">✕</button>
                        </div>
                        <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-sm text-amber-900">
                            {alertMessage || "Alert: Rainfall predicted in 7 days. High-priority drains: 6"}
                        </div>
                        <button
                            onClick={() => setShowSystemAlert(false)}
                            className="mt-4 w-full rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
                        >
                            Close
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
