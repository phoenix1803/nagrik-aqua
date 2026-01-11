"use client";

import { Image as ImageIcon, AlertTriangle, MapPin } from "lucide-react";

type Complaint = {
    id: string;
    drainId: string;
    image?: string;
    caption: string;
    priority: "high" | "medium" | "low";
    nearestDrain: string;
    nearestRoad: string;
    createdAt: string;
};

export default function ComplaintsSection({ complaints }: { complaints: Complaint[] }) {
    const getPriorityColor = (priority: string) => {
        switch (priority) {
            case "high":
                return "text-red-600";
            case "medium":
                return "text-amber-600";
            case "low":
                return "text-green-600";
            default:
                return "text-slate-600";
        }
    };

    return (
        <section className="glass rounded-2xl p-6">
            <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-slate-900">
                <AlertTriangle className="h-4 w-4 text-amber-600" /> Waterlogging Complaints
            </div>
            <p className="text-xs text-slate-600 mb-4">Recent citizen reports with assigned drains and locations</p>

            {complaints.length === 0 ? (
                <div className="text-center py-12">
                    <div className="text-4xl mb-2">📋</div>
                    <p className="text-sm text-slate-600">No complaints yet</p>
                </div>
            ) : (
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {complaints.map((complaint) => (
                        <div key={complaint.id} className="rounded-lg border border-emerald-100 bg-white p-4 shadow-sm">
                            {complaint.image && (
                                <img
                                    src={complaint.image}
                                    alt="Complaint"
                                    className="w-full h-40 rounded-lg object-cover mb-3"
                                />
                            )}
                            <div className="mb-2 flex items-start justify-between">
                                <div className="text-xs font-semibold text-slate-900">#{complaint.id.slice(-4)}</div>
                                <div className={`text-xs font-semibold ${getPriorityColor(complaint.priority)}`}>
                                    {complaint.priority.toUpperCase()}
                                </div>
                            </div>
                            <p className="text-xs text-slate-700 mb-3 line-clamp-2">{complaint.caption}</p>
                            <div className="space-y-2 text-xs text-slate-600 border-t border-slate-100 pt-3 mt-3">
                                <div className="flex items-center gap-2">
                                    <div className="w-1 h-1 rounded-full bg-emerald-600" />
                                    <span className="font-semibold">Assigned Drain:</span> {complaint.drainId}
                                </div>
                                <div className="flex items-center gap-2">
                                    <MapPin className="h-3 w-3 text-emerald-600" />
                                    <span className="font-semibold">Nearest Drain:</span> {complaint.nearestDrain}
                                </div>
                                <div className="flex items-center gap-2">
                                    <MapPin className="h-3 w-3 text-slate-400" />
                                    <span className="font-semibold">Road:</span> {complaint.nearestRoad}
                                </div>
                            </div>
                            <div className="mt-3 text-xs text-slate-500">{new Date(complaint.createdAt).toLocaleString()}</div>
                        </div>
                    ))}
                </div>
            )}
        </section>
    );
}
