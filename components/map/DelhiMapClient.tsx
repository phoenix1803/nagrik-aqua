"use client";

import "leaflet/dist/leaflet.css";
import { useRef, useEffect } from "react";
import L from "leaflet";
import type { Feature, WaterloggingHotspot, PriorityArea } from "@/types/drain";

function statusColor(status: string | undefined) {
    switch (status) {
        case "active":
            return "#e11d48";
        case "under_observation":
            return "#f59e0b";
        case "resolved":
            return "#10b981";
        default:
            return "#0ea5e9";
    }
}

type Props = {
    drainsGeo: Feature[];
    roadsGeo: Feature[];
    hotspots: WaterloggingHotspot[];
    priorityAreas?: PriorityArea[];
    extraDrains?: Array<[number, number]>;
};

export type DelhiMapClientProps = Props;

export default function DelhiMapClient({ drainsGeo, roadsGeo, hotspots, priorityAreas = [], extraDrains = [] }: Props) {
    const mapRef = useRef<HTMLDivElement>(null);
    const mapInstanceRef = useRef<L.Map | null>(null);
    const overlayRef = useRef<L.Layer[]>([]);

    useEffect(() => {
        if (!mapRef.current || mapInstanceRef.current) return;

        const map = L.map(mapRef.current).setView([28.63, 77.2], 12.4);
        mapInstanceRef.current = map;

        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
            attribution: "&copy; OpenStreetMap",
        }).addTo(map);

        L.geoJSON(
            {
                type: "FeatureCollection",
                features: roadsGeo,
            } as any,
            {
                style: { color: "#94a3b8", weight: 1, opacity: 0.6 },
            }
        ).addTo(map);

        L.geoJSON(
            {
                type: "FeatureCollection",
                features: drainsGeo,
            } as any,
            {
                style: { color: "#0f766e", weight: 2, opacity: 0.8 },
            }
        ).addTo(map);

        hotspots.forEach((h) => {
            const color = statusColor(h.status);
            L.circleMarker([h.coords[1], h.coords[0]], {
                radius: 9,
                fillColor: color,
                color: color,
                weight: 1,
                opacity: 1,
                fillOpacity: 0.25,
            })
                .bindPopup(`<div style="font-size: 12px"><strong>${h.id}</strong><br/>Status: ${h.status || "pending"}</div>`)
                .addTo(map);
        });

        // eslint-disable-next-line no-empty
    }, [drainsGeo, roadsGeo, hotspots]);

    useEffect(() => {
        if (!mapInstanceRef.current) return;

        overlayRef.current.forEach((layer) => {
            mapInstanceRef.current?.removeLayer(layer);
        });
        overlayRef.current = [];

        priorityAreas.forEach((area) => {
            const circle = L.circle([area.coords[1], area.coords[0]], {
                radius: area.radius ?? 350,
                color: "#b91c1c",
                weight: 2,
                fillColor: "#ef4444",
                fillOpacity: 0.18,
            }).bindPopup(`<div style="font-size:12px"><strong>${area.id}</strong><br/>High priority region</div>`);
            circle.addTo(mapInstanceRef.current as L.Map);
            overlayRef.current.push(circle);
        });

        // Add extra drain markers (no IDs), small circles
        extraDrains.forEach((pt) => {
            const m = L.circleMarker([pt[1], pt[0]], {
                radius: 3,
                fillColor: "#0f766e",
                color: "#0f766e",
                weight: 1,
                opacity: 0.9,
                fillOpacity: 0.7,
            });
            m.addTo(mapInstanceRef.current as L.Map);
            overlayRef.current.push(m as unknown as L.Layer);
        });
    }, [priorityAreas, extraDrains]);

    return (
        <div
            ref={mapRef}
            className="h-135 w-full overflow-hidden rounded-2xl border border-emerald-100 shadow-sm"
        />
    );
}
